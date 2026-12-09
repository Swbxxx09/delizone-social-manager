(()=>{'use strict';
const root=document.getElementById('finanzas');if(!root)return;
const $=id=>document.getElementById(id);
const STORAGE='dz-finance-ledger-v1';
const format=new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0});
const plain=new Intl.NumberFormat('es-CO');
const categories={
 income:['Ventas del sábado','Ventas del domingo','Ventas entre semana','Domicilios','Otros ingresos'],
 expense:['Ingredientes e insumos','Bebidas','Empaques','Nómina y personal','Arriendo','Servicios públicos','Transporte y domicilios','Publicidad','Equipos y mantenimiento','Otros gastos']
};
let transactions=[],selectedMonday;
const pad=n=>String(n).padStart(2,'0');
const dateISO=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
function parseDate(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
 const [y,m,d]=s.split('-').map(Number),date=new Date(y,m-1,d,12);
 return date.getFullYear()===y&&date.getMonth()===m-1&&date.getDate()===d?date:null;
}
function weekStart(d){const x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return x}
function safeEntry(entry){
 if(!entry||typeof entry!=='object')return null;
 const date=parseDate(entry.date);
 if(!date||date.getFullYear()<2020||date.getFullYear()>2100)return null;
 const amount=entry.amount;
 if(!Number.isSafeInteger(amount)||amount<=0||amount>999999999999)return null;
 if(!['income','expense'].includes(entry.kind))return null;
 const id=typeof entry.id==='string'&&/^[a-zA-Z0-9-]{8,60}$/.test(entry.id)?entry.id:null;
 if(!id)return null;
 const category=String(entry.category||'Otros').slice(0,80);
 const note=String(entry.note||'').slice(0,120);
 return {id,date:entry.date,amount,kind:entry.kind,category,note};
}
function read(){
 try{
  const arr=JSON.parse(localStorage.getItem(STORAGE)||'[]');
  if(!Array.isArray(arr))return [];
  return arr.map(safeEntry).filter(Boolean).slice(0,10000);
 }catch{return []}
}
function write(next){
 try{localStorage.setItem(STORAGE,JSON.stringify(next));transactions=next;return true}
 catch{message('No se pudo guardar. Revisa el almacenamiento del navegador y descarga una copia de seguridad.',true);return false}
}
function message(value,error=false){
 const node=$('dzFinMessage');node.textContent=value;node.classList.toggle('error',error);
}
function currency(value){return format.format(value)}
function categoryOptions(){
 const selected=root.querySelector('input[name="finKind"]:checked')?.value||'income';
 const dropdown=$('dzFinCategory');dropdown.replaceChildren();
 for(const label of categories[selected]){
  const option=document.createElement('option');option.textContent=label;option.value=label;dropdown.append(option);
 }
}
function rowsThisWeek(){
 const start=dateISO(selectedMonday);
 const end=new Date(selectedMonday);end.setDate(end.getDate()+6);
 const endISO=dateISO(end);
 return transactions.filter(item=>item.date>=start&&item.date<=endISO).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
}
function renderWeek(){
 const end=new Date(selectedMonday);end.setDate(end.getDate()+6);
 const fmt=new Intl.DateTimeFormat('es-CO',{day:'numeric',month:'short',year:'numeric'});
 $('dzFinWeek').textContent=fmt.format(selectedMonday)+' — '+fmt.format(end);
 $('dzFinDate').value ||=dateISO(new Date());
 const list=rowsThisWeek();
 let income=0,expense=0,weekend=0;
 for(const item of list){
  const isIncome=item.kind==='income';
  if(isIncome)income+=item.amount;else expense+=item.amount;
  const day=parseDate(item.date)?.getDay();
  if(isIncome&&(day===0||day===6))weekend+=item.amount;
 }
 const net=income-expense;
 $('dzFinIncome').textContent=currency(income);
 $('dzFinExpense').textContent=currency(expense);
 $('dzFinBalance').textContent=currency(net);
 $('dzFinBalance').classList.toggle('negative',net<0);
 $('dzFinWeekend').textContent=currency(weekend);
 const daily=$('dzFinDaily');daily.replaceChildren();
 const names=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
 const maximum=Math.max(1,...Array.from({length:7},(_,i)=>{
  const d=new Date(selectedMonday);d.setDate(d.getDate()+i);
  return list.filter(t=>t.date===dateISO(d)&&t.kind==='income').reduce((sum,t)=>sum+t.amount,0);
 }));
 for(let i=0;i<7;i++){
  const d=new Date(selectedMonday);d.setDate(d.getDate()+i);const iso=dateISO(d);
  const entries=list.filter(t=>t.date===iso);
  const got=entries.filter(t=>t.kind==='income').reduce((sum,t)=>sum+t.amount,0);
  const spent=entries.filter(t=>t.kind==='expense').reduce((sum,t)=>sum+t.amount,0);
  const bar=document.createElement('div');bar.className='dz-finance-day'+(i>=5?' weekend':'');
  const heading=document.createElement('span');heading.className='dz-finance-day-name';heading.textContent=names[i]+' '+d.getDate();
  const rail=document.createElement('div');rail.className='dz-finance-rail';
  const fill=document.createElement('span');fill.style.width=(got?Math.max(4,got/maximum*100):0)+'%';rail.append(fill);
  const totals=document.createElement('small');totals.textContent='＋ '+plain.format(got)+' / − '+plain.format(spent);
  bar.append(heading,rail,totals);daily.append(bar);
 }
 const container=$('dzFinEntries');container.replaceChildren();
 if(!list.length){
  const empty=document.createElement('div');empty.className='dz-finance-empty';
  empty.textContent='Todavía no tienes ingresos ni gastos registrados en esta semana.';
  container.append(empty);
 }else{
  for(const t of list){
   const row=document.createElement('div');row.className='dz-finance-entry '+t.kind;
   const symbol=document.createElement('span');symbol.className='dz-finance-entry-symbol';symbol.textContent=t.kind==='income'?'＋':'−';
   const main=document.createElement('div');main.className='dz-finance-entry-main';
   const title=document.createElement('strong');title.textContent=t.category;
   const detail=document.createElement('small');detail.textContent=t.date+(t.note?' · '+t.note:'');
   main.append(title,detail);
   const amount=document.createElement('strong');amount.className='dz-finance-entry-value';amount.textContent=(t.kind==='expense'?'− ':'＋ ')+currency(t.amount);
   const del=document.createElement('button');del.type='button';del.className='dz-finance-delete secondary';del.textContent='Eliminar';del.setAttribute('aria-label','Eliminar '+t.category+' por '+currency(t.amount));
   del.addEventListener('click',()=>{
    if(!confirm('¿Eliminar este movimiento de '+currency(t.amount)+'?'))return;
    if(write(transactions.filter(x=>x.id!==t.id))){message('Movimiento eliminado.');renderWeek()}
   });
   row.append(symbol,main,amount,del);container.append(row);
  }
 }
 window.dispatchEvent(new Event('dz-finance-ledger-updated'));
}
function newId(){
 if(globalThis.crypto?.randomUUID)return crypto.randomUUID();
 return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,13);
}
$('dzFinForm').addEventListener('submit',event=>{
 event.preventDefault();
 const date=$('dzFinDate').value,amount=Number($('dzFinAmount').value);
 const kind=root.querySelector('input[name="finKind"]:checked')?.value||'income';
 if(!parseDate(date)||!Number.isSafeInteger(amount)||amount<=0||amount>999999999999){
  message('Ingresa una fecha válida y un valor entero mayor que cero.',true);return;
 }
 const entry=safeEntry({id:newId(),date,amount,kind,category:$('dzFinCategory').value,note:$('dzFinNote').value.trim()});
 if(!entry){message('No se pudo validar el movimiento.',true);return}
 if(transactions.length>=10000){message('Has alcanzado el límite del historial. Descarga una copia antes de continuar.',true);return}
 if(!write([...transactions,entry]))return;
 selectedMonday=weekStart(parseDate(date));
 $('dzFinAmount').value='';$('dzFinNote').value='';
 message((kind==='income'?'Ingreso':'Gasto')+' de '+currency(amount)+' guardado correctamente.');
 renderWeek();
});
root.querySelectorAll('input[name="finKind"]').forEach(r=>r.addEventListener('change',categoryOptions));
$('dzFinPrev').addEventListener('click',()=>{selectedMonday.setDate(selectedMonday.getDate()-7);renderWeek()});
$('dzFinNext').addEventListener('click',()=>{selectedMonday.setDate(selectedMonday.getDate()+7);renderWeek()});
$('dzFinToday').addEventListener('click',()=>{selectedMonday=weekStart(new Date());$('dzFinDate').value=dateISO(new Date());renderWeek()});
function download(data,name,type){
 const blob=new Blob([data],{type});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function cell(v){return '"'+String(v??'').replace(/"/g,'""')+'"'}
$('dzFinExportCsv').addEventListener('click',()=>{
 const data=rowsThisWeek();if(!data.length){message('Esta semana no tiene movimientos para exportar.',true);return}
 const rows=[['Fecha','Tipo','Categoría','Detalle','Ingresos COP','Gastos COP']];
 for(const t of [...data].reverse())rows.push([t.date,t.kind==='income'?'Ingreso':'Gasto',t.category,t.note,t.kind==='income'?t.amount:'',t.kind==='expense'?t.amount:'']);
 download('\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'deli-zone-semana-'+dateISO(selectedMonday)+'.csv','text/csv;charset=utf-8');
 message('Archivo CSV de la semana preparado.');
});
$('dzFinBackup').addEventListener('click',()=>{
 const backup={format:'deli-zone-finanzas-v1',exportedAt:new Date().toISOString(),currency:'COP',transactions};
 download(JSON.stringify(backup,null,2),'deli-zone-finanzas-respaldo-'+dateISO(new Date())+'.json','application/json;charset=utf-8');
 message('Copia de seguridad descargada. Guárdala en un lugar privado.');
});
$('dzFinImport').addEventListener('change',async event=>{
 const file=event.target.files?.[0];event.target.value='';
 if(!file)return;
 if(file.size>3_000_000){message('La copia es demasiado grande.',true);return}
 try{
  const parsed=JSON.parse(await file.text());
  if(parsed.format!=='deli-zone-finanzas-v1'||!Array.isArray(parsed.transactions)||parsed.transactions.length>10000)throw Error();
  const cleaned=parsed.transactions.map(safeEntry);
  if(cleaned.some(item=>!item))throw Error();
  if(!confirm('¿Restaurar '+cleaned.length+' movimientos? Se reemplazarán los registros actuales de este navegador.'))return;
  if(write(cleaned)){message('Copia restaurada: '+cleaned.length+' movimientos.');renderWeek()}
 }catch{message('No es una copia de seguridad válida de Deli Zone.',true)}
});
transactions=read();
// One-time cleanup requested by the owner: previous income entries were tests.
// Preserve expense entries and do not delete any new income entered after cleanup.
const incomeResetKey='dz-finance-test-income-cleared-2026-12-08-v1';
try{
 if(localStorage.getItem(incomeResetKey)!=='done'){
  const count=transactions.filter(item=>item.kind==='income').length;
  const remaining=transactions.filter(item=>item.kind!=='income');
  if(count===0||write(remaining)){
   localStorage.setItem(incomeResetKey,'done');
   if(count>0)message('Se eliminaron '+count+' ingresos de prueba. Los gastos se conservaron.');
  }
 }
}catch{
 message('No fue posible limpiar los ingresos de prueba. Revisa el almacenamiento de este navegador.',true);
}
selectedMonday=weekStart(new Date());
$('dzFinDate').value=dateISO(new Date());
categoryOptions();
renderWeek();
})();