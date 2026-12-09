from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs
from http.cookies import SimpleCookie
import hashlib, hmac, secrets, time, os
import pedidos_backend
ROOT=Path(__file__).resolve().parent
SALT=bytes.fromhex("8898c050a45d6c0efde3b1c642ce8693")
DIGEST="23544188cd8ea5e2c94e36c2a44bc902d5c7d64d40b52ccf0896b5c28ddaa264"
SESSIONS={}
LOGIN="""<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#0c1017"><meta name="robots" content="noindex,nofollow"><link rel="icon" href="/logo.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><title>Deli Zone | Iniciar sesión</title><style>
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;600;700;800&family=DM+Sans:wght@400;500;600;700;800&display=swap');
:root{color-scheme:dark}*{box-sizing:border-box}html{min-height:100%}body{margin:0;min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:28px 18px;background:#0c1017;color:#f8f7f4;font-family:'DM Sans',sans-serif;overflow-x:hidden;isolation:isolate}
.backdrop{position:fixed;inset:0;overflow:hidden;z-index:-1;pointer-events:none;background:radial-gradient(circle at 75% 15%,#e8752023,transparent 34%),radial-gradient(circle at 15% 85%,#e7781614,transparent 40%)}
.backdrop:before,.backdrop:after{content:"";position:absolute;width:340px;height:340px;border-radius:50%;border:1px solid #d27d2636;box-shadow:0 0 100px #eb7e161a}
.backdrop:before{left:-155px;top:10%;animation:orbit 24s linear infinite}.backdrop:after{right:-140px;bottom:-140px;animation:orbit 30s linear infinite reverse}
.layout{width:min(100%,880px);display:grid;grid-template-columns:.88fr 1fr;background:#171c25;border:1px solid #3a3f48;border-radius:27px;overflow:hidden;box-shadow:0 30px 110px #0009,0 0 65px #f5821010;animation:enter .7s cubic-bezier(.2,1,.2,1) both}
.visual{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:13px;background:radial-gradient(circle at 50% 38%,#703817,#29201c 50%,#17191e 100%);padding:47px 30px;border-right:1px solid #684428;overflow:hidden}
.visual:before{content:"";width:245px;height:245px;position:absolute;border:1px solid #f7a33b66;border-radius:50%;transform:rotate(24deg) scaleX(1.16);animation:orbit 28s linear infinite}
.visual:after{content:"";position:absolute;width:270px;height:270px;border-radius:50%;border:1px dashed #e9ac5440;animation:orbit 35s linear infinite reverse}
.logo{width:clamp(145px,20vw,193px);height:clamp(145px,20vw,193px);object-fit:cover;border-radius:50%;z-index:1;box-shadow:0 0 52px #fa811b5c;animation:float 4.5s ease-in-out infinite}
.visual .name{font:800 clamp(24px,3vw,35px) 'Bricolage Grotesque',sans-serif;letter-spacing:-1px;position:relative;z-index:1;margin-top:8px}.name span{color:#ffbc4a}
.visual p{position:relative;z-index:1;color:#dbc4a9;font-size:12px;max-width:240px;line-height:1.8;margin:0}.since{font-size:10px;letter-spacing:2px;color:#ffbd5e;position:relative;z-index:1;font-weight:800}
.content{padding:50px 43px;display:flex;flex-direction:column;justify-content:center;min-width:0}
.pretitle{font-weight:800;letter-spacing:1.7px;font-size:10px;color:#ffbd65;display:flex;align-items:center;gap:8px}.pretitle:before{content:"";height:6px;width:6px;background:#7adbab;box-shadow:0 0 0 4px #7adbab20;border-radius:50%}
h1{font:800 clamp(29px,3.8vw,39px) 'Bricolage Grotesque',sans-serif;letter-spacing:-1.2px;line-height:1.12;margin:15px 0 12px}
.subtitle{font-size:12px;color:#a9b3c0;line-height:1.75;margin:0 0 26px}
form{display:flex;flex-direction:column;gap:17px}label{display:block;font-size:12px;font-weight:800;color:#d4dce6;margin-bottom:9px}input{width:100%;min-height:50px;background:#111720;color:#fff;border:1px solid #444f5b;border-radius:12px;font:500 15px 'DM Sans',sans-serif;padding:12px 15px;outline:none;transition:border-color .22s,box-shadow .22s}input:focus{border-color:#efb454;box-shadow:0 0 0 4px #ffb63c19}input::placeholder{color:#768494}
.password-wrap{display:flex;align-items:center;position:relative}.password-wrap input{padding-right:66px}.reveal{position:absolute;right:8px;border:0;background:#2e3440;color:#d1d7df;border-radius:8px;padding:9px 11px;min-height:36px;font:700 10px 'DM Sans',sans-serif;cursor:pointer;transition:background .2s}.reveal:hover{background:#444d5a}
.login-button{width:100%;margin-top:6px;min-height:51px;border:0;border-radius:11px;color:#27190b;background:linear-gradient(110deg,#ffcf63,#ffaa2b);font:800 13px 'DM Sans',sans-serif;cursor:pointer;transition:transform .2s,box-shadow .2s;box-shadow:0 6px 28px #f4a52928;position:relative;overflow:hidden}.login-button:after{content:"";position:absolute;top:0;bottom:0;width:70px;left:-120px;transform:skew(-18deg);background:linear-gradient(90deg,transparent,#fff7,transparent)}.login-button:hover{transform:translateY(-2px);box-shadow:0 12px 30px #f8a72a48}.login-button:hover:after{animation:sheen .75s ease-out}.login-button:active{transform:scale(.98)}
.error{background:#45282d;color:#ffd2cd;border:1px solid #924c4d;border-radius:10px;padding:12px;font-size:12px;line-height:1.5;margin:16px 0 0}.error:empty{display:none}
.footer{margin-top:27px;border-top:1px solid #333d49;padding-top:18px;display:flex;gap:7px;align-items:center;color:#82909f;font-size:11px}.footer svg{flex-shrink:0}
@keyframes enter{from{opacity:0;transform:translateY(23px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}@keyframes orbit{to{transform:rotate(360deg) scaleX(1.16)}}@keyframes sheen{to{left:120%}}
@media(max-width:700px){body{padding:16px}.layout{max-width:450px;grid-template-columns:1fr;border-radius:22px}.visual{padding:27px 18px 23px;min-height:190px;border-right:0;border-bottom:1px solid #573e2f;gap:7px}.visual:before,.visual:after{width:150px;height:150px}.logo{width:103px;height:103px}.visual .name{font-size:23px;margin:0}.visual p{display:none}.since{font-size:8px}.content{padding:30px 24px 26px}h1{font-size:29px;margin:12px 0}.subtitle{margin-bottom:19px}.footer{margin-top:20px}}
@media(max-width:380px){.content{padding:25px 17px}.visual{padding:22px 10px}.visual .name{font-size:21px}h1{font-size:26px}}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important}}
</style></head><body><div class="backdrop" aria-hidden="true"></div><main class="layout"><section class="visual" aria-label="Deli Zone Fast Food"><img class="logo" src="/logo.png" alt="Logo oficial de Deli Zone Fast Food"><div class="name">DELI <span>ZONE</span></div><span class="since">FAST FOOD · SINCE 2025</span><p>El mejor contenido empieza con el sabor que nos identifica.</p></section><section class="content"><span class="pretitle">DELI ZONE · SOCIAL STUDIO</span><h1>Bienvenido de nuevo.</h1><p class="subtitle">Ingresa al espacio privado de Deli Zone para preparar tus publicaciones y gestionar tus redes.</p><form method="post" action="/login"><div><label for="u">Usuario</label><input id="u" name="user" autocomplete="username" placeholder="Tu usuario de administración" required></div><div><label for="p">Contraseña</label><div class="password-wrap"><input id="p" name="password" type="password" autocomplete="current-password" placeholder="Ingresa tu contraseña" required><button type="button" class="reveal" id="reveal" aria-label="Mostrar contraseña" aria-pressed="false">Mostrar</button></div></div><button class="login-button" type="submit">Entrar a mi panel &nbsp; ↗</button></form><p class="error" role="alert">MESSAGE</p><div class="footer"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> Acceso exclusivo para administración.</div></section></main><script>const b=document.getElementById('reveal'),p=document.getElementById('p');b.addEventListener('click',()=>{const show=p.type==='password';p.type=show?'text':'password';b.textContent=show?'Ocultar':'Mostrar';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'Ocultar contraseña':'Mostrar contraseña')});</script></body></html>"""

import json, threading, urllib.request, urllib.parse, urllib.error
from datetime import datetime

# The service uses in-memory secrets by design: never write app secrets or access
# tokens to GitHub, static files, or an unencrypted disk. Render restarts clear them.
SOCIAL_CONFIG={"meta":{},"tiktok":{},"whatsapp":{}}
SOCIAL_ACCOUNTS={"meta":[],"tiktok":[],"whatsapp":[]}
OAUTH_STATES={}
ANALYTICS_CACHE={"expires":0,"payload":None}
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
 def log_message(self,fmt,*args):
  # Never log OAuth codes, states, tokens or query values in request URLs.
  safe=[]
  for arg in args:
   if isinstance(arg,str) and (" /api/connections/" in arg or "access_token=" in arg or "code=" in arg):
    arg=arg.split("?",1)[0]+" [query hidden]"
   safe.append(arg)
  super().log_message(fmt,*safe)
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
  if path in ("/logo.png","/apple-touch-icon.png","/studio.css","/studio.js","/editor-pro.css","/editor-pro.js","/ai-titles.js","/analytics.js","/analytics.css","/finanzas.js","/finanzas-mensual.js","/finanzas.css","/router.js","/operaciones.js","/operaciones.css","/menu-pedidos.js","/pedidos.css","/pedidos-admin.js","/pedidos-vivo.css","/menu-fotos-admin.js","/calma.css","/calma.js","/movil-vivo.css","/movil-vivo.js"):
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
  if path=="/api/menu-photos":
   return self.send_json({"photos":pedidos_backend.photo_ids()})
  if path.startswith("/menu-photo/"):
   try:
    photo,mime=pedidos_backend.get_product_photo(path.rsplit("/",1)[-1])
    return self.send(photo,content_type=mime)
   except Exception:return self.send("No disponible",404)
  if path=="/api/order-availability":
   return self.send_json(pedidos_backend.availability())
  if path.startswith("/api/orders/receipt/"):
   if not self.authenticated():return self.reject()
   try:
    photo,mime=pedidos_backend.receipt_for(int(path.rsplit("/",1)[-1]))
    return self.send(photo,content_type=mime)
   except Exception:return self.send("No disponible",404)
  if path=="/api/orders":
   if not self.authenticated():return self.reject()
   try:return self.send_json({"orders":pedidos_backend.get_orders(),"storageReady":pedidos_backend.enabled()})
   except Exception:return self.send_json({"error":"No fue posible consultar los pedidos."},503)
  if path=="/admin":
   if self.authenticated():return self.redirect("/admin/dashboard")
   return self.send(LOGIN.replace("MESSAGE",""))
  if path=="/admin/dashboard":
   if not self.authenticated():return self.redirect("/admin")
   return self.send((ROOT/"index.html").read_text(encoding="utf-8"))
  if path=="/logout":
   SESSIONS.pop(self.token(),None)
   return self.redirect("/",cookie="dz=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0")
  if path=="/api/social/analytics":
   if not self.authenticated():return self.reject()
   now=time.time()
   with SOCIAL_LOCK:
    if ANALYTICS_CACHE["expires"]>now and ANALYTICS_CACHE["payload"] is not None:
     return self.send_json(ANALYTICS_CACHE["payload"])
    accounts={k:[a.copy() for a in SOCIAL_ACCOUNTS[k]] for k in PROVIDERS}
   platforms={k:{"connected":False,"accountName":None,"followers":None,"posts":[],"reason":"not_connected","updatedAt":None} for k in ("facebook","instagram","tiktok","whatsapp")}
   fb=[a for a in accounts["meta"] if a.get("platform")=="facebook"]
   if fb:
    page=fb[0];data=platforms["facebook"]
    data["connected"]=True;data["accountName"]=page.get("name");data["reason"]="permission_required"
    page_id=str(page.get("id","")).removeprefix("page:");token=page.get("token")
    if page_id.isdigit() and token:
     try:
      url="https://graph.facebook.com/"+META_VERSION+"/"+page_id+"?"+urllib.parse.urlencode({"fields":"id,name,followers_count,fan_count","access_token":token})
      result=request_json(url)
      count=result.get("followers_count")
      if isinstance(count,int) and count>=0:data["followers"]=count
      data["accountName"]=result.get("name") or data["accountName"]
      data["updatedAt"]=int(now)
      data["reason"]=None if data["followers"] is not None else "metric_unavailable"
     except Exception:pass
     try:
      url="https://graph.facebook.com/"+META_VERSION+"/"+page_id+"/posts?"+urllib.parse.urlencode({"fields":"id,message,created_time,permalink_url","limit":8,"access_token":token})
      result=request_json(url)
      for p in result.get("data",[])[:8]:
       u=p.get("permalink_url")
       if isinstance(u,str) and u.startswith(("https://www.facebook.com/","https://facebook.com/")):
        data["posts"].append({"message":str(p.get("message") or "Publicación sin texto")[:320],"createdAt":p.get("created_time"),"url":u})
     except Exception:pass
   for account in accounts["meta"]:
    if account.get("platform")=="instagram":platforms["instagram"].update({"connected":True,"accountName":account.get("name"),"reason":"additional_permissions_required"})
   if accounts["tiktok"]:platforms["tiktok"].update({"connected":True,"accountName":accounts["tiktok"][0].get("name"),"reason":"additional_permissions_required"})
   if accounts["whatsapp"]:platforms["whatsapp"].update({"connected":True,"accountName":accounts["whatsapp"][0].get("name"),"reason":"no_followers_metric"})
   payload={"platforms":platforms,"asOf":int(now),"historicalCollection":"browser_only"}
   with SOCIAL_LOCK:
    ANALYTICS_CACHE["payload"]=payload
    ANALYTICS_CACHE["expires"]=time.time()+600
   return self.send_json(payload)
  if path=="/api/connections/status":
   if not self.authenticated():return self.reject()
   with SOCIAL_LOCK:
    result={"configured":{key:bool(SOCIAL_CONFIG[key]) for key in PROVIDERS},
     "accounts":{key:[{"id":a["id"],"name":a["name"],"expiresAt":a.get("expiresAt"),"platform":a.get("platform",key),"avatar":a.get("avatar"),"profileUrl":a.get("profileUrl"),"username":a.get("username")} for a in SOCIAL_ACCOUNTS[key]] for key in PROVIDERS},
     "callbackUris":{key:oauth_callback(key,public_origin(self)) for key in ("meta","tiktok")},
     "temporaryStorage":True}
   return self.send_json(result)
  if path=="/api/connections/start":
   if not self.authenticated():return self.reject()
   provider=urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query).get("provider",[""])[0]
   if provider not in ("meta","tiktok"):return self.send("Proveedor inválido",400)
   with SOCIAL_LOCK:cfg=SOCIAL_CONFIG[provider].copy()
   if not cfg:return self.redirect("/admin/dashboard?connection=missing#connections")
   state=secrets.token_urlsafe(32)
   with SOCIAL_LOCK:
    for k,v in list(OAUTH_STATES.items()):
     if v["expires"]<time.time():OAUTH_STATES.pop(k,None)
    OAUTH_STATES[state]={"provider":provider,"session":self.token(),"expires":time.time()+600}
   uri=oauth_callback(provider,public_origin(self))
   if provider=="meta":
    q={"client_id":cfg["client_id"],"redirect_uri":uri,"state":state,
     "response_type":"code","scope":"pages_show_list,pages_read_engagement"}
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
    return self.redirect("/admin/dashboard?connection=invalid#connections")
   if q.get("error") or not q.get("code"):return self.redirect("/admin/dashboard?connection=cancelled#connections")
   with SOCIAL_LOCK:cfg=SOCIAL_CONFIG[provider].copy()
   if not cfg:return self.redirect("/admin/dashboard?connection=missing#connections")
   stage="token"
   try:
    uri=oauth_callback(provider,public_origin(self))
    code=q["code"][0]
    if provider=="meta":
     token_result=request_json("https://graph.facebook.com/"+META_VERSION+"/oauth/access_token?"+urllib.parse.urlencode({
      "client_id":cfg["client_id"],"client_secret":cfg["client_secret"],"redirect_uri":uri,"code":code}))
     user_token=token_result.get("access_token")
     if not user_token:raise ValueError("Meta no devolvió un token")
     stage="pages"
     pages=request_json("https://graph.facebook.com/"+META_VERSION+"/me/accounts?"+urllib.parse.urlencode({
      "fields":"id,name,access_token",
      "limit":"100","access_token":user_token}))
     accounts=[]
     for page in pages.get("data",[]):
      accounts.append({"id":"page:"+str(page["id"]),"name":page.get("name","Página de Facebook"),
       "token":page.get("access_token",user_token),"expiresAt":None,"platform":"facebook",
       "avatar":"https://graph.facebook.com/"+str(page["id"])+"/picture?type=normal",
       "profileUrl":"https://www.facebook.com/"+str(page["id"])})
     if not accounts:raise ValueError("NO_PAGES")
    else:
     result=request_json("https://open.tiktokapis.com/v2/oauth/token/",method="POST",form=True,payload={
      "client_key":cfg["client_id"],"client_secret":cfg["client_secret"],"code":code,
      "grant_type":"authorization_code","redirect_uri":uri})
     access=result.get("access_token")
     if not access:raise ValueError("TikTok no devolvió un token")
     user=request_json("https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,avatar_url",
      headers={"Authorization":"Bearer "+access})
     info=user.get("data",{}).get("user",{})
     accounts=[{"id":str(info.get("open_id") or result.get("open_id") or "tiktok"),
      "name":info.get("display_name") or "Cuenta TikTok","token":access,"platform":"tiktok",
      "avatar":info.get("avatar_url"),
      "expiresAt":int(time.time()+int(result.get("expires_in",0)))}]
    with SOCIAL_LOCK:
     SOCIAL_ACCOUNTS[provider]=accounts
     ANALYTICS_CACHE["expires"]=0
    return self.redirect("/admin/dashboard?connection=ok#connections")
   except Exception as exc:
    # Only a fixed diagnostic code goes to the browser; never disclose tokens,
    # OAuth codes, private secrets or raw provider responses.
    description=str(exc).lower()
    if "no_pages" in description:reason="pages"
    elif provider=="meta" and stage=="token":
     if any(t in description for t in ("secret","client","invalid oauth","app secret","invalid_client")):reason="credentials"
     elif "redirect" in description:reason="redirect"
     elif "expired" in description or "code" in description:reason="code"
     else:reason="token"
    elif provider=="meta" and stage=="pages":
     if any(t in description for t in ("permission","access","scope")):reason="permissions"
     else:reason="pages_api"
    else:reason="provider"
    return self.redirect("/admin/dashboard?connection="+reason+"#connections")
  if path!="/":return self.send("No encontrado",404)
  return self.send((ROOT/"public.html").read_text(encoding="utf-8"))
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
    return self.redirect("/admin/dashboard",cookie="dz="+token+"; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800")
   with LOGIN_LOCK:LOGIN_ATTEMPTS.setdefault(ip,[]).append(time.time())
   time.sleep(1)
   return self.send(LOGIN.replace("MESSAGE","Usuario o contraseña incorrectos."),401)
  if path=="/api/menu-photos/upload":
   if not self.authenticated():return self.reject()
   if not self.api_request():return self.send_json({"error":"Solicitud inválida."},403)
   try:
    data=self.read_json(2000000)
    return self.send_json(pedidos_backend.store_product_photo(data.get("product"),data.get("photo")))
   except ValueError as e:return self.send_json({"error":str(e)},400)
   except RuntimeError:return self.send_json({"error":"Falta almacenamiento permanente para guardar fotos."},503)
   except Exception:return self.send_json({"error":"No se pudo guardar la foto."},503)
  if path=="/api/orders":
   if not self.api_request():return self.send_json({"error":"Solicitud inválida."},403)
   try:return self.send_json(pedidos_backend.submit(self.read_json(3000000),self.client_address[0]),201)
   except ValueError as e:return self.send_json({"error":str(e)},400)
   except Exception:return self.send_json({"error":"No se pudo recibir el pedido."},503)
  if path=="/api/orders/status":
   if not self.authenticated():return self.reject()
   if not self.api_request():return self.send_json({"error":"Solicitud inválida."},403)
   try:
    body=self.read_json()
    return self.send_json(pedidos_backend.update_order(body.get("number"),body.get("status")))
   except ValueError as e:return self.send_json({"error":str(e)},400)
   except Exception:return self.send_json({"error":"No se pudo actualizar."},503)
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
      "token":client_secret,"expiresAt":None,"platform":"whatsapp"}]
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
    ANALYTICS_CACHE["expires"]=0
   return self.send_json({"ok":True})
  return self.send("No encontrado",404)

if __name__=="__main__":
 if os.environ.get("RENDER") and not os.environ.get("DZ_PASSWORD"):
  raise SystemExit("Configura DZ_PASSWORD antes de desplegar")
 port=int(os.environ.get("PORT","8765"))
 host="0.0.0.0" if os.environ.get("PORT") else "127.0.0.1"
 print("Servidor Deli Zone iniciado en %s:%s"%(host,port))
 ThreadingHTTPServer((host,port),Handler).serve_forever()
