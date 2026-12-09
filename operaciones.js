(()=>{'use strict';
const $=id=>document.getElementById(id);if(!$('inventario'))return;
const INV='dz-business-inventory-v1',GOALS='dz-business-goals-v1',LEDGER='dz-finance-ledger-v1';
const currency=n=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n);
const qty=n=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:2}).format(n);
const dateMonth=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const validMonth=s=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
let inventory=[],goals={};
function inform(id,msg){$(id).textContent=msg}
function safeItem(x){
 if(!x||typeof x!=='object')return null;
 if(typeof x.id!=='string'||!/^[a-zA-Z0-9-]{8,65}$/.test(x.id))return null;
 const name=String(x.name||'').trim().slice(0,75);
 const stock=Number(x.stock),min=Number(x.min);
 if(!name||![stock,min].every(v=>Number.isFinite(v)&&v>=0&&v<=9999999))return null;
 return {id:x.id,name,category:String(x.category||'Otros').slice(0,45),unit:['unidad','kg','litro','paquete'].includes(x.unit)?x.unit:'unidad',stock:Math.round(stock*100)/100,min:Math.round(min*100)/100};
}
function read(){
 try{
  const array=JSON.parse(localStorage.getItem(INV)||'[]');
  if(!Array.isArray(array))return [];
  return array.map(safeItem).filter(Boolean).slice(0,3000);
 }catch{return []}
}
function persist(next){
 try{localStorage.setItem(INV,JSON.stringify(next));inventory=next;return true}
 catch{inform('dzInvNotice','No se pudo guardar. Comprueba el almacenamiento disponible.');return false}
}
function createId(){return crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,15)}
function el(tag,text,cls){
 const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;
}
function changes(id,dir){
 const item=inventory.find(i=>i.id===id);if(!item)return;
 const action=dir>0?'cantidad comprada':'cantidad consumida';
 const entered=prompt('Indica la '+action+' de '+item.name+' ('+item.unit+'):', '1');
 if(entered===null)return;
 const amount=Number(entered.replace(',','.'));
 if(!Number.isFinite(amount)||amount<=0||amount>9999999){inform('dzInvNotice','Ingresa una cantidad válida mayor que cero.');return}
 if(dir<0&&amount>item.stock){inform('dzInvNotice','No puedes consumir más de lo que queda en el inventario.');return}
 const result=Math.round((item.stock+dir*amount)*100)/100;
 if(result<0||result>9999999){inform('dzInvNotice','Cantidad fuera del rango permitido.');return}
 const next=inventory.map(i=>i.id===id?{...i,stock:result}:i);
 if(persist(next)){inform('dzInvNotice','Existencias actualizadas: '+item.name+'.');renderInventory()}
}
function renderInventory(){
 const lows=inventory.filter(i=>i.stock<=i.min);
 $('dzInvCount').textContent=inventory.length;
 $('dzInvLow').textContent=lows.length;
 $('dzInvEmpty').textContent=inventory.filter(i=>i.stock===0).length;
 const list=$('dzInvShopping');list.replaceChildren();
 if(!lows.length)list.append(el('p','No hay productos por debajo del mínimo establecido.','dz-ops-empty'));
 for(const i of lows.sort((a,b)=>a.stock-b.stock)){
  const text=el('span',i.name+' · quedan '+qty(i.stock)+' '+i.unit);
  const status=el('b',i.stock===0?'Agotado':'Reponer','dz-ops-alert');
  const line=el('div',undefined,'dz-ops-shopping-row');line.append(text,status);list.append(line);
 }
 const search=$('dzInvSearch').value.trim().toLocaleLowerCase('es');
 const items=inventory.filter(i=>i.name.toLocaleLowerCase('es').includes(search)||i.category.toLocaleLowerCase('es').includes(search));
 const parent=$('dzInvItems');parent.replaceChildren();
 if(!items.length)parent.append(el('p',inventory.length?'No hay productos que coincidan.':'Agrega tu primer ingrediente para comenzar.','dz-ops-empty'));
 for(const i of [...items].sort((a,b)=>Number(a.stock>a.min)-Number(b.stock>b.min)||a.name.localeCompare(b.name,'es'))){
  const row=el('div',undefined,'dz-ops-item'+(i.stock<=i.min?' low':''));
  const detail=el('div',undefined,'dz-ops-item-main');
  detail.append(el('strong',i.name),el('small',i.category+' · mínimo '+qty(i.min)+' '+i.unit));
  const value=el('strong',qty(i.stock)+' '+i.unit,'dz-ops-item-stock');
  const actions=el('div',undefined,'dz-ops-actions');
  const add=el('button','＋ Entrada','secondary');add.type='button';add.addEventListener('click',()=>changes(i.id,1));
  const use=el('button','− Consumo','secondary');use.type='button';use.addEventListener('click',()=>changes(i.id,-1));
  const del=el('button','Eliminar','secondary');del.type='button';del.addEventListener('click',()=>{
   if(confirm('¿Eliminar '+i.name+' del inventario?')&&persist(inventory.filter(x=>x.id!==i.id)))renderInventory();
  });
  actions.append(add,use,del);row.append(detail,value,actions);parent.append(row);
 }
}
$('dzInvForm').addEventListener('submit',e=>{
 e.preventDefault();
 const name=$('dzInvName').value.trim(),category=$('dzInvCategory').value,unit=$('dzInvUnit').value;
 const stock=Number($('dzInvStock').value),min=Number($('dzInvMin').value);
 const item=safeItem({id:createId(),name,category,unit,stock,min});
 if(!item){inform('dzInvNotice','Revisa el nombre y las cantidades.');return}
 if(inventory.length>=3000){inform('dzInvNotice','Límite alcanzado. Descarga una copia antes de continuar.');return}
 if(inventory.some(i=>i.name.toLocaleLowerCase('es')===name.toLocaleLowerCase('es')&&i.unit===unit)){
  inform('dzInvNotice','Ese producto ya existe. Actualiza sus existencias usando Entrada o Consumo.');return;
 }
 if(!persist([...inventory,item]))return;
 e.target.reset();$('dzInvStock').value='0';$('dzInvMin').value='5';
 inform('dzInvNotice','Producto agregado correctamente.');renderInventory();
});
$('dzInvSearch').addEventListener('input',renderInventory);
async function copyShopping(){
 const lows=inventory.filter(i=>i.stock<=i.min);
 const list='Compras Deli Zone\n'+(lows.map(i=>'• '+i.name+' (quedan '+qty(i.stock)+' '+i.unit+', mínimo '+qty(i.min)+')').join('\n')||'Sin reposiciones pendientes');
 try{await navigator.clipboard.writeText(list);inform('dzInvNotice','Lista de compras copiada.')}
 catch{inform('dzInvNotice','No se pudo copiar automáticamente. Usa Exportar inventario.')}
}
$('dzInvCopy').addEventListener('click',copyShopping);
function saveFile(content,name,type){
 const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);
 const a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
const csv=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
$('dzInvExport').addEventListener('click',()=>{
 const rows=[['Producto','Categoría','Unidad','Existencias','Mínimo','Estado'],...inventory.map(i=>[i.name,i.category,i.unit,i.stock,i.min,i.stock===0?'Agotado':i.stock<=i.min?'Bajo':'Disponible'])];
 saveFile('\uFEFF'+rows.map(r=>r.map(csv).join(',')).join('\r\n'),'deli-zone-inventario.csv','text/csv;charset=utf-8');
});
$('dzInvBackup').addEventListener('click',()=>saveFile(JSON.stringify({format:INV,items:inventory},null,2),'deli-zone-inventario-respaldo.json','application/json'));
$('dzInvRestore').addEventListener('change',async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;
 try{
  if(file.size>2000000)throw Error();
  const data=JSON.parse(await file.text());
  if(data.format!==INV||!Array.isArray(data.items)||data.items.length>3000)throw Error();
  const cleaned=data.items.map(safeItem);
  if(cleaned.some(i=>!i)||new Set(cleaned.map(i=>i.id)).size!==cleaned.length)throw Error();
  if(!confirm('¿Restaurar '+cleaned.length+' productos? Se reemplazará el inventario actual de este navegador.'))return;
  if(persist(cleaned)){inform('dzInvNotice','Inventario restaurado.');renderInventory()}
 }catch{inform('dzInvNotice','Archivo de respaldo inválido.')}
});
function loadGoals(){
 try{const obj=JSON.parse(localStorage.getItem(GOALS)||'{}');if(obj&&typeof obj==='object'&&!Array.isArray(obj))return obj}catch{}
 return {};
}
function recordedIncome(month){
 try{
  const rows=JSON.parse(localStorage.getItem(LEDGER)||'[]');
  if(!Array.isArray(rows))return 0;
  return rows.reduce((sum,i)=>sum+(i&&i.kind==='income'&&typeof i.date==='string'&&i.date.startsWith(month)&&Number.isSafeInteger(i.amount)&&i.amount>0?i.amount:0),0);
 }catch{return 0}
}
function validGoal(x){return Number.isSafeInteger(x)&&x>0&&x<=999999999999}
function renderGoals(){
 const month=$('dzGoalMonth').value;
 const current=validGoal(goals[month])?goals[month]:0;
 const actual=recordedIncome(month);
 $('dzGoalTarget').value=current||'';
 $('dzGoalActual').textContent=currency(actual);
 $('dzGoalExpected').textContent=current?currency(current):'Sin definir';
 $('dzGoalMissing').textContent=current?currency(Math.max(0,current-actual)):'—';
 const percent=current?Math.min(100,actual/current*100):0;
 $('dzGoalBar').style.width=percent+'%';
 $('dzGoalPercent').textContent=current?Math.round(actual/current*100)+' %':'Sin meta';
 $('dzGoalProgress').setAttribute('aria-valuenow',String(Math.round(percent)));
 $('dzGoalExplanation').textContent=current?(actual>=current?'¡Meta alcanzada con los ingresos registrados!':'Falta '+currency(Math.max(0,current-actual))+' para llegar a la meta.'):
  'Establece una meta para comparar los ingresos que registras en Finanzas.';
 const holder=$('dzGoalHistory');holder.replaceChildren();
 const months=Object.keys(goals).filter(k=>validMonth(k)&&validGoal(goals[k])).sort().reverse();
 if(!months.length)holder.append(el('p','Todavía no has establecido metas de ventas.','dz-ops-empty'));
 for(const key of months.slice(0,24)){
  const income=recordedIncome(key);const goal=goals[key];const item=el('div',undefined,'dz-ops-goal-item');
  const date=new Date(Number(key.slice(0,4)),Number(key.slice(5))-1,1,12);
  item.append(el('strong',date.toLocaleDateString('es-CO',{month:'long',year:'numeric'})),
    el('span',currency(income)+' de '+currency(goal)),
    el('b',Math.round(income/goal*100)+' %'));
  holder.append(item);
 }
}
$('dzGoalForm').addEventListener('submit',e=>{
 e.preventDefault();const month=$('dzGoalMonth').value,amount=Number($('dzGoalTarget').value);
 if(!validMonth(month)||!validGoal(amount)){inform('dzGoalNotice','Selecciona un mes válido y una meta mayor que cero.');return}
 const next={...goals,[month]:amount};
 try{localStorage.setItem(GOALS,JSON.stringify(next));goals=next;inform('dzGoalNotice','Meta guardada para '+month+'.');renderGoals()}
 catch{inform('dzGoalNotice','No fue posible guardar la meta.')}
});
$('dzGoalMonth').addEventListener('change',()=>{if(validMonth($('dzGoalMonth').value))renderGoals()});
addEventListener('storage',event=>{
 if(event.key===LEDGER||event.key===GOALS){goals=loadGoals();renderGoals()}
 if(event.key===INV){inventory=read();renderInventory()}
});
addEventListener('dz-finance-ledger-updated',renderGoals);
inventory=read();goals=loadGoals();
$('dzGoalMonth').value=dateMonth();
renderInventory();renderGoals();
})();