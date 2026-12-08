(()=>{'use strict';
const $=id=>document.getElementById(id);
const input=$('media'),button=$('dzAnalyzeMedia'),status=$('dzAiStatus'),panel=$('dzAiSuggestions'),title=$('postTitle'),caption=$('caption');
if(!input||!button||!status||!panel||!title||!caption)return;
let modelPromise=null,runNumber=0;
const urls={
 tensorflow:'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js',
 mobileNet:'https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js'
};
function loadScript(url,globalName){
 return new Promise((resolve,reject)=>{
  if(window[globalName])return resolve(window[globalName]);
  const tag=document.createElement('script');tag.src=url;tag.async=true;tag.crossOrigin='anonymous';
  const timeout=setTimeout(()=>{tag.remove();reject(new Error('Tiempo de carga agotado'))},22000);
  tag.onload=()=>{clearTimeout(timeout);const loaded=window[globalName];loaded?resolve(loaded):reject(new Error('Modelo no disponible'))};
  tag.onerror=()=>{clearTimeout(timeout);tag.remove();reject(new Error('No se pudo descargar el modelo de análisis'))};
  document.head.appendChild(tag);
 });
}
async function loadModel(){
 if(!modelPromise)modelPromise=(async()=>{
  await loadScript(urls.tensorflow,'tf');
  await loadScript(urls.mobileNet,'mobilenet');
  await window.tf.ready();
  return window.mobilenet.load({version:2,alpha:0.5});
 })().catch(error=>{modelPromise=null;throw error});
 return modelPromise;
}
function loadImage(file){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),image=new Image();
  image.onload=()=>{URL.revokeObjectURL(url);resolve(image)};
  image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('No se pudo leer la imagen'))};
  image.src=url;
 });
}
function frameFromVideo(file){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),video=document.createElement('video');
  video.muted=true;video.playsInline=true;video.preload='auto';video.src=url;
  let done=false;let timer;
  function finish(error,canvas){
   if(done)return;done=true;clearTimeout(timer);video.pause();video.removeAttribute('src');video.load();URL.revokeObjectURL(url);
   error?reject(error):resolve(canvas);
  }
  function capture(){
   if(!video.videoWidth||!video.videoHeight){finish(new Error('El video no contiene un fotograma disponible'));return}
   const canvas=document.createElement('canvas');const ratio=Math.min(1,600/Math.max(video.videoWidth,video.videoHeight));
   canvas.width=Math.max(1,Math.round(video.videoWidth*ratio));canvas.height=Math.max(1,Math.round(video.videoHeight*ratio));
   const context=canvas.getContext('2d',{willReadFrequently:true});
   try{context.drawImage(video,0,0,canvas.width,canvas.height);finish(null,canvas)}
   catch{finish(new Error('No fue posible extraer un fotograma'))}
  }
  video.addEventListener('loadeddata',()=>{
   const duration=Number.isFinite(video.duration)?video.duration:0;
   if(duration>.25){
    video.addEventListener('seeked',capture,{once:true});
    try{video.currentTime=Math.min(.8,duration*.3)}catch{capture()}
   }else capture();
  },{once:true});
  video.addEventListener('error',()=>finish(new Error('Este formato de video no se puede analizar en el navegador')),{once:true});
  timer=setTimeout(()=>finish(new Error('No fue posible leer el video')),13000);
  video.load();
 });
}
function matchesCategory(value){
 const v=(value||'').toLowerCase();
 const candidates=[
  {key:'hamburguesa',term:'hamburguesa',words:['cheeseburger','hamburger','burger','hamburg','americana oli']},
  {key:'perro',term:'perro al carbón',words:['hotdog','hot dog','hotdog bun','perro','salchicha']},
  {key:'papas',term:'salchipapa',words:['french fry','french fries','fry','fries','salchipapa','salchipollo']},
  {key:'pollo',term:'pollo',words:['chicken','pollo','broiler','fried chicken']},
  {key:'pizza',term:'pizza',words:['pizza']},
  {key:'sandwich',term:'sándwich',words:['sandwich','submarine','panini','caserola']},
  {key:'patacon',term:'patacón',words:['patacon','patacón','plantain']},
  {key:'desgranado',term:'desgranado mixto',words:['desgranado','corn salad']},
  {key:'bebida',term:'bebida',words:['soda','soft drink','coffee','beverage','milkshake','cafe','gaseosa']},
  {key:'postre',term:'postre',words:['ice cream','cake','dessert','sundae']},
 ];
 for(const category of candidates)if(category.words.some(word=>v.includes(word)))return category;
 return null;
}
function headlineIdeas(category){
 const base=category?.term;
 if(!base)return [
  'Un antojo que merece su propio momento 🔥',
  'Así se disfruta el sabor de Deli Zone',
  'Lo bueno se comparte en Deli Zone',
  '¿Ya sabes qué vas a pedir hoy? 🍔'
 ];
 const options={
 hamburguesa:[
  'Una hamburguesa que provoca desde el primer vistazo 🍔',
  'El antojo tiene nombre: hamburguesa Deli Zone',
  '¿Quién se apunta a una hamburguesa así?',
  'Todo el sabor de Deli Zone en cada mordida'
 ],
 perro:[
  'El perro al carbón que tienes que probar 🌭',
  'Sabor a carbón, antojo de verdad 🔥',
  'Un perro caliente hecho para disfrutar',
  '¿Ya probaste nuestros perros al carbón?'
 ],
 papas:[
  'Papas, sabor y mucho antojo 🍟',
  'El plan más rico para compartir',
  'La salchipapa que te alegra el día',
  'Así se disfruta una buena salchipapa'
 ],
 pollo:[
  'Pollo lleno de sabor para tu próximo antojo',
  'El toque de sabor que estabas buscando',
  '¿Quién se apunta a un buen pollo?',
  'Deli Zone: el sabor que te encanta'
 ],
 sandwich:[
  'Un sándwich que se antoja a cualquier hora',
  'Todo el sabor en un solo bocado',
  '¿Ya probaste nuestro sándwich?',
  'Una combinación irresistible de sabor'
 ],
 patacon:[
  'Crujiente y delicioso: llegó el antojo',
  'Un patacón para disfrutar a lo grande',
  'El sabor que se siente en cada mordida',
  '¿Quién se apunta a un patacón así?'
 ]
 };
 return options[category.key]||[
  'Un '+base+' para disfrutar de verdad',
  'Así se vive el sabor de Deli Zone',
  '¿Listo para probar nuestro '+base+'?',
  'Deli Zone: sabor que provoca antojos'
 ];
}
function display(ideas,description,run){
 if(run!==runNumber)return;
 panel.replaceChildren();
 const intro=document.createElement('div');intro.className='dz-ai-result-header';
 const heading=document.createElement('strong');heading.textContent='✦ Títulos sugeridos';
 const label=document.createElement('small');label.textContent=description;
 intro.append(heading,label);panel.append(intro);
 const grid=document.createElement('div');grid.className='dz-ai-grid';
 for(const suggestion of ideas){
  const action=document.createElement('button');action.type='button';action.className='dz-ai-option';
  const text=document.createElement('span');text.textContent=suggestion;
  const icon=document.createElement('span');icon.textContent='＋';
  action.append(text,icon);
  action.addEventListener('click',()=>{
   title.value=suggestion.slice(0,title.maxLength||120);
   title.dispatchEvent(new Event('input',{bubbles:true}));
   panel.querySelectorAll('.dz-ai-option').forEach(b=>b.classList.remove('dz-ai-applied'));
   action.classList.add('dz-ai-applied');
   status.textContent='Título elegido. Puedes editarlo libremente antes de guardar o publicar.';
  });
  grid.append(action);
 }
 panel.append(grid);panel.hidden=false;status.textContent='Elige una sugerencia para colocarla en el campo de título.';
}
input.addEventListener('change',()=>{
 runNumber++;
 panel.hidden=true;panel.replaceChildren();
 status.textContent=input.files?.[0]
   ?'Archivo cargado. Pulsa «Analizar foto o video» para recibir títulos relacionados.'
   :'Sube una foto o video para obtener ideas relacionadas con su contenido.';
 button.disabled=false;
});
button.addEventListener('click',async()=>{
 const file=input.files?.[0];
 if(!file){status.textContent='Primero sube una foto o video en el campo 04.';input.focus();return}
 if(!file.type.startsWith('image/')&&!file.type.startsWith('video/')){
  status.textContent='Selecciona una imagen o video compatible.';return
 }
 const run=++runNumber;button.disabled=true;button.classList.add('dz-ai-busy');panel.hidden=true;
 status.textContent='Preparando análisis visual en este dispositivo…';
 let visual=null;
 try{
  visual=file.type.startsWith('video/')?await frameFromVideo(file):await loadImage(file);
  if(run!==runNumber)return;
  status.textContent='Cargando el modelo visual. La primera vez puede tardar y requiere conexión a internet…';
  const model=await loadModel();
  if(run!==runNumber)return;
  const predictions=await model.classify(visual,5);
  const match=predictions.find(p=>p.probability>=0.14&&matchesCategory(p.className));
  if(match){
   const category=matchesCategory(match.className);
   display(headlineIdeas(category),'Sugerencias basadas en una posible detección visual: '+category.term+'. Verifica que coincida con el producto.',run);
  }else{
   const hint=matchesCategory(file.name+' '+caption.value);
   display(headlineIdeas(hint),hint?'No se reconoció claramente la imagen; las ideas se basan en el nombre del archivo o descripción.':'La imagen no se reconoció con certeza. Estas son ideas generales, no una identificación del producto.',run);
  }
 }catch(error){
  if(run!==runNumber)return;
  const hint=matchesCategory(file.name+' '+caption.value);
  display(headlineIdeas(hint),hint?'El análisis visual no estaba disponible; las ideas se basan en el nombre del archivo o descripción.':'El análisis visual no está disponible en este navegador. Estas son sugerencias generales.',run);
 }finally{
  if(run===runNumber){button.disabled=false;button.classList.remove('dz-ai-busy')}
 }
});
})();