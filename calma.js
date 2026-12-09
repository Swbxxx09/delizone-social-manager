(()=>{'use strict';
const networkRoutes=new Set(['#analytics','#channels','#facebook','#instagram','#tiktok','#whatsapp','#connections']);
const group=document.getElementById('dzSidebarNetworks');
function update(){
 if(!group)return;
 const route=window.location.hash.toLowerCase();
 if(networkRoutes.has(route))group.open=true;
 const summary=group.querySelector('summary');
 if(summary)summary.setAttribute('aria-label',group.open?'Ocultar opciones de redes y estadísticas':'Mostrar opciones de redes y estadísticas');
}
window.addEventListener('hashchange',update);
group?.addEventListener('toggle',update);
update();
})();