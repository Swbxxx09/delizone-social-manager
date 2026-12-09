"""Deli Zone order service. Orders require an explicitly configured persistent SQLite path.
Render free web-service filesystems are ephemeral, so the public checkout stays disabled
until a persistent store is configured by the owner. Never use in-memory orders."""
import os,sqlite3,threading,json,time,re,secrets
from pathlib import Path
from datetime import datetime,timezone
from urllib.parse import urlsplit

CATALOG={
"casera":("Hamburguesa Casera",15000),
"americana-oli-burger":("Americana Oli",22000),
"perro-casero":("Perro Casero",5000),
"perro-suizo":("Perro Suizo",14000),
"perro-americano-oli":("Perro Americano Oli",15000),
"perro-costeno":("Perro Costeño",13000),
"perro-carbon-mixto":("Perro al Carbón Mixto",13000),
"salchipapa-sencilla":("Salchipapa Sencilla",11000),
"salchipapa-choributi":("Salchipapa Choributi",13000),
"salchipollo":("Salchipollo",15000),
"salchipapa-mixta":("Salchipapa Mixta (3 personas)",34000),
"deli-express-family":("Deli Express Family",59000),
"desgranado-mixto":("Desgranado Original Mixto",18000),
"mini-salchipapa":("Mini Salchipapa + gaseosa",6000),
"extra-papas":("Papas a la francesa (extra)",3000),
"extra-maiz":("Extra de maíz",3000),
"extra-queso":("Extra de queso mozzarella",4000),
"cocacola-400":("Coca-Cola 400 mL",4000),
"cocacola-1500":("Coca-Cola 1.5 L",8000),
"quatro-400":("Quatro 400 mL",3500),
"quatro-1500":("Quatro 1.5 L",6500),
"kola-roman-400":("Kola Román 400 mL",4500),
"kola-roman-1500":("Kola Román 1.5 L",6500),
"agua-manzana":("Agua de manzana",2000),
"soda-michelada-licor":("Soda michelada con licor",12000),
"soda-michelada-sin-licor":("Soda michelada sin licor",7000)
}
DB_LOCK=threading.RLock()
RATE_LOCK=threading.Lock()
RATE={}
STATUSES=("pending","confirmed","preparing","out_for_delivery","completed","cancelled")
def db_path():
 value=os.environ.get("DZ_ORDER_DB_PATH","").strip()
 if not value or not os.path.isabs(value):return None
 return Path(value)
def enabled():
 # Requires an explicit persistent directory path, a separately acknowledged storage
 # setting, and explicit merchant opt-in. Do not receive customer PII otherwise.
 path=db_path()
 return bool(path and os.environ.get("DZ_ORDER_PERSISTENT")=="1" and os.environ.get("DZ_ORDERS_ENABLED")=="1" and path.parent.is_dir())
def availability():
 if enabled():return {"accepting":True,"message":"Pedidos disponibles; sujetos a confirmación."}
 return {"accepting":False,"message":"Próximamente: los pedidos en línea aún no están habilitados. Deli Zone está configurando el almacenamiento seguro para recibir domicilios."}
def conn():
 if not enabled():raise ValueError("Recepción de pedidos no configurada.")
 path=db_path()
 database=sqlite3.connect(str(path),timeout=10)
 database.row_factory=sqlite3.Row
 database.execute("PRAGMA busy_timeout=10000")
 database.execute("""CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 uid TEXT NOT NULL UNIQUE,
 created TEXT NOT NULL,
 customer TEXT NOT NULL,
 phone TEXT NOT NULL,
 address TEXT NOT NULL,
 neighborhood TEXT,
 reference TEXT,
 payment TEXT,
 instructions TEXT,
 items_json TEXT NOT NULL,
 subtotal INTEGER NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending'
 )""")
 database.commit()
 return database
def validtext(value,maxlen,required=False):
 if not isinstance(value,str):raise ValueError("Revisa los datos del pedido.")
 result=" ".join(value.strip().split())
 if len(result)>maxlen or (required and len(result)<2):raise ValueError("Completa correctamente los datos de contacto y entrega.")
 return result
def limit(ip):
 now=time.time()
 with RATE_LOCK:
  recent=[t for t in RATE.get(ip,[]) if now-t<3600]
  if len(recent)>=6:raise ValueError("Has alcanzado el límite de pedidos por hora. Contacta a Deli Zone.")
  recent.append(now)
  RATE[ip]=recent
  if len(RATE)>1500:
   for k in list(RATE)[:200]:
    if not any(now-t<3600 for t in RATE[k]):RATE.pop(k,None)
def submit(payload,ip):
 if not enabled():raise RuntimeError("La recepción de pedidos todavía no está habilitada.")
 if not isinstance(payload,dict) or payload.get("website"):raise ValueError("Pedido inválido.")
 customer=validtext(payload.get("customer"),90,True)
 phone=validtext(payload.get("phone"),20,True)
 if not re.fullmatch(r"\+?[0-9 ()-]{7,20}",phone):raise ValueError("Ingresa un celular válido.")
 address=validtext(payload.get("address"),220,True)
 neighborhood=validtext(payload.get("neighborhood",""),90)
 reference=validtext(payload.get("reference",""),220)
 instructions=validtext(payload.get("instructions",""),500)
 payment=payload.get("payment")
 if payment not in ("Efectivo","Transferencia"):raise ValueError("Forma de pago inválida.")
 raw=payload.get("items")
 if not isinstance(raw,list) or not 1<=len(raw)<=40:raise ValueError("Selecciona los productos.")
 items=[];subtotal=0;units=0
 for i in raw:
  if not isinstance(i,dict) or i.get("id") not in CATALOG:raise ValueError("Producto no disponible.")
  q=i.get("qty")
  if not isinstance(q,int) or not 1<=q<=30:raise ValueError("Cantidad inválida.")
  units+=q
  if units>70:raise ValueError("Demasiados productos en un pedido.")
  name,price=CATALOG[i["id"]]
  notes=validtext(i.get("notes",""),300)
  subtotal+=price*q
  items.append({"id":i["id"],"name":name,"qty":q,"price":price,"notes":notes})
 if not 0<subtotal<10000000:raise ValueError("Subtotal fuera de rango.")
 limit(ip)
 with DB_LOCK:
  db=conn()
  try:
   created=datetime.now(timezone.utc).isoformat()
   uid=secrets.token_hex(12)
   cur=db.execute("INSERT INTO orders(uid,created,customer,phone,address,neighborhood,reference,payment,instructions,items_json,subtotal,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'pending')",
    (uid,created,customer,phone,address,neighborhood,reference,payment,instructions,json.dumps(items,ensure_ascii=False),subtotal))
   db.commit()
   return {"number":cur.lastrowid,"subtotal":subtotal}
  finally:db.close()
def get_orders():
 if not enabled():return []
 with DB_LOCK:
  db=conn()
  try:
   rows=db.execute("SELECT * FROM orders ORDER BY id DESC LIMIT 250").fetchall()
   return [{**dict(row),"items":json.loads(row["items_json"])} for row in rows]
  finally:db.close()
def update_order(number,status):
 if not enabled():raise RuntimeError("El almacenamiento de pedidos no está configurado.")
 if not isinstance(number,int) or number<1 or status not in STATUSES:raise ValueError("Estado inválido.")
 with DB_LOCK:
  db=conn()
  try:
   cur=db.execute("UPDATE orders SET status=? WHERE id=?",(status,number))
   db.commit()
   if cur.rowcount!=1:raise ValueError("Pedido no encontrado.")
   return {"ok":True}
  finally:db.close()
