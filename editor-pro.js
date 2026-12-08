(()=>{'use strict';
const byId=id=>document.getElementById(id);
const title=byId('postTitle'),caption=byId('caption'),format=byId('format');
if(!title||!caption||!format)return;
const titleGroup=byId('dzTitleGroup'),titleHint=byId('dzTitleHint'),formatNote=byId('dzFormatNote'),
 descriptionHint=byId('dzDescriptionHint'),titleCounter=byId('dzTitleCount'),
 captionCounter=byId('dzCaptionCount'),liveTitle=byId('dzLiveTitle'),
 liveAlt=byId('dzLiveAlt'),liveCta=byId('dzLiveCta'),previewCanvas=byId('dzPreviewCanvas');
const cta=byId('dzCta'),alt=byId('dzAlt'),status=byId('status'),save=byId('save');
const formatHelp={
 'Video / Reel':{title:true,label:'Título de trabajo (opcional)',max:90,hint:'Para identificar tu Reel en Deli Zone. Instagram y TikTok no ofrecen necesariamente un título separado al publicarlo; usa la descripción para el texto visible.',note:'Reel vertical · diseño orientativo 9:16 · descripción para redes.',description:'Escribe la descripción de tu video. Incluye un gancho, una invitación y etiquetas.',ratio:'portrait'},
 'Historia':{title:false,label:'',max:0,hint:'Las historias no usan un campo de título independiente en esta herramienta. Puedes incluir texto en tu descripción para preparar la historia.',note:'Historia vertical · 9:16 · el texto en pantalla debe añadirse al archivo antes de publicar.',description:'Texto o mensaje para preparar la historia (puede no viajar como descripción independiente).',ratio:'portrait'},
 'Publicación':{title:true,label:'Encabezado de la publicación (opcional)',max:120,hint:'Este título se guarda como encabezado para tu publicación; algunas redes solo aceptan una descripción, no un campo título independiente.',note:'Publicación de foto o texto · normalmente 1:1, 4:5 o cuadrado, según la red.',description:'Texto de la publicación, hashtags y llamado a la acción.',ratio:'square'},
 'Video Facebook':{title:true,label:'Título del video de Facebook (opcional)',max:100,hint:'Se guarda para preparar videos de Facebook. Su uso como campo nativo depende del tipo de publicación y de los permisos de la API.',note:'Video para Facebook · título y descripción preparados para ese destino.',description:'Descripción o contexto del video para Facebook.',ratio:'landscape'}
};
const icons={burger:'🍔',perro:'🌭',combo:'🍟'};
function info(){return formatHelp[format.value]||formatHelp['Publicación']}
function updateFormat(){
 const config=info();
 titleGroup.hidden=!config.title;
 title.maxLength=config.max||120;
 byId('dzTitleLabel').textContent=config.label;
 titleHint.textContent=config.hint;
 formatNote.textContent=config.note;
 descriptionHint.textContent=config.description;
 previewCanvas.dataset.ratio=config.ratio;
 updatePreview();
}
function counts(){
 titleCounter.textContent=title.value.length+'/'+(title.maxLength||120);
 captionCounter.textContent=caption.value.length+' caracteres';
}
function updatePreview(){
 const config=info(),t=title.value.trim();
 liveTitle.hidden=!config.title||!t;
 liveTitle.textContent=t;
 liveAlt.textContent=alt.value.trim()?'Texto alternativo preparado: '+alt.value.trim():'';
 const label=cta.options[cta.selectedIndex]?.text||'';
 liveCta.textContent=cta.value?label:'';
 previewCanvas.dataset.ratio=config.ratio;
 byId('dzPreviewFormat').textContent=format.value;
 counts();
}
function updateMediaStats(){
 const f=byId('media').files?.[0],line=byId('dzMediaStats');
 if(!f){line.textContent='Sin archivo seleccionado · puedes preparar una publicación solo de texto';return}
 const ext=f.name.split('.').pop().toUpperCase();
 const size=(f.size/1024/1024).toFixed(1);
 line.textContent=ext+' · '+size+' MB · '+(f.type.startsWith('video')?'Video':'Imagen')+'. Revisa el formato aceptado por la red antes de publicar.';
}
const trigger=(msg)=>{status.textContent=msg};
for(const control of [title,caption,format,cta,alt]){control.addEventListener('input',updatePreview);control.addEventListener('change',updatePreview)}
format.addEventListener('change',updateFormat);
document.querySelectorAll('[data-dz-format]').forEach(button=>{
 const setFormat=()=>{
  format.value=button.dataset.dzFormat||'Publicación';
  format.dispatchEvent(new Event('change',{bubbles:true}));
  location.hash='compose';
 };
 button.addEventListener('click',setFormat);
});
function syncTabs(){
 document.querySelectorAll('[data-dz-format]').forEach(button=>{
  const selected=button.dataset.dzFormat===format.value;
  button.setAttribute('aria-pressed',String(selected));
 });
}
format.addEventListener('change',syncTabs);

byId('media').addEventListener('change',updateMediaStats);
byId('dzSmartTitle').addEventListener('click',()=>{
 const first=caption.value.split(/[.!?\n]/)[0].trim();
 const candidate=first&&first.length<=90?first:(first.slice(0,82).replace(/\s+\S*$/,'')||'Deli Zone · Todo el sabor');
 title.value=candidate;updatePreview();title.focus();
});
byId('dzImproveCaption').addEventListener('click',()=>{
 let text=caption.value.trim();
 if(!text){trigger('Escribe primero una idea de publicación para mejorarla.');caption.focus();return}
 if(!/[.!?]$/.test(text))text+='.';
 const end=cta.value==='visita'?' ¡Te esperamos en Deli Zone! 🔥':cta.value==='menu'?' ¡Conoce nuestro menú y elige tu favorito!':cta.value==='mensaje'?' Escríbenos para más información.':'';
 const tags=['#DeliZone','#FastFood'];
 if(/hamburg|americana|burger/i.test(text))tags.push('#Hamburguesa');
 else if(/perro|hot dog|carbon/i.test(text))tags.push('#PerrosAlCarbon');
 else if(/salchipapa/i.test(text))tags.push('#Salchipapa');
 caption.value=text+end+'\n\n'+tags.join(' ');
 updatePreview();trigger('Descripción mejorada como sugerencia. Revísala antes de publicar.');
});
byId('dzClearCompose').addEventListener('click',()=>{
 if(!confirm('¿Limpiar el título, la descripción y los campos de esta publicación?'))return;
 title.value='';caption.value='';alt.value='';cta.value='';
 byId('date').value='';updateFormat();trigger('Campos de texto limpiados. El archivo seleccionado se conserva.');
});
function selectedNetworks(){
 return [...document.querySelectorAll('#channels .net input:checked')].map(x=>x.value);
}
function validateContent(){
 const networks=selectedNetworks();
 if(!networks.length){trigger('Selecciona una o más redes en la categoría Redes sociales.');return false}
 if(!caption.value.trim()&&!byId('media').files?.length&&!title.value.trim()){
  trigger('Agrega una descripción, un título o una foto o video.');return false
 }
 if(info().title&&title.value.length>info().max){
  trigger('El título supera el límite recomendado.');return false
 }
 return true;
}
function collectDraft(){
 return {title:info().title?title.value.trim():'',caption:caption.value.trim(),networks:selectedNetworks(),
 format:format.value,date:byId('date').value,file:byId('media').files?.[0]?.name||'',
 cta:cta.value,alt:alt.value.trim(),createdAt:new Date().toISOString(),
 state:'planned',published:false};
}
save.onclick=()=>{
 if(!validateContent())return;
 const plannedDate=byId('date').value;
 if(!plannedDate){trigger('Para planear la publicación, primero selecciona fecha y hora.');byId('date').focus();return}
 const parsed=new Date(plannedDate);
 if(!Number.isFinite(parsed.getTime())||parsed.getTime()<=Date.now()){
  trigger('Selecciona una fecha y hora futuras para planear la publicación.');byId('date').focus();return
 }
 drafts.unshift(collectDraft());
 trigger(persist()?'Publicación planeada y guardada en el calendario local. No se publicará automáticamente.':'No se pudo guardar en este navegador; verifica el espacio disponible.');
 render();
};
const publishPanel=byId('dzPublishPanel');
const publishDestinations=byId('dzPublishDestinations');
const publishSites={
 'Facebook Fan Page':{label:'Facebook Fan Page',url:'https://www.facebook.com/'},
 'Instagram':{label:'Instagram',url:'https://www.instagram.com/'},
 'TikTok':{label:'TikTok',url:'https://www.tiktok.com/upload'},
 'WhatsApp Business':{label:'WhatsApp Business (manual)',url:'https://web.whatsapp.com/'}
};
function publicationText(){
 return [info().title?title.value.trim():'',caption.value.trim()].filter(Boolean).join('\n\n');
}
byId('dzPublishNow').addEventListener('click',()=>{
 if(!validateContent())return;
 publishDestinations.replaceChildren();
 for(const network of selectedNetworks()){
  const site=publishSites[network];
  if(!site)continue;
  const link=document.createElement('a');
  link.className='dz-publish-destination';
  link.href=site.url;link.target='_blank';link.rel='noopener noreferrer';
  link.textContent='↗ Abrir '+site.label;
  publishDestinations.append(link);
 }
 publishPanel.hidden=false;
 trigger('Selecciona una de las redes mostradas para terminar la publicación manualmente. No se ha enviado nada todavía.');
 publishPanel.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
});
byId('dzClosePublishPanel').addEventListener('click',()=>{publishPanel.hidden=true});
byId('dzPublishCopy').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText(publicationText());trigger('Texto copiado. Pégalo en la red social que abras.')}
 catch{trigger('No fue posible copiar automáticamente. Utiliza el botón Copiar texto.')}
});
const originalRender=render;
render=()=>{
 originalRender();
 const container=byId('drafts');
 container.replaceChildren();
 if(!drafts.length){container.textContent='Todavía no hay borradores. Crea tu primera publicación.';return}
 drafts.forEach((d,index)=>{
  const art=document.createElement('article');art.className='dz-draft-row';
  const top=document.createElement('div');top.className='dz-draft-heading';
  const h=document.createElement('strong');h.textContent=d.title||d.caption?.slice(0,65)||d.format||'Sin título';
  const badge=document.createElement('span');badge.className='dz-chip';badge.textContent=d.format||'Publicación';
  top.append(h,badge);
  const copy=document.createElement('p');copy.textContent=d.caption||'Sin descripción';
  const meta=document.createElement('small');meta.textContent=(d.networks||[]).join(' · ')+' · '+(d.date||'Sin fecha')+(d.file?' · '+d.file:'');
  const buttons=document.createElement('div');buttons.className='dz-draft-actions';
  const edit=document.createElement('button');edit.className='secondary';edit.textContent='Editar borrador';
  edit.onclick=()=>{title.value=d.title||'';caption.value=d.caption||'';format.value=d.format||'Publicación';byId('date').value=d.date||'';cta.value=d.cta||'';alt.value=d.alt||'';if(Array.isArray(d.networks)){document.querySelectorAll('#channels .net input[type=checkbox]').forEach(input=>{input.checked=d.networks.includes(input.value);input.dispatchEvent(new Event('change',{bubbles:true}))})}updateFormat();syncTabs();location.hash='compose';title.focus();trigger('Borrador cargado con sus redes seleccionadas. Guarda una copia para conservar los cambios.')};
  const del=document.createElement('button');del.className='secondary';del.textContent='Eliminar';del.onclick=()=>{if(confirm('¿Eliminar este borrador?')){drafts.splice(index,1);persist();render()}};
  buttons.append(edit,del);art.append(top,copy,meta,buttons);container.append(art);
 });
};
const originalCopy=byId('copy').onclick;
byId('copy').onclick=async()=>{
 const value=[info().title&&title.value.trim()?title.value.trim():'',caption.value.trim()].filter(Boolean).join('\n\n');
 try{await navigator.clipboard.writeText(value);trigger('Título y descripción copiados.')}catch{originalCopy?.()}
};
const originalShare=byId('share').onclick;
byId('share').onclick=async()=>{
 const f=byId('media').files?.[0];
 const text=[info().title?title.value.trim():'',caption.value.trim()].filter(Boolean).join('\n\n');
 const data={text};if(f)data.files=[f];
 try{if(!navigator.share||!navigator.canShare?.(data))throw Error();await navigator.share(data);trigger('Compartido con el menú del dispositivo. Comprueba el destino.')}
 catch{trigger('No se pudo compartir desde el navegador. Usa las opciones de la red social.')}
};
const originalTemplateButtons=byId('templateButtons');
new MutationObserver(()=>{
  originalTemplateButtons.querySelectorAll('button').forEach(btn=>{
   if(btn.dataset.dzEnhanced)return;
   btn.dataset.dzEnhanced='true';
   btn.addEventListener('click',()=>{title.value=btn.textContent||'';updatePreview();});
  });
}).observe(originalTemplateButtons,{childList:true});
originalTemplateButtons.querySelectorAll('button').forEach(btn=>{
 btn.addEventListener('click',()=>{title.value=btn.textContent||'';updatePreview()});
});
updateFormat();syncTabs();updateMediaStats();render();
})();