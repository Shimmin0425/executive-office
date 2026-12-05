function trashIcon(){return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 9v8m4-8v8"/></svg>'}

function outputSelection(all){
 const boxes=[...document.querySelectorAll('#production-grid .output-pick:not(:disabled)')];
 if(typeof all==='boolean')for(const b of boxes)b.checked=all;
 const n=boxes.filter(b=>b.checked).length,master=document.getElementById('output-all');
 master.disabled=!boxes.length;for(const b of boxes)b.closest('tr').classList.toggle('row-selected',b.checked);master.checked=!!n&&n===boxes.length;master.indeterminate=n>0&&n<boxes.length;
 document.getElementById('output-remove').disabled=!n;
 document.getElementById('output-count').textContent=T('Đã chọn ','已选 ','Selected ')+n;
}
function withoutOutput(records,selection){
 const affected=new Map();
 for(const [id,mps,po,color,op,period] of selection){if(!affected.has(id))affected.set(id,new Map());const map=affected.get(id),key=JSON.stringify([mps,po,color]);if(!map.has(key))map.set(key,[]);map.get(key).push([op,period])}
 return records.map(row=>{
 const map=affected.get(row.id);if(!map)return row;
 const touched=new Set(),entries=[];
 for(const orig of row.dailyOutput||[]){
 const key=JSON.stringify(['mps','po','color'].map(k=>outputDim(row,orig,k))),choices=map.get(key)||[];
 let entry=orig;for(const [op,period] of choices)if((orig.date===period||orig.date.slice(0,7)===period)&&Object.hasOwn(entry,op)){
 if(entry===orig)entry={...orig};delete entry[op];touched.add(op);
 }
 if(entry===orig||operations.some(op=>Object.hasOwn(entry,op)))entries.push(entry);
 }
 if(!touched.size)return row;const next={...row,dailyOutput:entries};
 for(const op of touched){const a=actualOutput(next,op);next[op+'ActualQty']=a.total;next[op+'Actual']=a.date}return next;
 });
}
function removeOutputSelection(button){
 const selected=(button?[button.closest('tr').querySelector('.output-pick')]:[...document.querySelectorAll('#production-grid .output-pick:checked')]).map(b=>JSON.parse(b.value));
 if(!selected.length)return;
 const labels=[...new Set(selected.map(x=>outputLabels()[operations.indexOf(x[4])]))].join(', '),period=selected[0][5];
 if(!confirm(T('Xóa sản lượng tất cả size của '+selected.length+' dòng đã chọn','删除所选 '+selected.length+' 行的全部尺码产量','Delete all sizes of output for '+selected.length+' selected rows')+' · '+period+' · '+labels+'?'))return;
 const next={...data,outsourcing:withoutOutput(data.outsourcing,selected)};
 try{localStorage.setItem('eo-v1',JSON.stringify(next));data=next;render()}catch(error){alert(error.message)}
}

function childNames(){return {table:T('Bảng kế hoạch','计划表','Plan table'),pricing:T('Bảng giá gia công','外发加工报价','Subcontract pricing'),gantt:'Gantt'}}
function openChild(key){planView=key;go('outsourcing')}
function dailySheetEdits(rr){
 const normalize=v=>String(v??'').trim().toLowerCase(),headers=(rr[0]||[]).map(normalize),index=(...names)=>headers.findIndex(h=>names.map(normalize).includes(h));
 const date=index('Ngày','日期','Date'),style=index('Style','款号'),mps=index('MPS'),color=index('Màu','颜色','Color'),op=index('Công đoạn','工序','Operation'),plan=index('Plan ID'),po=index('PO');
 const sizes=headers.map((h,i)=>({i,size:h.toUpperCase()==='2XS'?'XXS':h.toUpperCase()})).filter(x=>garmentSizes.includes(x.size));
 if([date,style,mps,color,op].includes(-1)||!sizes.length)throw Error(T('Cần dùng mẫu sản lượng theo ngày','请使用日产量模板','Use the daily output template'));
 const edits=[],seen=new Set(),days=new Set();
 for(const [n,line] of rr.slice(1).entries()){
 const v=i=>String(line[i]??'').trim();
 if(!v(date)&&(!line.some(x=>String(x??'').trim())||/^(Tổng|合计|Total)\s*·/i.test(v(op))))continue;
 const opIndex=[['Cắt','裁剪','Cut'],['May','车缝','Sewn','Sewing'],['Đóng thùng','装箱','Packed','Packing']].findIndex(names=>names.map(normalize).includes(normalize(v(op))));
 const raw=v(date),day=/^\d+(\.\d+)?$/.test(raw)?new Date(Date.UTC(1899,11,30)+Math.floor(+raw)*86400000).toISOString().slice(0,10):planValue({t:'date',l:['Ngày','日期','Date']},raw);
 if(!day||!v(mps)||!v(color)||opIndex<0)throw Error(T('Kiểm tra dòng ','请检查行 ','Check row ')+(n+2));
 for(const {i,size} of sizes){if(!v(i))continue;
 const matches=data.outsourcing.filter(r=>(!v(plan)||String(r.id)===v(plan))&&String(r.mps??'').trim()===v(mps)&&String(r.color??'').trim()===v(color)&&(!v(style)||r.style===v(style))&&(!v(po)||String(r.po)===v(po)));
 const sized=matches.filter(r=>normalize(r.size).replace(/^2xs$/,'xxs')===normalize(size));const candidates=sized.length?sized:matches.filter(r=>!r.size||v(plan));
 if(candidates.length!==1)throw Error('MPS '+v(mps)+' · '+v(color)+' · '+size+' · '+T('cần xác định đúng một dòng kế hoạch (Plan ID)','需唯一匹配计划行','requires one matching Plan ID'));
 const r=candidates[0],key=JSON.stringify([String(r.mps).trim(),String(r.po??'').trim(),String(r.color).trim(),size]),operation=operations[opIndex],signature=JSON.stringify([r.id,day,key,operation]);
 if(seen.has(signature))throw Error(T('Trùng sản lượng tại dòng ','重复日产量行 ','Duplicate production entry at row ')+(n+2));seen.add(signature);days.add(day);edits.push([{dataset:{id:r.id,key,op:operation,date:day}},v(i)]);
 }}
 return {edits,days};
}

function applyTextSize(size){
 const scale={small:0.92,medium:1,large:1.18};if(!Object.hasOwn(scale,size))size='medium';
 document.documentElement.style.setProperty('--text-scale',scale[size]);localStorage.setItem('eo-text-size',size);
}
function fontControl(){
 const el=document.querySelector('#textSize');if(!el)return;
 const label=T('Cỡ chữ','字号','Text size');el.setAttribute('aria-label',label);el.title=label;
 el.innerHTML=[['small',T('Nhỏ','小','Small')],['medium',T('Vừa','中','Medium')],['large',T('To','大','Large')]].map(([k,v])=>'<option value="'+k+'">'+label+' · '+v+'</option>').join('');
 el.value=localStorage.getItem('eo-text-size')||'medium';applyTextSize(el.value);
}
function quoteToolbar(count,ready){
 const percent=count?Math.round(ready*100/count):0;
 return `<div class="quote-progress"><span>${T('Tỷ lệ hoàn thành báo giá','报价完成率','Quotation completion')}</span><progress value="${ready}" max="${count||1}"></progress><b>${percent}%</b><small>${ready}/${count}</small></div>
 <div class="toolbar"><div><button class="primary" onclick="edit()">＋ ${T('Thêm mới','新增','Add new')}</button> <button onclick="saveQuoteData()">${T('Lưu dữ liệu','保存数据','Save data')}</button>
 <button onclick="exportExcel(true)">${T('Tải mẫu nhập Excel','下载导入模板','Download Excel template')}</button> <button onclick="document.querySelector('#qfile').click()">${T('Nhập Excel','导入 Excel','Import Excel')}</button><input hidden id="qfile" type="file" accept=".xlsx" onchange="importOrders(this.files[0]);this.value=''">
 <button onclick="exportExcel()">${T('Xuất Excel','导出 Excel','Export Excel')}</button> <button onclick="resetQuotes()">${T('Bỏ lọc','清除筛选','Clear filters')}</button>
 <button id="qBulk" onclick="bulkQuote()">${T('Sửa hàng đã chọn','批量编辑','Edit selected')}</button> <button id="qDelete" onclick="removeQuotes()">${T('Xóa lựa chọn','批量删除','Delete selected')}</button> <span id="qCount" aria-live="polite"></span></div>
 <small>${T('◇ Ghim cột · Kéo mép cột để đổi độ rộng · Nhập giá trực tiếp trong ô','◇ 冻结列 · 拖动列边调整宽度 · 直接输入单价','◇ Pin column · Drag edge to resize · Enter rates in cells')}</small></div>`;
}
function resetQuotes(){filters={};quickQuery='';quoteFilters={};chosenQuotes.clear();document.getElementById('factory').value='';render()}
function syncQuotes(){
 const count=quoteView.filter(g=>chosenQuotes.has(g.id)).length,all=document.querySelector('#qAll');if(!all)return;
 all.checked=count>0&&count===quoteView.length;all.indeterminate=count>0&&count<quoteView.length;
 for(const id of ['qBulk','qDelete'])document.getElementById(id).disabled=!count;
 document.getElementById('qCount').textContent=T('Đã chọn ','已选 ','Selected ')+count;
}
function saveQuoteData(){try{localStorage.setItem('eo-v1',JSON.stringify(data));alert(T('Đã lưu dữ liệu','已保存数据','Data saved'))}catch(e){alert(e.message)}}
function bulkQuote(){
 const selected=quoteView.filter(g=>chosenQuotes.has(g.id));if(!selected.length)return;
 const ids=new Set(selected.flatMap(g=>g.members)),m=document.getElementById('modal'),fields=tabFields().filter(f=>quoteEdits.has(f.k));
 m.innerHTML='<header><h2>'+T('Sửa hàng đã chọn','批量编辑','Edit selected')+' ('+selected.length+')</h2><button onclick="modal.close()">×</button></header><form><label>'+T('Cột','字段','Column')+' <select name="column">'+fields.map(f=>'<option value="'+f.k+'">'+esc(tr(f.l))+'</option>').join('')+'</select></label> <label data-value></label> <button class="primary">'+T('Lưu','保存','Save')+'</button></form>';
 const form=m.querySelector('form'),col=form.elements.column;
 function input(){const k=col.value;form.querySelector('[data-value]').innerHTML=k==='garmentType'?garmentSelect(k,'','name="entry"'):'<input name="entry" type="'+(k==='quoteNo'?'text':'number')+'" min="0" step="any">'}
 col.onchange=input;input();form.onsubmit=e=>{e.preventDefault();try{quoteWrite(ids,{[col.value]:form.elements.entry.value});m.close()}catch(err){alert(err.message)}};m.showModal();
}

let facetRows=[],facetKeys=[],facetTitles=[],facetState={};
function facetData(rows,keys,titles,state){facetRows=rows;facetKeys=keys;facetTitles=titles;facetState=state}
function facetMatch(values,except=-1){return facetKeys.every((key,i)=>i===except||!Object.hasOwn(facetState,key)||facetState[key].includes(String(values[i]??'')))}
function facetOpen(event,index){
 const key=facetKeys[index],values=new Set(facetRows.filter(row=>facetMatch(row,index)).map(row=>String(row[index]??'')));
 for(const value of facetState[key]||[])values.add(value);
 valuePopup(event,key,facetTitles[index],new Map([...values].map(v=>[v,v])),facetState);
}
function facetButton(i){
 const active=Object.hasOwn(facetState,facetKeys[i]);
 return `<button class="excel-filter ${active?'filtered':''}" onclick="facetOpen(event,${i})">${T('Lọc','筛选','Filter')}${active?' ('+facetState[facetKeys[i]].length+')':''} ▾</button>`;
}
let sheetLayouts={};try{sheetLayouts=JSON.parse(localStorage.getItem('eo-sheet-layouts')||'{}')||{}}catch{}
function bindSheet(){
 const table=document.querySelector('table[data-layout]');if(!table)return;
 const scope=table.dataset.layout,layout=sheetLayouts[scope]||={},headers=[...table.tHead.rows[0].cells];
 const saveLayout=()=>localStorage.setItem('eo-sheet-layouts',JSON.stringify(sheetLayouts));
 const keys=headers.map(h=>h.dataset.col||''),width=keys.map((key,i)=>layout[key]?.width||(+headers[i].dataset.width||135));
 const cols=document.createElement('colgroup');for(const w of width){let c=document.createElement('col');c.style.width=w+'px';cols.append(c)}table.prepend(cols);
 const cells=keys.map(()=>[]);for(const row of table.rows)for(let i=0;i<row.cells.length;i++)cells[i]?.push(row.cells[i]);
 function apply(){let left=0;Object.assign(table.style,{tableLayout:'fixed',borderSpacing:'0',minWidth:'0',maxWidth:'none',width:width.reduce((a,b)=>a+b,0)+'px'});keys.forEach((key,i)=>{
  cols.children[i].style.width=width[i]+'px';const pinned=key&&layout[key]?.pin;
  for(const cell of cells[i]){cell.style.width=width[i]+'px';cell.style.minWidth='0';cell.style.maxWidth=width[i]+'px';if(pinned){cell.style.position='sticky';cell.style.left=left+'px';cell.style.zIndex=cell.closest('thead')?'7':'3';cell.style.background='#edf2ff'}else{cell.style.left='';cell.style.zIndex='';if(!cell.closest('thead'))cell.style.position='';cell.style.background=''}}
  if(pinned)left+=width[i];
 })}
 headers.forEach((h,i)=>{const key=keys[i];if(!key)return;h.style.position='sticky';const pin=document.createElement('button');pin.className='pin';pin.textContent=layout[key]?.pin?'◆':'◇';pin.title=T('Ghim / bỏ ghim','冻结 / 取消冻结','Freeze / unfreeze');pin.onclick=()=>{layout[key]={...layout[key],pin:!layout[key]?.pin};pin.textContent=layout[key].pin?'◆':'◇';saveLayout();apply()};h.prepend(pin);
 const grip=document.createElement('span');grip.className='resize';grip.style.touchAction='none';h.append(grip);
 grip.onpointerdown=e=>{e.preventDefault();grip.setPointerCapture(e.pointerId);const start=e.clientX,w=width[i];grip.onpointermove=p=>{width[i]=Math.max(64,w+p.clientX-start);apply()};grip.onpointerup=grip.onpointercancel=()=>{layout[key]={...layout[key],width:width[i]};saveLayout();grip.onpointermove=null}};
 });apply();
}

const quoteCols='factory supplier buyer season style mps color qty cutSam sewSam packSam agreedCut agreedSew agreedPack quoteCM washCost quoteNo contractRate quoteProfit quotePct'.split(' ');
const quoteLabels=['CUT SAM','SEW SAM','PACK SAM','Cut Cost','Sew Cost','Pack Cost','CM Cost','Washing Cost','Quotation No'];
const quoteEdits=new Set(['cutSam','sewSam','packSam','agreedCut','agreedSew','agreedPack','washCost','quoteNo','contractRate','quoteCM','garmentType']);
function productionStates(){return {todo:L('Chờ sản xuất','待生产','Waiting for production'),doing:L('Đang sản xuất','生产中','In production'),done:statuses.done,hold:statuses.hold}}
function quoteMetric(r,k){
 const costs=['agreedCut','agreedSew','agreedPack'];
 if(!hasRate(r.quoteCM))return '';
 const cm=Number(r.quoteCM);
 if(k==='quoteCM')return cm;
 if(!hasRate(r.washCost)||!hasRate(r.contractRate))return '';
 const delta=Number(r.contractRate)-cm-Number(r.washCost);
 return k==='quotePct'?(+r.contractRate?(delta/r.contractRate*100).toFixed(2)+'%':''):hasRate(r.qty)?rounded(delta*r.qty):'';
}
function quoteGroups(){
 const groups=new Map();
 const eligible=new Set(rows('outsourcing').filter(r=>schemas.outsourcing.every(f=>matchesExcelFilter(r,f))).map(r=>r.id));for(const r of data.outsourcing.filter(r=>!r.quoteRemoved)){
  const key=JSON.stringify(['factory','supplier','buyer','season','style','mps','color','extendDate'].map(k=>r[k]??''));
  if(!groups.has(key))groups.set(key,{...r,qty:0,members:[],fobDates:new Set(),mixed:new Set()});
  const g=groups.get(key);g.qty+=Number(r.qty)||0;g.members.push(r.id);if(r.fob)g.fobDates.add(r.fob);
  for(const k of quoteEdits)if(String(g[k]??'')!==String(r[k]??'')){g.mixed.add(k);g[k]=''}
 }
 return [...groups.values()].filter(g=>g.members.some(id=>eligible.has(id))).map(g=>({...g,fob:[...g.fobDates].sort().join(', ')}));
}

const garmentTypes=['Quần','Áo polo','Áo cổ tròn','Áo khoác','Áo nỉ','Áo nỉ có mũ','Váy','Sơ mi'];
let quoteView=[],quoteFilters={};const chosenQuotes=new Set();
function garmentSelect(k,v,attrs=''){return '<select '+attrs+'><option></option>'+garmentTypes.map(t=>'<option '+(v===t?'selected':'')+'>'+t+'</option>').join('')+'</select>'}
function quoteWrite(ids,patch){
 const next={...data,outsourcing:data.outsourcing.map(r=>ids.has(r.id)?{...r,...patch}:r)};
 localStorage.setItem('eo-v1',JSON.stringify(next));data=next;render();
}
function removeQuotes(index){
 const ids=new Set(index==null?quoteView.filter(g=>chosenQuotes.has(g.id)).flatMap(g=>g.members):quoteView[index].members);
 if(ids.size&&confirm(T('Xóa báo giá đã chọn? Kế hoạch và sản lượng vẫn được lưu.','删除所选报价？计划和产量将保留。','Remove selected quotes? Plans and output are retained.')))quoteWrite(ids,{quoteRemoved:true});
}
function garmentDrawing(type){
 const paths=['M22 9h36l5 60H44l-4-37-5 37H17z','M24 16l10-7 6 5 6-5 10 7 15 10-8 12-8-5v34H25V33l-8 5-8-12z M33 10l2 13 5-7 5 7 2-13 M40 16v13','M25 14l8-3q7 12 14 0l8 3 16 13-9 11-8-6v35H26V32l-8 6-9-11z','M26 15l9-7 10 1 10 7 15 44-13 5-8-26 4 29H26l4-30-9 27-12-5z M40 10v56','M26 15l8-4q6 8 12 0l9 5 15 44-12 4-8-26 2 29H27l2-29-8 26-12-4z','M25 22l5-8q10-22 21 0l4 8 16 37-12 5-9-23 2 26H27l3-26-10 23-11-5z M30 16q10 16 21 0','M31 9l9 5 9-5 6 15-8 8 15 36H18l15-36-8-8z','M26 15l9-6 5 5 6-5 9 6 15 39-12 5-8-23 3 31H26l3-31-8 23-12-5z M40 14v51 M34 10l1 12 5-8 5 8 1-12'];
 if(!garmentTypes.includes(type))type='Áo cổ tròn';return '<svg viewBox="0 0 80 80" width="100" height="100"><path fill="#dcdcf8" stroke="#596b9c" stroke-width="2" d="'+paths[Math.max(0,garmentTypes.indexOf(type))]+'"/></svg>';
}
function quotePage(){
 const ordered=tabFields(),all=quoteGroups(),values=all.map(g=>ordered.map(f=>val(g,f)));facetData(values,ordered.map(f=>f.k),ordered.map(f=>tr(f.l)),quoteFilters);quoteView=all.filter((g,i)=>facetMatch(values[i]));
 const groups=quoteView,ids=new Set(groups.flatMap(g=>g.members)),plans=data.outsourcing.filter(r=>ids.has(r.id)),priced=groups.filter(g=>hasRate(quoteMetric(g,'quoteProfit'))),profit=priced.reduce((n,g)=>n+quoteMetric(g,'quoteProfit'),0),sales=priced.reduce((n,g)=>n+g.contractRate*g.qty,0);
 const stats=[[T('Đơn vị gia công','加工厂','Subcontractors'),new Set(groups.map(g=>g.supplier).filter(Boolean)).size],['Style',new Set(groups.map(g=>g.style).filter(Boolean)).size],['MPS',new Set(groups.map(g=>g.mps).filter(Boolean)).size],[T('SL đặt hàng','订单量','Order qty'),plans.reduce((n,r)=>n+(+r.qty||0),0)],[T('Lãi/lỗ dự kiến','预计盈亏','Expected profit'),priced.length?rounded(profit):'—'],['% '+T('Lãi/lỗ','盈亏','Margin'),sales?(100*profit/sales).toFixed(2)+'%':'—']];
 return planTabs()+summaryFilters()+'<div class="summary-grid">'+stats.map(([l,v])=>'<div class="summary-kpi"><small>'+l+'</small><b>'+esc(v)+'</b></div>').join('')+'</div>'+quoteToolbar(groups.length,priced.length)+'<style>.garment-preview span{display:none;position:absolute;background:white;border:1px solid #ccd;border-radius:12px;z-index:10}.garment-preview:hover span,.garment-preview:focus span{display:block}</style><div class="tablewrap"><table data-layout="quotes"><thead><tr><th data-width="40"><input id="qAll" type="checkbox" '+(groups.length&&groups.every(g=>chosenQuotes.has(g.id))?'checked':'')+' onchange="quoteView.forEach(g=>this.checked?chosenQuotes.add(g.id):chosenQuotes.delete(g.id));render()"></th><th data-width="90">'+T('Thao tác','操作','Actions')+'</th>'+ordered.map((f,i)=>`<th data-col="${f.k}">${esc(tr(f.l))}${facetButton(i)}</th>`).join('')+'</tr></thead><tbody>'+groups.map((g,i)=>`<tr><td><input type="checkbox" ${chosenQuotes.has(g.id)?'checked':''} onchange="this.checked?chosenQuotes.add(quoteView[${i}].id):chosenQuotes.delete(quoteView[${i}].id);syncQuotes()"></td><td><div class="actions"><button title="${T('Xem chi tiết','查看明细','View details')}" aria-label="${T('Xem chi tiết','查看明细','View details')}" onclick="quoteDetail(${i})">${viewEye()}</button><button title="${T('Xóa','删除','Delete')}" aria-label="${T('Xóa','删除','Delete')}" onclick="removeQuotes(${i})">${trashIcon()}</button></div></td>`+ordered.map((f,j)=>{let v=val(g,f),k=f.k,attrs=`data-ids="${esc(JSON.stringify(g.members))}" data-key="${k}" onchange="saveQuoteCell(this)"`;let content=k==='garmentType'?garmentSelect(k,v,attrs):quoteEdits.has(k)?`<input style="width:90%" type="${k==='quoteNo'?'text':'number'}" min="0" step="any" value="${esc(g[k]??'')}" placeholder="${g.mixed.has(k)?T('Nhiều giá trị','多个值','Mixed'):''}" ${attrs}>`:k==='style'?`<b class="garment-preview" tabindex="0">${esc(v)}<span>${garmentDrawing(g.garmentType)}</span></b>`:esc(v);
 return '<td>'+content+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>';
}
function quoteResize(e,k){e.preventDefault();const cell=e.target.parentNode,w=cell.offsetWidth,x=e.clientX;const move=p=>{widths['q'+k]=Math.max(85,w+p.clientX-x);cell.style.minWidth=widths['q'+k]+'px'};const up=()=>{window.removeEventListener('pointermove',move);render()};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up,{once:true})}
function viewEye(){return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12Q12-4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>'}
function quoteDetail(i){const g=quoteView[i],m=document.getElementById('modal');m.innerHTML='<header><h2>'+esc(g.style)+' · '+esc(g.mps)+'</h2><button onclick="modal.close()">×</button></header><div class="fields">'+tabFields().map(f=>'<label>'+tr(f.l)+'<strong>'+esc(val(g,f))+'</strong></label>').join('')+'</div>';m.showModal()}
function saveQuoteCell(input){
 if(!input.reportValidity()){input.value=input.defaultValue;return}
 const ids=new Set(JSON.parse(input.dataset.ids)),key=input.dataset.key,value=input.value;
 const next={...data,outsourcing:data.outsourcing.map(r=>ids.has(r.id)?{...r,[key]:value}:r)};
 try{localStorage.setItem('eo-v1',JSON.stringify(next));data=next;render()}catch(e){alert(e.message);input.value=input.defaultValue}
}

const planKeys=["factory","supplier","season","buyer","style","mps","po","color","label","qty","fob","extendDate","status","fabricStatus","trimStatus","cutPlan","cutPlanQty","cutActual","cutActualQty","planCutShort","planCutPct","sewPlan","sewPlanQty","sewActual","sewActualQty","packPlan","packPlanQty","packActual","packActualQty","shipPlan","shipActual","shipActualQty","planShipShort","planShipPct"],planNames=["Factory","Subcontractor","Season","Customer","Style","MPS","PO","Color","Destination","Order Qty","FOB Date","Extend Date","Status","Fabric status","Trim status","Cutting planned date","Cutting target qty","Cutting actual date","Cutting actual qty","Shortcut qty","Shortcut %","Sewing planned date","Sewing target qty","Sewing actual date","Sewing actual qty","Packing planned date","Packing target qty","Packing actual date","Packing actual qty","Shipment planned date","Shipment actual date","Shipment actual qty","Shortage qty","Shortage %"];
function planShortage(row,key){
 const cut=key.startsWith('planCut'),base=cut?(row.cutPlanQty??'')!==''?row.cutPlanQty:row.qty:row.qty;
 const actual=cut?val(row,{k:'cutActualQty',t:'number'}):row.shipActualQty;
 if(!hasRate(base)||!hasRate(actual))return '';
 const shortage=Math.max(0,Number(base)-Number(actual));
 return key.endsWith('Pct')?(Number(base)>0?(100*shortage/base).toFixed(1)+'%':'') : shortage;
}
function planValue(field,text){
 const v=text.trim();if(!v)return '';
 if(field.t==='garment'&&!garmentTypes.includes(v))throw Error(v);if(field.t==='number'){if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(v)||!Number.isSafeInteger(Number(v.replaceAll(',',''))))throw Error(tr(field.l)+' · '+v);return Number(v.replaceAll(',',''))}
 if(field.t==='date'){const m=v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/),iso=m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):v;const d=new Date(iso+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||isNaN(d)||d.toISOString().slice(0,10)!==iso)throw Error(tr(field.l)+' · '+v);return iso}
 if(field.t==='status'){const key=Object.keys(statuses).find(k=>[k,...statuses[k],...productionStates()[k]].some(x=>normalizedSearch(x)===normalizedSearch(v)));if(!key)throw Error(tr(field.l)+' · '+v);return key}
 return v;
}
function planPasteRows(text){
 const rows=[],line=[];let value='',quoted=false;
 text=text.replace(/\r\n?/g,'\n');
 for(let i=0;i<text.length;i++){
 const c=text[i];if(c==='"'&&(quoted||!value)){if(quoted&&text[i+1]==='"'){value+='"';i++}else quoted=!quoted}
 else if(!quoted&&(c==='\t'||c==='\n')){line.push(value);value='';if(c==='\n')rows.push(line.splice(0))}
 else value+=c;
 }
 if(quoted)throw Error(T('Dữ liệu dán chưa đủ dấu ngoặc kép','引号不完整','Unclosed quote'));
 if(value||line.length||!rows.length){line.push(value);rows.push(line)}return rows;
}
function enablePlanGrid(body,fields,records){
 const blank=body.insertRow();blank.insertCell().textContent='＋';blank.insertCell();fields.forEach(()=>blank.insertCell());
 const lines=[...body.rows];for(let i=0;i<lines.length;i++)for(let j=0;j<fields.length;j++){
 const cell=lines[i].cells[j+2];cell.removeAttribute('ondblclick');cell.tabIndex=0;
 cell.ondblclick=()=>{if(fields[j].t==='garment'){cell.innerHTML=garmentSelect('garmentType',records[i]?.garmentType||'','');const sel=cell.querySelector('select');sel.onchange=()=>commit(i,j,[[sel.value]]);sel.focus();return}if(cell.isContentEditable||locked(records[i],fields[j]))return;cell.contentEditable='true';cell.focus();const range=document.createRange();range.selectNodeContents(cell);const selection=getSelection();selection.removeAllRanges();selection.addRange(range)};
 cell.onblur=()=>{if(!cell.isContentEditable)return;cell.contentEditable='false';if(cell.textContent!==String(records[i]?val(records[i],fields[j]):''))commit(i,j,[[cell.textContent]])};
 cell.onkeydown=e=>{if(e.key==='Escape'&&cell.isContentEditable){cell.contentEditable='false';cell.textContent=records[i]?val(records[i],fields[j]):''}else if(e.key==='Enter'){e.preventDefault();if(cell.isContentEditable)cell.blur();else cell.ondblclick()}};
 cell.onpaste=e=>{e.preventDefault();cell.contentEditable='false';try{commit(i,j,planPasteRows(e.clipboardData.getData('text/plain')))}catch(err){alert(err.message);render()}};
 }
 function locked(row,f){const op=f.k.match(/^(cut|sew|pack)Actual(?:Qty)?$/)?.[1];return f.t==='calc'||(op&&row?.dailyOutput?.some(e=>Object.hasOwn(e,op)))}
 function commit(i,j,matrix){
 try{
 const next=data.outsourcing.slice(),byId=new Map(next.map((r,n)=>[r.id,n]));
 for(const [offset,values] of matrix.entries()){
 if(j+values.length>fields.length)throw Error(T('Vùng dán vượt quá cột cuối','超出最后一列','Paste exceeds the last column'));
 const old=records[i+offset],row=old?{...old}:{id:uid(),factory:document.getElementById('factory').value,status:'todo'};let wrote=false;
 values.forEach((v,k)=>{const f=fields[j+k];if(locked(row,f))return;row[f.k]=planValue(f,v);if(v.trim()||old)wrote=true});
 if(wrote){if(old)next[byId.get(old.id)]=row;else next.push(row)}
 }
 const updated={...data,outsourcing:next};localStorage.setItem('eo-v1',JSON.stringify(updated));data=updated;
 }catch(err){alert(err.message)}render();
 }
}

let quickQuery='';
const costStages=[['Cut','Cắt','裁剪','Cutting'],['Sew','May','车缝','Sewing'],['Pack','Đóng gói','包装','Packing'],['Finish','Hoàn thiện','后整','Finishing']];
function pricingFields(){
 const result=[];
 for(const [key,v,c,e] of costStages){
  result.push(F('factory'+key,'Giá '+v.toLowerCase()+' · Nhà máy',c+' · 工厂价',e+' · Factory rate','number'),F('agreed'+key,'Giá '+v.toLowerCase()+' · Đã chốt',c+' · 加工厂确认价',e+' · Agreed rate','number'),F('diff'+key,'Chênh lệch · '+v,c+'差额',e+' difference','calc'));
 }
 return [...result,F('factoryTotal','Tổng giá nhà máy / chiếc','工厂总单价','Factory total / pc','calc'),F('agreedTotal','Tổng giá đã chốt / chiếc','加工厂确认总单价','Agreed total / pc','calc'),F('unitSpread','Chênh lệch / chiếc','单件差额','Difference / pc','calc')];
}
const hasRate=v=>v!=null&&String(v).trim()!==''&&Number.isFinite(Number(v));
const rounded=n=>Number(n.toFixed(6));
function costValue(row,key){
 function total(side){
  const values=costStages.map(([stage])=>row[side+stage]);
  if(values.every(v=>!hasRate(v)))return row[side==='factory'?'contractRate':'actualCost']??'';
  return values.every(hasRate)?rounded(values.reduce((sum,v)=>sum+Number(v),0)):'';
 }
 function difference(a,b){return hasRate(a)&&hasRate(b)?rounded(Number(a)-Number(b)):''}
 if(key.startsWith('diff'))return difference(row['factory'+key.slice(4)],row['agreed'+key.slice(4)]);
 if(key==='factoryTotal')return total('factory');
 if(key==='agreedTotal')return total('agreed');
 return difference(total('factory'),total('agreed'));
}
function tabFields(){
 if(page!=='outsourcing')return schemas[page];
 if(planView==='pricing')return quoteCols.flatMap(k=>k==='qty'?[k,'fob','extendDate']:[k]).map(k=>schemas.outsourcing.find(f=>f.k===k));if(planView==='table')return planKeys.map(k=>schemas.outsourcing.find(f=>f.k===k));
 const priceKeys=new Set(['contractRate','actualCost','planMargin',...pricingFields().map(f=>f.k)]);
 const ids=['factory','supplier','buyer','season','style','mps','po','label','color','size','qty'];
 return schemas[page].filter(f=>planView==='pricing'?ids.includes(f.k)||priceKeys.has(f.k):!priceKeys.has(f.k));
}
function normalizedSearch(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase()}
function queryMatches(row){
 if(!quickQuery.trim())return true;
 const haystack=normalizedSearch(tabFields().map(f=>val(row,f)).join(' '));
 return normalizedSearch(quickQuery).split(/\s+/).every(word=>haystack.includes(word));
}

let productionDay='';
const operations=['cut','sew','pack'];
function outputLabels(){return [T('Cắt','裁剪','Cut'),T('May','车缝','Sewn'),T('Đóng thùng','装箱','Packed')]}
function sizeTotals(records,day=''){
 const groups=new Map(),total=[0,0,0];
 for(const record of records)for(const entry of record.dailyOutput||[]){
  if(day&&day!==entry.date)continue;
  const size=outputDim(record,entry,'size');const values=groups.get(size)||[0,0,0];
  operations.forEach((op,i)=>{const qty=Number(entry[op])||0;values[i]+=qty;total[i]+=qty});
  groups.set(size,values);
 }
 return {groups,total};
}
function outputTable(records,day){
 const {groups,total}=sizeTotals(records,day);
 const cells=values=>values.map(n=>'<td>'+n.toLocaleString()+'</td>').join('');
 return `<table class="mini"><thead><tr><th>Size</th>${outputLabels().map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>${[...groups].map(([size,values])=>'<tr><td>'+esc(size)+'</td>'+cells(values)+'</tr>').join('')}</tbody><tfoot><tr><th>${T('Tổng (chiếc)','合计（件）','Total (pcs)')}</th>${cells(total)}</tr></tfoot></table>`;
}
function outputSummary(records){
 return `<section class="panel"><h3>${T('Tổng hợp sản lượng theo size','按尺码汇总产量','Output by size')}</h3><label>${T('Ngày sản xuất','生产日期','Production date')} <input type="date" value="${esc(productionDay)}" onchange="productionDay=this.value;render()"></label> <button onclick="productionDay='';render()">${T('Tất cả các ngày','所有日期','All dates')}</button>${outputTable(records,productionDay)}</section>`;
}
const outputDims=['mps','po','color','size'];
function outputDim(row,entry,key){return String(entry[key]??row[key]??'').trim()}
function outputKey(row,entry){return JSON.stringify(outputDims.map(k=>outputDim(row,entry,k)))}
let gantMonth='';
let planView='gantt';
function summaryFilters(){
 const keys={issues:['factory','dept','status','deadline'],tasks:['factory','dept','priority','status'],system:['name','status'],projects:['factory','dept','supplier','status'],orders:['buyer','label','fob'],sop:['factory','dept','version','result'],outsourcing:['buyer','season','supplier','fob']}[page];
 return '<form class="eo-filters" onsubmit="event.preventDefault();quickQuery=this.elements.term.value;render()">'+keys.map(key=>{
  const field=schemas[page].find(f=>f.k===key),picked=filters[key];
  const record=picked?.length===1&&data[page].find(r=>excelKey(r,field)===picked[0]);
  const label=record?val(record,field):picked?.length;
  return `<button type="button" class="excel-filter" aria-haspopup="dialog" aria-pressed="${!!picked}" onclick="openExcelFilter(event,'${key}')">${esc(tr(field.l))}${picked?' · '+esc(label):''} ▾</button>`;
 }).join('')+`<input type="search" name="term" value="${esc(quickQuery)}" aria-label="${T('Tìm thông tin liên quan','关键词搜索','Keyword search')}" placeholder="${T('Tìm thông tin liên quan…','输入关键词…','Search related information…')}"><button class="primary">${T('Tìm kiếm','查询','Search')}</button><button type="button" onclick="quickQuery='';filters={};quoteFilters={};outputFilters.day={};outputFilters.month={};render()">${T('Đặt lại','重置','Reset')}</button></form>`;
}
function planTabs(){
 return page!=='outsourcing'?'':`<div class="eo-views">${[['table',T('Bảng kế hoạch','计划表','Plan table')],['pricing',T('Bảng giá gia công','外发加工报价','Subcontract pricing')],['gantt','Gantt']].map(([key,label])=>`<button aria-pressed="${planView===key}" onclick="planView='${key}';filters={};selectedRows.clear();render()">${label}</button>`).join('')}</div>`;
}


function actualOutput(row,op){
 const amounts=new Map();
 for(const e of row.dailyOutput||[])if(+e[op]>0)amounts.set(e.date,(amounts.get(e.date)||0)+Number(e[op]));
 const target=Number(row[op+'PlanQty'])||Number(row.qty)||0;
 let total=0,date='',complete=false;
 for(const [day,n] of [...amounts].sort(([a],[b])=>a.localeCompare(b))){
  total+=n;if(!complete)date=day;if(target>0&&total>=target)complete=true;
 }
 return {total,date};
}
function outputGroups(row){
 const planKey=outputKey(row,{}),groups=new Map([[planKey,{days:new Map(),total:[0,0,0]}]]);
 for(const entry of row.dailyOutput||[]){
  const key=outputKey(row,entry);
  if(!groups.has(key))groups.set(key,{days:new Map(),total:[0,0,0]});
  const group=groups.get(key);group.days.set(entry.date,entry);
  operations.forEach((op,i)=>group.total[i]+=Number(entry[op])||0);
 }
 return groups;
}

const outputFilters={day:{},month:{}};let outputMode='day';
const garmentSizes=['XXS','XS','S','M','L','XL','2XL','3XL','4XL','5XL','6XL'];
function productionGantt(records){
 const date=productionDay||today(),month=gantMonth||date.slice(0,7),daily=outputMode==='day';
 const count=new Date(Date.UTC(+month.slice(0,4),+month.slice(5),0)).getUTCDate();
 const days=Array.from({length:count},(_,i)=>month+'-'+String(i+1).padStart(2,'0'));
 const labels=outputLabels(),dayTotals=days.map(()=>[0,0,0]),grand=[0,0,0];
 const sizes=[...garmentSizes];
 const plans=records.map(row=>{
  const variants=new Map();
  for(const [key,group] of outputGroups(row)){
   const [mps,po,color,size]=JSON.parse(key),id=JSON.stringify([mps,po,color]);
   if(!variants.has(id))variants.set(id,{mps,po,color,entries:new Map()});
   if(size||group.days.size){
    const displayed=size||T('Chưa rõ size','未指定尺码','Unspecified');
    if(!sizes.includes(displayed))sizes.push(displayed);
    variants.get(id).entries.set(displayed,{key,group});
   }
  }
  return {row,variants};
 });

 const heading=daily?T('Nhập sản lượng theo ngày','录入日产量','Daily production entry'):T('Gantt sản lượng theo tháng','月产量甘特图','Monthly production Gantt');
 const filter=outputFilters[daily?'day':'month'],headers=[T('Ngày','日期','Date'),'Style','MPS',T('Màu','颜色','Color'),...(daily?[T('SL đặt hàng','订单量','Order qty')]:[T('Tổng đã làm trong tháng','月累计','Monthly output')]),T('Công đoạn','工序','Operation'),...(daily?sizes.map(z=>z==='XXS'?'2XS':z):days.map(d=>d.slice(-2))),...(daily?[]:['Gantt'])];
 const gKeys=['date','style','mps','color',daily?'qty':'total','op',...(daily?sizes:days.map(d=>d.slice(-2)))];facetData([],gKeys,headers.slice(0,gKeys.length),filter);
 const sizeCounts=operations.map(()=>sizes.map(()=>0));let body='';
 for(const {row,variants} of plans)for(const variant of variants.values())operations.forEach((op,i)=>{
  const items=daily?sizes.map(size=>{const item=variant.entries.get(size);return item?.group.days.get(date)?.[op]??''}):days.map(d=>{
   let n=0,reported=false;for(const {group} of variant.entries.values()){let e=group.days.get(d);if(e&&Object.hasOwn(e,op)){reported=true;n+=Number(e[op])||0}}return reported?n:'';
  });
  const total=items.reduce((n,v)=>n+Number(v),0),active=days.filter((_,j)=>Number(items[j])>0);
  const dates=daily?date:active.length?[active[0],active.at(-1)].filter((v,j,a)=>a.indexOf(v)===j).join(' – '):month;
  const metadata=[dates,row.style,variant.mps,variant.color,daily?row.qty:total,labels[i]],values=[...metadata,...items];
  values.planId=row.id;values.planPO=variant.po;facetRows.push(values);if(!facetMatch(values))return;
  grand[i]+=total;
  const pick=`<input type="checkbox" class="output-pick" aria-label="${esc(metadata.join(' / '))}" value="${esc(JSON.stringify([row.id,variant.mps,variant.po,variant.color,op,daily?date:month]))}" ${items.every(v=>v==='')?'disabled':''} onchange="outputSelection()"> `;
  const cells=items.map((v,j)=>{
   if(!daily)return '<td>'+(v===''?'':`<button class="day-mark" onclick="openOutputDay('${days[j]}')">${v}</button>`)+'</td>';
   sizeCounts[i][j]+=Number(v)||0;
   const size=sizes[j],key=variant.entries.get(size)?.key||JSON.stringify([variant.mps,variant.po,variant.color,size]);
   return `<td><input class="daily-cell" aria-label="${esc(metadata.join(' / '))} · ${esc(size)}" inputmode="numeric" value="${esc(v)}" data-id="${esc(row.id)}" data-key="${esc(key)}" data-op="${op}" data-date="${date}"></td>`;
  }).join('');
  const gantt=daily?'':'<td><div style="display:flex;width:220px;gap:1px">'+items.map((n,j)=>`<i title="${days[j]} · ${n||0}" style="flex:1;height:16px;background:${Number(n)>0?'var(--op)':'#edf0f5'}"></i>`).join('')+'</div></td>';
  body+='<tr class="daily-line op-'+op+'"><td class="row-select">'+pick+'</td><td><div class="actions"><button class="output-trash" title="'+T('Xóa','删除','Delete')+'" '+(items.every(v=>v==='')?'disabled':'')+' onclick="removeOutputSelection(this)">'+trashIcon()+'</button></div></td>'+metadata.map((v,j)=>'<td style="'+(j===5?'background:var(--op)':'')+'">'+esc(v??'')+'</td>').join('')+cells+gantt+'</tr>';
 });
 const footer=daily?'<tfoot style="position:sticky;bottom:0;background:#fff1aa">'+operations.map((op,i)=>'<tr><th></th><th></th><th></th><th></th><th></th><th></th><th></th><th>'+T('Tổng','合计','Total')+' · '+labels[i]+'</th>'+sizeCounts[i].map(n=>'<th data-rollup>'+n+'</th>').join('')+'</tr>').join('')+'</tfoot>':'';
 const grid='<div class="output-scroll"><table class="mini" data-layout="output-'+outputMode+'" onchange="gridChange(event)" onpaste="gridPaste(event)" onkeydown="gridKey(event)"><thead><tr><th class="row-select" data-width="36"><input type="checkbox" id="output-all" aria-label="'+T('Chọn tất cả hàng hiển thị','全选可见行','Select visible rows')+'" onchange="outputSelection(this.checked)"></th><th data-width="90">'+T('Thao tác','操作','Actions')+'</th>'+headers.map((h,j)=>'<th data-col="'+esc(gKeys[j]||'chart')+'" data-width="'+(j>=6?(gKeys[j]?84:245):138)+'">'+esc(h)+(j<gKeys.length?facetButton(j):'')+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody>'+footer+'</table></div>';
 return `<section id="production-grid" class="panel"><style>#production-grid .output-scroll{overflow:auto;max-height:65vh}#production-grid th,#production-grid td{white-space:nowrap;padding:5px}#production-grid .running{position:sticky;left:0;z-index:1;background:#edf2fc}#production-grid .op-cut{--op:#c6e3ff}#production-grid .op-sew{--op:#e2d2fc}#production-grid .op-pack{--op:#c7eddf}#production-grid .daily-line th,#production-grid .day-mark{background:var(--op)}#production-grid .daily-cell{width:55px;padding:5px;text-align:right;border:1px solid #d1daeb}#production-grid .output-month{display:grid;grid-template-columns:minmax(220px,28%) minmax(0,1fr);gap:12px}@media(max-width:800px){#production-grid .output-month{grid-template-columns:1fr}}</style><h3>${heading}</h3><div class="eo-views"><button aria-pressed="${daily}" onclick="outputMode='day';render()">${T('Theo ngày','按日','By day')}</button><button aria-pressed="${!daily}" onclick="outputMode='month';render()">${T('Theo tháng','按月','By month')}</button>${daily?`<input type="date" value="${date}" onchange="productionDay=this.value;gantMonth=this.value.slice(0,7);render()">`:`<input type="month" value="${month}" onchange="gantMonth=this.value;render()">`}</div><div class="summary-grid">${labels.map((l,i)=>`<div class="summary-kpi op-${operations[i]}" style="background:var(--op)"><div><small>${l}</small><b data-rollup>${grand[i]}</b></div></div>`).join('')}</div><div class="toolbar"><div><button disabled class="bulk-delete" id="output-remove" onclick="removeOutputSelection()">${T('Xóa lựa chọn','批量删除','Delete selected')}</button> <span id="output-count" aria-live="polite">${T('Đã chọn 0','已选 0','Selected 0')}</span></div></div>${grid}</section>`;
}
function openOutputDay(day){productionDay=day;outputMode='day';render()}
function applyGrid(edits){
 const changed=new Map();
 for(const [input,raw] of edits){
  const value=raw.trim();if(value&&!/^\d{1,9}$/.test(value))throw Error(T('Chỉ nhập số nguyên từ 0 đến 999999999','请输入非负整数','Enter whole numbers from 0 to 999999999'));
  const {id,key,op,date}=input.dataset;
  if(!changed.has(id)){const source=data.outsourcing.find(r=>r.id===id);changed.set(id,{...source,dailyOutput:(source.dailyOutput||[]).map(e=>({...e}))})}
  const row=changed.get(id);let e=row.dailyOutput.find(x=>x.date===date&&outputKey(row,x)===key);
  if(!e){e={date};if(key!==outputKey(row,{}))outputDims.forEach((k,i)=>e[k]=JSON.parse(key)[i]);row.dailyOutput.push(e)}
  if(value==='')delete e[op];else e[op]=Number(value);
  row[op+'ActualQty']=actualOutput(row,op).total;row[op+'Actual']=actualOutput(row,op).date;
 }
 const next={...data,outsourcing:data.outsourcing.map(r=>changed.get(r.id)||r)};
 localStorage.setItem('eo-v1',JSON.stringify(next));data=next;
}
function gridLines(cell){return [...cell.closest('table').querySelectorAll('.daily-line')].map(r=>[...r.querySelectorAll('.daily-cell')])}
function gridChange(event){
 const input=event.target;if(!input.matches('.daily-cell'))return;
 try{applyGrid([[input,input.value]]);input.defaultValue=input.value;const line=input.closest('tr'),pick=line.querySelector('.output-pick');if(pick){pick.disabled=![...line.querySelectorAll('.daily-cell')].some(c=>c.value!=='');line.querySelector('.output-trash').disabled=pick.disabled;if(pick.disabled)pick.checked=false;outputSelection()}
 const records=rows(page).filter(r=>schemas[page].every(f=>matchesExcelFilter(r,f)));
 const template=document.createElement('div');template.innerHTML=productionGantt(records);
 if(Object.values(outputFilters.day).some(Boolean)){render();return}const old=document.querySelectorAll('#production-grid [data-rollup]'),fresh=template.querySelectorAll('[data-rollup]');if(old.length!==fresh.length){render();return}old.forEach((el,i)=>el.textContent=fresh[i].textContent);
 }catch(error){input.value=input.defaultValue;alert(error.message)}
}
function gridKey(event){
 const cell=event.target;if(!cell.matches('.daily-cell')||event.key!=='Enter')return;
 event.preventDefault();const lines=gridLines(cell),i=lines.findIndex(r=>r.includes(cell)),j=lines[i].indexOf(cell);
 const next=lines[i+(event.shiftKey?-1:1)]?.[j];if(next){next.focus();next.select()}else cell.blur();
}
function gridPaste(event){
 const cell=event.target;if(!cell.matches('.daily-cell'))return;event.preventDefault();
 const matrix=event.clipboardData.getData('text/plain').replace(/\r/g,'').replace(/\n$/,'').split('\n').map(r=>r.split('\t'));
 const lines=gridLines(cell),i=lines.findIndex(r=>r.includes(cell)),j=lines[i].indexOf(cell),edits=[];
 try{matrix.forEach((row,y)=>row.forEach((v,x)=>{const target=lines[i+y]?.[j+x];if(!target)throw Error(T('Vùng dán vượt phạm vi bảng','粘贴区域超出范围','Paste exceeds grid bounds'));edits.push([target,v])}));applyGrid(edits);render()}catch(error){alert(error.message)}
}
function filteredOrders(){return rows('orders').filter(r=>schemas.orders.every(f=>matchesExcelFilter(r,f)))}

let cloudToken='',cloudRepo=localStorage.getItem('eo-private-repo')||'',syncBusy=false,syncMessage='';
function cloudBadge(){
 const foot=document.querySelector('.foot');if(!foot)return;
 foot.replaceChildren();const button=document.createElement('button');
 button.textContent=syncMessage||T('Kết nối đồng bộ riêng','连接私人同步','Connect private sync');
 button.onclick=cloudSetup;foot.append(button);
}
function cloudSetup(){
 const m=document.querySelector('#modal');m.innerHTML='<form class="fields"><h2>'+T('Đồng bộ GitHub riêng tư','私有 GitHub 同步','Private GitHub sync')+'</h2><label>'+T('Kho dữ liệu riêng (chủ sở hữu/tên kho)','私有数据仓库（所有者/仓库）','Private data repository (owner/repo)')+'<input name="repo" required pattern="[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+" value="'+esc(cloudRepo)+'"></label><label>'+T('Token giới hạn cho kho riêng, quyền Contents đọc/ghi','仅限私有仓库的令牌，Contents 读写权限','Fine-grained token with Contents read/write for the private repository')+'<input type="password" autocomplete="off" required name="token"></label><button>'+T('Kết nối','连接','Connect')+'</button><button type="button" onclick="modal.close()">×</button></form>';
 m.showModal();m.querySelector('form').onsubmit=e=>{e.preventDefault();if(syncBusy)return;cloudRepo=e.target.repo.value.trim();cloudToken=e.target.token.value.trim();e.target.token.value='';m.close();cloudSync(true)};
}
async function cloudSync(interactive=false){
 if(!cloudToken||syncBusy||document.querySelector('dialog[open]')||(document.activeElement?.isContentEditable||document.activeElement?.matches('.daily-cell')))return;
 syncBusy=true;
 try{
  const root='https://api.github.com/repos/'+cloudRepo,headers={Authorization:'Bearer '+cloudToken,Accept:'application/vnd.github+json'};
  const meta=await fetch(root,{headers,cache:'no-store'});if(!meta.ok)throw Error('GitHub '+meta.status);
  if((await meta.json()).private!==true)throw Error(T('Cần dùng kho riêng tư','请使用私有仓库','Private repository required'));
  const path=root+'/contents/executive-office-data.json',res=await fetch(path,{headers,cache:'no-store'});
  if(!res.ok&&res.status!==404)throw Error('GitHub '+res.status);
  const remote=res.ok?await res.json():null,key='eo-cloud-base:'+cloudRepo,base=localStorage.getItem(key),local=JSON.stringify(data);
  const remoteText=remote?new TextDecoder().decode(Uint8Array.from(atob(remote.content),c=>c.charCodeAt(0))):null;
  if(remoteText!==null&&remoteText!==base&&remoteText!==local){
   const incoming=JSON.parse(remoteText);if(!Object.keys(schemas).every(k=>Array.isArray(incoming[k])))throw Error('Invalid workspace');
   if(local!==base){
    if(!interactive||!confirm(T('Máy và kho riêng có dữ liệu khác nhau. Lưu bản hiện tại trên máy rồi mở dữ liệu từ kho riêng?','本机与云端数据不同。保存本机副本并加载云端数据？','Keep a local recovery copy and load the private repository version?')))throw Error(T('Có khác biệt · kết nối để đối chiếu','数据冲突 · 重新连接','Conflict · reconnect to review'));
    localStorage.setItem('eo-recovery-'+Date.now(),local);
   }
   if(document.querySelector('dialog[open]')||document.activeElement?.isContentEditable)return;
   localStorage.setItem('eo-v1',remoteText);data=incoming;localStorage.setItem(key,remoteText);render();
  }else if(local!==remoteText){
   if(!remote&&!interactive)throw Error(T('Kết nối lại để tạo bản lưu','请重新连接以创建备份','Reconnect to initialize data'));
   if(!remote&&!confirm(T('Lưu dữ liệu của máy này vào kho riêng?','将本机数据存入私有仓库？','Initialize private storage with this device’s records?')))throw Error(T('Chưa đồng bộ','尚未同步','Not synced'));
   const bytes=new TextEncoder().encode(local);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
   const written=await fetch(path,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({message:'Save Executive Office records',content:btoa(binary),...(remote?{sha:remote.sha}:{})})});
   if(!written.ok)throw Error('GitHub '+written.status);localStorage.setItem(key,local);
  }else localStorage.setItem(key,local);
  localStorage.setItem('eo-private-repo',cloudRepo);syncMessage=T('Đã đồng bộ','已同步','Synced')+' '+new Date().toLocaleTimeString();
 }catch(error){syncMessage=error.message}finally{syncBusy=false;cloudBadge()}
}
setInterval(()=>{if(!document.hidden)cloudSync()},15000);

let orderDetails=false,followMode='';
const followRules={
 reminder:r=>r.status!=='done'&&r.remind&&r.remind<=today(),
 overdue:r=>r.status!=='done'&&r.deadline&&r.deadline<today(),
 project:r=>r.status!=='done',
 late:overdue,
 current:r=>!data.orders.some(x=>x.factory===r.factory&&x.buyer===r.buyer&&(x.po||x.mps||x.id)===(r.po||r.mps||r.id)&&overdue(x)),
 short:r=>calc(r,'short')>0,
 cutshort:r=>calc(r,'cutshort')>0
};
function nextCode(prefix,records,key){return prefix+String(1+records.reduce((n,r)=>String(r[key]||'').startsWith(prefix)?Math.max(n,Number(r[key].slice(prefix.length))||0):n,0)).padStart(3,'0')}
function initializeOffice(){
 pages.outsourcing=L('Kế hoạch gia công','外发加工计划','Subcontract production plan');
 schemas.projects.splice(-1,0,F('condition','Tình trạng dự án','项目情况','Project condition','long'));
 schemas.outsourcing=[factory,F('buyer','Khách hàng','客户','Customer'),F('season','Mùa hàng','季节','Season'),F('label','Nước đi','走地','Destination'),F('supplier','Đơn vị gia công','加工厂','Subcontractor'),F('style','Style','款号','Style'),F('mps','MPS','工单号','MPS'),F('po','PO','订单号','PO'),F('color','Màu','颜色','Color'),F('size','Size','尺码','Size'),F('qty','SL đặt hàng','订单数量','Order Qty','number'),F('contractRate','Giá gia công / chiếc','加工单价','Contract rate / pc','number'),F('actualCost','Giá thực tế / chiếc','实际加工成本单价','Actual cost / pc','number'),F('planMargin','Lãi/lỗ dự kiến','预计加工盈亏','Planned profit / loss','calc'),deadline,status,F('fabricStatus','Tình trạng vải','面料状态','Fabric status'),F('trimStatus','Tình trạng phụ liệu','辅料状态','Trim status')];
 for(const [key,vi,zh,en] of [['cut','Cắt','裁剪','Cutting'],['sew','May','车缝','Sewing'],['pack','Đóng thùng','装箱','Packing'],['ship','Xuất hàng','出货','Shipment']]){
  for(const [suffix,v,c,e] of [['Plan','kế hoạch','计划','planned'],['Actual','thực tế','实际','actual']]){
   schemas.outsourcing.push(F(key+suffix,vi+' '+v,zh+c+'日期',en+' '+e+' date','date'));
   schemas.outsourcing.push(F(key+suffix+'Qty','SL '+vi.toLowerCase()+' '+v,zh+c+'数量',en+' '+e+' qty','number'));
  }
 }
 schemas.outsourcing.push(F('fob','Ngày FOB','FOB交期','FOB date','date'),F('variance','Chênh lệch so với FOB (ngày)','与FOB相差天数','Days versus FOB','calc'));
 schemas.outsourcing.push(F('extendDate','Ngày gia hạn','延长交期','Extend Date','date'),F('planCutShort','SL cắt thiếu','裁剪短缺数量','Shortcut qty','calc'),F('planCutPct','% cắt thiếu','裁剪短缺率','Shortcut %','calc'),F('planShipShort','SL xuất thiếu','出货短缺数量','Shortage qty','calc'),F('planShipPct','% xuất thiếu','出货短缺率','Shortage %','calc'),...pricingFields());for(const [i,k] of planKeys.entries())schemas.outsourcing.find(f=>f.k===k).l[2]=planNames[i];for(const [i,k] of quoteCols.slice(8,17).entries()){let f=schemas.outsourcing.find(f=>f.k===k);if(!f){f=F(k,quoteLabels[i],quoteLabels[i],quoteLabels[i],k==='quoteCM'?'calc':k==='quoteNo'?'text':'number');schemas.outsourcing.push(f)}f.l=L(quoteLabels[i],quoteLabels[i],quoteLabels[i])}
 schemas.outsourcing.push(F('quoteProfit','Lãi/lỗ dự kiến','预计盈亏','Expected profit / loss','calc'),F('quotePct','% Lãi/lỗ','盈亏率','Profit margin %','calc'));schemas.outsourcing.find(f=>f.k==='quoteCM').t='number';schemas.outsourcing.push(F('garmentType','Loại hàng','品类','Garment type','garment'));quoteCols.splice(5,0,'garmentType');planKeys.splice(5,0,'garmentType');data.outsourcing??=[];
}
function drill(k,mode=''){if(page!==k)quickQuery='';page=k;orderDetails=k==='orders';followMode=mode;filters={};selectedRows.clear();render()}
function followPanel(){return [['issues','reminder',T('Sự cố đến ngày nhắc','到期提醒','Issues due for reminder')],['tasks','overdue',T('Nhiệm vụ quá hạn','逾期任务','Overdue tasks')],['projects','project',T('Dự án chưa hoàn thành','未完成项目','Open projects')]].map(([k,mode,title])=>`<button onclick="drill('${k}','${mode}')">${title} <b>${rows(k).filter(followRules[mode]).length}</b></button>`).join('')}
function moduleLinks(){return '<div class="cards">'+Object.keys(schemas).map(k=>`<button class="card" onclick="go('${k}')">${tr(pages[k])}<b>${rows(k).length}</b></button>`).join('')+'</div>'}
function orderOverview(){
 const a=filteredOrders(), url=data.productionURL||'';
 const snapshot=document.createElement('div');snapshot.innerHTML=dashboard();
 const cards=snapshot.querySelector('.cards'), charts=snapshot.querySelector('.dashgrid');
 const modes=['','','','late','current','',''];[...cards.children].forEach((el,i)=>{el.setAttribute('onclick',"drill('orders','"+modes[i]+"')");el.style.cursor='pointer'});
 return summaryFilters()+cards.outerHTML+['short','cutshort'].map(key=>`<button onclick="drill('orders','${key}')">${tr(schemas.orders.find(f=>f.k===key).l)} <b>${a.reduce((n,r)=>n+calc(r,key),0)}</b></button>`).join('')+charts.outerHTML+`<div class="toolbar"><button onclick="document.querySelector('#uploadOrders').click()">${T('Nhập Excel','导入 Excel','Import Excel')}</button><input hidden id="uploadOrders" type="file" accept=".xlsx" onchange="importOrders(this.files[0])"><button onclick="exportExcel()">${T('Xuất Excel','导出 Excel','Export Excel')}</button><button onclick="setProductionURL()">${T('Cài đặt link sản xuất','设置生产系统网址','Set production URL')}</button>${/^https:\/\//i.test(url)?'<a target="_blank" rel="noopener" href="'+esc(url)+'">'+T('Mở web sản xuất','打开生产系统','Open production system')+'</a>':''}</div>`;
}
function setProductionURL(){const url=prompt(T('Đường dẫn HTTPS của web sản xuất','生产系统 HTTPS 网址','Production system HTTPS URL'),data.productionURL||'');if(url===null)return;if(url&&!/^https:\/\//i.test(url)){alert('HTTPS');return}data.productionURL=url;save();render()}
const selectedRows=new Set();

const L=(v,c,e)=>[v,c,e], F=(k,v,c,e,t='text')=>({k,l:L(v,c,e),t});const factories=['VA1','VA2','VAG','VAS','CA1'],deps=['CEO Office','PA','PPC','DEV','PUR','QA','WH','SHP','IE','MES','IT','HRA','Finishing'];const common={factory:F('factory','Nhà máy','工厂','Factory','factory'),dept:F('dept','Bộ phận phụ trách','责任部门','Responsible Dept.','dept'),status:F('status','Trạng thái','状态','Status','status'),progress:F('progress','Tiến độ (%)','完成进度 (%)','Progress (%)','number'),deadline:F('deadline','Hạn xử lý','完成期限','Deadline','date'),name:F('name','Nội dung','内容','Subject','long')};const {factory,dept,status,progress,deadline,name}=common;const schemas={issues:[F('no','Số biên bản','会议纪要编号','Minutes No.','auto'),F('date','Ngày họp','会议日期','Meeting Date','date'),name,factory,dept,status,F('remind','Ngày cần nhắc','提醒日期','Reminder Date','date'),deadline,F('finding','Phát hiện vấn đề','异常发现','Issue Findings','long'),F('handling','Tiến độ xử lý','处理进展','Handling Progress','long'),F('improve','Yêu cầu cải thiện','改善要求','Improvement Requirements','long'),F('conclusion','Kết luận','会议结论','Conclusion','long'),F('assign','Việc đã giao và deadline từng bộ phận','各部门任务及期限','Department Actions & Deadlines','long')],tasks:[name,factory,dept,F('support','Bộ phận phối hợp','协作部门','Supporting Dept.'),F('deliver','Kết quả cần bàn giao','交付成果','Deliverable','long'),F('priority','Mức ưu tiên','优先级','Priority','priority'),deadline,status,progress],system:[F('name','Tiêu đề','标题','Title'),F('module','Phân hệ','系统模块','Module'),status,F('detail','Nội dung chi tiết','详细内容','Details','long')],projects:[F('name','Tên dự án','项目名称','Project Name'),factory,F('dept','Bộ phận sử dụng','使用部门','User Dept.','dept'),F('supplier','Nhà cung cấp','供应商','Supplier'),F('current','Hiện trạng','现状','Current Situation','long'),F('goal','Mục tiêu','目标','Objective','long'),status,progress,F('done','Ngày hoàn thành','完成日期','Completion Date','date')],orders:[F('date','Ngày','日期','Date','date'),factory,F('buyer','Khách hàng','客户','Buyer'),...['Style','MPS','PO','PO line','Color','Label'].map((x,i)=>F(['style','mps','po','line','color','label'][i],i===5?'Nước đi':x,['款号','MPS','PO','PO行号','颜色','走地'][i],i===5?'Destination':x)),F('fob','FOB date','交货日期','FOB Date','date'),...['qty','fabric','cut','sew','pack','ship'].map((x,i)=>F(x,['SL đặt hàng','SL vải đã nhận','SL cắt','SL may','SL đóng thùng','SL xuất hàng'][i],['订单数量','面料到货量','裁剪数量','车缝数量','装箱数量','出货数量'][i],['Order Qty','Fabric Received','Cut Qty','Sew Qty','Packed Qty','Shipped Qty'][i],'number')),F('short','SL xuất thiếu','出货短缺','Shipment Shortage','calc'),F('shortpct','% xuất thiếu','出货短缺率','Shipment Shortage %','calc'),F('cutshort','SL cắt thiếu','裁剪短缺','Cut Shortage','calc'),F('cutpct','% cắt thiếu','裁剪短缺率','Cut Shortage %','calc'),F('reason','Nguyên nhân','原因','Reason','long')],sop:[F('code','Mã SOP','SOP编号','SOP No.','auto'),F('version','Phiên bản','版本','Version'),factory,F('dept','Bộ phận áp dụng','适用部门','Applicable Dept.','dept'),F('date','Ngày đào tạo','培训日期','Training Date','date'),F('name','Tên quy trình','流程名称','Procedure Name'),F('link','Link SOP đào tạo','培训资料链接','SOP Link'),F('diff','Khác biệt giữa các nhà máy','工厂流程差异','Factory Differences','long'),F('result','Kết quả kiểm tra sau triển khai','实施后检查结果','Post-implementation Review','training')]};const pages={dashboard:L('Báo cáo điều hành','工厂运营总览','Executive Dashboard'),issues:L('Biên bản họp xử lý sự cố','异常处理及会议纪要','Issue & Meeting Management'),tasks:L('Giao việc','任务管理','Task Management'),system:L('Cải tiến hệ thống','系统优化','System Improvement'),projects:L('Dự án nhà máy','工厂项目管理','Factory Projects'),orders:L('Đơn hàng và tiến độ','订单及生产进度','Order & Production Tracking'),sop:L('SOP và đào tạo','标准流程及培训','SOP & Training')};let lang=0,page='dashboard',filters={},pins={},widths={};const tr=x=>x[lang],T=(v,c,e)=>tr(L(v,c,e)),esc=x=>String(x??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);const today=()=>new Date().toISOString().slice(0,10);let data;try{data=JSON.parse(localStorage.getItem('eo-v1'))}catch{}if(!data){data={};Object.keys(schemas).forEach(k=>data[k]=[]);data.orders=Array.from({length:15},(_,i)=>({id:uid(),date:today(),factory:factories[i%5],buyer:['Lacoste','Hugo Boss','Tommy Hilfiger'][i%3],style:['PH5522','PH5056','GH2221'][i%3],mps:'MPS-'+(26001+i),po:'7300'+(400+i),line:'10',color:['Navy','White','Black'][i%3],label:'Main',fob:new Date(Date.now()+(i-5)*86400000).toISOString().slice(0,10),qty:2000+i*100,fabric:2200+i*100,cut:1900+i*100,sew:1700+i*100,pack:1500+i*100,ship:i%3===0?1400+i*100:0,reason:''}));data.issues=[{id:uid(),no:'MT-001',date:today(),name:'Chênh lệch giá FOB',factory:'VA1',dept:'PA',status:'doing',deadline:today(),finding:'Đối chiếu Quotation và PO',handling:'Đang xác minh'}];data.tasks=[{id:uid(),name:'Kiểm tra tiến độ đơn hàng',factory:'VA1',dept:'PPC',priority:'high',status:'doing',progress:60,deadline:today()}];data.system=[{id:uid(),name:'Tối ưu bảng kế hoạch xuất hàng',module:'APS',status:'doing',progress:45}];data.projects=[{id:uid(),name:'Triển khai quản lý kho bằng barcode',factory:'CA1',dept:'WH',status:'doing',progress:30}];data.sop=[{id:uid(),code:'SOP-SHP-001',version:'1.0',factory:'VA1',dept:'SHP',date:today(),name:'Quy trình xác nhận chứng từ xuất hàng'}]};const save=()=>{try{localStorage.setItem('eo-v1',JSON.stringify(data))}catch(e){alert('Storage error: '+e.message)}};const statuses={todo:L('Chưa xử lý','待处理','Pending'),doing:L('Đang xử lý','处理中','In progress'),done:L('Hoàn thành','已完成','Completed'),hold:L('Tạm dừng','暂停','On hold')},priorities={high:L('Cao','高','High'),normal:L('Trung bình','中','Medium'),low:L('Thấp','低','Low')};function plannedMargin(row){
 const inputs=[costValue(row,'factoryTotal'),costValue(row,'agreedTotal'),row.qty];
 if(inputs.some(v=>v==null||String(v).trim()===''||!Number.isFinite(Number(v))||Number(v)<0))return '';
 return Number(((Number(inputs[0])-Number(inputs[1]))*Number(row.qty)).toFixed(2));
}
function calc(r,k){if(['quoteCM','quoteProfit','quotePct'].includes(k))return quoteMetric(r,k);if(['planCutShort','planCutPct','planShipShort','planShipPct'].includes(k))return planShortage(r,k);if(k.startsWith('diff')||['unitSpread','factoryTotal','agreedTotal'].includes(k))return costValue(r,k);if(k==='planMargin')return plannedMargin(r);if(k==='variance'){const d=r.shipActual||r.shipPlan;return d&&r.fob?Math.round((Date.parse(d)-Date.parse(r.fob))/86400000):''}
 const shipped=Number(r.ship)||0, packed=Number(r.pack)||0;
 const short=Math.max(0,packed-shipped), cutShort=Math.max(0,shipped-(Number(r.cut)||0));
 const percent=(n,base)=>base?(100*n/base).toFixed(1)+'%':'0%';
 return {short,shortpct:percent(short,packed),cutshort:cutShort,cutpct:percent(cutShort,shipped)}[k];
}const training={todo:L('Chưa bắt đầu','未开始','Not Started'),doing:L('Đang đào tạo','培训中','Training in Progress'),done:L('Đã hoàn thành','已完成','Completed')};function val(r,f){if(r.dailyOutput?.length&&/^(cut|sew|pack)Actual(Qty)?$/.test(f.k)){const op=f.k.split('Actual')[0];if(r.dailyOutput.some(e=>Object.hasOwn(e,op)))return actualOutput(r,op)[f.k.endsWith('Qty')?'total':'date']}return f.t==='training'?tr(training[r[f.k]]||training.todo): f.t==='calc'?calc(r,f.k):f.t==='status'?tr((page==='outsourcing'?productionStates():statuses)[r[f.k]||'todo']||statuses.todo):f.t==='priority'?tr(priorities[r[f.k]]||priorities.normal):r[f.k]??''}function rows(k){return data[k].filter(r=>k!==page||!schemas[k]||queryMatches(r)).filter(r=>!followMode||k!==page||followRules[followMode](r)).filter(r=>!document.getElementById('factory').value||!r.factory||r.factory===document.getElementById('factory').value)}function language(x){lang=+x;render()}function go(k){quickQuery='';orderDetails=false;followMode='';selectedRows.clear();page=k;filters={};render()}function card(l,v){return `<div class="card">${l}<b>${v}</b></div>`}function overdue(r){return r.fob&&r.fob<today()&&+r.ship<+r.qty}function factoryHero(){let photo=localStorage.getItem('eo-photo');return `<div class="hero"><img alt="Factory" src="${photo||'data:image/svg+xml,'+encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 1000 170\"><defs><linearGradient id=\"g\"><stop stop-color=\"#d2e6fb\"/><stop offset=\"1\" stop-color=\"#e4dafa\"/></linearGradient><pattern id=\"w\" width=\"31\" height=\"27\" patternUnits=\"userSpaceOnUse\"><rect x=\"3\" y=\"2\" width=\"19\" height=\"15\" rx=\"2\" fill=\"#ccdff3\" stroke=\"#8097bd\"/></pattern></defs><rect width=\"1000\" height=\"170\" fill=\"url(#g)\"/><g fill=\"#cad4eb\" stroke=\"#90a1c2\" stroke-width=\"2\"><path d=\"M210 146V84l85-34v34l85-34v34l85-34v96zM465 146V72h280v74zM716 72l5-51h16l4 51zM750 146V97l67-26v26l65-26v75z\"/><rect x=\"225\" y=\"95\" width=\"224\" height=\"47\" fill=\"url(#w)\"/><rect x=\"484\" y=\"84\" width=\"214\" height=\"54\" fill=\"url(#w)\"/></g><path d=\"M0 148h1000\" stroke=\"#9bacca\"/></svg>")}"><div><h2></h2><p>VA1 | VA2 | VAG | VAS | CA1</p></div><button onclick="document.getElementById('photo').click()">${T('Đổi ảnh nhà máy','更换工厂图片','Change factory photo')}</button></div>`}
const glyphs=["<path d=\"M3 10l9-7 9 7v11H3z M9 21v-8h6v8\"/>", "<rect x=\"5\" y=\"4\" width=\"14\" height=\"17\" rx=\"2\"/><path d=\"M9 3h6v4H9z M8 11h8 M8 15h8\"/>", "<rect x=\"4\" y=\"4\" width=\"16\" height=\"17\" rx=\"3\"/><path d=\"m8 12 3 3 6-7\"/>", "<path d=\"M4 7h16 M4 17h16\"/><circle cx=\"9\" cy=\"7\" r=\"3\" fill=\"white\"/><circle cx=\"15\" cy=\"17\" r=\"3\" fill=\"white\"/>", "<path d=\"M3 21V9l6 4V8l6 4V3h4l2 18z M7 17h2 M13 17h2\"/>", "<path d=\"M3 3v18h18 M7 16v-5 M12 16V6 M17 16v-8\"/>", "<path d=\"M12 5v16 M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 2-4-4-9-2z\"/>", "<path d=\"M10 7a2 2 0 1 1 3 2l-1 2 9 6q2 2-1 3H4q-3-1-1-3l9-6\"/>", "<path d=\"m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5\"/>", "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v6l4 2\"/>", "<path d=\"m4 12 5 5L20 6\"/>", "<path d=\"m3 7 9-4 9 4v13H3z M3 7l9 5 9-5 M12 12v8\"/>", "<path d=\"M2 5h13v13H2z M15 10h4l3 4v4h-7\"/><circle cx=\"6\" cy=\"19\" r=\"2\" fill=\"white\"/><circle cx=\"18\" cy=\"19\" r=\"2\" fill=\"white\"/>", "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 22v-3a8 8 0 0 1 16 0v3\"/>"];function icon(i){return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${glyphs[i]}</svg>`;}
function trend(a){let days=Array.from({length:7},(_,i)=>{let d=new Date();d.setDate(d.getDate()-(6-i)*5);return d.toISOString().slice(0,10)}),values=days.map(d=>a.filter(r=>r.fob&&r.fob<d&&+r.ship<+r.qty).length),max=Math.max(4,...values),pts=values.map((v,i)=>[32+i*46,112-v/max*92]);return `<svg class="trend" viewBox="0 0 340 145"><defs><linearGradient id="trendfill" x2="0" y2="1"><stop stop-color="#f4a7d3" stop-opacity=".55"/><stop offset="1" stop-color="#f4a7d3" stop-opacity=".04"/></linearGradient></defs>${[0,1,2,3,4].map(i=>`<path d="M32 ${112-i*23}H315" stroke="#e5e3f5"/><text x="24" y="${116-i*23}" text-anchor="end">${Math.round(max*i/4)}</text>`).join('')}<path d="M32 112 L${pts.map(p=>p.join(' ')).join(' L')} L308 112Z" fill="url(#trendfill)"/><polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="#d96bb1" stroke-width="2.5"/>${pts.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.5" fill="white" stroke="#d96bb1"/><text x="${x}" y="${y-8}" text-anchor="middle">${values[i]}</text><text x="${x}" y="130" text-anchor="middle">${days[i].slice(5)}</text>`).join('')}</svg><small>${T('Ước tính theo FOB và số lượng chưa xuất hiện tại; không phải lịch sử thực tế.','按FOB及当前未出货量估算，非历史实绩。','Estimated from FOB and current unshipped orders; not historical actuals.')}</small>`;}
function dashboard(){let a=page==='orders'?filteredOrders():rows('orders'),poKey=r=>JSON.stringify([r.factory,r.buyer,r.po||r.mps||r.id]),countPO=rs=>new Set(rs.map(poKey)).size,sum=(k,rs=a)=>rs.reduce((s,r)=>s+(+r[k]||0),0),late=a.filter(overdue),done=a.filter(r=>+r.qty>0&&+r.ship>=+r.qty),active=a.filter(r=>!overdue(r)&&!done.includes(r)),unique=k=>new Set(a.map(r=>r[k]).filter(Boolean)).size,pct=(k,rs=a)=>sum('qty',rs)?Math.round(sum(k,rs)/sum('qty',rs)*100):0,fmt=n=>n.toLocaleString(), total=a.length||1, d=done.length/total*100, l=late.length/total*100;let labels=[T('Đang sản xuất','生产中','In production'),T('Hoàn thành','已完成','Completed'),T('Trễ hạn','逾期','Overdue')],colors=['#9daaf8','#a6dfc3','#f2a4c3'];let mini=(heads,body)=>`<table class="mini"><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table>`, cells=vs=>`<tr>${vs.map(v=>`<td>${v}</td>`).join('')}</tr>`,bar=p=>`<div class="bar"><i style="width:${Math.min(100,p)}%"></i></div>`,panel=(title,body)=>`<div class="panel"><h3>${title}</h3>${body}</div>`, kpi=(label,value,ico)=>`<button class="card" onclick="drill('orders','${ico===9?'late':ico===10?'current':''}')">${label}<b>${value}</b><span class="kicon">${ico}</span><small>${T('Tổng hợp thực tế','实际汇总','Actual summary')}</small></button>`;
return factoryHero()+`<div class="cards">${kpi('STYLE',unique('style'),icon(7))}${kpi('MPS',unique('mps'),icon(8))}${kpi(T('Tổng đơn hàng','订单总数','Orders'),countPO(a),icon(1))}${kpi(T('Trễ hạn','逾期','Overdue'),countPO(late),icon(9))}${kpi(T('Chưa trễ hạn','未逾期','Not overdue'),countPO(a)-countPO(late),icon(10))}${kpi(T('SL đặt hàng','订单数量','Order Qty'),fmt(sum('qty')),icon(11))}${kpi(T('SL xuất hàng','出货数量','Shipped Qty'),fmt(sum('ship')),icon(12))}</div><div class="dashgrid">${panel(T('Tình trạng đơn hàng','订单状态','Order status'),`<div class="donutwrap"><div class="donut" style="background:conic-gradient(${colors[1]} 0 ${d}%,${colors[2]} ${d}% ${d+l}%,${colors[0]} ${d+l}% 100%)"><div class="donutcenter"><b>${a.length}</b><small>${T('Tổng đơn','订单总数','Orders')}</small></div></div><div class="legend">${labels.map((x,i)=>`<div><i style="background:${colors[i]}"></i>${x} <b>${[active.length,done.length,late.length][i]}</b></div>`).join('')}</div></div>`)}${panel(T('Tiến độ sản xuất','生产进度','Production progress'),`<div class="vchart">${['cut','sew','pack','ship'].map((k,i)=>`<div class="vcol"><b>${pct(k)}%</b><i style="height:${Math.min(100,pct(k))*.78}%"></i><span>${T(['Cắt','May','Đóng thùng','Xuất'][i],['裁剪','车缝','装箱','出货'][i],['Cut','Sew','Pack','Ship'][i])}</span></div>`).join('')}</div>`)}${panel(T('Trễ hạn theo khách hàng','客户逾期订单','Overdue by buyer'),[...new Set(a.map(r=>r.buyer))].map(b=>{let n=countPO(late.filter(r=>r.buyer===b));return `<div class="chartrow">${esc(b)}${bar(n/Math.max(1,...a.map(r=>late.filter(z=>z.buyer===r.buyer).length))*100)}<b>${n}</b></div>`}).join(''))}</div><div class="dashgrid insight">${panel(T('Hiệu suất sản xuất theo nhà máy','各工厂生产达成率','Factory production attainment'),mini([T('Nhà máy','工厂','Factory'),'PO',T('SL đặt hàng','订单量','Order Qty'),T('Tiến độ tổng','综合进度','Attainment'),T('Trễ hạn','逾期','Late')],factories.filter(f=>!document.getElementById('factory').value||f===document.getElementById('factory').value).map(f=>{let rs=a.filter(r=>r.factory===f),p=Math.round(['cut','sew','pack'].reduce((v,k)=>v+Math.min(100,pct(k,rs)),0)/3);return cells([f,rs.length,fmt(sum('qty',rs)),rs.length?bar(p)+p+'%':'—',rs.filter(overdue).length])}).join('')))}${panel(T('Xu hướng đơn hàng trễ hạn','逾期订单趋势','Overdue order trend'),trend(a))}${panel(T('Theo dõi điều hành','运营跟进','Executive follow-up'),`${followPanel()}`)} </div><div class="dashgrid">${panel(T('Top đơn hàng trễ hạn','逾期订单','Overdue orders'),mini(['PO','Buyer','FOB',T('Ngày trễ','逾期天数','Days late')],late.slice().sort((x,y)=>x.fob.localeCompare(y.fob)).slice(0,5).map(r=>cells([esc(r.po),esc(r.buyer),esc(r.fob),`<span class="tag">${Math.floor((Date.parse(today())-Date.parse(r.fob))/86400000)}</span>`])).join(''))+`<button onclick="go('orders')">${T('Xem đơn hàng','查看订单','View orders')} →</button>`)}${panel(T('Kế hoạch giao hàng sắp tới','近期交货计划','Upcoming deliveries'),mini(['PO','FOB','Qty'],active.slice().sort((x,y)=>x.fob.localeCompare(y.fob)).slice(0,5).map(r=>cells([esc(r.po),esc(r.fob),fmt(+r.qty||0)])).join('')))}${panel(T('Cảnh báo và vấn đề','异常及预警','Issues & alerts'),mini([T('Nội dung','内容','Issue'),T('Bộ phận','部门','Dept.'),T('Trạng thái','状态','Status')],rows('issues').filter(r=>r.status!=='done').slice(0,5).map(r=>cells([esc(r.name),esc(r.dept),esc(tr(statuses[r.status]||statuses.todo))])).join(''))+`<button onclick="go('issues')">${T('Xem tất cả','查看全部','View all')} →</button>`)}</div>${panel(T('Đơn hàng trọng điểm – Tiến độ sản xuất','重点订单及生产进度','Priority orders – production progress'),`<div style="overflow:auto">${mini(['Factory','Buyer','Style','MPS','PO','FOB',T('Đặt hàng','订单','Order'),T('Cắt','裁剪','Cut'),T('May','车缝','Sew'),T('Đóng thùng','装箱','Pack'),T('Xuất','出货','Ship'),T('Trạng thái','状态','Status')],a.slice().sort((x,y)=>Number(overdue(y))-Number(overdue(x))).slice(0,8).map(r=>cells([esc(r.factory),esc(r.buyer),esc(r.style),esc(r.mps),esc(r.po),esc(r.fob),...['qty','cut','sew','pack','ship'].map(k=>fmt(+r[k]||0)),overdue(r)?`<span class="tag">${T('Trễ hạn','逾期','Overdue')}</span>`:`<span class="good">${T('Chưa trễ hạn','未逾期','Not overdue')}</span>`])).join(''))}</div><button onclick="go('orders')">${T('Mở bảng đơn hàng','打开订单列表','Open orders')} →</button>`)}<small>${T('Chưa trễ hạn: chưa vượt FOB hoặc đã xuất đủ; chưa dự báo năng lực chuyền.','未逾期：未超过FOB或已足量出货。','Not overdue: FOB not passed or fully shipped; no capacity forecast.')}</small>`}
function render(){document.body.style.setProperty("--page-bg","#f7f8ff");document.body.style.setProperty("--accent","#7886dc");document.getElementById("avatar").innerHTML=localStorage.getItem("eo-avatar")?`<img src="${localStorage.getItem("eo-avatar")}" alt="Avatar">`:icon(13);updateLayoutLabels();document.documentElement.lang=['vi','zh','en'][lang];let f=document.getElementById('factory'),old=f.value;f.innerHTML=`<option value="">${T('Tất cả nhà máy','全部工厂','All factories')}</option>`+factories.map(x=>`<option>${x}</option>`).join('');f.value=old;document.getElementById('nav').innerHTML=Object.keys(pages).map((k,i)=>`<button class="${page===k?'active':''}" onclick="go('${k}')"><span>${icon(i)}</span>　${tr(pages[k])}</button>`).join('');if(page==='outsourcing')document.getElementById('nav').insertAdjacentHTML('beforeend','<div style="margin-left:16px;border-left:2px solid #c9c5ed">'+Object.entries(childNames()).map(([k,v])=>`<button class="${planView===k?'active':''}" onclick="openChild('${k}')">${v}</button>`).join('')+'</div>');document.getElementById('title').textContent=page==='outsourcing'?childNames()[planView]:tr(pages[page]);document.getElementById('subtitle').textContent=T('Điều hành nhà máy & Quản lý dự án','工厂运营与项目管理','Factory operations & project management');document.getElementById('content').innerHTML=page==='dashboard'?dashboard()+moduleLinks():page==='orders'&&!orderDetails?orderOverview():tablePage();document.getElementById('tabs').innerHTML=Object.keys(pages).map((k,i)=>`<button class="${page===k?'active':''}" onclick="go('${k}')">0${i+1}. ${tr(pages[k])}</button>`).join('');if(document.getElementById('tbody'))drawRows();bindSheet();fontControl();syncQuotes();if(document.getElementById('output-all'))outputSelection();cloudBadge()}

const themes={dashboard:['#f2f5ff','#7886dc'],issues:['#f5f1ff','#8974d3'],tasks:['#eef5ff','#6489d6'],system:['#f8f1fc','#a17bd1'],projects:['#f0f9f5','#589d91'],orders:['#f1f6fc','#6888cc'],sop:['#fcf3fa','#b37ba9']};
glyphs.push('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>','<circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/>','<path d="m2 10 10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M22 10v7"/>','<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8 8 13 13M8 16 21 3"/>');
function moduleSummary(a){if(page==='outsourcing'&&planView==='pricing'){
 const priced=a.filter(row=>plannedMargin(row)!=='');
 const stats=[[T('Dòng kế hoạch','计划行','Plan lines'),a.length],[T('SL đặt hàng','订单数量','Order qty'),a.reduce((v,r)=>v+(+r.qty||0),0)],[T('Đủ giá để so sánh','可比价行数','Comparable lines'),priced.length],[T('Lãi/lỗ dự kiến','预计盈亏','Planned profit / loss'),rounded(priced.reduce((v,r)=>v+plannedMargin(r),0))]];
 return '<div class="summary-grid">'+stats.map(([label,value])=>'<div class="summary-kpi"><div><small>'+label+'</small><b>'+value.toLocaleString()+'</b></div></div>').join('')+'</div>';
 }let n=a.length,done=a.filter(r=>r.status==='done').length,doing=a.filter(r=>r.status==='doing').length,hold=a.filter(r=>r.status==='hold').length,pending=n-done-doing-hold,late=a.filter(r=>r.status!=='done'&&r.deadline&&r.deadline<today()).length,unique=k=>new Set(a.map(r=>r[k]).filter(Boolean)).size, sum=k=>a.reduce((v,r)=>v+(+r[k]||0),0),k=(v,c,e,num,ico)=>[T(v,c,e),num,ico],total=k('Tổng số','总数','Total',n,1),complete=k('Hoàn thành','已完成','Completed',done,10),active=k('Đang thực hiện','进行中','In progress',doing,9),wait=k('Chưa thực hiện','待处理','Pending',pending,1),paused=k('Tạm dừng','暂停','On hold',hold,15),over=k('Quá hạn','逾期','Overdue',late,15),items=[],rate=n?Math.round(done/n*100):0,segments=[done,doing,pending,hold],note='';
if(page==='issues')items=[total,active,complete,over,k('Cần nhắc','待提醒','Reminder due',a.filter(r=>r.status!=='done'&&r.remind&&r.remind<=today()).length,14)];
if(page==='tasks')items=[total,wait,active,complete,over];
if(page==='system'||page==='projects'||page==='outsourcing')items=[total,wait,active,paused,complete];
if(page==='orders'){let shipped=a.filter(r=>+r.qty>0&&+r.ship>=+r.qty).length;items=[k('MPS','MPS','MPS',unique('mps'),8),k('Đơn hàng (PO)','订单 (PO)','Orders (PO)',unique('po'),1),k('Dòng xuất thiếu','出货短缺行','Shipment shortage lines',a.filter(r=>calc(r,'short')>0).length,11),k('Dòng cắt thiếu','裁剪短缺行','Cut shortage lines',a.filter(r=>calc(r,'cutshort')>0).length,17),k('Đã xuất đủ','已足量出货','Fully shipped',shipped,12)];rate=sum('qty')?Math.min(100,Math.round(sum('ship')/sum('qty')*100)):0;segments=[rate,100-rate,0,0];note=T('Xuất thiếu = Đóng thùng − Xuất. Cắt thiếu = Xuất − Cắt. Chỉ tính chênh lệch dương.','出货短缺 = 装箱量 − 出货量。裁剪短缺 = 出货量 − 裁剪量。仅计正差。','Shipment shortage = packed minus shipped. Cut shortage = shipped minus cut. Positive differences only.');}
if(page==='sop'){let d=a.filter(r=>r.result==='done').length,t=a.filter(r=>r.result==='doing').length;items=[k('Tổng SOP','SOP总数','Total SOP',unique('code'),6),k('Chưa bắt đầu','未开始','Not Started',n-d-t,9),k('Đang đào tạo','培训中','Training in Progress',t,16),k('Đã hoàn thành','已完成','Completed',d,2)];rate=n?Math.round(d/n*100):0;segments=[d,t,n-d-t,0];}
let label=page==='orders'?T('Tỷ lệ xuất hàng','出货完成率','Shipment completion'):page==='sop'?T('Tỷ lệ hoàn thành đào tạo','培训完成率','Training completion'):T('Tỷ lệ hoàn thành','完成率','Completion rate'),den=segments.reduce((x,y)=>x+y,0)||1;return `<section class="module-summary"><div class="summary-head"><h3>${T('Tổng quan tiến độ','进度总览','Progress overview')}</h3><small>${T('Theo dữ liệu đã lọc','按筛选数据','Filtered records')}</small></div><div class="summary-grid">${items.map(([l,v,i])=>`<div class="summary-kpi"><span class="summary-icon">${icon(i)}</span><div><small>${l}</small><b>${v.toLocaleString()}</b></div></div>`).join('')}</div><div class="summary-progress" style="${page==='system'?'display:none':''}"><span>${label}</span><div class="track"><i style="width:${rate}%;background:linear-gradient(90deg,#a5dcca,#8fc9b7)"></i></div><strong>${rate}%</strong></div>${note?`<div class="summary-note">${note}</div>`:''}</section>`;}

function tablePage(){if(page==='outsourcing'&&planView==='pricing')return quotePage();let a=rows(page).filter(r=>schemas[page].every(f=>matchesExcelFilter(r,f))),fs=tabFields().filter(f=>(page!=='issues'||!['finding','handling','improve','conclusion','assign'].includes(f.k))&&(page!=='system'||['name','status'].includes(f.k)));let ordered=[...fs.filter(f=>pins[page+f.k]),...fs.filter(f=>!pins[page+f.k])];let left=126;let heads=ordered.map(f=>{let w=widths[page+f.k]|| (f.t==='long'?250:155),p=pins[page+f.k],style=`width:${w}px;min-width:${w}px;${p?`left:${left}px;z-index:5;`:''}`;if(p)left+=w;return `<th data-key="${f.k}" style="${style}"><button class="pin" title="Freeze column" onclick="pin('${f.k}')">${p?'◆':'◇'}</button>${tr(f.l)}<button type="button" class="excel-filter ${Object.hasOwn(filters,f.k)?'filtered':''}" onclick="openExcelFilter(event,'${f.k}')" aria-haspopup="dialog">${Object.hasOwn(filters,f.k)?'● ':''}${T('Lọc','筛选','Filter')} ▾</button><span class="resize" onpointerdown="resize(event,'${f.k}')"></span></th>`}).join('');return `${planTabs()}${summaryFilters()}<div id="moduleSummary">${moduleSummary(a)}</div><div class="toolbar"><div><button class="primary" onclick="edit()">＋ ${T('Thêm mới','新增','Add new')}</button> <button onclick="save();alert(T('Đã lưu','已保存','Saved'))">${T('Lưu dữ liệu','保存数据','Save data')}</button> ${page==='outsourcing'&&(planView==='table'||outputMode==='day')?`<button onclick="exportExcel(true)">${T('Tải mẫu Excel','下载模板','Download template')}</button>`:''} ${schemas[page]&&!(page==='outsourcing'&&planView==='gantt'&&outputMode==='month')?`<button onclick="document.getElementById('xlsxImport').click()">${T('Nhập Excel','导入 Excel','Import Excel')}</button><input id="xlsxImport" type="file" accept=".xlsx" hidden onchange="importOrders(this.files[0]);this.value=''">`: ''} <button onclick="exportExcel()">${T('Xuất Excel ↓','导出 Excel ↓','Export Excel ↓')}</button> <button onclick="filters={};render()">${T('Bỏ lọc','清除筛选','Clear filters')}</button> <button id="bulkEdit" ${page==='outsourcing'&&planView==='gantt'?'hidden':''} onclick="editSelection()" disabled>${T('Sửa hàng đã chọn','批量编辑','Edit selected')}</button> <button class="bulk-delete" id="bulkDelete" ${page==='outsourcing'&&planView==='gantt'?'hidden':''} onclick="deleteSelectedRows()" disabled>${T('Xóa lựa chọn','批量删除','Delete selected')}</button> <span id="selectionCount" ${page==='outsourcing'&&planView==='gantt'?'hidden':''} aria-live="polite"></span></div><small>${T('◇ Ghim cột · Kéo mép cột để đổi độ rộng · Nhấp đúp ô để sửa','◇ 冻结列 · 拖动调整列宽 · 双击编辑','◇ Freeze · Drag to resize · Double-click to edit')}</small></div>${page==='outsourcing'&&planView==='gantt'?productionGantt(a):''}<div class="tablewrap" ${page==='outsourcing'&&planView==='gantt'?'hidden':''}><table><thead><tr><th class="row-select" style="left:0;z-index:7"><input id="selectAllRows" type="checkbox" aria-label="${T('Chọn tất cả hàng hiển thị','全选可见行','Select all visible rows')}" onchange="selectVisibleRows(this.checked)"></th><th style="width:90px;left:36px;z-index:6">${T('Thao tác','操作','Actions')}</th>${heads}</tr></thead><tbody id="tbody"></tbody></table></div><p id="count" style="margin-top:12px"></p>`}function drawRows(){let fs=[...document.querySelectorAll('th[data-key]')].map(h=>schemas[page].find(f=>f.k===h.dataset.key));let a=rows(page).filter(r=>schemas[page].every(f=>matchesExcelFilter(r,f)));document.getElementById('moduleSummary').innerHTML=moduleSummary(a);document.getElementById('tbody').innerHTML=a.map(r=>{let left=126;return `<tr><td class="row-select" style="position:sticky;left:0;z-index:3"><input type="checkbox" class="select-record" data-id="${esc(r.id)}" aria-label="${T('Chọn hàng','选择行','Select row')}" onchange="selectOneRow(this)"></td><td style="position:sticky;left:36px;z-index:2"><div class="actions"><button title="${T('Xem chi tiết','查看明细','View details')}" onclick="edit('${r.id}')">${viewEye()}</button><button title="${T('Xóa','删除','Delete')}" onclick="del('${r.id}')">${trashIcon()}</button></div></td>`+fs.map(f=>{let p=pins[page+f.k],w=widths[page+f.k]||(f.t==='long'?250:155),style=p?`position:sticky;left:${left}px;z-index:1;`:'';if(p)left+=w;return `<td style="${style}" title="${esc(val(r,f))}" ${['text','long','number','date'].includes(f.t)?`ondblclick="inline(this,'${r.id}','${f.k}')"`:''}>${f.t==='status'?`<span class="pill">${esc(val(r,f))}</span>`:esc(val(r,f))}</td>`}).join('')+'</tr>'}).join('');document.getElementById('count').textContent=a.length+' / '+rows(page).length+' '+T('dòng','条记录','records');syncRowSelection();if(page==='outsourcing'&&planView==='table')enablePlanGrid(document.getElementById('tbody'),fs,a)}function pin(k){pins[page+k]=!pins[page+k];render()}function resize(e,k){e.preventDefault();let start=e.clientX,w=e.target.parentNode.offsetWidth;const move=ev=>{widths[page+k]=Math.max(90,w+ev.clientX-start);e.target.parentNode.style.width=widths[page+k]+'px';e.target.parentNode.style.minWidth=widths[page+k]+'px'};const up=()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);render()};window.addEventListener('pointermove',move);window.addEventListener('pointerup',up)}function inline(el,id,k){el.contentEditable=true;el.focus();el.onblur=()=>{let r=data[page].find(x=>x.id===id),f=schemas[page].find(x=>x.k===k);if(page==='outsourcing'&&f.t==='number'&&el.textContent.trim()&&!Number.isFinite(Number(el.textContent))){render();return}r[k]=f.t==='number'?(page==='outsourcing'&&el.textContent.trim()===''?'':Math.max(0,Number(el.textContent)||0)):el.textContent;save();render()};el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.blur()}}}function del(id){if(confirm(T('Xóa bản ghi này?','删除此记录？','Delete this record?'))){data[page]=data[page].filter(r=>r.id!==id);save();render()}}function edit(id){let r=data[page].find(x=>x.id===id)||{id:uid(),factory:document.getElementById('factory').value||'VA1',status:'todo',date:today(),version:'1.0'};let m=document.getElementById('modal');m.innerHTML=`<header><h2>${tr(pages[page])}</h2><button onclick="modal.close()">✕</button></header><form id="editor"><div class="fields">${(page==='outsourcing'&&planView==='table'?[...tabFields(),schemas.outsourcing.find(f=>f.k==='size')]:tabFields()).filter(f=>!['calc','auto'].includes(f.t)).map(f=>{let opts=f.t==='garment'?garmentTypes:f.t==='training'?Object.keys(training):f.t==='factory'?factories:f.t==='dept'?deps:f.t==='status'?Object.keys(statuses):f.t==='priority'?Object.keys(priorities):null;let v=r[f.k]??'';return `<label class="${f.t==='long'?'wide':''}">${tr(f.l)}${opts?`<select name="${f.k}"><option value=""></option>${opts.map(o=>`<option value="${o}" ${o===v?'selected':''}>${esc(f.t==='training'?tr(training[o]):f.t==='status'?tr((page==='outsourcing'?productionStates():statuses)[o]):f.t==='priority'?tr(priorities[o]):o)}</option>`).join('')}</select>`:f.t==='long'?`<textarea name="${f.k}">${esc(v)}</textarea>`:`<input name="${f.k}" type="${f.t}" ${f.t==='number'?'min="0" step="any"':''} ${f.k==='progress'?'max="100"':''} value="${esc(v)}">`}</label>`}).join('')}</div><button class="primary" type="submit">${T('Lưu lại','保存','Save')}</button> <button type="button" onclick="modal.close()">${T('Hủy','取消','Cancel')}</button></form>`;m.showModal();document.getElementById('editor').onsubmit=e=>{e.preventDefault();let x={...r,...Object.fromEntries(new FormData(e.target))};if(page==='issues'&&!x.no)x.no=nextCode('MT-',data.issues,'no');if(page==='sop'&&(!x.code||x.dept!==r.dept)){if(!x.dept){alert(T('Chọn bộ phận','请选择部门','Select department'));return}let prefix='SOP-'+x.dept+'-',n=Math.max(0,...data.sop.filter(z=>z.code?.startsWith(prefix)).map(z=>+z.code.slice(prefix.length)||0))+1;x.code=prefix+String(n).padStart(3,'0')}let i=data[page].findIndex(z=>z.id===x.id);if(i<0)data[page].push(x);else data[page][i]=x;save();m.close();render()}}function updateLayoutLabels(){let n=document.getElementById('navToggle'),t=document.getElementById('tabsToggle');let c=document.body.classList.contains('nav-small'),h=document.body.classList.contains('tabs-hidden');n.textContent=c?'»':'«';n.title=T(c?'Mở rộng phân hệ':'Thu gọn phân hệ',c?'展开模块':'折叠模块',c?'Expand sidebar':'Collapse sidebar');n.setAttribute('aria-label',n.title);t.title=T(h?'Hiện thanh tab':'Ẩn thanh tab',h?'显示标签栏':'隐藏标签栏',h?'Show tabs':'Hide tabs');t.setAttribute('aria-label',t.title);t.textContent=h?'▤ +':'▤ −'}function toggleLayout(k){document.body.classList.toggle(k);localStorage.setItem('eo-layout-'+k,document.body.classList.contains(k)?'1':'0');updateLayoutLabels()}for(let k of ['nav-small','tabs-hidden']){if(localStorage.getItem('eo-layout-'+k)==='1'||(k==='nav-small'&&localStorage.getItem('eo-layout-'+k)===null&&innerWidth<=800))document.body.classList.add(k)}
// Offline OOXML ZIP writer (stored entries, CRC32).
function zipExcel(files){let enc=new TextEncoder(),parts=[],central=[],offset=0,total=0;let crc=b=>{let c=0xffffffff;for(let x of b){c^=x;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return(c^0xffffffff)>>>0};let hdr=(n)=>{let b=new Uint8Array(n),d=new DataView(b.buffer);return {b,u:(p,v)=>d.setUint16(p,v,true),w:(p,v)=>d.setUint32(p,v,true)}};for(let [name,content] of Object.entries(files)){let n=enc.encode(name),b=enc.encode(content),c=crc(b),l=hdr(30),z=hdr(46);l.w(0,0x04034b50);l.u(4,20);l.w(14,c);l.w(18,b.length);l.w(22,b.length);l.u(26,n.length);z.w(0,0x02014b50);z.u(4,20);z.u(6,20);z.w(16,c);z.w(20,b.length);z.w(24,b.length);z.u(28,n.length);z.w(42,offset);parts.push(l.b,n,b);central.push(z.b,n);offset+=30+n.length+b.length;total+=46+n.length}let e=hdr(22),count=Object.keys(files).length;e.w(0,0x06054b50);e.u(8,count);e.u(10,count);e.w(12,total);e.w(16,offset);return new Blob([...parts,...central,e.b],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}

function productionExport(template=false){
 const daily=outputMode==='day',period=daily?(productionDay||today()):(gantMonth||(productionDay||today()).slice(0,7));
 const headers=facetTitles.slice(),count=facetKeys.length;
 const records=facetRows.filter(values=>facetMatch(values)).map(values=>daily?[...values,values.planPO,values.planId]:values.slice());
 if(daily){headers.push('PO','Plan ID');if(template){for(const row of records)row.fill('',6,count)}
  if(!template)for(const label of outputLabels()){
   const totals=Array(count-6).fill(0);
   for(const row of records)if(row[5]===label)totals.forEach((n,i)=>totals[i]+=Number(row[i+6])||0);
   records.push(['','','','','',T('Tổng','合计','Total')+' · '+label,...totals]);
  }
 }else{
  headers.push('Gantt');
  for(const row of records)row.push(row.slice(6).map(n=>Number(n)>0?'■':'·').join(''));
 }
 return {fields:headers.map((label,i)=>({k:i,l:[label,label,label],t:i===4||(i>=6&&i<count)?'number':'text'})),records,
 name:daily?T('Sản lượng theo ngày','日产量','Daily output'):T('Sản lượng theo tháng','月产量','Monthly output'),
 filename:(daily?'San_luong_ngay_':'San_luong_thang_')+period+'.xlsx'};
}
function exportExcel(template=false){const pricing=page==='outsourcing'&&planView==='pricing',production=page==='outsourcing'&&planView==='gantt'?productionExport(template):null,fields=production?production.fields:tabFields(),headers=pricing?[...document.querySelectorAll('table[data-layout="quotes"] thead th[data-col]')]:[],sheetName=production?production.name:pricing?T('Bảng giá gia công','外发加工报价','Subcontract pricing'):page;let fs=headers.length?headers.map(h=>fields.find(f=>f.k===h.dataset.col)):fields,a=production?production.records:template?[]:pricing?quoteView:rows(page).filter(r=>fs.every(f=>matchesExcelFilter(r,f))),xml=x=>String(x??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),col=i=>{let x='';for(i++;i;i=Math.floor((i-1)/26))x=String.fromCharCode(65+(i-1)%26)+x;return x},ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',pkg='http://schemas.openxmlformats.org/package/2006/relationships',end=col(fs.length-1)+(a.length+1);let cell=(v,i,j,num=false)=>`<c r="${col(i)}${j}" s="${j===1?1:0}" ${num?'':'t="inlineStr"'}>${num?`<v>${Number(v)}</v>`:`<is><t xml:space="preserve">${xml(v)}</t></is>`}</c>`;let sheet=`<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${fs.map((f,i)=>`<col min="${i+1}" max="${i+1}" width="${pricing&&headers[i]?.offsetWidth?Math.max(9,Math.round((headers[i].offsetWidth-5)/7)):f.t==='long'?48:Math.max(16,tr(f.l).length+4)}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${fs.map((f,i)=>cell(tr(f.l),i,1)).join('')}</row>${a.map((r,j)=>`<row r="${j+2}">${fs.map((f,i)=>{let v=production?r[f.k]:val(r,f);return cell(v,i,j+2,['number','calc'].includes(f.t)&&v!==''&&Number.isFinite(Number(v)))}).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${end}"/></worksheet>`;let files={'[Content_Types].xml':`<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,'_rels/.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${rel}"><sheets><sheet name="${xml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,'xl/_rels/workbook.xml.rels':`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${rel}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${rel}/styles" Target="styles.xml"/></Relationships>`,'xl/worksheets/sheet1.xml':sheet,'xl/styles.xml':`<styleSheet xmlns="${ns}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FF35347F"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6DFFF"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`};let u=URL.createObjectURL(zipExcel(files)),link=document.createElement('a');link.href=u;link.download=production?(template?'Mau_':'')+production.filename:(pricing?(template?'Mau_nhap_gia_gia_cong':'Bang_gia_gia_cong'):page)+'-'+new Date().toISOString().slice(0,10)+'.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
document.getElementById('photo').onchange=e=>{let file=e.target.files[0];if(!file)return;let reader=new FileReader();reader.onload=()=>{let im=new Image();im.onload=()=>{let c=document.createElement('canvas');c.width=Math.min(1200,im.width);c.height=im.height*c.width/im.width;c.getContext('2d').drawImage(im,0,0,c.width,c.height);try{localStorage.setItem('eo-photo',c.toDataURL('image/jpeg',.8));render()}catch{alert('Storage full')}};im.src=reader.result};reader.readAsDataURL(file)};document.getElementById('avatarFile').onchange=e=>{let f=e.target.files[0];if(!f)return;let u=URL.createObjectURL(f),im=new Image();im.onload=()=>{let c=document.createElement('canvas');c.width=c.height=256;let z=Math.min(im.width,im.height);c.getContext('2d').drawImage(im,(im.width-z)/2,(im.height-z)/2,z,z,0,0,256,256);try{localStorage.setItem('eo-avatar',c.toDataURL('image/jpeg',.85));render()}catch{alert('Storage full')}URL.revokeObjectURL(u)};im.onerror=()=>{URL.revokeObjectURL(u);alert('Invalid image')};im.src=u;e.target.value=''};initializeOffice();save();render();
async function importOrders(file){if(!file)return;const target=page,child=planView,mode=outputMode;try{let b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),u=p=>v.getUint16(p,true),w=p=>v.getUint32(p,true),dec=new TextDecoder(),end=b.length-22;while(end>=Math.max(0,b.length-65557)&&w(end)!==0x06054b50)end--;if(end<0||w(end)!==0x06054b50)throw Error('Invalid XLSX');let p=w(end+16),files={};for(let i=0;i<u(end+10);i++){let method=u(p+10),size=w(p+20),nl=u(p+28),name=dec.decode(b.slice(p+46,p+46+nl)),off=w(p+42),start=off+30+u(off+26)+u(off+28);if(name.endsWith('.xml')||name.endsWith('.rels')){let bytes=b.slice(start,start+size);if(method===8)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());else if(method!==0)throw Error('Unsupported ZIP compression');files[name]=dec.decode(bytes)}p+=46+nl+u(p+30)+u(p+32)}let parse=x=>new DOMParser().parseFromString(x,'application/xml'),els=(x,n)=>Array.from(x.getElementsByTagNameNS('*',n)),shared=files['xl/sharedStrings.xml']?els(parse(files['xl/sharedStrings.xml']),'si').map(x=>els(x,'t').map(t=>t.textContent).join('')):[],sheet=files['xl/worksheets/sheet1.xml']||files[Object.keys(files).find(x=>/^xl\/worksheets\/sheet[^/]+\.xml$/.test(x))];if(!sheet)throw Error('No worksheet');let rr=els(parse(sheet),'row').map(row=>{let a=[];for(let c of els(row,'c')){let col=0;for(let ch of (c.getAttribute('r')||'A').match(/^[A-Z]+/)[0])col=col*26+ch.charCodeAt(0)-64;let t=c.getAttribute('t'),val=els(c,'v')[0]?.textContent||'';a[col-1]=t==='s'?shared[+val]:t==='inlineStr'?els(c,'t').map(t=>t.textContent).join(''):val}return a});if(page!==target||(target==='outsourcing'&&(child!==planView||mode!==outputMode)))throw Error(T('Vui lòng chọn lại file tại phân hệ hiện tại','请重新选择文件','Select the file again in the current view'));if(target==='outsourcing'&&child==='gantt'){if(mode!=='day')throw Error('Daily input only');const {edits,days}=dailySheetEdits(rr);if(!edits.length)throw Error(T('Không có sản lượng để nhập','没有可导入产量','No quantities to import'));if(confirm(T('Cập nhật số ô sản lượng: ','更新产量单元格：','Update production cells: ')+edits.length)){applyGrid(edits);productionDay=[...days].sort().at(-1);gantMonth=productionDay.slice(0,7);render()}return}let norm=x=>String(x||'').trim().toLowerCase(),fs=(target==='outsourcing'?tabFields():schemas[target]).filter(f=>f.t!=='calc'),map=(rr.shift()||[]).map(h=>fs.find(f=>[f.k,...f.l,...(f.k==='label'?['Label','标签']:[])].some(x=>norm(x)===norm(h))));if(target==='outsourcing'&&child==='table'&&(!['mps','color','qty'].every(k=>map.some(f=>f?.k===k))||!map.some(f=>['po','cutPlan','status','shipPlan'].includes(f?.k))))throw Error(T('Dùng mẫu Bảng kế hoạch','请使用计划表模板','Use the plan table template'));if(target==='outsourcing'&&child==='pricing'&&!map.some(f=>['quoteNo','quoteCM','contractRate'].includes(f?.k)))throw Error('Use the pricing template');if(target==='orders'&&(!map.some(f=>f?.k==='mps')||!map.some(f=>f?.k==='qty')))throw Error('Missing MPS / Order Qty headers');if(!map.some(Boolean))throw Error('Unknown headers');let out=[];for(let row of rr){if(!row.some(x=>String(x||'').trim()))continue;let r={id:uid()};map.forEach((f,i)=>{if(!f)return;let x=row[i]??'';if(f.t==='number'&&!(target==='outsourcing'&&String(x).trim()==='')){let n=Number(String(x).replace(/,/g,''));if(!Number.isFinite(n)||n<0)throw Error('Invalid number: '+x);x=n}if(f.t==='date'&&/^\d+(\.\d+)?$/.test(x))x=new Date(Date.UTC(1899,11,30)+Math.floor(+x)*86400000).toISOString().slice(0,10);const dict={training,status:target==='outsourcing'?productionStates():statuses,priority:priorities}[f.t];if(dict&&x){const key=Object.keys(dict).find(k=>k===x||dict[k].includes(x));if(!key)throw Error(String(x));x=key}r[f.k]=x});if(target==='issues')r.no=nextCode('MT-',data.issues.concat(out),'no');if(target==='sop'){if(!r.dept)throw Error('Missing department');r.code=nextCode('SOP-'+r.dept+'-',data.sop.concat(out),'code')}if(target==='orders'&&!r.mps)throw Error('Missing MPS');out.push(r)}if(target==='outsourcing'&&planView==='pricing'){
 const groups=quoteGroups(),patches=new Map();for(const imported of out){const matches=groups.filter(g=>['factory','supplier','buyer','season','style','mps','color','extendDate'].every(k=>!(k in imported)||String(imported[k])===String(g[k]??'')));if(!imported.mps||matches.length!==1)throw Error(T('Cần MPS và thông tin xác định đúng một nhóm báo giá','需唯一匹配报价组','Each row must match one quote group'));const patch=Object.fromEntries([...quoteEdits].filter(k=>k in imported&&!(imported[k]===''&&matches[0].mixed.has(k))).map(k=>[k,imported[k]]));if(patch.garmentType&&!garmentTypes.includes(patch.garmentType))throw Error(patch.garmentType);for(const id of matches[0].members){if(patches.has(id))throw Error('Duplicate quotation');patches.set(id,patch)}}
 if(!confirm(T('Cập nhật báo giá','更新报价','Update quotations')+' ('+out.length+')?'))return;const next={...data,outsourcing:data.outsourcing.map(r=>({...r,...patches.get(r.id)}))};localStorage.setItem('eo-v1',JSON.stringify(next));data=next;render();return
 }if(confirm(T('Thêm '+out.length+' dòng? Dữ liệu cũ được giữ nguyên.','追加 '+out.length+' 行？保留原数据。','Append '+out.length+' rows? Existing data is retained.'))){const next={...data,[target]:[...data[target],...out]};localStorage.setItem('eo-v1',JSON.stringify(next));data=next;render()}}catch(e){alert(T('Không nhập được Excel: ','Excel 导入失败：','Excel import failed: ')+e.message)}}

function excelKey(r,f){return ['status','priority','training'].includes(f.t)?String(r[f.k]||({priority:'normal'}[f.t]||'todo')):String(val(r,f)??'')}
function matchesExcelFilter(r,f){return !Object.hasOwn(filters,f.k)||filters[f.k].includes(excelKey(r,f))}
function closeExcelFilter(){document.getElementById('excelFilterPopup')?.remove()}
function openExcelFilter(event,key){
 event.stopPropagation();closeExcelFilter();
 const f=schemas[page].find(x=>x.k===key), map=new Map();
 for(const r of rows(page).filter(r=>schemas[page].every(g=>g.k===key||matchesExcelFilter(r,g))))map.set(excelKey(r,f),String(val(r,f)??''));
 for(const k of filters[key]||[])if(!map.has(k)){const r=data[page].find(r=>excelKey(r,f)===k);map.set(k,r?String(val(r,f)):k)}
 valuePopup(event,key,tr(f.l),map,filters);
}
function valuePopup(event,key,title,map,state){event.stopPropagation();closeExcelFilter();
 const keys=[...map.keys()].sort((a,b)=>map.get(a).localeCompare(map.get(b),document.documentElement.lang,{numeric:true}));
 const selected=new Set(Object.hasOwn(state,key)?state[key]:keys);
 const p=document.createElement('section');p.id='excelFilterPopup';p.setAttribute('role','dialog');p.setAttribute('aria-label',title);p.innerHTML='<strong></strong><input type="search"><label class="ef-all"><input type="checkbox"><span></span></label><div class="ef-list"></div><div class="ef-buttons"><button data-clear></button><button data-cancel></button><button data-apply class="primary"></button></div>';
 document.body.append(p);p.querySelector('strong').textContent=title;
 const q=p.querySelector('input[type=search]'),all=p.querySelector('.ef-all input'),list=p.querySelector('.ef-list');q.placeholder=T('Tìm kiếm...','搜索...','Search...');
 p.querySelector('.ef-all span').textContent=T('Chọn tất cả','全选','Select all');
 const visible=()=>keys.filter(k=>(map.get(k)||T('(Trống)','(空白)','(Blanks)')).toLowerCase().includes(q.value.toLowerCase()));
 function sync(){const a=visible(),n=a.filter(k=>selected.has(k)).length;all.checked=a.length>0&&n===a.length;all.indeterminate=n>0&&n<a.length;all.disabled=!a.length}
 function paint(){list.replaceChildren();for(const k of visible()){const l=document.createElement('label'),c=document.createElement('input'),t=document.createElement('span');c.type='checkbox';c.checked=selected.has(k);t.textContent=map.get(k)||T('(Trống)','(空白)','(Blanks)');c.onchange=()=>{c.checked?selected.add(k):selected.delete(k);sync()};l.append(c,t);list.append(l)}sync()}
 q.oninput=paint;all.onchange=()=>{for(const k of visible())all.checked?selected.add(k):selected.delete(k);paint()};
 const clear=p.querySelector('[data-clear]'),cancel=p.querySelector('[data-cancel]'),apply=p.querySelector('[data-apply]');
 clear.textContent=T('Bỏ lọc','清除筛选','Clear');cancel.textContent=T('Hủy','取消','Cancel');apply.textContent=T('Áp dụng','确定','Apply');
 clear.onclick=()=>{delete state[key];closeExcelFilter();render()};cancel.onclick=closeExcelFilter;apply.onclick=()=>{state[key]=[...selected];closeExcelFilter();render()};
 paint();const b=event.currentTarget.getBoundingClientRect();p.style.left=Math.max(8,Math.min(b.left,innerWidth-p.offsetWidth-8))+'px';p.style.top=Math.max(8,Math.min(b.bottom+4,innerHeight-p.offsetHeight-8))+'px';q.focus();
}
document.addEventListener('click',e=>{if(!e.target.closest('#excelFilterPopup,.excel-filter'))closeExcelFilter()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeExcelFilter()});
window.addEventListener('resize',closeExcelFilter);
document.addEventListener('scroll',e=>{if(!e.target.closest?.('#excelFilterPopup'))closeExcelFilter()},true);

function visibleRowChecks(){return [...document.querySelectorAll(document.getElementById('production-grid')?'#production-grid .select-record':'#tbody .select-record')]}
function syncRowSelection(){const boxes=visibleRowChecks(),ids=new Set(boxes.map(b=>b.dataset.id));for(const id of selectedRows)if(!ids.has(id))selectedRows.delete(id);for(const b of boxes){b.checked=selectedRows.has(b.dataset.id);b.closest('tr').classList.toggle('row-selected',b.checked)}const all=document.getElementById('ganttSelectAll')||document.getElementById('selectAllRows'),n=boxes.filter(b=>b.checked).length;if(all){all.checked=boxes.length>0&&n===boxes.length;all.indeterminate=n>0&&n<boxes.length;all.disabled=!boxes.length}document.getElementById('bulkEdit').disabled=!n;document.getElementById('bulkDelete').disabled=!n;document.getElementById('selectionCount').textContent=T('Đã chọn ','已选 ','Selected ')+n}
function selectOneRow(b){b.checked?selectedRows.add(b.dataset.id):selectedRows.delete(b.dataset.id);syncRowSelection()}
function selectVisibleRows(checked){for(const b of visibleRowChecks())checked?selectedRows.add(b.dataset.id):selectedRows.delete(b.dataset.id);syncRowSelection()}
function deleteSelectedRows(){const ids=new Set(visibleRowChecks().filter(b=>b.checked).map(b=>b.dataset.id));if(!ids.size)return;if(!confirm(page==='outsourcing'?T('Xóa '+ids.size+' kế hoạch và toàn bộ sản lượng ngày của các kế hoạch này?','删除 '+ids.size+' 个计划及其所有日产量记录？','Delete '+ids.size+' plans and all their daily output records?'):T('Xóa vĩnh viễn '+ids.size+' hàng đã chọn?','永久删除已选的 '+ids.size+' 行？','Permanently delete '+ids.size+' selected rows?')))return;const next={...data,[page]:data[page].filter(r=>!ids.has(String(r.id)))};try{localStorage.setItem('eo-v1',JSON.stringify(next))}catch(e){alert(e.message);return}data=next;selectedRows.clear();render()}

function editSelection(){
 const ids=new Set(selectedRows);
 if(!ids.size)return;
 edit([...ids][0]);
 const dialog=document.getElementById('modal'), form=dialog.querySelector('form');
 dialog.querySelector('h2').textContent=T('Sửa hàng đã chọn','批量编辑','Edit selected')+' ('+ids.size+')';
 const labels=[...form.querySelectorAll('.fields label')];
 const picker=document.createElement('select');
 for(const label of labels){
  const field=label.querySelector('[name]');
  picker.add(new Option(label.firstChild.textContent,field.name));
 }
 const caption=document.createElement('label');
 caption.textContent=T('Chọn cột cần cập nhật','选择要更新的列','Choose a column to update');
 caption.append(picker);form.prepend(caption);
 function switchField(){
  for(const label of labels){
   const field=label.querySelector('[name]');
   field.disabled=field.name!==picker.value;
   label.style.display=field.disabled?'none':'';
  }
 }
 picker.onchange=switchField;switchField();
 form.onsubmit=event=>{
  event.preventDefault();
  const key=picker.value,value=form.elements.namedItem(key).value;
  const records=data[page].map(row=>({...row}));
  if(page==='sop'&&key==='dept'&&!value){alert(T('Chọn bộ phận','请选择部门','Select department'));return}
  for(const row of records.filter(row=>ids.has(row.id))){
   if(page==='sop'&&key==='dept'&&row.dept!==value){
    const prefix='SOP-'+value+'-';
    const number=records.reduce((n,r)=>r.code?.startsWith(prefix)?Math.max(n,Number(r.code.slice(prefix.length))||0):n,0)+1;
    row.code=prefix+String(number).padStart(3,'0');
   }
   row[key]=value;
  }
  try{localStorage.setItem('eo-v1',JSON.stringify({...data,[page]:records}))}catch(error){alert(error.message);return}
  data[page]=records;dialog.close();selectedRows.clear();render();
 };
}


if(['#san-luong','#san-luong-thang'].includes(location.hash)){planView='gantt';outputMode=location.hash.endsWith('-thang')?'month':'day';go('outsourcing')}
