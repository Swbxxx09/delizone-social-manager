(()=>{'use strict';
const catalog=[
{id:'casera',category:'Hamburguesas',name:'Hamburguesa Casera',price:15000,ingredients:'Pan brioche, carne de res, queso mozzarella, lechuga crespa, tomate, cebolla, salsa de la casa.'},
{id:'americana-oli-burger',category:'Hamburguesas',name:'Americana Oli',price:22000,ingredients:'Pan brioche, doble carne de res, queso mozzarella, lechuga, tomate, cebolla, cebolla caramelizada, tocineta, salsa de la casa. Incluye papas francesas.'},
{id:'perro-casero',category:'Perros calientes',name:'Perro Casero',price:5000,ingredients:'Pan artesanal, salchicha, lechuga, cebolla, papa ripio, queso costeño, salsa tártara y salsa de piña.'},
{id:'perro-suizo',category:'Perros calientes',name:'Perro Suizo',price:14000,ingredients:'Pan de finas hierbas, salchicha suiza, queso mozzarella, jamón, lechuga, cebolla, papa ripio, salsa tártara y salsa de piña.'},
{id:'perro-americano-oli',category:'Perros calientes',name:'Perro Americano Oli',price:15000,ingredients:'Pan de finas hierbas, salchicha americana, tocineta, queso mozzarella, papa ripio, mayonesa de maracuyá y salsa chipotle.'},
{id:'perro-costeno',category:'Perros calientes',name:'Perro Costeño',price:13000,ingredients:'Pan artesanal, salchicha tradicional, butifarra, chorizo, queso costeño, papa ripio, salsa tártara y salsa de piña.'},
{id:'perro-carbon-mixto',category:'Perros calientes',name:'Perro al Carbón Mixto',price:13000,ingredients:'Pan artesanal, pollo, chorizo, butifarra, cerdo, papa chongo, queso costeño y salsa tártara. Opcional salsa de cilantro o piña.'},
{id:'salchipapa-sencilla',category:'Salchipapas',name:'Salchipapa Sencilla',price:11000,ingredients:'Papas francesas, salchicha, lechuga, papa ripio, queso costeño, salsa tártara y salsa de piña.'},
{id:'salchipapa-choributi',category:'Salchipapas',name:'Salchipapa Choributi',price:13000,ingredients:'Papas francesas, chorizo, butifarra, lechuga, papa ripio, queso costeño y salsa tártara. Salsa de piña o cilantro.'},
{id:'salchipollo',category:'Salchipapas',name:'Salchipollo',price:15000,ingredients:'Papas francesas, salchicha, pollo, queso costeño, papa ripio, lechuga y salsa tártara. Salsa de piña o cilantro.'},
{id:'salchipapa-mixta',category:'Salchipapas',name:'Salchipapa Mixta (3 personas)',price:34000,ingredients:'Papas francesas, chorizo, butifarra, pollo, cerdo, papa ripio, lechuga y salsa tártara. Salsa de piña o cilantro.'},
{id:'deli-express-family',category:'Salchipapas',name:'Deli Express Family',price:59000,ingredients:'Papas francesas, chorizo, butifarra, pollo, salchicha, cerdo, queso costeño, papa ripio, lechuga y salsa tártara. Salsa de piña o cilantro.'},
{id:'desgranado-mixto',category:'Desgranados',name:'Desgranado Original Mixto',price:18000,ingredients:'Bollito de limpio, pollo, chorizo, cerdo, butifarra, queso costeño, papa ripio, lechuga, maíz dulce y salsa tártara. Salsa de piña o cilantro.'},
{id:'mini-salchipapa',category:'Combos',name:'Mini Salchipapa + gaseosa',price:6000,ingredients:'Papas francesas, salchicha, lechuga, papa ripio, queso costeño, salsa tártara y salsa de piña. Gaseosa de 250 mL, sabor sujeto a disponibilidad.'},
{id:'extra-papas',category:'Extras',name:'Papas a la francesa (extra)',price:3000,ingredients:'Papas originales, paprika o lemon pepper, según elección.'},
{id:'extra-maiz',category:'Extras',name:'Extra de maíz',price:3000,ingredients:'Maíz dulce.'},
{id:'extra-queso',category:'Extras',name:'Extra de queso mozzarella',price:4000,ingredients:'Queso mozzarella.'},
{id:'cocacola-400',category:'Bebidas',name:'Coca-Cola 400 mL',price:4000,ingredients:'Bebida gaseosa.'},
{id:'cocacola-1500',category:'Bebidas',name:'Coca-Cola 1.5 L',price:8000,ingredients:'Bebida gaseosa.'},
{id:'quatro-400',category:'Bebidas',name:'Quatro 400 mL',price:3500,ingredients:'Bebida gaseosa.'},
{id:'quatro-1500',category:'Bebidas',name:'Quatro 1.5 L',price:6500,ingredients:'Bebida gaseosa.'},
{id:'kola-roman-400',category:'Bebidas',name:'Kola Román 400 mL',price:4500,ingredients:'Bebida gaseosa.'},
{id:'kola-roman-1500',category:'Bebidas',name:'Kola Román 1.5 L',price:6500,ingredients:'Bebida gaseosa.'},
{id:'agua-manzana',category:'Bebidas',name:'Agua de manzana',price:2000,ingredients:'Bebida.'},
{id:'soda-michelada-licor',category:'Bebidas',name:'Soda michelada con licor',price:12000,ingredients:'Solo para mayores de edad.'},
{id:'soda-michelada-sin-licor',category:'Bebidas',name:'Soda michelada sin licor',price:7000,ingredients:'Bebida sin alcohol.'}
];
const $=id=>document.getElementById(id),cop=value=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(value);
const cart=[];let selectedCategory='Todos',enabled=false,busy=false,nequiNumber=null;const DELIVERY_FEE=2000;
const categories=['Todos',...new Set(catalog.map(i=>i.category))];
let availablePhotos=new Set();
function element(tag,content,cls){const el=document.createElement(tag);if(content!==undefined)el.textContent=content;if(cls)el.className=cls;return el}
function renderMenu(){
 $('filters').replaceChildren();for(const category of categories){const button=element('button',category,category===selectedCategory?'active':'');button.type='button';button.addEventListener('click',()=>{selectedCategory=category;renderMenu()});$('filters').append(button)}
 $('products').replaceChildren();for(const item of catalog.filter(p=>selectedCategory==='Todos'||p.category===selectedCategory)){
  const card=element('article',undefined,'product');card.classList.add('dz-animated-product');
  const art=element('div',undefined,'dz-product-visual');
  const emoji=element('span',item.category==='Hamburguesas'?'🍔':item.category==='Perros calientes'?'🌭':item.category==='Bebidas'?'🥤':item.category==='Salchipapas'?'🍟':'🍽️','dz-product-emoji');
  if(availablePhotos.has(item.id)){
   const picture=element('img',undefined,'dz-product-photo');picture.src='/menu-photo/'+encodeURIComponent(item.id);picture.alt='Foto original de '+item.name;picture.loading='lazy';picture.decoding='async';
   picture.onerror=()=>{picture.remove();art.append(emoji)};
   art.append(picture);
  }else art.append(emoji);
  card.append(art,element('span',item.category,'tag'),element('h3',item.name),element('p',item.ingredients,'desc'));
  const row=element('div');row.append(element('strong',cop(item.price),'price'));
  const button=element('button','＋ Agregar','add');button.type='button';button.addEventListener('click',()=>{
   const found=cart.find(p=>p.id===item.id);
   if(found)found.qty=Math.min(30,found.qty+1);
   else cart.push({id:item.id,qty:1,notes:''});
   renderCart();
  });row.append(button);card.append(row);$('products').append(card)
 }
}
function renderCart(){
 const root=$('cart');root.replaceChildren();
 let total=0,count=0;
 if(!cart.length)root.append(element('p','Tu carrito está vacío. Escoge tus favoritos.','empty'));
 cart.forEach(line=>{
  const item=catalog.find(i=>i.id===line.id);if(!item)return;
  total+=item.price*line.qty;count+=line.qty;
  const row=element('div',undefined,'cartitem');row.append(element('strong',item.name));
  const bar=element('div',undefined,'qty');
  const minus=element('button','−');minus.type='button';minus.addEventListener('click',()=>{line.qty--;if(line.qty<=0)cart.splice(cart.indexOf(line),1);renderCart()});
  const plus=element('button','＋');plus.type='button';plus.disabled=line.qty>=30;plus.addEventListener('click',()=>{line.qty=Math.min(30,line.qty+1);renderCart()});
  bar.append(minus,element('span',line.qty+' × '+cop(item.price)),plus);row.append(bar);
  const label=element('small','¿Qué ingredientes NO deseas? Otras preferencias:');
  const notes=element('textarea');notes.maxLength=300;notes.placeholder='Ej.: sin cebolla, sin salsa tártara, papas paprika';notes.value=line.notes;notes.addEventListener('input',()=>{line.notes=notes.value});
  row.append(label,notes);root.append(row);
 });
 $('subtotal').textContent=cop(total);$('cartCount').textContent=count+' productos';$('cartLink').textContent='Ir a pagar · '+count+' productos · '+cop(total);
 $('cartLink').disabled=!count;
 const fee=document.querySelector('input[name="service"]:checked')?.value==='pickup'?0:DELIVERY_FEE;
 $('deliveryFee').textContent=cop(fee);$('grandTotal').textContent=cop(total+fee);
 $('feeLabel').textContent=fee?'Domicilio':'Recoger en el local';
 $('orderSend').disabled=!enabled||!count||busy||($('payment').value==='Transferencia'&&!nequiNumber);
}
function notice(msg,success=false){const n=$('orderNotice');n.className=success?'success':'warning';n.textContent=msg}
async function availability(){
 try{
  const response=await fetch('/api/order-availability',{cache:'no-store'});
  if(!response.ok)throw Error('No se pudo comprobar el servicio');
  const data=await response.json();enabled=data.accepting===true;nequiNumber=typeof data.nequiNumber==='string'&&/^3\d{9}$/.test(data.nequiNumber)?data.nequiNumber:null;updatePayment();
  notice(enabled?'Recibimos solicitudes de domicilio. Te confirmaremos disponibilidad y costo de envío antes de preparar tu pedido.':(data.message||'Los pedidos en línea no están habilitados actualmente.'));
 }catch{enabled=false;notice('No se pudo confirmar la conexión con el negocio. Por ahora no podemos recibir pedidos por esta página.')}
 renderCart();
}
$('orderForm').addEventListener('submit',async event=>{
 event.preventDefault();if(!enabled||busy||!cart.length)return;
 busy=true;renderCart();
 const payload={customer:$('customer').value.trim(),phone:$('phone').value.trim(),address:$('address').value.trim(),neighborhood:$('neighborhood').value.trim(),reference:$('reference').value.trim(),service:document.querySelector('input[name="service"]:checked').value,payment:$('payment').value,instructions:$('instructions').value.trim(),website:$('website').value,items:cart.map(x=>({id:x.id,qty:x.qty,notes:x.notes.trim()}))};
 if(payload.payment==='Transferencia'){
  const file=$('paymentReceipt').files[0];
  if(!file||file.size>2_000_000||!['image/jpeg','image/png','image/webp'].includes(file.type)){
   busy=false;renderCart();notice('Adjunta una captura JPG, PNG o WebP de máximo 2 MB.');return;
  }
  try{payload.receipt=await readReceipt(file)}catch{busy=false;renderCart();notice('No se pudo leer la captura del pago.');return}
 }
 try{
  const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json','X-DZ-Request':'1'},body:JSON.stringify(payload)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(data.error||'No se pudo registrar el pedido');
  notice('Solicitud #'+data.number+' recibida. Total: '+cop(data.total)+'. El negocio confirmará el pedido y verificará el pago cuando corresponda.',true);
  cart.splice(0);$('orderForm').reset();updateService();updatePayment();
 }catch(error){notice(error.message+' No se registró el pedido; inténtalo nuevamente o comunícate con el negocio.')}
 finally{busy=false;renderCart()}
});

function readReceipt(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file);
 });
}
function updateService(){
 const pickup=document.querySelector('input[name="service"]:checked')?.value==='pickup';
 $('deliveryFields').hidden=pickup;$('pickupMessage').hidden=!pickup;$('address').required=!pickup;
 renderCart();
}
function updatePayment(){
 const transfer=$('payment').value==='Transferencia';
 $('transferFields').hidden=!transfer;$('paymentReceipt').required=transfer;
 $('nequiNumber').textContent=nequiNumber?'Nequi: '+nequiNumber:'Nequi pendiente de configuración por Deli Zone.';
 if(transfer&&!nequiNumber)notice('Nequi aún no está configurado. Elige efectivo o consulta con Deli Zone.');
 renderCart();
}
function switchCheckout(show){
 if(show&&!cart.length)return;
 $('productos').hidden=show;$('checkout').hidden=!show;
 document.body.classList.toggle('is-checkout',show);
 if(show){window.scrollTo({top:0,behavior:'smooth'});$('checkout').scrollIntoView({block:'start',behavior:'smooth'})}
 else {window.scrollTo({top:0,behavior:'smooth'})}
}
$('cartLink').addEventListener('click',()=>switchCheckout(true));
$('backToMenu').addEventListener('click',()=>switchCheckout(false));
document.querySelectorAll('input[name="service"]').forEach(r=>r.addEventListener('change',updateService));
$('payment').addEventListener('change',updatePayment);
$('paymentReceipt').addEventListener('change',()=>{
 const file=$('paymentReceipt').files[0],img=$('paymentPreview');
 img.hidden=true;
 if(!file)return;
 if(file.size>2_000_000||!['image/jpeg','image/png','image/webp'].includes(file.type)){notice('Imagen no válida o mayor que 2 MB.');$('paymentReceipt').value='';return}
 const url=URL.createObjectURL(file);img.onload=()=>URL.revokeObjectURL(url);img.src=url;img.hidden=false;
});

async function fetchPhotos(){
 try{
  const response=await fetch('/api/menu-photos',{cache:'no-store'});
  if(!response.ok)return;
  const result=await response.json();
  availablePhotos=new Set(Array.isArray(result.photos)?result.photos:[]);
  renderMenu();
 }catch{}
}
document.querySelector('#products')?.addEventListener('click',event=>{
 const button=event.target.closest?.('button.add');
 if(!button)return;
 const card=button.closest('.product');
 card?.classList.remove('dz-added');void card?.offsetWidth;card?.classList.add('dz-added');
 const cartButton=$('cartLink');cartButton?.classList.remove('dz-cart-pop');void cartButton?.offsetWidth;cartButton?.classList.add('dz-cart-pop');
});
renderMenu();updateService();updatePayment();availability();
fetchPhotos();
})();