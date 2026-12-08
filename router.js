(()=>{'use strict';
const main=document.querySelector('main#home');if(!main)return;
const sections=[...main.querySelectorAll(':scope > section[id]')];
const ids=new Set(sections.map(s=>s.id));
const intro=[...main.children].filter(node=>node.tagName!=='SECTION');
let active='';
function page(){
 let hash='';
 try{hash=decodeURIComponent(location.hash.slice(1)).trim().toLowerCase()}catch{}
 return hash==='home'||ids.has(hash)?hash:'home';
}
function update(){
 const current=page();
 if(active===current&&document.body.dataset.dzView===current)return;
 active=current;
 document.body.dataset.dzView=current;
 document.body.classList.add('dz-one-view');
 main.classList.add('dz-view-ready');
 for(const el of intro){
  el.hidden=current!=='home';
  el.setAttribute('aria-hidden',String(current!=='home'));
 }
 for(const el of sections){
  const visible=current===el.id;
  el.hidden=!visible;
  el.setAttribute('aria-hidden',String(!visible));
 }
 document.querySelectorAll('aside a[href^="#"],.dz-mobile-bottom a[href^="#"]').forEach(link=>{
  const selected=link.hash==='#'+current;
  link.classList.toggle('active',selected);
  if(selected)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 });
 const aside=document.querySelector('aside');
 aside?.classList.remove('open');
 document.getElementById('navToggle')?.setAttribute('aria-expanded','false');
 if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
  const section=current==='home'?main.querySelector('.hero'):document.getElementById(current);
  section?.classList.add('dz-route-enter');
  if(section)setTimeout(()=>section.classList.remove('dz-route-enter'),380);
 }
 requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'instant'}));
}
addEventListener('hashchange',()=>{active='';update()});
document.addEventListener('click',event=>{
 const link=event.target.closest?.('a[href^="#"]');
 if(link&&link.hash===location.hash){active='';update()}
});
update();
})();