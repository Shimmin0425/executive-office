/* Executive Office V8.19 — presentation and live filters */
'use strict';
(function(){
 for(const [key,vi,zh,en,type] of [
  ['shipDate','Đợt xuất','交期','Shipment date','date'],
  ['proposedRate','Giá đề xuất / chiếc','建议单价 / 件','Proposed rate / pc','number'],
  ['negotiatedRate','Giá đàm phán / chiếc','洽谈单价 / 件','Negotiated rate / pc','number'],
  ['closedRate','Giá chốt / chiếc','最终确认单价 / 件','Final agreed rate / pc','number']
 ]){
  if(!schemas.outsourcing.some(f=>f.k===key))schemas.outsourcing.push(F(key,vi,zh,en,type));
  if(!quoteCols.includes(key))quoteCols.push(key);
  if(key!=='shipDate')quoteEdits.add(key);
 }
 for(const [key,vi,zh,en,type] of [
  ['todayTask','Công việc trong ngày','今日事项','Today\'s work','long'],
  ['responsible','Người phụ trách','负责人','Owner','text'],
  ['deadline','Hạn xử lý','截止日期','Due date','date']
 ])if(!schemas.projects.some(f=>f.k===key))schemas.projects.push(F(key,vi,zh,en,type));
})();
// Daily output is the source of truth; prevent editing production actuals in PO cells.
for(const f of schemas.outsourcing)if(/^(cut|sew|pack)Actual(Qty)?$/.test(f.k))f.t='calc';
const eoOriginalSaveQuoteCell=saveQuoteCell;
saveQuoteCell=function(input){
 if(input.dataset.key!=='closedRate')return eoOriginalSaveQuoteCell(input);
 if(!input.reportValidity()){input.value=input.defaultValue;return}
 const ids=new Set(JSON.parse(input.dataset.ids)),v=input.value;
 if(v!==''&&(!Number.isFinite(Number(v))||Number(v)<0)){input.value=input.defaultValue;return}
 const next={...data,outsourcing:data.outsourcing.map(r=>ids.has(r.id)?{...r,closedRate:v,contractRate:v}:r)};
 try{localStorage.setItem('eo-v1',JSON.stringify(next));data=next;render()}catch(e){alert(e.message);input.value=input.defaultValue}
};
const eoOldPlanTabs=planTabs;
planTabs=function(){return ''};
const eoOldModuleLinks=moduleLinks;
moduleLinks=function(){
 return '<div class="cards">'+Object.keys(schemas).filter(k=>k!=='tasks').map(k=>'<button class="card" onclick="go(\''+k+'\')">'+tr(pages[k])+'<b>'+rows(k).length+'</b></button>').join('')+'</div>';
};
followPanel=function(){
 return [['issues','reminder',T('Sự cố đến ngày nhắc','到期提醒','Issues due for reminder')],['projects','project',T('Dự án chưa hoàn thành','未完成项目','Open projects')]].map(([k,mode,title])=>'<button onclick="drill(\''+k+'\',\''+mode+'\')">'+title+' <b>'+rows(k).filter(followRules[mode]).length+'</b></button>').join('');
};
const eoOldApplyTextSize=applyTextSize;
applyTextSize=function(size){
 eoOldApplyTextSize(size);
 document.body.classList.toggle('eo-compact',size==='small');
 if(size==='small')document.body.classList.add('nav-small');
 updateLayoutLabels();
};
const eoOldQuoteGroups=quoteGroups;
quoteGroups=function(){
 const groups=new Map(),eligible=new Set(rows('outsourcing').filter(r=>schemas.outsourcing.every(f=>matchesExcelFilter(r,f))).map(r=>r.id));
 for(const r of data.outsourcing.filter(r=>!r.quoteRemoved)){
  const shipDate=EO819.shippingDate(r);
  const id=JSON.stringify(['factory','supplier','buyer','season','style','mps','color'].map(k=>r[k]??'').concat([shipDate]));
  if(!groups.has(id))groups.set(id,{...r,shipDate,qty:0,members:[],fobDates:new Set(),mixed:new Set()});
  const g=groups.get(id);g.qty+=(Number(r.qty)||0);g.members.push(r.id);if(r.fob)g.fobDates.add(r.fob);
  for(const k of quoteEdits)if(String(g[k]??'')!==String(r[k]??'')){g.mixed.add(k);g[k]=''}
 }
 return [...groups.values()].filter(g=>g.members.some(id=>eligible.has(id))).map(g=>({...g,fob:[...g.fobDates].sort().join(', ')}));
};
const eoOldQuotePage=quotePage;
quotePage=function(){
 const original=eoOldQuotePage();
 const styles=[...new Set(data.outsourcing.map(r=>r.style).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
 const selected=quoteFilters.style?.length===1?quoteFilters.style[0]:'';
 const rowsShown=quoteView,sections=new Map();
 for(const r of rowsShown){
  const k=JSON.stringify([r.style,r.mps,r.shipDate]);
  if(!sections.has(k))sections.set(k,{style:r.style,mps:r.mps,date:r.shipDate,qty:0,colors:[]});
  const g=sections.get(k);g.qty+=Number(r.qty)||0;g.colors.push({color:r.color,qty:r.qty,proposed:r.proposedRate,negotiated:r.negotiatedRate,closed:r.closedRate});
 }
 const choose='<section class="eo-negotiation panel"><label><strong>'+T('Chọn Style để đàm phán giá','选择款号洽谈价格','Select Style to negotiate')+'</strong> <select onchange="eoPickStyle(this.value)"><option value="">'+T('Tất cả Style','全部款号','All Styles')+'</option>'+styles.map(s=>'<option value="'+esc(s)+'" '+(selected===s?'selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>';
 const table='<div class="eo-price-overview"><table class="mini"><thead><tr>'+[T('Style','款号','Style'),'MPS',T('Đợt xuất','交期','Shipment'),T('Màu','颜色','Color'),T('SL màu','颜色数量','Color qty'),T('Tổng đợt','批次数量','Batch qty'),T('Giá đề xuất','建议价','Proposed'),T('Giá đàm phán','洽谈价','Negotiated'),T('Giá chốt','最终价','Final')].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>';
 const fmt=x=>x===undefined||x===null||x===''?'—':esc(x);
 let body='';
 for(const s of sections.values())for(const [i,c] of s.colors.entries())
  body+='<tr><td>'+esc(s.style)+'</td><td>'+esc(s.mps)+'</td><td>'+esc(s.date)+'</td><td>'+esc(c.color)+'</td><td>'+fmt(c.qty)+'</td><td>'+(i===0?s.qty.toLocaleString():'')+'</td><td>'+fmt(c.proposed)+'</td><td>'+fmt(c.negotiated)+'</td><td>'+fmt(c.closed)+'</td></tr>';
 return choose+table+body+'</tbody></table></div><small>'+T('Giá có thể cập nhật trực tiếp ở bảng báo giá bên dưới.','可在下方报价表直接修改价格。','Edit rates directly in the quotation table below.')+'</small></section>'+original;
};
function eoPickStyle(style){if(style)quoteFilters.style=[style];else delete quoteFilters.style;render()}
function eoShipSchedule(records){
 const groups=EO819.groups(records);
 const count=groups.reduce((n,g)=>n+g.qty,0);
 let html='<section class="eo-shipment panel"><div class="eo-section-heading"><h3>'+T('Lịch xuất tổng hợp theo Style + MPS + Màu + Đợt','按款号工单颜色交期合并出货计划','Consolidated shipment schedule')+'</h3><strong>'+groups.length+' '+T('đợt','批','batches')+' · '+count.toLocaleString()+' '+T('chiếc','件','pcs')+'</strong></div>';
 for(const g of groups){
  const qty=g.qty.toLocaleString(),name=[g.style,g.mps,g.color,g.shipmentDate].map(x=>esc(x||'—')).join(' · ');
  const body=g.records.map(r=>'<tr><td>'+esc(r.po)+'</td><td>'+esc(r.fob||'')+'</td><td>'+esc(r.extendDate||'')+'</td><td>'+Number(r.qty||0).toLocaleString()+'</td></tr>').join('');
  const totals=operations.map((op,i)=>outputLabels()[i]+': '+EO819.total(g,op).toLocaleString()).join(' · ');
  html+='<details><summary><span>'+name+'<small class="eo-shipment-progress">'+esc(totals)+'</small></span><b>'+qty+' · '+g.records.length+' PO</b></summary><table class="mini"><thead><tr><th>PO</th><th>'+T('FOB ban đầu','原始FOB','Original FOB')+'</th><th>'+T('Ngày gia hạn','延期日期','Extended date')+'</th><th>'+T('Số lượng','数量','Qty')+'</th></tr></thead><tbody>'+body+'</tbody></table></details>';
 }
 return html+'</section>';
}
const eoOldTablePage=tablePage;
tablePage=function(){
 const original=eoOldTablePage();
 if(page==='outsourcing'&&planView==='table'){
  const shown=rows(page).filter(r=>schemas[page].every(f=>matchesExcelFilter(r,f)));
  return eoShipSchedule(shown)+original;
 }
 if(page!=='outsourcing')return original.replace('<button onclick="exportExcel()">','<button onclick="exportExcel(true)">'+T('Tải mẫu Excel','下载 Excel 模板','Download Excel template')+'</button> <button onclick="exportExcel()">');
 return original;
};
const eoOldOrderOverview=orderOverview;
orderOverview=function(){
 return eoOldOrderOverview().replace('<button onclick="document.querySelector(\'#uploadOrders\').click()">','<button onclick="exportExcel(true)">'+T('Tải mẫu Excel','下载 Excel 模板','Download Excel template')+'</button> <button onclick="document.querySelector(\'#uploadOrders\').click()">');
};
const eoOldDashboard=dashboard;
dashboard=function(){
 const original=eoOldDashboard();
 const factory=document.getElementById('factory')?.value||'';
 const plans=data.outsourcing.filter(r=>!factory||!r.factory||r.factory===factory);
 const groups=EO819.groups(plans),qty=groups.reduce((n,g)=>n+g.qty,0);
 const output=operations.map(op=>groups.reduce((n,g)=>n+EO819.total(g,op),0));
 const labels=[T('SL đặt gia công','外发订单数量','Subcontract order qty'),...outputLabels()];
 const values=[qty,...output],colors=['#dce7ff','#dceff9','#e8ddff','#def4e9'];
 const cards=values.map((v,i)=>'<div class="summary-kpi" style="border-color:'+colors[i]+'"><div><small>'+labels[i]+'</small><b>'+v.toLocaleString()+'</b><small>'+(i===0?T('Tổng kế hoạch','订单计划总量','Planned total'):(qty?(100*v/qty).toFixed(1)+'% '+T('kế hoạch','计划','of plan'):'—'))+'</small></div></div>').join('');
 return '<section class="eo-production-kpi panel"><div class="eo-section-heading"><h3>'+T('Tiến độ gia công — từ sản lượng theo ngày','外发生产进度 — 按日产量统计','Subcontract progress — daily production ledger')+'</h3><button onclick="planView=\'gantt\';go(\'outsourcing\')">'+T('Xem Gantt','查看甘特图','View Gantt')+'</button></div><div class="summary-grid">'+cards+'</div></section>'+original;
};
const eoOriginalValuePopup=valuePopup;
valuePopup=function(event,key,title,map,state){
 event.stopPropagation();closeExcelFilter();
 const keys=[...map.keys()].sort((a,b)=>String(map.get(a)).localeCompare(String(map.get(b)),document.documentElement.lang,{numeric:true}));
 const selected=new Set(Object.hasOwn(state,key)?state[key]:keys);
 const p=document.createElement('section');p.id='excelFilterPopup';p.setAttribute('role','dialog');p.setAttribute('aria-label',title);
 p.innerHTML='<strong></strong><input type="search"><label class="ef-all"><input type="checkbox"><span></span></label><div class="ef-list"></div><div class="ef-buttons"><button data-clear type="button"></button><button data-close type="button"></button></div>';
 document.body.append(p);p.querySelector('strong').textContent=title;
 const q=p.querySelector('input[type=search]'),all=p.querySelector('.ef-all input'),list=p.querySelector('.ef-list');
 q.placeholder=T('Tìm giá trị...','搜索选项...','Search values...');
 p.querySelector('.ef-all span').textContent=T('Chọn tất cả đang tìm','全选搜索结果','Select all matching');
 const matching=()=>keys.filter(k=>String(map.get(k)||T('(Trống)','(空)','(Blanks)')).toLocaleLowerCase().includes(q.value.toLocaleLowerCase()));
 const commit=()=>{if(selected.size===keys.length)delete state[key];else state[key]=[...selected];render()};
 function paint(){
  list.replaceChildren();
  for(const k of matching()){
   const row=document.createElement('label'),check=document.createElement('input'),txt=document.createElement('span');
   check.type='checkbox';check.checked=selected.has(k);txt.textContent=map.get(k)||T('(Trống)','(空)','(Blanks)');
   check.onchange=()=>{if(check.checked)selected.add(k);else selected.delete(k);sync();commit()};
   row.append(check,txt);list.append(row);
  }
  sync();
 }
 function sync(){const a=matching(),n=a.filter(k=>selected.has(k)).length;all.checked=a.length>0&&n===a.length;all.indeterminate=n>0&&n<a.length;all.disabled=!a.length}
 q.oninput=paint;
 all.onchange=()=>{for(const k of matching())if(all.checked)selected.add(k);else selected.delete(k);paint();commit()};
 p.querySelector('[data-clear]').textContent=T('Bỏ lọc cột','清除此列筛选','Clear column filter');
 p.querySelector('[data-close]').textContent=T('Đóng','关闭','Close');
 p.querySelector('[data-clear]').onclick=()=>{selected.clear();keys.forEach(k=>selected.add(k));q.value='';paint();commit()};
 p.querySelector('[data-close]').onclick=closeExcelFilter;
 paint();
 const rect=event.currentTarget.getBoundingClientRect();
 p.style.left=Math.max(8,Math.min(rect.left,innerWidth-p.offsetWidth-8))+'px';
 p.style.top=Math.max(8,Math.min(rect.bottom+4,innerHeight-p.offsetHeight-8))+'px';
 q.focus();
};
function eoProductionRows(records,mode=outputMode){
 const daily=mode==='day',day=productionDay||today(),month=gantMonth||day.slice(0,7);
 const ndays=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
 const days=Array.from({length:ndays},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
 const groups=EO819.groups(records),names=outputLabels(),results=[];
 for(const g of groups)for(const [i,op] of operations.entries()){
  const entries=EO819.outputRows(g,op);
  const one=entries.find(e=>e.date===day);
  const sizes=EO819.sizeKeys.map(k=>one?.sizes?.[k]??'');
  const amount=dates=>entries.filter(e=>dates.includes(e.date)).reduce((n,e)=>n+Object.values(e.sizes||{}).reduce((x,y)=>x+(Number(y)||0),0),0);
  const cells=daily?sizes:days.map(d=>amount([d])||'');
  const total=daily?cells.reduce((n,x)=>n+(Number(x)||0),0):amount(days);
  results.push({g,op,date:day,month,days,cells,total,values:daily?[day,g.style,g.mps,g.color,g.shipmentDate,g.qty,names[i],...cells]:[month,g.style,g.mps,g.color,g.shipmentDate,g.qty,names[i],...cells,total]});
 }
 return results;
}
productionGantt=function(records){
 const daily=outputMode==='day',day=productionDay||today(),month=gantMonth||day.slice(0,7),all=eoProductionRows(records);
 const count=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
 const days=Array.from({length:count},(_,i)=>String(i+1).padStart(2,'0'));
 const base=[T('Ngày sản xuất','生产日期','Production date'),'Style','MPS',T('Màu','颜色','Color'),T('Đợt xuất','交期','Shipment date'),T('SL đặt hàng','订单量','Order qty'),T('Công đoạn','工序','Operation')];
 const headers=[...(daily?base:[T('Tháng','月份','Month'),...base.slice(1)]),...(daily?EO819.sizeKeys.map(s=>s==='XXS'?'2XS':s):[...days,T('Tổng tháng','月合计','Month total')])];
 const keys=['date','style','mps','color','shipmentDate','qty','op',...(daily?EO819.sizeKeys:days.concat('total'))];
 const facet=outputFilters[daily?'day':'month'];facetData(all.map(r=>r.values),keys,headers,facet);
 const shown=all.filter(r=>facetMatch(r.values)),counts=[0,0,0],rowsHtml=[];
 for(const item of shown){
  const {g,op,cells,total}=item,index=operations.indexOf(op);counts[index]+=total;
  const pick=JSON.stringify([g.id,g.mps,g.shipmentDate,g.color,op,daily?day:month]);
  let str='<tr class="daily-line op-'+op+'"><td class="row-select"><input class="output-pick" type="checkbox" value="'+esc(pick)+'" '+(!total?'disabled':'')+' onchange="outputSelection()"></td><td><button class="output-trash" '+(!total?'disabled':'')+' onclick="removeOutputSelection(this)" title="'+T('Xóa','删除','Delete')+'">'+trashIcon()+'</button></td>';
  for(let i=0;i<7;i++)str+='<td>'+esc(item.values[i])+'</td>';
  for(let i=0;i<cells.length;i++){
   const value=cells[i];
   if(daily)str+='<td><input class="daily-cell" inputmode="numeric" value="'+esc(value)+'" data-group="'+esc(g.id)+'" data-op="'+op+'" data-date="'+day+'" data-size="'+EO819.sizeKeys[i]+'" aria-label="'+esc(g.style+' '+g.mps+' '+g.color+' '+g.shipmentDate+' '+EO819.sizeKeys[i])+'"></td>';
   else str+='<td>'+(Number(value)>0?'<button class="day-mark" onclick="openOutputDay(\''+month+'-'+days[i]+'\')">'+Number(value).toLocaleString()+'</button>':'')+'</td>';
  }
  if(!daily)str+='<td><b>'+total.toLocaleString()+'</b></td>';
  rowsHtml.push(str+'</tr>');
 }
 const first=['','',...headers].map((h,i)=>'<th '+(i>1?'data-col="'+esc(keys[i-2])+'"':'')+'>'+esc(h)+(i>1?facetButton(i-2):'')+'</th>').join('');
 const sums=operations.map((op,i)=>'<span>'+outputLabels()[i]+': <b>'+counts[i].toLocaleString()+'</b></span>').join('');
 const migrationNote=data.outputMigrationCollisions?'<p class="eo-migration-warning" role="status">'+T('Cần đối chiếu: có ','需核对：存在 ','Review legacy output: ')+data.outputMigrationCollisions+T(' ô sản lượng cũ trùng giữa các PO. Dữ liệu gốc được giữ nguyên và đã sao lưu tại trình duyệt.',' 个跨PO重复产量记录。原始数据已保留。',' overlapping legacy PO-size entries. Original records are retained in browser storage.')+'</p>':'';
 const control='<div class="eo-output-controls"><div class="eo-mode"><button class="'+(daily?'active':'')+'" onclick="outputMode=\'day\';render()">'+T('Theo ngày','按天','Daily')+'</button><button class="'+(!daily?'active':'')+'" onclick="outputMode=\'month\';render()">'+T('Theo tháng','按月','Monthly')+'</button></div><label>'+T('Ngày','日期','Date')+' <input type="date" value="'+esc(day)+'" onchange="productionDay=this.value;gantMonth=this.value.slice(0,7);render()"></label><label>'+T('Tháng','月份','Month')+' <input type="month" value="'+esc(month)+'" onchange="gantMonth=this.value;render()"></label><div class="eo-production-totals">'+sums+'</div></div>';
 return '<section class="panel" id="production-grid"><h3>'+T('Sản lượng theo nhóm đợt xuất — không nhân số lượng theo PO','按交期批次录入产量 — 不重复计算PO','Production by shipment group — no PO duplication')+'</h3>'+migrationNote+control+'<div class="output-scroll"><table class="mini" data-layout="output-'+outputMode+'" onchange="gridChange(event)" onpaste="gridPaste(event)" onkeydown="gridKey(event)"><thead><tr><th class="row-select"><input id="output-all" type="checkbox" onchange="outputSelection(this.checked)"></th><th>'+T('Thao tác','操作','Actions')+'</th>'+headers.map((h,i)=>'<th data-col="'+esc(keys[i])+'">'+esc(h)+facetButton(i)+'</th>').join('')+'</tr></thead><tbody>'+rowsHtml.join('')+'</tbody></table></div><div class="eo-output-footer"><button class="bulk-delete" id="output-remove" disabled onclick="removeOutputSelection()">'+T('Xóa sản lượng đã chọn','删除所选产量','Delete selected output')+'</button><span id="output-count"></span></div></section>';
};
removeOutputSelection=function(button){
 const boxes=button?[button.closest('tr')?.querySelector('.output-pick')].filter(Boolean):[...document.querySelectorAll('#production-grid .output-pick:checked')];
 const selected=boxes.map(b=>JSON.parse(b.value));if(!selected.length)return;
 if(!confirm(T('Xóa sản lượng đã chọn?','删除所选产量？','Delete selected production entries?')))return;
 const removed=data.outputLedger.filter(e=>!selected.some(([id,, , ,op,period])=>
  EO819.groupId({...e,extendDate:e.shipmentDate})===id&&e.op===op&&(e.date===period||e.date.slice(0,7)===period)));
 const next={...data,outputLedger:removed};
 try{localStorage.setItem('eo-v1',JSON.stringify(next));data=next;render()}catch(e){alert(e.message)}
};
productionExport=function(template=false){
 const daily=outputMode==='day',day=productionDay||today(),month=gantMonth||day.slice(0,7);
 const ndays=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
 const days=Array.from({length:ndays},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
 const raw=rows('outsourcing').filter(r=>schemas.outsourcing.every(f=>matchesExcelFilter(r,f)));
 const all=eoProductionRows(raw);
 const filter=outputFilters[daily?'day':'month'];
 const cols=['Style','MPS',T('Màu','颜色','Color'),T('Đợt xuất','交期','Shipment date'),T('SL đặt hàng','订单量','Order qty'),T('Công đoạn','工序','Operation')];
 const headings=daily?[T('Ngày sản xuất','生产日期','Production date'),...cols,...EO819.sizeKeys.map(s=>s==='XXS'?'2XS':s)]:[T('Tháng','月份','Month'),...cols,...days.map(d=>d.slice(-2)),T('Tổng tháng','月合计','Monthly total')];
 const columns=headings.map((heading,i)=>({k:i,l:[heading,heading,heading],t:i>=7?'number':'text'}));
 const records=all.filter(item=>{const arr=item.values;return Object.entries(filter).every(([k,allowed])=>{const pos=['date','style','mps','color','shipmentDate','qty','op',...(daily?EO819.sizeKeys:days.map(d=>d.slice(-2)).concat('total'))].indexOf(k);return pos<0||allowed.includes(String(arr[pos]??''))})}).map(item=>{
  const fields=item.values.slice();
  if(template&&daily)for(let j=7;j<fields.length;j++)fields[j]='';
  return fields;
 });
 return {fields:columns,records,name:daily?T('Sản lượng ngày','日产量','Daily output'):T('Sản lượng tháng','月产量','Monthly output'),filename:(daily?'San_luong_ngay_':'San_luong_thang_')+(daily?day:month)+'.xlsx'};
};
const eoOriginalRender=render;
render=function(){
 eoOriginalRender();
 document.querySelectorAll('#nav button,#tabs button').forEach(btn=>{
  if((btn.getAttribute('onclick')||'').includes("go('tasks')"))btn.remove();
 });
 const size=localStorage.getItem('eo-text-size')||'medium';
 document.body.classList.toggle('eo-compact',size==='small');
 if(size==='small')document.body.classList.add('nav-small');
};
render();
