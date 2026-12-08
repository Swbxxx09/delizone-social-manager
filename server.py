from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs
from http.cookies import SimpleCookie
import hashlib, hmac, secrets, time, os
ROOT=Path(__file__).resolve().parent
SALT=bytes.fromhex("8898c050a45d6c0efde3b1c642ce8693")
DIGEST="23544188cd8ea5e2c94e36c2a44bc902d5c7d64d40b52ccf0896b5c28ddaa264"
SESSIONS={}
LOGIN="""<!doctype html><html lang=es><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><link rel="icon" href="/logo.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><title>Deli Zone | Acceso privado</title><style>*{box-sizing:border-box}body{margin:0;background:#11151d;color:white;font:16px system-ui;min-height:100vh;display:grid;place-items:center;padding:20px}main{width:min(100%,420px);background:#1e2530;border:1px solid #394252;border-radius:22px;padding:36px}h1{color:#ffc343;margin:0;font-size:36px}small,p{color:#b5bfce}label{display:block;margin:18px 0 6px}input,button{width:100%;padding:14px;border-radius:9px;font:inherit}input{background:#11151d;color:white;border:1px solid #495569}button{background:#ffc343;color:#171717;border:0;font-weight:bold;margin-top:24px;cursor:pointer}body{background:radial-gradient(ellipse at 15% 20%,#6a3020,#171717 60%)}main{background:#fff;color:#17253d;box-shadow:0 24px 90px #0005;border:0}h1{color:#17253d}small,p{color:#65748a}input{background:#f5f7fb;color:#17253d;border:1px solid #d5dce7}button{background:#ffc343}  .login-logo{display:block;width:145px;height:145px;margin:0 auto 18px;filter:drop-shadow(0 8px 18px #ff81002b)}main{text-align:center}form{text-align:left}button{background:linear-gradient(110deg,#ffc343,#ff921b)}@keyframes enter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}@keyframes logo{from{opacity:0;transform:scale(.85)}to{opacity:1;transform:scale(1)}}@media(prefers-reduced-motion:no-preference){main{animation:enter .5s ease both}.login-logo{animation:logo .7s ease both}button{transition:transform .2s}button:active{transform:scale(.98)}} </style><main><img class="login-logo" src="/logo.png" alt="Deli Zone Fast Food"><h1>DELI ZONE</h1><small>SOCIAL MANAGER 6.0 · FAST FOOD</small><h2>Acceso privado</h2><p>Bienvenido a tu centro de publicaciones.</p><form method=post action=/login><label for=u>Usuario</label><input id=u name=user autocomplete=username required><label for=p>Contraseña</label><input id=p name=password type=password autocomplete=current-password required><button>Iniciar sesión</button></form><p>MESSAGE</p></main></html>"""
class Handler(BaseHTTPRequestHandler):
 def send(self,body,status=200,cookie=None):
  self.send_response(status); self.send_header('Content-Type','text/html; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.send_header('X-Frame-Options','DENY')
  if cookie:self.send_header('Set-Cookie',cookie+('; Secure' if os.environ.get('RENDER') else ''))
  self.end_headers();self.wfile.write(body.encode())
 def token(self):
  try:return SimpleCookie(self.headers.get('Cookie',''))['dz'].value
  except:return ''
 def redirect(self,cookie=None):
  self.send_response(303);self.send_header('Location','/');self.send_header('Cache-Control','no-store')
  if cookie:self.send_header('Set-Cookie',cookie+('; Secure' if os.environ.get('RENDER') else ''))
  self.end_headers()
 def do_GET(self):
  if self.path in ('/logo.png','/apple-touch-icon.png'):
   data=(ROOT/self.path[1:]).read_bytes();self.send_response(200);self.send_header('Content-Type','image/png');self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','public, max-age=86400');self.end_headers();self.wfile.write(data);return
  if self.path=='/logout':
   SESSIONS.pop(self.token(),None);return self.redirect('dz=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
  if self.path!='/':return self.send('No encontrado',404)
  if SESSIONS.get(self.token(),0)>time.time():return self.send((ROOT/'index.html').read_text())
  self.send(LOGIN.replace('MESSAGE',''))
 def do_POST(self):
  if self.path!='/login':return self.send('No encontrado',404)
  n=int(self.headers.get('Content-Length',0))
  if n>4096:return self.send('Solicitud inválida',400)
  data=parse_qs(self.rfile.read(n).decode());user=data.get('user',[''])[0];pw=data.get('password',[''])[0]
  configured=os.environ.get('DZ_PASSWORD')
  actual=hashlib.pbkdf2_hmac('sha256',pw.encode(),SALT,600000).hex()
  if user=='DELIZONE2027' and (hmac.compare_digest(pw.encode(),configured.encode()) if configured else hmac.compare_digest(actual,DIGEST)):
   token=secrets.token_urlsafe(32);SESSIONS[token]=time.time()+28800;return self.redirect('dz='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800')
  time.sleep(1);self.send(LOGIN.replace('MESSAGE','Usuario o contraseña incorrectos.'),401)
if __name__=='__main__':
 if os.environ.get('RENDER') and not os.environ.get('DZ_PASSWORD'): raise SystemExit('Configura DZ_PASSWORD antes de desplegar')
 port=int(os.environ.get('PORT','8765')); host='0.0.0.0' if os.environ.get('PORT') else '127.0.0.1'
 print(f'Servidor en {host}:{port}');ThreadingHTTPServer((host,port),Handler).serve_forever()
