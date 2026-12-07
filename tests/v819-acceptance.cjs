/* Executive Office V8.19 regression suite. Run: node tests/v819-acceptance.cjs */
'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const upgraded=fs.readFileSync(require('node:path').join(__dirname,'../js/eo-data-v819.js'),'utf8');
function runtime(orders) {
 const storage=new Map(),ctx={
  data:{outsourcing:orders,issues:[],tasks:[],system:[],projects:[],orders:[],sop:[]},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
  T:(vi)=>vi,
  schemas:{outsourcing:['factory','supplier','buyer','season','style','mps','po','color','qty','fob','extendDate','closedRate','contractRate'].map(k=>({k,l:[k,k,k],t:['qty','closedRate','contractRate'].includes(k)?'number':['fob','extendDate'].includes(k)?'date':'text'}))},
  productionStates:()=>({todo:['Chờ sản xuất']}),
  uid:(()=>{let i=0;return ()=>String(++i)})(),
  val:()=>'',actualOutput:()=>({total:0,date:''}),importOrders:()=>{},applyGrid:()=>{},gridChange:()=>{},
  page:'outsourcing',planView:'table',outputMode:'day',render:()=>{},alert:()=>{},console
 };
 vm.createContext(ctx);
 vm.runInContext(upgraded+'\nthis.API=EO819;',ctx,{filename:'eo-data-v819.js'});
 return {api:ctx.API,get data(){return ctx.data},setData:x=>ctx.data=x,storage};
}
const iso='2026-12-07';
const orders=Array.from({length:172},(_,i)=>({id:'id-'+i,po:'PO-'+i,mps:'MPS-'+i,style:'STYLE-'+i,color:'Blue',qty:i===0?500:100,fob:'2026-12-20'}));
let t=runtime(orders),base=t.data.outsourcing.reduce((n,r)=>n+r.qty,0);
let workbook=[['po','mps','style','color','qty','fob'],...orders.slice().reverse().map(r=>[r.po,r.mps,r.style,r.color,r.po==='PO-0'?520:r.qty,r.fob])];
let result=t.api.planImport(workbook);
t.setData({...t.data,outsourcing:result.next});
assert.equal(result.next.length,172);
assert.equal(result.next.reduce((n,r)=>n+r.qty,0),base+20);
result=t.api.planImport(workbook);
assert.equal(result.next.length,172);
assert.equal(result.next.reduce((n,r)=>n+r.qty,0),base+20);
const x={style:'STYLE-0',mps:'MPS-0',color:'Blue',shipmentDate:'2026-12-20'};
function output(date,op,n){return {...x,date,op,sizes:{M:n}}}
t.api.applyBatch([output(iso,'cut',500)],true);
t.api.applyBatch([output(iso,'cut',520)],true);
t.api.applyBatch([output(iso,'cut',520)],true);
let group=t.api.groups().find(g=>g.style==='STYLE-0');
assert.equal(t.api.total(group,'cut',iso),520);
t.api.applyBatch([output('2026-12-08','cut',100),output('2026-12-08','sew',40),output('2026-12-08','pack',30)],true);
assert.equal(t.api.total(group,'cut'),620);
assert.equal(t.api.total(group,'sew'),40);
assert.equal(t.api.total(group,'pack'),30);
const pair=[{id:'a',po:'A',mps:'M',style:'S',color:'Blue',qty:120,fob:'2026-12-09'},{id:'b',po:'B',mps:'M',style:'S',color:'Blue',qty:80,fob:'2026-12-09'},{id:'c',po:'C',mps:'M',style:'S',color:'Red',qty:70,fob:'2026-12-09'}];
t=runtime(pair);group=t.api.groups().find(g=>g.color==='Blue');
assert.equal(t.api.groups().length,2);
assert.equal(group.records.length,2);
assert.equal(group.qty,200);
t.api.applyBatch([{style:'S',mps:'M',color:'Blue',shipmentDate:'2026-12-09',date:iso,op:'cut',sizes:{M:100}}],true);
assert.equal(t.api.total(group,'cut'),100);
assert.equal(t.api.rollup(pair[0],'cut').total,100);
assert.equal(t.api.rollup(pair[1],'cut').total,100);
result=t.api.planImport([['po','mps','style','color','qty','extendDate'],['B','M','S','Blue',80,'2026-12-12']]);
t.setData({...t.data,outsourcing:result.next});
assert.equal(t.api.groups().length,3);
assert.equal(t.api.groups().find(g=>g.color==='Blue'&&g.shipmentDate==='2026-12-09').qty,120);
assert.equal(t.api.groups().find(g=>g.color==='Blue'&&g.shipmentDate==='2026-12-12').qty,80);
t=runtime([{id:'a',factory:'VA1',supplier:'S1',style:'S',mps:'M',color:'Blue',po:'A',qty:100,fob:'2026-12-20'},{id:'b',factory:'VA1',supplier:'S2',style:'S',mps:'M',color:'Blue',po:'B',qty:100,fob:'2026-12-20'}]);
result=t.api.priceImport([['style','mps','color','supplier','Đợt xuất','closedRate'],['S','M','Blue','S2','2026-12-20',2.5]]);
assert.equal(result.next[0].closedRate,undefined);
assert.equal(result.next[1].closedRate,2.5);
assert.equal(result.next[1].contractRate,2.5);
assert.throws(()=>t.api.priceImport([['style','mps','color','closedRate'],['S','M','Blue',2.5]]),/unique|唯一|唯一|报价|Báo giá/);
console.log('PASS Executive Office V8.19: 172 PO idempotency, daily ledger, grouped shipments, supplier price isolation.');
