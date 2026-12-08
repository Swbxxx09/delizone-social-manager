from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs
from http.cookies import SimpleCookie
import hashlib, hmac, secrets, time, os
ROOT=Path(__file__).resolve().parent
SALT=bytes.fromhex("8898c050a45d6c0efde3b1c642ce8693")
DIGEST="23544188cd8ea5e2c94e36c2a44bc902d5c7d64d40b52ccf0896b5c28ddaa264"
SESSIONS={}
LOGIN="""<!doctype html><html lang=es><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><link rel="icon" href="/logo.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><title>Deli Zone | Acceso privado</title><style>*{box-sizing:border-box}body{margin:0;background:#11151d;color:white;font:16px system-ui;min-height:100vh;display:grid;place-items:center;padding:20px}main{width:min(100%,420px);background:#1e2530;border:1px solid #394252;border-radius:22px;padding:36px}h1{color:#ffc343;margin:0;font-size:36px}small,p{color:#b5bfce}label{display:block;margin:18px 0 6px}input,button{width:100%;padding:14px;border-radius:9px;font:inherit}input{background:#11151d;color:white;border:1px solid #495569}button{background:#ffc343;color:#171717;border:0;font-weight:bold;margin-top:24px;cursor:pointer}body{background:radial-gradient(ellipse at 15% 20%,#6a3020,#171717 60%)}main{background:#fff;color:#17253d;box-shadow:0 24px 90px #0005;border:0}h1{color:#17253d}small,p{color:#65748a}input{background:#f5f7fb;color:#17253d;border:1px solid #d5dce7}button{background:#ffc343}  .login-logo{display:block;width:145px;height:145px;margin:0 auto 18px;filter:drop-shadow(0 8px 18px #ff81002b)}main{text-align:center}form{text-align:left}button{background:linear-gradient(110deg,#ffc343,#ff921b)}@keyframes enter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}@keyframes logo{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:scale(1)}}@media(prefers-reduced-motion:no-preference){main{animation:enter .5s ease both}.login-logo{animation:logo .7s ease both}button{transition:transform .2s}button:active{transform:scale(.98)}} </style><style>body{background:radial-gradient(circle at 60% -10%,#7b371d55,transparent 45%),radial-gradient(circle at -10% 100%,#7f421e25,transparent 35%),#0d1015;color:#f8f5ee;font-family:system-ui,-apple-system,sans-serif}main{background:#1b2028;color:#fff;border:1px solid #54402e;box-shadow:0 25px 90px #0009;border-radius:25px;position:relative;overflow:hidden}main:before{content:'';position:absolute;left:18%;right:18%;top:0;height:2px;background:linear-gradient(90deg,transparent,#ffb740,transparent)}h1{color:#fff;font-weight:900}small,p{color:#aeb4bf}main h2{color:#f7f4ee}input{color:#fff;background:#10151d;border:1px solid #414c58}input:focus{outline:2px solid #ffbb4666}label{color:#e6d9c9}button{background:linear-gradient(110deg,#ffd06b,#ffa42c);color:#211b14} .login-logo{width:135px;height:135px;border-radius:50%;object-fit:cover;animation:dzLoginFloat 4.5s ease-in-out infinite;box-shadow:0 0 37px #f787264a}@keyframes dzLoginFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}@media(prefers-reduced-motion:reduce){.login-logo,main{animation:none!important}}</style><main><img class="login-logo" src="/logo.png" alt="Deli Zone Fast Food"><h1>DELI ZONE</h1><small>SOCIAL MANAGER 6.0 · FAST FOOD</small><h2>Acceso privado</h2><p>Bienvenido a tu centro de publicaciones.</p><form method=post action=/login><label for=u>Usuario</label><input id=u name=user autocomplete=username required><label for=p>Contraseña</label><input id=p name=password type=password autocomplete=current-password required><button>Iniciar sesión</button></form><p>MESSAGE</p></main></html>"""

import json, threading, urllib.request, urllib.parse, urllib.error
from datetime import datetime

# The service uses in-memory secrets by design: never write app secrets or access
# tokens to GitHub, static files, or an unencrypted disk. Render restarts clear them.
SOCIAL_CONFIG={"meta":{},"tiktok":{},"whatsapp":{}}
SOCIAL_ACCOUNTS={"meta":[],"tiktok":[],"whatsapp":[]}
OAUTH_STATES={}
SOCIAL_LOCK=threading.RLock()
LOGIN_ATTEMPTS={}
LOGIN_LOCK=threading.Lock()
PROVIDERS=("meta","tiktok","whatsapp")
META_VERSION="v21.0"

def public_origin(handler):
 configured=os.environ.get("DZ_BASE_URL","").rstrip("/")
 if configured and configured.startswith("https://"):return configured
 host=handler.headers.get("X-Forwarded-Host",handler.headers.get("Host","")).split(",")[0].strip()
 if host.endswith(".onrender.com") and "/" not in host:return "https://"+host
 if host.startswith(("localhost:","127.0.0.1:")):return "http://"+host
 return "https://delizone-social-manager-2.onrender.com"

def request_json(url,method="GET",payload=None,headers=None,form=False):
 h={"User-Agent":"DeliZoneManager/7.0","Accept":"application/json"}
 if headers:h.update(headers)
 data=None
 if payload is not None:
  if form:
   data=urllib.parse.urlencode(payload).encode()
   h["Content-Type"]="application/x-www-form-urlencoded"
  else:
   data=json.dumps(payload).encode()
   h["Content-Type"]="application/json"
 req=urllib.request.Request(url,data=data,headers=h,method=method)
 try:
  with urllib.request.urlopen(req,timeout=13) as response:
   return json.loads(response.read(1024*1024).decode())
 except urllib.error.HTTPError as e:
  try:info=json.loads(e.read(4096).decode())
  except Exception:info={}
  detail=info.get("error_description") or info.get("error",{})
  if isinstance(detail,dict):detail=detail.get("message","Solicitud rechazada")
  raise ValueError("El proveedor rechazó la solicitud: "+str(detail)[:160])
 except (OSError,TimeoutError,ValueError) as e:raise ValueError("No se pudo conectar con el proveedor: "+str(e)[:160])

def oauth_callback(provider,origin):
 return origin+"/api/connections/"+provider+"/callback"

class Handler(BaseHTTPRequestHandler):
 def send(self,body,status=200,cookie=None,content_type="text/html; charset=utf-8"):
  data=body if isinstance(body,bytes) else body.encode("utf-8")
  self.send_response(status)
  self.send_header("Content-Type",content_type)
  self.send_header("Content-Length",str(len(data)))
  self.send_header("Cache-Control","no-store")
  self.send_header("X-Content-Type-Options","nosniff")
  self.send_header("X-Frame-Options","DENY")
  self.send_header("Referrer-Policy","same-origin")
  self.send_header("Content-Security-Policy","frame-ancestors 'none'")
  if cookie:self.send_header("Set-Cookie",cookie+("; Secure" if os.environ.get("RENDER") else ""))
  self.end_headers()
  self.wfile.write(data)
 def send_json(self,obj,status=200):
  self.send(json.dumps(obj,ensure_ascii=False,separators=(",",":")),status,content_type="application/json; charset=utf-8")
 def token(self):
  try:return SimpleCookie(self.headers.get("Cookie",""))["dz"].value
  except:return ""
 def authenticated(self):
  return SESSIONS.get(self.token(),0)>time.time()
 def reject(self):
  self.send_json({"error":"Inicia sesión como administrador."},401)
 def api_request(self):
  return self.headers.get("X-DZ-Request")=="1" and self.headers.get("Content-Type","").split(";")[0].strip()=="application/json"
 def read_json(self,maxlen=8192):
  try:
   n=int(self.headers.get("Content-Length","0"))
   if not 0<n<=maxlen:raise ValueError()
   data=json.loads(self.rfile.read(n).decode("utf-8"))
   if not isinstance(data,dict):raise ValueError()
   return data
  except Exception:raise ValueError("Datos de solicitud inválidos")
 def redirect(self,target="/",cookie=None):
  self.send_response(303)
  self.send_header("Location",target)
  self.send_header("Cache-Control","no-store")
  if cookie:self.send_header("Set-Cookie",cookie+("; Secure" if os.environ.get("RENDER") else ""))
  self.end_headers()
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path in ("/logo.png","/apple-touch-icon.png","/studio.css","/studio.js"):
   asset=ROOT/path[1:]
   if not asset.is_file():return self.send("No encontrado",404)
   typ="image/png" if path.endswith(".png") else ("text/css; charset=utf-8" if path.endswith(".css") else "text/javascript; charset=utf-8")
   data=asset.read_bytes()
   self.send_response(200)
   self.send_header("Content-Type",typ)
   self.send_header("Content-Length",str(len(data)))
   self.send_header("Cache-Control","public, max-age=300")
   self.send_header("X-Content-Type-Options","nosniff")
   self.end_headers()
   self.wfile.write(data)
   return
  if path=="/logout":
   SESSIONS.pop(self.token(),None)
   return self.redirect("/",cookie="dz=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0")
  if path=="/api/connections/status":
   if not self.authenticated():return self.reject()
   with SOCIAL_LOCK:
    result={"configured":{key:bool(SOCIAL_CONFIG[key]) for key in PROVIDERS},
     "accounts":{key:[{"id":a["id"],"name":a["name"],"expiresAt":a.get("expiresAt")} for a in SOCIAL_ACCOUNTS[key]] for key in PROVIDERS},
     "callbackUris":{key:oauth_callback(key,public_origin(self)) for key in ("meta","tiktok")},
     "temporaryStorage":True}
   return self.send_json(result)
  if path=="/api/connections/start":
   if not self.authenticated():return self.reject()
   provider=urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get("provider",[""])[0]
   if provider not in ("meta","tiktok"):return self.send("Proveedor inválido",400)
   with SOCIAL_LOCK:cfg=SOCIAL_CONFIG[provider].copy()
   if not cfg:return self.redirect("/?connection=missing#connections")
   state=secrets.token_urlsafe(32)
   with SOCIAL_LOCK:
    for k,v in list(OAUTH_STATES.items()):
     if v["expires"]<time.time():OAUTH_STATES.pop(k,None)
    OAUTH_STATES[state]={"provider":provider,"session":self.token(),"expires":time.time()+600}
   uri=oauth_callback(provider,public_origin(self))
   if provider=="meta":
    q={"client_id":cfg["client_id"],"redirect_uri":uri,"state":state,
     "response_type":"code","scope":"pages_show_list,pages_read_engagement,instagram_basic"}
    dest="https://www.facebook.com/"+META_VERSION+"/dialog/oauth?"+urllib.parse.urlencode(q)
   else:
    q={"client_key":cfg["client_id"],"redirect_uri":uri,"state":state,
     "response_type":"code","scope":"user.info.basic"}
    dest="https://www.tiktok.com/v2/auth/authorize/?"+urllib.parse.urlencode(q)
   return self.redirect(dest)
  if path.startswith("/api/connections/") and path.endswith("/callback"):
   provider=path.split("/")[3]
   if provider not in ("meta","tiktok"):return self.send("Proveedor inválido",400)
   q=urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
   state=q.get("state",[""])[0]
   with SOCIAL_LOCK:record=OAUTH_STATES.pop(state,None)
   if not record or record["provider"]!=provider or record["expires"]<time.time() or SESSIONS.get(record["session"],0)<time.time():
    return self.redirect("/?connection=invalid#connections")
   if q.get("error") or not q.get("code"):return self.redirect("/?connection=cancelled#connections")
   with SOCIAL_LOCK:cfg=SOCIAL_CONFIG[provider].copy()
   if not cfg:return self.redirect("/?connection=missing#connections")
   try:
    uri=oauth_callback(provider,public_origin(self))
    code=q["code"][0]
    if provider=="meta":
     token_result=request_json("https://graph.facebook.com/"+META_VERSION+"/oauth/access_token?"+urllib.parse.urlencode({
      "client_id":cfg["client_id"],"client_secret":cfg["client_secret"],"redirect_uri":uri,"code":code}))
     user_token=token_result.get("access_token")
     if not user_token:raise ValueError("Meta no devolvió un token")
     pages=request_json("https://graph.facebook.com/"+META_VERSION+"/me/accounts?"+urllib.parse.urlencode({
      "fields":"id,name,access_token,instagram_business_account{id,username}",
      "limit":"100","access_token":user_token}))
     accounts=[]
     for page in pages.get("data",[]):
      accounts.append({"id":"page:"+str(page["id"]),"name":page.get("name","Página de Facebook"),
       "token":page.get("access_token",user_token),"expiresAt":None})
      ig=page.get("instagram_business_account")
      if ig:
       accounts.append({"id":"instagram:"+str(ig["id"]),"name":"Instagram @"+ig.get("username",str(ig["id"])),
        "token":page.get("access_token",user_token),"expiresAt":None})
     if not accounts:raise ValueError("No aparecen Fan Pages administradas. Revisa los permisos en Meta.")
    else:
     result=request_json("https://open.tiktokapis.com/v2/oauth/token/",method="POST",form=True,payload={
      "client_key":cfg["client_id"],"client_secret":cfg["client_secret"],"code":code,
      "grant_type":"authorization_code","redirect_uri":uri})
     access=result.get("access_token")
     if not access:raise ValueError("TikTok no devolvió un token")
     user=request_json("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name",
      headers={"Authorization":"Bearer "+access})
     info=user.get("data",{}).get("user",{})
     accounts=[{"id":str(info.get("open_id") or result.get("open_id") or "tiktok"),
      "name":info.get("display_name") or "Cuenta TikTok","token":access,
      "expiresAt":int(time.time()+int(result.get("expires_in",0)))}]
    with SOCIAL_LOCK:SOCIAL_ACCOUNTS[provider]=accounts
    return self.redirect("/?connection=ok#connections")
   except Exception:
    # Do not display provider errors in the URL: they may include sensitive details.
    return self.redirect("/?connection=error#connections")
  if path!="/":return self.send("No encontrado",404)
  if self.authenticated():return self.send((ROOT/"index.html").read_text(encoding="utf-8"))
  self.send(LOGIN.replace("MESSAGE",""))
 def do_POST(self):
  path=urllib.parse.urlsplit(self.path).path
  if path=="/login":
   try:
    n=int(self.headers.get("Content-Length",0))
    if not 0<n<=4096:return self.send("Solicitud inválida",400)
    data=parse_qs(self.rfile.read(n).decode())
   except Exception:return self.send("Solicitud inválida",400)
   user=data.get("user",[""])[0];pw=data.get("password",[""])[0]
   ip=self.client_address[0]
   with LOGIN_LOCK:
    failures=[x for x in LOGIN_ATTEMPTS.get(ip,[]) if x>time.time()-900]
    LOGIN_ATTEMPTS[ip]=failures
    if len(failures)>=7:
     return self.send(LOGIN.replace("MESSAGE","Demasiados intentos. Inténtalo de nuevo en 15 minutos."),429)
   configured=os.environ.get("DZ_PASSWORD")
   actual=hashlib.pbkdf2_hmac("sha256",pw.encode(),SALT,600000).hex()
   if user=="DELIZONE2027" and (hmac.compare_digest(pw.encode(),configured.encode()) if configured else hmac.compare_digest(actual,DIGEST)):
    token=secrets.token_urlsafe(32);SESSIONS[token]=time.time()+28800
    return self.redirect("/",cookie="dz="+token+"; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800")
   with LOGIN_LOCK:LOGIN_ATTEMPTS.setdefault(ip,[]).append(time.time())
   time.sleep(1)
   return self.send(LOGIN.replace("MESSAGE","Usuario o contraseña incorrectos."),401)
  if not path.startswith("/api/connections/"):return self.send("No encontrado",404)
  if not self.authenticated():return self.reject()
  if not self.api_request():return self.send_json({"error":"Solicitud no autorizada."},403)
  try:body=self.read_json()
  except ValueError as e:return self.send_json({"error":str(e)},400)
  provider=body.get("provider","")
  if provider not in PROVIDERS:return self.send_json({"error":"Proveedor no válido."},400)
  if path=="/api/connections/config":
   client_id=str(body.get("clientId","")).strip()
   client_secret=str(body.get("clientSecret","")).strip()
   if not client_id or not client_secret or len(client_id)>150 or len(client_secret)>800:
    return self.send_json({"error":"Completa las dos claves oficiales para conectar el proveedor."},400)
   if provider=="whatsapp":
    if not client_id.isdigit():return self.send_json({"error":"El Phone Number ID debe ser numérico."},400)
    try:
     result=request_json("https://graph.facebook.com/"+META_VERSION+"/"+urllib.parse.quote(client_id)+"?fields=id,display_phone_number,verified_name",
      headers={"Authorization":"Bearer "+client_secret})
     accounts=[{"id":result.get("id",client_id),"name":result.get("verified_name") or result.get("display_phone_number") or "WhatsApp Business",
      "token":client_secret,"expiresAt":None}]
    except Exception:return self.send_json({"error":"WhatsApp no pudo verificar los datos. Revisa el Phone Number ID, token y permisos."},422)
    with SOCIAL_LOCK:
     SOCIAL_CONFIG["whatsapp"]={"client_id":client_id,"client_secret":client_secret}
     SOCIAL_ACCOUNTS["whatsapp"]=accounts
   else:
    with SOCIAL_LOCK:
     SOCIAL_CONFIG[provider]={"client_id":client_id,"client_secret":client_secret}
     SOCIAL_ACCOUNTS[provider]=[]
   return self.send_json({"ok":True,"temporaryStorage":True})
  if path=="/api/connections/disconnect":
   with SOCIAL_LOCK:
    SOCIAL_ACCOUNTS[provider]=[]
    SOCIAL_CONFIG[provider]={}
   return self.send_json({"ok":True})
  return self.send("No encontrado",404)

if __name__=="__main__":
 if os.environ.get("RENDER") and not os.environ.get("DZ_PASSWORD"):
  raise SystemExit("Configura DZ_PASSWORD antes de desplegar")
 port=int(os.environ.get("PORT","8765"))
 host="0.0.0.0" if os.environ.get("PORT") else "127.0.0.1"
 print("Servidor Deli Zone iniciado en %s:%s"%(host,port))
 ThreadingHTTPServer((host,port),Handler).serve_forever()
