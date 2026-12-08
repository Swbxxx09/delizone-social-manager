(()=>{
'use strict';
const root=document.getElementById('dzConnectionsRoot');
if(!root)return;
const providerDetails={
 meta:{title:'Facebook · Fan Page',subtitle:'Conecta tu página de Facebook. Instagram requiere una autorización distinta.',icon:'f',idTitle:'Meta App ID',secretTitle:'Meta App Secret',hint:'Primero autoriza tu Fan Page con los permisos de páginas. La conexión de Instagram se configurará por separado con sus permisos oficiales.',start:true},
 tiktok:{title:'TikTok',subtitle:'Autoriza la cuenta de videos de Deli Zone mediante TikTok Login Kit.',icon:'♪',idTitle:'TikTok Client Key',secretTitle:'TikTok Client Secret',hint:'Debes configurar Login Kit y registrar exactamente la URL de retorno.',start:true},
 whatsapp:{title:'WhatsApp Business',subtitle:'Verifica el número comercial mediante la API oficial de Meta.',icon:'☎',idTitle:'Phone Number ID',secretTitle:'Access Token de WhatsApp',hint:'Necesitas el Phone Number ID y un token autorizado de WhatsApp Business Cloud API.',start:false}
};
const notice=document.getElementById('dzConnectionNotice');
const allCards={};
let lastStatus=null;
const el=(tag,cls,txt)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(txt!==undefined)node.textContent=txt;
 return node;
};
function message(msg,kind='info'){
 if(!notice)return;
 notice.className='dz-alert'+(kind==='success'?' success':kind==='error'?' error':'');
 notice.textContent=msg;
 notice.hidden=!msg;
}
async function api(path,data){
 const response=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-DZ-Request':'1'},credentials:'same-origin',body:JSON.stringify(data)});
 let payload={};
 try{payload=await response.json()}catch{}
 if(!response.ok)throw Error(payload.error||'El servidor no pudo completar esta operación.');
 return payload;
}
function providerCard(provider,info){
 const card=el('div','dz-connection-card');
 const head=el('div','dz-cardhead');
 const mark=el('div','dz-brandmark',info.icon);
 const labels=el('div');
 const title=el('h3','',info.title);
 const small=el('small','',info.subtitle);
 labels.append(title,small);
 const state=el('span','dz-state','Sin configurar');
 head.append(mark,labels,state);
 card.append(head,el('p','',info.hint));
 const accounts=el('div','dz-accounts');
 card.append(accounts);
 const form=el('form','dz-connect-form');
 const idLabel=el('label','',info.idTitle);
 const idInput=el('input','dz-field');
 idInput.type='text';idInput.required=true;idInput.maxLength=150;idInput.autocomplete='off';
 idInput.placeholder=provider==='whatsapp'?'Ej. 123456789012345':'Pega aquí el identificador';
 idLabel.append(idInput);
 const secretLabel=el('label','',info.secretTitle);
 const secretInput=el('input','dz-field');
 secretInput.type='password';secretInput.required=true;secretInput.maxLength=800;secretInput.autocomplete='new-password';
 secretInput.placeholder='Clave privada (no se mostrará)';
 secretLabel.append(secretInput);
 const save=el('button','','Guardar claves de forma privada');
 save.type='submit';
 form.append(idLabel,secretLabel,save);
 if(provider==='meta'||provider==='tiktok'){
  const callbackLabel=el('small','', 'URL de retorno: cópiala y regístrala en tu panel de desarrollador.');
  const callback=el('div','dz-callback','Se mostrará aquí');
  const copy=el('button','secondary','Copiar URL de retorno');
  copy.type='button';
  copy.addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(callback.textContent||'');message('URL de retorno copiada. Regístrala en la configuración oficial del proveedor.','success')}
   catch{message('Selecciona y copia la URL de retorno manualmente.')}
  });
  const connect=el('button','','Conectar cuenta ↗');
  connect.type='button';
  connect.disabled=true;
  connect.addEventListener('click',()=>{window.location.assign('/api/connections/start?provider='+encodeURIComponent(provider))});
  const row=el('div','dz-button-row');
  row.append(connect,copy);
  card.append(form,callbackLabel,callback,row);
  allCards[provider]={card,state,accounts,form,idInput,secretInput,save,connect,callback};
 }else{
  const note=el('small','dz-note','Esta conexión valida el número y los permisos. El envío de mensajes no se activa automáticamente.');
  card.append(form,note);
  allCards[provider]={card,state,accounts,form,idInput,secretInput,save};
 }
 const disconnect=el('button','secondary','Desconectar y borrar claves');
 disconnect.type='button';
 disconnect.hidden=true;
 disconnect.addEventListener('click',async()=>{
  if(!confirm('¿Desconectar '+info.title+' y borrar su configuración de esta sesión del servidor?'))return;
  disconnect.disabled=true;
  try{await api('/api/connections/disconnect',{provider});message('Configuración de '+info.title+' borrada del servidor.','success');await refresh()}
  catch(e){message(e.message,'error')}
  finally{disconnect.disabled=false}
 });
 card.append(disconnect);
 allCards[provider].disconnect=disconnect;
 form.addEventListener('submit',async e=>{
  e.preventDefault();
  save.disabled=true;card.classList.add('dz-loading');
  try{
   await api('/api/connections/config',{provider,clientId:idInput.value.trim(),clientSecret:secretInput.value.trim()});
   secretInput.value='';idInput.value='';
   message(provider==='whatsapp'?'WhatsApp Business verificado.':'Claves de '+info.title+' registradas temporalmente. Pulsa Conectar cuenta para autorizar Facebook; Instagram necesita un flujo independiente.','success');
   await refresh();
  }catch(err){message(err.message,'error')}
  finally{save.disabled=false;card.classList.remove('dz-loading')}
 });
 return card;
}
for(const [provider,details] of Object.entries(providerDetails))root.append(providerCard(provider,details));

function safeProfileImage(value){
 try{
  const u=new URL(value);
  if(u.protocol!=='https:')return null;
  const h=u.hostname.toLowerCase();
  if(h==='graph.facebook.com'||h.endsWith('.fbcdn.net')||h.endsWith('.cdninstagram.com')||h.endsWith('.tiktokcdn.com')||h.endsWith('.tiktokcdn-us.com'))return u.href;
 }catch(e){}
 return null;
}
function connectionCard(item,provider){
 const type=item.platform||provider;
 const labels={facebook:'Facebook · Fan Page',instagram:'Instagram profesional',tiktok:'TikTok',whatsapp:'WhatsApp Business'};
 const symbols={facebook:'f',instagram:'◎',tiktok:'♪',whatsapp:'✆'};
 const card=el('div','dz-connected-preview');
 const avatar=el('div','dz-connected-avatar '+type);
 const src=safeProfileImage(item.avatar);
 if(src){
  const img=document.createElement('img');
  img.src=src;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
  img.onerror=()=>{avatar.textContent=symbols[type]||'✓';img.remove()};
  avatar.append(img);
 }else avatar.textContent=symbols[type]||'✓';
 const info=el('div','dz-connected-body');
 info.append(el('small','dz-connected-platform',labels[type]||'Red social'));
 info.append(el('strong','dz-connected-name',item.name||'Cuenta autorizada'));
 const expired=Boolean(item.expiresAt&&Date.now()/1000>=item.expiresAt);
 info.append(el('span','dz-connected-state'+(expired?' expired':''),expired?'⚠ Sesión vencida':'● Cuenta conectada'));
 card.append(avatar,info);
 try{
  const profile=new URL(item.profileUrl);
  if(profile.protocol==='https:'&&['www.facebook.com','facebook.com','www.instagram.com','instagram.com'].includes(profile.hostname)){
   const link=el('a','dz-connected-link','Ver perfil ↗');link.href=profile.href;link.target='_blank';link.rel='noopener noreferrer';card.append(link);
  }
 }catch(e){}
 return card;
}
function setState(payload){
 lastStatus=payload;
 const gallery=document.getElementById('dzAllConnectedAccounts');
 if(gallery)gallery.replaceChildren();
 let total=0;
 for(const [provider,details] of Object.entries(providerDetails)){
  const c=allCards[provider];
  const active=Array.isArray(payload.accounts?.[provider])?payload.accounts[provider]:[];
  const configured=Boolean(payload.configured?.[provider]);
  total+=active.length;
  c.state.textContent=active.length?active.length+' conectada(s)':configured?'Claves guardadas':'Sin configurar';
  c.state.classList.toggle('on',active.length>0);
  c.accounts.replaceChildren();
  if(active.length){
   c.accounts.append(el('small','dz-connected-label','CUENTAS AUTORIZADAS'));
   for(const item of active){
    c.accounts.append(connectionCard(item,provider));
    if(gallery)gallery.append(connectionCard(item,provider));
   }
  }
  c.disconnect.hidden=!configured&&!active.length;
  if(c.connect)c.connect.disabled=!configured;
  if(c.callback)c.callback.textContent=payload.callbackUris?.[provider]||'No disponible';
 }
 const count=document.getElementById('dzAccountsPreviewCount');
 if(count)count.textContent=String(total);
 const empty=document.getElementById('dzConnectedEmpty');
 if(empty)empty.hidden=total>0;
 const metric=document.getElementById('dzConnectedCount');
 if(metric)metric.textContent=String(total);
}
async function refresh(){
 try{
  const response=await fetch('/api/connections/status',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw Error(response.status===401?'La sesión expiró: vuelve a iniciar sesión.':'No se pudo consultar el servidor.');
  setState(await response.json());
 }catch(e){message(e.message,'error')}
}
document.getElementById('dzRefreshConnections')?.addEventListener('click',refresh);
const query=new URLSearchParams(location.search);
const result=query.get('connection');
if(result){
 const texts={
  ok:'La plataforma devolvió la autorización. Revisa las cuentas que aparecen conectadas.',
  cancelled:'La autorización se canceló. Puedes volver a intentarlo.',
  missing:'Primero configura las claves del proveedor.',
  invalid:'La autorización expiró o no coincide con la sesión. Inténtalo de nuevo.',
  error:'No se pudo completar la autorización. Comprueba los permisos y la configuración de Meta.',
  credentials:'Meta rechazó las credenciales de la aplicación. Si restableciste el App Secret, guarda el nuevo en Conexiones y vuelve a autorizar.',
  redirect:'Meta rechazó la URL de retorno. Revisa la URI OAuth válida en Meta for Developers.',
  code:'Meta no aceptó el código de autorización. Vuelve a conectar desde esta página.',
  token:'Meta no pudo completar el intercambio de autorización. Revisa el App ID, App Secret actualizado y la configuración de OAuth.',
  pages:'Meta autorizó el acceso, pero no devolvió ninguna Fan Page. Revisa que tengas acceso a Deli Zone Fast Food y los permisos de páginas.',
  permissions:'Meta rechazó el acceso a las páginas. Revisa pages_show_list y pages_read_engagement en la aplicación.',
  pages_api:'Se autorizó Facebook, pero falló la consulta de páginas. Comprueba los permisos y el acceso de tu perfil a la Fan Page.',
  provider:'El proveedor no completó la autorización. Revisa sus permisos y configuración.'
 };
 message(texts[result]||'Revisa las conexiones.',result==='ok'?'success':'error');
 query.delete('connection');
 history.replaceState({},'',location.pathname+(query.toString()?'?'+query.toString():'')+location.hash);
}
refresh();

const mobile=document.createElement('nav');mobile.className='dz-mobile-bottom';mobile.setAttribute('aria-label','Navegación rápida');
const navItems=[['#home','⌂','Inicio'],['#compose','＋','Crear'],['#finanzas','＄','Finanzas'],['#calendar','▦','Calendario'],['#connections','⚙','Conectar']];
for(const [target,icon,title] of navItems){
 const a=el('a','');
 a.href=target;a.append(el('b','',icon),el('span','',title));
 mobile.append(a);
}
document.body.append(mobile);
function activateMobile(){
 mobile.querySelectorAll('a').forEach(a=>a.classList.toggle('active',a.hash===(location.hash||'#home')));
}
window.addEventListener('hashchange',activateMobile);activateMobile();
const header=document.querySelector('header');
if(header){
 const open=el('button','dz-nav-open','☰ Menú');
 open.type='button';open.style.display='';
 open.addEventListener('click',()=>{
  const aside=document.querySelector('aside');
  const opened=aside?.classList.toggle('open');
  document.getElementById('navToggle')?.setAttribute('aria-expanded',String(!!opened));
 });
 header.append(open);
}

/* Destinos de publicación: las casillas marcadas se registran con el borrador.
   No implica publicar automáticamente ni concede autorizaciones de redes. */
const channelInputs=[...document.querySelectorAll('#channels .net input[type="checkbox"]')];
const channelKey='deli-zone-selected-channels-v1';
const channelNames={'Facebook Fan Page':'Facebook','Instagram':'Instagram','TikTok':'TikTok','WhatsApp Business':'WhatsApp (manual)'};
try{
 const saved=JSON.parse(localStorage.getItem(channelKey)||'null');
 if(Array.isArray(saved)&&saved.every(x=>typeof x==='string'))channelInputs.forEach(input=>{input.checked=saved.includes(input.value)});
}catch{}
function updateDestinations(){
 const selected=channelInputs.filter(input=>input.checked);
 const excluded=channelInputs.filter(input=>!input.checked);
 const count=document.getElementById('dzChannelsCount');
 if(count)count.textContent=String(selected.length);
 document.querySelectorAll('.dz-network-option').forEach(label=>{
  const input=label.querySelector('input');
  const state=label.querySelector('.dz-network-state');
  if(!input||!state)return;
  label.classList.toggle('dz-network-off',!input.checked);
  state.textContent=input.checked?'✓ Incluida':'— Excluida';
  label.setAttribute('data-selected',String(input.checked));
 });
 const headline=document.getElementById('dzChannelSummary');
 const detail=document.getElementById('dzChannelSummaryText');
 const chips=document.getElementById('dzSelectedChips');
 if(headline)headline.textContent=selected.length?selected.length+' destino'+(selected.length===1?' seleccionado':'s seleccionados'):'No has seleccionado ninguna red';
 if(detail)detail.textContent=selected.length
   ?'Se preparará el borrador para: '+selected.map(x=>channelNames[x.value]||x.value).join(', ')+'. '+(excluded.length?'No se incluirá en: '+excluded.map(x=>channelNames[x.value]||x.value).join(', ')+'.':'')
   :'Selecciona una red para guardar una publicación con destino. Las redes desmarcadas quedan excluidas.';
 if(chips){
  chips.replaceChildren();
  selected.forEach(input=>{
   const chip=document.createElement('span');
   chip.textContent='✓ '+(channelNames[input.value]||input.value);
   chips.append(chip);
  });
 }
 try{localStorage.setItem(channelKey,JSON.stringify(selected.map(input=>input.value)))}catch{}
}
channelInputs.forEach(input=>input.addEventListener('change',updateDestinations));
updateDestinations();


/* Vista por categoría: navegación tipo app, sin secciones apiladas. */
const views=['home','compose','library','channels','calendar','finanzas','assets','templates','analytics','facebook','instagram','tiktok','whatsapp','connections'];
const appMain=document.querySelector('main#home');
const topElements=appMain?[
  appMain.querySelector(':scope > .eyebrow'),
  appMain.querySelector(':scope > h1'),
  appMain.querySelector(':scope > p'),
  appMain.querySelector(':scope > .hero'),
  appMain.querySelector(':scope > .metrics')
].filter(Boolean):[];
const sections=Object.fromEntries(views.filter(id=>id!=='home').map(id=>[id,document.getElementById(id)]));
function viewFromHash(){
 const id=decodeURIComponent(location.hash.slice(1)).toLowerCase();
 return views.includes(id)?id:'home';
}
function showAppView(){
 if(!appMain)return;
 const current=viewFromHash();
 appMain.setAttribute('data-dz-current-view',current);
 for(const node of topElements){
  node.hidden=current!=='home';
  node.setAttribute('aria-hidden',String(current!=='home'));
 }
 for(const [id,node] of Object.entries(sections)){
  if(!node)continue;
  const hidden=current!==id;
  node.hidden=hidden;
  node.setAttribute('aria-hidden',String(hidden));
 }
 const navLinks=document.querySelectorAll('aside a[href^="#"],.dz-mobile-bottom a[href^="#"]');
 navLinks.forEach(link=>{
  const active=link.hash==='#'+current;
  link.classList.toggle('active',active);
  if(active)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 });
 const side=document.querySelector('aside');
 side?.classList.remove('open');
 document.getElementById('navToggle')?.setAttribute('aria-expanded','false');
 document.body.classList.add('dz-one-view');
 // Keep the selected screen at the top instead of jumping to a buried anchor.
 requestAnimationFrame(()=>{
  document.documentElement.style.scrollBehavior='auto';
  window.scrollTo(0,0);
  requestAnimationFrame(()=>{document.documentElement.style.scrollBehavior=''});
 });
}
window.addEventListener('hashchange',showAppView);
document.querySelectorAll('aside a[href^="#"],.dz-mobile-bottom a[href^="#"]').forEach(link=>{
 link.addEventListener('click',()=>{
  if(location.hash===link.hash)showAppView();
 });
});
showAppView();

})();