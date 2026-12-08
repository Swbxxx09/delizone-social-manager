(()=>{'use strict';
const platforms=['facebook','instagram','tiktok','whatsapp'];
const labels={facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',whatsapp:'WhatsApp Business'};
const reasons={not_connected:'Conecta tu cuenta para consultar estadísticas reales.',permission_required:'Faltan permisos para consultar los seguidores de esta página.',metric_unavailable:'La API no proporcionó esta cifra.',additional_permissions_required:'Necesitas permisos adicionales de la red para consultar seguidores y contenido.',no_followers_metric:'WhatsApp Business no tiene contador de seguidores; requiere métricas de conversaciones.'};
const $=id=>document.getElementById(id);
const put=(node,value)=>{if(node)node.textContent=String(value)};
const formatter=new Intl.NumberFormat('es-CO'),key='dz-analytics-history-v1';
let latest=null,busy=false,selectedDays=30;
function history(){
 try{const obj=JSON.parse(localStorage.getItem(key)||'{}');if(obj&&typeof obj==='object'&&!Array.isArray(obj))return obj}catch(e){}
 return {};
}
function seriesFor(id){
 const items=history()[id]||[];
 const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-selectedDays+1);
 return items.filter(p=>{if(!p||!/^\d{4}-\d{2}-\d{2}$/.test(p.date)||!Number.isSafeInteger(p.followers)||p.followers<0)return false;
  const measured=new Date(p.date+'T12:00:00');return Number.isFinite(measured.getTime())&&measured>=start;
 }).sort((a,b)=>a.date.localeCompare(b.date)).slice(-365);
}
function record(id,count){
 if(!Number.isSafeInteger(count)||count<0)return;
 const day=new Date(),date=String(day.getFullYear())+'-'+String(day.getMonth()+1).padStart(2,'0')+'-'+String(day.getDate()).padStart(2,'0');
 const obj=history(),list=Array.isArray(obj[id])?obj[id]:[];
 const hit=list.find(p=>p.date===date);
 if(hit)hit.followers=count;else list.push({date,followers:count});
 obj[id]=list.slice(-365);
 try{localStorage.setItem(key,JSON.stringify(obj))}catch(e){}
}
function draw(section,items){
 const svg=section.querySelector('.dz-followers-chart'),empty=section.querySelector('.dz-chart-empty');
 svg.replaceChildren();
 if(items.length<2){svg.style.display='none';empty.hidden=false;return}
 svg.style.display='block';empty.hidden=true;
 const ns='http://www.w3.org/2000/svg';
 const node=(tag,atts,content)=>{
  const n=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(atts))n.setAttribute(k,String(v));
  if(content!==undefined)n.textContent=String(content);
  svg.append(n);return n;
 };
 const lo=Math.min(...items.map(x=>x.followers)),hi=Math.max(...items.map(x=>x.followers));
 const pad=Math.max(1,Math.ceil((hi-lo)*.2)),lower=Math.max(0,lo-pad),upper=hi+pad;
 const x=i=>55+i*600/(items.length-1);
 const y=v=>180-(v-lower)/Math.max(1,upper-lower)*130;
 for(let i=0;i<4;i++){
  const value=lower+(upper-lower)*i/3,yy=y(value);
  node('line',{x1:53,x2:663,y1:yy,y2:yy,stroke:'#45515d','stroke-width':1,'stroke-dasharray':'3 6'});
  node('text',{x:45,y:yy+4,fill:'#a5b1bf','font-size':11,'text-anchor':'end'},formatter.format(Math.round(value)));
 }
 const path=items.map((p,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(p.followers).toFixed(1)).join(' ');
 node('path',{d:path+' L '+x(items.length-1)+' 187 L 55 187 Z',fill:'#ffc04a',opacity:.10});
 node('path',{d:path,stroke:'#ffbf4a','stroke-width':3,fill:'none','stroke-linejoin':'round'});
 items.forEach((p,i)=>{if(i===0||i===items.length-1||items.length<=10)node('circle',{cx:x(i),cy:y(p.followers),r:4,fill:'#ffcd66',stroke:'#1c232c','stroke-width':2})});
 node('text',{x:55,y:216,fill:'#afbbca','font-size':11},items[0].date.slice(5));
 node('text',{x:660,y:216,fill:'#afbbca','font-size':11,'text-anchor':'end'},items.at(-1).date.slice(5));
 section.querySelector('.dz-chart-wrap').setAttribute('aria-label','Evolución de seguidores: '+formatter.format(items[0].followers)+' a '+formatter.format(items.at(-1).followers));
}
function showPosts(section,posts,id){
 const root=section.querySelector('.dz-recent-posts');root.replaceChildren();
 put(section.querySelector('.dz-content-source'),posts.length?posts.length+' contenidos consultados':'Sin contenido disponible');
 if(!posts.length){
  const p=document.createElement('p');p.className='dz-no-posts';
  p.textContent=id==='facebook'?'No se recibieron publicaciones con los permisos actuales.':'Para ver contenido de esta red hacen falta permisos adicionales de su API.';
  root.append(p);return;
 }
 for(const post of posts.slice(0,8)){
  const card=document.createElement('article');card.className='dz-feed-item';
  const date=document.createElement('small');date.textContent=post.createdAt?new Date(post.createdAt).toLocaleDateString('es-CO'):'Sin fecha';
  const description=document.createElement('p');description.textContent=post.message||'Publicación sin texto';
  card.append(date,description);
  try{
   const u=new URL(post.url);
   if(u.protocol==='https:'&&['facebook.com','www.facebook.com'].includes(u.hostname)){
    const a=document.createElement('a');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Abrir publicación ↗';card.append(a);
   }
  }catch(e){}
  root.append(card);
 }
}
function render(data){
 let sum=0,available=0,observations=0;
 for(const id of platforms){
  const section=$(id),p=data.platforms?.[id]||{};
  if(!section)continue;
  const count=Number.isSafeInteger(p.followers)&&p.followers>=0?p.followers:null;
  const connected=Boolean(p.connected);
  section.classList.toggle('dz-platform-connected',connected);
  put(section.querySelector('.dz-platform-account'),connected?p.accountName||labels[id]:'Cuenta sin conectar');
  put(section.querySelector('.dz-platform-connection'),connected?'● Cuenta autorizada':'○ Pendiente de conexión');
  put(section.querySelector('.dz-followers'),id==='whatsapp'?'No aplica':count===null?'—':formatter.format(count));
  put(section.querySelector('.dz-stat-description'),reasons[p.reason]||'Consulta de datos pendiente.');
  const posts=Array.isArray(p.posts)?p.posts:[];
  put(section.querySelector('.dz-post-count'),posts.length?posts.length:'—');
  if(count!==null){record(id,count);available++;sum+=count}
  const values=seriesFor(id);observations+=values.length;
  const growth=section.querySelector('.dz-growth');
  if(values.length>=2){
   const change=values.at(-1).followers-values.at(-2).followers;
   put(growth,(change>0?'+':'')+formatter.format(change));
   put(section.querySelector('.dz-growth-desc'),'Respecto al '+values.at(-2).date);
  }else{put(growth,'—');put(section.querySelector('.dz-growth-desc'),'Requiere al menos dos días de mediciones')}
  draw(section,values);
  showPosts(section,posts,id);
 }
 put($('dzOverviewFollowers'),available?formatter.format(sum):'—');
 put($('dzOverviewStatus'),available?available+' red(es) con cifras verificadas; las demás no se incluyen en el total':'Sin estadísticas verificadas: no se muestran cifras inventadas');
 put($('dzHistoryCoverage'),observations?observations+' mediciones locales en el período seleccionado':'Todavía no se han registrado mediciones.');
 for(const indicator of document.querySelectorAll('.dz-chart-period'))put(indicator,'Últimos '+selectedDays+' días');
}
async function refresh(){
 if(busy)return;busy=true;
 const buttons=document.querySelectorAll('#analytics button,.dz-platform-refresh');buttons.forEach(b=>b.disabled=true);
 try{
  const response=await fetch('/api/social/analytics',{cache:'no-store',credentials:'same-origin'});
  if(!response.ok)throw Error(response.status===401?'Tu sesión terminó. Inicia sesión de nuevo.':'No se pudieron consultar las estadísticas.');
  latest=await response.json();render(latest);
  const timestamp=typeof latest.asOf==='number'?new Date(latest.asOf*1000):new Date();
  put($('dzLastUpdated'),'Datos consultados: '+timestamp.toLocaleString('es-CO',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}));
 }catch(e){if(!latest)render({platforms:{}});put($('dzOverviewStatus'),e.message)}
 finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}

const rangeButtons=[...document.querySelectorAll('.dz-period-button[data-days]')];
function choosePeriod(days){
 selectedDays=days;
 for(const button of rangeButtons){
  const active=Number(button.dataset.days)===days;
  button.classList.toggle('is-current',active);
  button.setAttribute('aria-pressed',String(active));
 }
 if(latest)render(latest);
}
rangeButtons.forEach(button=>button.addEventListener('click',()=>choosePeriod(Number(button.dataset.days))));
function csvCell(value){
 const s=String(value??'');
 return '"'+s.replace(/"/g,'""')+'"';
}
$('dzExportAnalytics')?.addEventListener('click',()=>{
 const rows=[['Red social','Fecha','Seguidores verificados','Origen']];
 for(const id of platforms){
  const measurements=seriesFor(id);
  for(const item of measurements)rows.push([labels[id],item.date,String(item.followers),'Lectura de API guardada en este navegador']);
 }
 if(rows.length===1){
  put($('dzOverviewStatus'),'No hay mediciones reales para exportar en el período seleccionado.');
  return;
 }
 const content='\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
 const blob=new Blob([content],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;a.download='deli-zone-seguidores-'+selectedDays+'-dias.csv';
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
});

$('dzAnalyticsRefresh')?.addEventListener('click',refresh);
document.querySelectorAll('.dz-platform-refresh').forEach(b=>b.addEventListener('click',refresh));
function sync(){document.querySelectorAll('.dz-platform-tabs a').forEach(a=>a.classList.toggle('active',a.hash===location.hash))}
addEventListener('hashchange',sync);sync();refresh();
})();