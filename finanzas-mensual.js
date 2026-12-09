(()=>{'use strict';
const root=document.getElementById('dzFinMonthPicker');if(!root)return;
const $=id=>document.getElementById(id);
const store='dz-finance-ledger-v1';
const money=n=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n);
const short=n=>new Intl.NumberFormat('es-CO',{notation:'compact',maximumFractionDigits:1}).format(n);
const monthName=k=>{const [year,month]=k.split('-').map(Number);return new Date(year,month-1,1,12).toLocaleDateString('es-CO',{month:'long',year:'numeric'})};
let selected=(new Date().getFullYear()+'-'+String(new Date().getMonth()+1).padStart(2,'0'));
root.value=selected;
function validMonth(s){return /^\d{4}-(0[1-9]|1[0-2])$/.test(s)&&Number(s.slice(0,4))>=2020&&Number(s.slice(0,4))<=2100}
function move(n){
 const [year,month]=selected.split('-').map(Number);
 const changed=new Date(year,month-1+n,1,12);
 const candidate=changed.getFullYear()+'-'+String(changed.getMonth()+1).padStart(2,'0');
 if(!validMonth(candidate))return;
 selected=candidate;root.value=selected;render();
}
function readRecords(){
 try{
  const raw=JSON.parse(localStorage.getItem(store)||'[]');
  if(!Array.isArray(raw))return [];
  return raw.filter(t=>t&&/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(t.date)&&
   ['income','expense'].includes(t.kind)&&Number.isSafeInteger(t.amount)&&t.amount>0&&t.amount<=999999999999)
   .map(t=>({date:t.date,kind:t.kind,amount:t.amount,category:String(t.category||'Otros'),note:String(t.note||'')}));
 }catch{return []}
}
function summary(list){
 let income=0,expense=0;
 for(const t of list){if(t.kind==='income')income+=t.amount;else expense+=t.amount}
 return {income,expense,balance:income-expense};
}
function forMonth(records,k){return records.filter(t=>t.date.slice(0,7)===k)}
const columns=[
 {key:'income',name:'Ingresos',className:'dz-month-income'},
 {key:'expense',name:'Gastos',className:'dz-month-expense'},
 {key:'balance',name:'Disponible',className:'dz-month-balance'}
];
function renderChart(records){
 const chart=$('dzFinMonthChart');chart.replaceChildren();
 const [y,m]=selected.split('-').map(Number);
 const months=Array.from({length:6},(_,i)=>{const date=new Date(y,m-1-5+i,1,12);return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')});
 const rows=months.map(key=>({key,...summary(forMonth(records,key))}));
 const max=Math.max(1,...rows.map(row=>Math.max(row.income,row.expense,Math.abs(row.balance))));
 const legend=document.createElement('div');legend.className='dz-finance-month-legend';
 for(const item of columns){
  const span=document.createElement('span');span.className=item.className;span.textContent=item.name;legend.append(span);
 }
 chart.append(legend);
 for(const item of rows){
  const row=document.createElement('div');row.className='dz-finance-month-row'+(item.key===selected?' selected':'');
  const label=document.createElement('strong');label.className='dz-finance-month-label';
  const shortDate=new Date(Number(item.key.slice(0,4)),Number(item.key.slice(5))-1,1,12);
  label.textContent=shortDate.toLocaleDateString('es-CO',{month:'short',year:'2-digit'});
  const tracks=document.createElement('div');tracks.className='dz-finance-month-tracks';
  for(const col of columns){
   const track=document.createElement('div');track.className='dz-finance-month-track';
   const fill=document.createElement('span');fill.className=col.className;
   fill.style.width=(Math.abs(item[col.key])/max*100).toFixed(2)+'%';
   fill.setAttribute('title',col.name+': '+money(item[col.key]));
   track.append(fill);tracks.append(track);
  }
  const net=document.createElement('span');net.className='dz-finance-month-total'+(item.balance<0?' negative':'');
  net.textContent=short(item.balance);
  row.append(label,tracks,net);chart.append(row);
 }
}
function renderCategories(list){
 const target=$('dzFinMonthCategories');target.replaceChildren();
 if(!list.length){
  const empty=document.createElement('p');empty.className='dz-finance-month-empty';
  empty.textContent='Este mes aún no tiene movimientos registrados.';target.append(empty);return;
 }
 const income=summary(list).income,expense=summary(list).expense;
 const totals=new Map();
 for(const transaction of list){
  const key=transaction.kind+'|'+transaction.category;
  totals.set(key,(totals.get(key)||0)+transaction.amount);
 }
 for(const [key,value] of [...totals.entries()].sort((a,b)=>b[1]-a[1])){
  const [kind,...rest]=key.split('|');const category=rest.join('|');
  const item=document.createElement('div');item.className='dz-finance-month-cat';
  const name=document.createElement('span');name.textContent=category;
  const amount=document.createElement('strong');amount.className=kind==='income'?'income':'expense';
  amount.textContent=(kind==='expense'?'− ':'＋ ')+money(value);
  item.append(name,amount);target.append(item);
 }
 const foot=document.createElement('small');foot.className='dz-finance-month-count';foot.textContent=list.length+' movimientos · '+(income?'Ventas registradas':'Sin ingresos')+' · '+(expense?'Gastos registrados':'Sin gastos');target.append(foot);
}
function render(){
 const entries=readRecords(),list=forMonth(entries,selected),stats=summary(list);
 root.value=selected;
 $('dzFinMonthIncome').textContent=money(stats.income);
 $('dzFinMonthExpense').textContent=money(stats.expense);
 const net=$('dzFinMonthBalance');net.textContent=money(stats.balance);net.classList.toggle('negative',stats.balance<0);
 $('dzFinMonthNotice').textContent=list.length
  ?'Informe de '+monthName(selected)+': '+list.length+' movimientos registrados. El saldo disponible es ingresos menos gastos; no representa necesariamente la utilidad neta contable.'
  :'No hay movimientos registrados en '+monthName(selected)+'. Los importes en cero corresponden a ausencia de registros, no a ventas confirmadas.';
 renderChart(entries);renderCategories(list);
}
function csvEscape(value){return '"'+String(value??'').replace(/"/g,'""')+'"'}
function csvDownload(){
 const entries=forMonth(readRecords(),selected).sort((a,b)=>a.date.localeCompare(b.date));
 if(!entries.length){
  $('dzFinMonthNotice').textContent='No hay movimientos registrados en '+monthName(selected)+' para exportar.';
  return;
 }
 const totals=summary(entries);
 const rows=[['Informe mensual Deli Zone',monthName(selected)],[],['Fecha','Tipo','Categoría','Detalle','Ingreso COP','Gasto COP']];
 for(const t of entries)rows.push([t.date,t.kind==='income'?'Ingreso':'Gasto',t.category,t.note,t.kind==='income'?t.amount:'',t.kind==='expense'?t.amount:'']);
 rows.push([],['TOTAL INGRESOS',totals.income],['TOTAL GASTOS',totals.expense],['SALDO DISPONIBLE',totals.balance]);
 const data='\uFEFF'+rows.map(r=>r.map(csvEscape).join(',')).join('\r\n');
 const blob=new Blob([data],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='deli-zone-informe-'+selected+'.csv';document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1500);
}
$('dzFinMonthPrev')?.addEventListener('click',()=>move(-1));
$('dzFinMonthNext')?.addEventListener('click',()=>move(1));
root.addEventListener('change',()=>{if(validMonth(root.value)){selected=root.value;render()}else root.value=selected});
$('dzFinMonthExport')?.addEventListener('click',csvDownload);
window.addEventListener('dz-finance-ledger-updated',render);
window.addEventListener('storage',event=>{if(event.key===store)render()});
render();
})();