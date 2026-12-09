(()=>{'use strict';
const form=document.getElementById('dzMenuPhotoForm');if(!form)return;
const $=id=>document.getElementById(id);
const valid=new Set(['americana-oli-burger','casera','perro-casero','perro-americano-oli','perro-suizo','perro-costeno','perro-carbon-mixto','salchipapa-sencilla','salchipapa-choributi','salchipollo','desgranado-mixto','mini-salchipapa']);
const types=new Set(['image/webp','image/jpeg','image/png']);
function status(msg){$('dzMenuPhotoNotice').textContent=msg}
function fileData(file){
 return new Promise((resolve,reject)=>{
  if(!file||!types.has(file.type)||file.size>1200000||file.size<100){reject(Error('Foto no válida. Usa JPG, PNG o WebP de máximo 1,2 MB.'));return}
  const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('No se pudo leer la imagen'));reader.readAsDataURL(file);
 });
}
async function upload(product,file){
 if(!valid.has(product))throw Error('Nombre de producto no reconocido: '+product);
 const photo=await fileData(file);
 const response=await fetch('/api/menu-photos/upload',{method:'POST',headers:{'Content-Type':'application/json','X-DZ-Request':'1'},credentials:'same-origin',body:JSON.stringify({product,photo})});
 const answer=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(answer.error||'No se pudo publicar la foto');
}
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const product=$('dzMenuPhotoProduct').value,file=$('dzMenuPhotoInput').files?.[0],button=$('dzMenuPhotoSave');
 if(!file){status('Selecciona primero una foto.');return}
 button.disabled=true;status('Publicando imagen original...');
 try{await upload(product,file);status('Foto publicada correctamente. Los clientes la verán en '+product+'.');form.reset()}
 catch(e){status('No se guardó: '+e.message)}
 finally{button.disabled=false}
});
$('dzMenuPhotoBatch').addEventListener('change',async event=>{
 const files=[...(event.target.files||[])];event.target.value='';
 if(!files.length)return;
 if(files.length>30){status('Selecciona máximo 30 fotos a la vez.');return}
 let uploaded=0,failed=0;
 for(const file of files){
  const product=file.name.toLowerCase().replace(/\.(jpg|jpeg|png|webp)$/,'');
  if(!valid.has(product)){failed++;continue}
  status('Publicando '+(uploaded+failed+1)+' de '+files.length+' fotografías...');
  try{await upload(product,file);uploaded++}
  catch(e){failed++;status('Error en '+file.name+': '+e.message);if(/almacenamiento|configura|persistente/i.test(e.message))break}
 }
 status('Fotos publicadas: '+uploaded+'. No publicadas: '+failed+'. '+(uploaded?'Ya están vinculadas a sus productos.':'Revisa que esté configurado el almacenamiento permanente.'));
});
})();