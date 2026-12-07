/* Executive Office V8.19 — compatible data layer.
   Keeps eo-v1 and all original PO records; new daily quantities are stored once per shipment group. */
'use strict';
const EO819 = (() => {
 const label = (vi,zh,en)=>T(vi,zh,en);
 const norm = x=>String(x??'').trim();
 const key4 = r=>JSON.stringify([norm(r.po),norm(r.mps),norm(r.style),norm(r.color)]);
 const shippingDate = r=>{
  const ext = Array.isArray(r.extendDate)?r.extendDate:String(r.extendDate??'').split(/[,;\s]+/);
  return ext.map(norm).filter(x=>/^\d{4}-\d\d-\d\d$/.test(x)).sort().at(-1)||norm(r.fob);
 };
 const groupId = r=>JSON.stringify([norm(r.style),norm(r.mps),norm(r.color),shippingDate(r)]);
 const outputId = e=>JSON.stringify([norm(e.style),norm(e.mps),norm(e.color),norm(e.shipmentDate),norm(e.date),norm(e.op)]);
 const groups = (records=data.outsourcing)=>{
  const m=new Map();
  for(const r of records){
   const id=groupId(r),date=shippingDate(r);
   if(!m.has(id))m.set(id,{id,style:norm(r.style),mps:norm(r.mps),color:norm(r.color),shipmentDate:date,qty:0,records:[],members:[],po:[]});
   const g=m.get(id);g.qty+=Number(r.qty)||0;g.records.push(r);g.members.push(r.id);g.po.push(r.po||'');
  }
  return [...m.values()].sort((a,b)=>(a.shipmentDate||'9999').localeCompare(b.shipmentDate||'9999')||a.style.localeCompare(b.style));
 };
 const sizeKeys=['XXS','XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL'];
 const isoDate = value=>{
  let s=norm(value);
  if(!s)return '';
  if(/^\d+(\.\d+)?$/.test(s)){let dt=new Date(Date.UTC(1899,11,30)+Math.floor(Number(s))*86400000);return Number.isNaN(dt.valueOf())?'':dt.toISOString().slice(0,10)}
  if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)){let [d,m,y]=s.split('/');s=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0')}
  if(!/^\d{4}-\d\d-\d\d$/.test(s))return '';
  const d=new Date(s+'T00:00:00Z');
  return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s?s:'';
 };
 const operation = s=>{
  const x=norm(s).toLocaleLowerCase();
  return ['cut','cắt','裁剪','cutting'].includes(x)?'cut':['sew','may','车缝','sewn','sewing'].includes(x)?'sew':['pack','đóng thùng','装箱','packed','packing'].includes(x)?'pack':'';
 };
 const number = v=>{
  const s=norm(v).replace(/,/g,'');
  if(s==='')return 0;
  if(!/^\d+$/.test(s)||Number(s)>999999999)throw Error(label('Sản lượng phải là số nguyên không âm','产量必须为非负整数','Output must be a non-negative whole number')+': '+v);
  return Number(s);
 };
 const saved = ()=>{
  const next={...data,outputLedger:data.outputLedger};
  localStorage.setItem('eo-v1',JSON.stringify(next));data=next;
 };
 function init(){
  if(!data||!Array.isArray(data.outsourcing))return;
  if(Array.isArray(data.outputLedger))return;
  const previous=localStorage.getItem('eo-v1');
  if(previous && localStorage.getItem('eo-v819-backup')===null){
   try{localStorage.setItem('eo-v819-backup',previous)}catch(e){console.warn('EO backup storage unavailable',e);return}
  }
  const ledger=new Map();let collisions=0;
  for(const r of data.outsourcing)for(const entry of r.dailyOutput||[]){
   const date=isoDate(entry.date);if(!date)continue;
   for(const op of ['cut','sew','pack']){
    if(!Object.hasOwn(entry,op))continue;
    const item={style:norm(r.style),mps:norm(r.mps),color:norm(r.color),shipmentDate:shippingDate(r),date,op};
    const id=outputId(item),size=(norm(entry.size||r.size)||'UNSPECIFIED').replace(/^2XS$/i,'XXS');
    if(!ledger.has(id))ledger.set(id,{...item,sizes:{}});
    const row=ledger.get(id),qty=Number(entry[op])||0;
    if(Object.hasOwn(row.sizes,size)){collisions++;row.sizes[size]=Math.max(row.sizes[size],qty)}
    else row.sizes[size]=qty;
   }
  }
  data.outputLedger=[...ledger.values()];
  data.outputMigrationCollisions=collisions;
  try{saved()}catch(e){console.warn('EO legacy migration not saved',e);delete data.outputLedger}
 }
 function outputRows(group,op,day=''){
  return (data.outputLedger||[]).filter(e=>groupId({...e,extendDate:e.shipmentDate})===group.id && (!op||op===e.op) && (!day||e.date===day));
 }
 function total(group,op,day=''){
  return outputRows(group,op,day).reduce((n,e)=>n+Object.values(e.sizes||{}).reduce((a,b)=>a+(Number(b)||0),0),0);
 }
 function rollup(row,op){
  const group={id:groupId(row)},entries=outputRows(group,op);
  if(entries.length)return {total:total(group,op),date:entries.map(e=>e.date).sort().at(-1)||''};
  if(Array.isArray(data.outputLedger)){
   // A deleted migrated entry must not reappear from preserved legacy source rows.
   if((row.dailyOutput||[]).some(e=>Object.hasOwn(e,op)))return {total:0,date:''};
   return {total:Number(row[op+'ActualQty'])||0,date:row[op+'Actual']||''};
  }
  // Read legacy entries only if migration was blocked by a storage limitation.
  return {total:(row.dailyOutput||[]).reduce((n,e)=>n+(Number(e[op])||0),0),date:(row.dailyOutput||[]).filter(e=>Object.hasOwn(e,op)).map(e=>e.date).sort().at(-1)||''};
 }
 function applyBatch(batch,replace=false){
  init();if(!Array.isArray(data.outputLedger))throw Error(label('Không có đủ bộ nhớ để sao lưu dữ liệu cũ','无法备份历史数据','Unable to back up existing records'));
  const valid=new Set(groups().map(g=>g.id)),map=new Map(data.outputLedger.map(x=>[outputId(x),{...x,sizes:{...x.sizes}}]));
  for(const b of batch){
   const entry={style:norm(b.style),mps:norm(b.mps),color:norm(b.color),shipmentDate:isoDate(b.shipmentDate),date:isoDate(b.date),op:operation(b.op)||b.op};
   if(!entry.date||!entry.shipmentDate||!['cut','sew','pack'].includes(entry.op))throw Error(label('Ngày hoặc công đoạn không hợp lệ','日期或工序无效','Invalid date or operation'));
   const id=groupId({...entry,extendDate:entry.shipmentDate});
   if(!valid.has(id))throw Error(label('Không tìm thấy đợt xuất trong Bảng kế hoạch','计划表中找不到对应交期','Shipment group missing from plan')+': '+entry.style+' / '+entry.mps+' / '+entry.color+' / '+entry.shipmentDate);
   const k=outputId(entry),old=map.get(k),sizes=replace?{}:{...(old?.sizes||{})};
   for(const [size,value] of Object.entries(b.sizes||{})){
    const normalized=size.toUpperCase()==='2XS'?'XXS':size.toUpperCase();
    if(!sizeKeys.includes(normalized))throw Error('Unsupported size '+size);
    sizes[normalized]=number(value);
   }
   map.set(k,{...entry,sizes});
  }
  const next={...data,outputLedger:[...map.values()]};localStorage.setItem('eo-v1',JSON.stringify(next));data=next;
 }
 async function sheetRows(file){
  const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),u=p=>v.getUint16(p,true),w=p=>v.getUint32(p,true),dec=new TextDecoder();
  let end=b.length-22;
  while(end>=Math.max(0,b.length-65557)&&w(end)!==0x06054b50)end--;
  if(end<0||w(end)!==0x06054b50)throw Error('Invalid XLSX ZIP');
  let p=w(end+16),files={};
  for(let i=0;i<u(end+10);i++){
   const method=u(p+10),size=w(p+20),nl=u(p+28),name=dec.decode(b.slice(p+46,p+46+nl)),off=w(p+42),start=off+30+u(off+26)+u(off+28);
   if(name.endsWith('.xml')||name.endsWith('.rels')){
    let bytes=b.slice(start,start+size);
    if(method===8)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else if(method!==0)throw Error('Unsupported ZIP method');
    files[name]=dec.decode(bytes);
   }
   p+=46+nl+u(p+30)+u(p+32);
  }
  const parse=x=>new DOMParser().parseFromString(x,'application/xml'),els=(x,n)=>Array.from(x.getElementsByTagNameNS('*',n));
  const shared=files['xl/sharedStrings.xml']?els(parse(files['xl/sharedStrings.xml']),'si').map(x=>els(x,'t').map(t=>t.textContent).join('')):[];
  const raw=files['xl/worksheets/sheet1.xml']||files[Object.keys(files).find(x=>/^xl\/worksheets\/sheet[^/]+\.xml$/.test(x))];
  if(!raw)throw Error('No worksheet');
  return els(parse(raw),'row').map(row=>{
   let a=[];
   for(const c of els(row,'c')){
    const ref=(c.getAttribute('r')||'A').match(/^[A-Z]+/)?.[0]||'A';
    let col=0;for(const ch of ref)col=col*26+ch.charCodeAt(0)-64;
    const t=c.getAttribute('t'),value=els(c,'v')[0]?.textContent??'';
    a[col-1]=t==='s'?shared[Number(value)]:t==='inlineStr'?els(c,'t').map(z=>z.textContent).join(''):value;
   }
   return a;
  });
 }
 function fieldsFrom(heads){
  const map=new Map();
  for(const f of schemas.outsourcing)for(const h of [f.k,...f.l])map.set(norm(h).toLowerCase(),f.k);
  for(const [k,aliases] of Object.entries({color:['màu','颜色','color'],qty:['order qty','sl đặt hàng','订单数量'],extendDate:['extend date','ngày gia hạn'],fob:['fob date','ngày fob']}))for(const s of aliases)map.set(s.toLowerCase(),k);
  return heads.map(h=>map.get(norm(h).toLowerCase())||'');
 }
 function planImport(rr){
  const head=fieldsFrom(rr[0]||[]),required=['po','mps','style','color','qty'];
  if(required.some(k=>!head.includes(k)))throw Error(label('Mẫu kế hoạch thiếu PO, MPS, Style, Màu hoặc SL đặt hàng','计划模板缺少关键列','Plan template missing PO, MPS, Style, Color or Order Qty'));
  const prior=new Map(data.outsourcing.map(r=>[key4(r),r]));
  if(prior.size!==data.outsourcing.length)throw Error(label('Dữ liệu cũ có khóa PO trùng nhau, cần đối chiếu trước khi nhập','存在重复的订单唯一键','Existing plan has duplicate PO keys; reconcile before importing'));
  const seen=new Set(),updates=new Map(),newRows=[];
  const protectedKeys=new Set(['id','dailyOutput','cutActual','cutActualQty','sewActual','sewActualQty','packActual','packActualQty','shipActual','shipActualQty','shipDate']);
  for(const [index,line] of rr.slice(1).entries()){
   if(!line.some(x=>norm(x)))continue;
   const patch={};
   for(let i=0;i<head.length;i++){
    const k=head[i];if(!k||protectedKeys.has(k))continue;
    const f=schemas.outsourcing.find(f=>f.k===k);
    if(f?.t==='calc')continue;
    let value=line[i]??'';
    if(f?.t==='date'&&norm(value)) {value=isoDate(value);if(!value)throw Error('Invalid date, Excel row '+(index+2))}
    else if(f?.t==='number'){if(norm(value)==='')continue;value=Number(norm(value).replace(/,/g,''));if(!Number.isFinite(value)||value<0)throw Error('Invalid number, Excel row '+(index+2))}
    if(f?.t==='status'&&norm(value)){
     const dict=productionStates(),k2=Object.keys(dict).find(k=>k===value||dict[k].includes(value));
     if(!k2)throw Error('Invalid status, Excel row '+(index+2));value=k2;
    }
    patch[k]=value;
   }
   const id=key4(patch);if(['po','mps','style','color'].some(k=>!norm(patch[k])))throw Error('Missing PO key, Excel row '+(index+2));
   if(seen.has(id))throw Error(label('Khóa đơn hàng bị lặp trong file','导入文件中订单键重复','Duplicate order key in workbook')+': '+(index+2));
   seen.add(id);
   const priorRow=prior.get(id);
   if(priorRow)updates.set(id,{...priorRow,...patch,id:priorRow.id});
   else newRows.push({id:uid(),...patch});
  }
  if(!seen.size)throw Error('Empty plan');
  return {next:data.outsourcing.map(r=>updates.get(key4(r))||r).concat(newRows),updated:updates.size,added:newRows.length};
 }
 function dailyImport(rr){
  const heads=(rr[0]||[]).map(x=>norm(x).toLowerCase()),at=(...names)=>heads.findIndex(h=>names.some(n=>norm(n).toLowerCase()===h));
  const idx={style:at('Style','款号'),mps:at('MPS'),color:at('Màu','Color','颜色'),shipmentDate:at('Đợt xuất','交期','Shipment date','Ship date'),date:at('Ngày sản xuất','生产日期','Production date','Ngày','Date','日期'),op:at('Công đoạn','Operation','工序')};
  if(Object.values(idx).some(i=>i<0))throw Error(label('Dùng đúng mẫu sản lượng ngày có cột Đợt xuất','请使用含交期字段的日产量模板','Use daily output template including Shipment date'));
  const cols=sizeKeys.map(s=>({size:s,index:at(s==='XXS'?'2XS':s,s)}));
  if(cols.some(x=>x.index<0))throw Error('Missing size columns 2XS–6XL');
  const seen=new Set(),batch=[];
  for(const [n,line] of rr.slice(1).entries()){
   if(!line.some(x=>norm(x)))continue;
   const entry={};
   for(const k of ['style','mps','color','shipmentDate','date'])entry[k]=['date','shipmentDate'].includes(k)?isoDate(line[idx[k]]):norm(line[idx[k]]);
   entry.op=operation(line[idx.op]);
   if(!entry.style||!entry.mps||!entry.color||!entry.date||!entry.shipmentDate||!entry.op)throw Error('Invalid daily entry, row '+(n+2));
   const id=outputId(entry);if(seen.has(id))throw Error('Duplicate daily entry, row '+(n+2));seen.add(id);
   entry.sizes=Object.fromEntries(cols.map(c=>[c.size,number(line[c.index])]));
   batch.push(entry);
  }
  if(!batch.length)throw Error('Empty daily output');
  return batch;
 }
 function priceImport(rr){
  const heads=fieldsFrom(rr[0]||[]),dateColumn=(rr[0]||[]).findIndex(h=>['đợt xuất','shipment date','交期'].includes(norm(h).toLowerCase()));
  const index=new Map(),updated=new Map(),ident=['factory','supplier','buyer','season','style','mps','color'];
  for(const r of data.outsourcing){
   const k=JSON.stringify(ident.map(x=>norm(r[x])).concat([shippingDate(r)]));
   if(!index.has(k))index.set(k,{...r,shipmentDate:shippingDate(r),members:[]});
   index.get(k).members.push(r.id);
  }
  for(const [n,line] of rr.slice(1).entries()){
   if(!line.some(x=>norm(x)))continue;
   const input={};heads.forEach((k,i)=>{if(k)input[k]=line[i]??''});
   const date=dateColumn<0?'':isoDate(line[dateColumn]);
   if(['style','mps','color'].some(k=>!norm(input[k])))throw Error('Missing quote key, Excel row '+(n+2));
   const matching=[...index.values()].filter(g=>
    ident.every(k=>!norm(input[k])||norm(input[k])===norm(g[k]))&&
    (!date||date===g.shipmentDate));
   if(matching.length!==1)throw Error(label('Báo giá phải xác định đúng nhà gia công, màu và đợt xuất','报价必须匹配唯一的加工商、颜色与交期','Quotation must match exactly one subcontractor, color and shipment')+': '+(n+2));
   const patch={},group=matching[0];
   for(const k of ['proposedRate','negotiatedRate','closedRate','contractRate','quoteNo','quoteCM','agreedCut','agreedSew','agreedPack','washCost']){
    if(!Object.hasOwn(input,k)||norm(input[k])==='')continue;
    if(k==='quoteNo')patch[k]=norm(input[k]);
    else {const rate=Number(String(input[k]).replace(/,/g,''));if(!Number.isFinite(rate)||rate<0)throw Error('Invalid price, row '+(n+2));patch[k]=rate}
   }
   if(Object.hasOwn(patch,'closedRate'))patch.contractRate=patch.closedRate;
   for(const id of group.members){if(updated.has(id))throw Error('Duplicate quote group, row '+(n+2));updated.set(id,patch)}
  }
  if(!updated.size)throw Error('Empty quotation');
  return {next:data.outsourcing.map(r=>updated.has(r.id)?{...r,...updated.get(r.id)}:r),updated:updated.size};
 }
 return {init,groupId,groups,shippingDate,key4,sizeKeys,outputId,outputRows,total,rollup,applyBatch,sheetRows,planImport,dailyImport,priceImport,isoDate,operation};
})();
EO819.init();
const eoOriginalVal = val;
val = function(r,f) {
 if(page==='outsourcing' && /^(cut|sew|pack)Actual(Qty)?$/.test(f.k)){
  // Only one PO in a grouped departure carries the displayed numeric rollup.
  // The complete group total is also visible in the shipment summary.
  if(planView==='table'&&r.id&&data.outsourcing.some(x=>EO819.groupId(x)===EO819.groupId(r))){
   const leader=data.outsourcing.find(x=>EO819.groupId(x)===EO819.groupId(r));
   if(leader&&leader.id!==r.id)return '';
  }
  const op=f.k.split('Actual')[0],result=EO819.rollup(r,op);
  if((data.outputLedger||[]).some(e=>EO819.groupId({...e,extendDate:e.shipmentDate})===EO819.groupId(r)&&e.op===op)||(r.dailyOutput||[]).some(e=>Object.hasOwn(e,op)))
   return f.k.endsWith('Qty')?result.total:result.date;
 }
 return eoOriginalVal(r,f);
};
actualOutput = function(r,op){return EO819.rollup(r,op)};
const eoOriginalImportOrders = importOrders;
importOrders = async function(file){
 if(!file)return;
 if(page!=='outsourcing')return eoOriginalImportOrders(file);
 const currentView=planView,currentMode=outputMode;
 try{
  const rr=await EO819.sheetRows(file);
  if(planView!==currentView||outputMode!==currentMode||page!=='outsourcing')throw Error(T('Đã thay đổi màn hình trong lúc nhập','导入时页面已变化','View changed during import'));
  if(currentView==='gantt'){
   if(currentMode!=='day')throw Error('Import daily output in Day mode');
   const batch=EO819.dailyImport(rr);
   if(!confirm(T('Cập nhật ','更新 ','Update ')+batch.length+T(' dòng sản lượng ngày?',' 条日产量记录？',' daily output entries?')))return;
   EO819.applyBatch(batch,true);productionDay=batch.map(e=>e.date).sort().at(-1);gantMonth=productionDay.slice(0,7);
  } else {
   const change=currentView==='pricing'?EO819.priceImport(rr):EO819.planImport(rr);
   if(!confirm(currentView==='pricing'?T('Cập nhật báo giá?','更新报价？','Update quotations?'):T('Cập nhật ','更新 ','Update ')+change.updated+T(' dòng cũ và thêm ',' 条现有记录并新增 ',' existing records, add ')+change.added+T(' dòng mới?',' 条？',' new records?')))return;
   const next={...data,outsourcing:change.next};
   localStorage.setItem('eo-v1',JSON.stringify(next));data=next;
  }
  render();
 }catch(e){alert(T('Không nhập được Excel: ','Excel 导入失败：','Excel import failed: ')+e.message)}
};
const eoOriginalGridChange=gridChange;
applyGrid = function(edits){
 const batch=[];
 for(const [input,raw] of edits){
  const d=input.dataset,values=JSON.parse(d.group||'[]');
  if(values.length!==4)throw Error('Missing shipment group');
  batch.push({style:values[0],mps:values[1],color:values[2],shipmentDate:values[3],date:d.date,op:d.op,sizes:{[d.size]:raw===''?0:raw}});
 }
 EO819.applyBatch(batch,false);
};
gridChange = function(event){
 if(!event.target.matches('.daily-cell'))return;
 try{applyGrid([[event.target,event.target.value]]);render()}catch(e){event.target.value=event.target.defaultValue;alert(e.message)}
};
