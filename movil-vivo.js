(()=>{'use strict';
const sidebar=document.querySelector('aside'),button=document.querySelector('header .dz-nav-open');
const closeButton=sidebar?.querySelector('#navToggle'),body=document.body;
if(!sidebar||!button)return;
const backdrop=document.createElement('div');backdrop.className='dz-mobile-backdrop';backdrop.setAttribute('aria-hidden','true');document.body.append(backdrop);
let lastFocus=null;
function isSmall(){return matchMedia('(max-width:760px)').matches}
function close(restore=false){
 sidebar.classList.remove('open');body.classList.remove('dz-sidebar-open');
 button.setAttribute('aria-expanded','false');closeButton?.setAttribute('aria-expanded','false');
 if(restore&&lastFocus?.isConnected)lastFocus.focus();
}
function sync(){const opened=isSmall()&&sidebar.classList.contains('open');body.classList.toggle('dz-sidebar-open',opened);button.setAttribute('aria-expanded',String(opened));if(opened){lastFocus=button;closeButton?.focus()}else{close(false)}}
button.setAttribute('aria-controls','dzMobileSidebar');sidebar.id='dzMobileSidebar';button.setAttribute('aria-expanded','false');
button.addEventListener('click',()=>requestAnimationFrame(sync));
closeButton?.addEventListener('click',()=>close(true));
backdrop.addEventListener('click',()=>close(true));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sidebar.classList.contains('open'))close(true)});
document.addEventListener('click',e=>{if(e.target.closest?.('aside a[href^="#"],.dz-mobile-bottom a[href^="#"]'))requestAnimationFrame(()=>close(false))});
window.addEventListener('hashchange',()=>{close(false);updateContext();animate()});
window.addEventListener('resize',()=>{if(!isSmall())close(false)},{passive:true});
const context=document.createElement('div');context.id='dzMobileContext';const dot=document.createElement('i');dot.className='dz-context-dot';dot.setAttribute('aria-hidden','true');const label=document.createElement('span');context.append(dot,label);
const header=document.querySelector('header');header?.insertBefore(context,button);
const names={home:'Inicio',pedidos:'Pedidos',finanzas:'Finanzas',metas:'Metas de ventas',compose:'Crear contenido',library:'Borradores',calendar:'Calendario',assets:'Multimedia',templates:'Marketing',channels:'Redes',analytics:'Estadísticas',facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',whatsapp:'WhatsApp',connections:'Conexiones'};
function updateContext(){const id=decodeURIComponent(location.hash.slice(1)||'home');label.textContent=names[id]||'Deli Zone'}
function animate(){
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const id=decodeURIComponent(location.hash.slice(1)||'home');
 const root=id==='home'?document.querySelector('main#home'):document.getElementById(id);
 if(!root)return;
 const candidates=root.querySelectorAll('.dz-business-home-links>a,.metric,.dz-fin-stat,.dz-stat,.dz-analytics-tile,.dz-ops-stats article,.dz-order-card');
 for(const item of candidates){item.classList.remove('dz-motion-item');item.style.removeProperty('--dz-stagger')}
 const items=[...candidates].filter(el=>el.getClientRects().length>0).slice(0,12);
 items.forEach((item,i)=>{item.style.setProperty('--dz-stagger',(i*45)+'ms');void item.offsetWidth;item.classList.add('dz-motion-item')});
}
updateContext();requestAnimationFrame(animate);
})();