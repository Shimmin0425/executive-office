// Personal tasks stay in this browser. Legacy delegated tasks and private workspace sync
// continue to use eo-v1, with no implicit copying between the two lists.
(() => {
 'use strict';
 const storageKey='eo-personal-tasks-v1';
 const get=id=>document.getElementById(id);
 const factory=()=>get('factory').value;
 const fields=[
  F('name','Công việc','工作事项','Task','long'),
  F('deadline','Hạn hoàn thành','截止日期','Due date','date'),
  F('priority','Ưu tiên','优先级','Priority','priority'),
  F('status','Trạng thái','状态','Status','status'),
  F('progress','Tiến độ (%)','进度 (%)','Progress (%)','number'),
  F('factory','Nhà máy','工厂','Factory'),
  F('notes','Bước tiếp theo / Ghi chú','下一步 / 备注','Next step / Notes','long'),
  F('completed','Hoàn thành ngày','完成日期','Completed on','date')
 ];
 const day=()=>{
  const d=new Date();
  return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
 };
 const showDate=s=>s?s.split('-').reverse().join('/'):'';
 const modes={
  open:L('Chưa hoàn thành','未完成','Open'),late:L('Quá hạn','已逾期','Overdue'),
  due:L('Đến hạn hôm nay','今日到期','Due today'),done:L('Đã hoàn thành','已完成','Completed'),
  all:L('Tất cả','全部','All tasks')
 };
 let list=[],raw=null,locked=false,mode='open',term='',sortDue=false;
 const historyStack=[];
 const selected=new Set();
 let layout,columns;
 const width={name:280,deadline:155,priority:124,status:157,progress:132,factory:114,notes:265,completed:163};
 const formatted=(r,f)=>f.t==='date'?showDate(r[f.k]):String(val(r,f));
 function filtered(except){
  const q=normalizedSearch(term.trim());
  return scoped().filter(r=>(!q||normalizedSearch(fields.map(f=>formatted(r,f)).join(' ')).includes(q))&&
   fields.every(f=>f.k===except||matchesExcelFilter(r,f)));
 }
 function columnFilter(event,key){
  const f=fields.find(field=>field.k===key);
  const map=new Map(filtered(key).filter(r=>matches(r,mode)).map(r=>[excelKey(r,f),formatted(r,f)]));
  for(const r of list)if(filters[key]?.includes(excelKey(r,f)))map.set(excelKey(r,f),formatted(r,f));
  valuePopup(event,key,title(f),map,filters);
 }
 function clearView(){filters={};term='';sortDue=false;mode='open'}
 
 const initial=(name='')=>({id:uid(),name,deadline:'',priority:'normal',status:'todo',progress:0,factory:factory(),notes:'',completed:''});
 function load(){
  try{
   const value=localStorage.getItem(storageKey);
   const items=JSON.parse(value??'[]');
   if(!Array.isArray(items)||!items.every(r=>typeof r?.name==='string'&&typeof r.id==='string'))throw Error('Invalid list');
   if(raw!==value)historyStack.length=0;
   list=items;raw=value;locked=false;
  }catch{locked=true}
 }
 load();
 function commit(next,undo=false){
  try{
   if(locked)throw Error(T('Không đọc được danh sách.','无法读取列表。','Cannot read task list.'));
   if(raw!==localStorage.getItem(storageKey)){
    load();render();
    throw Error(T('Danh sách đã thay đổi ở tab khác. Vui lòng kiểm tra và nhập lại.','其他标签页已修改列表，请核对后重试。','List changed in another tab. Review and retry.'));
   }
   const json=JSON.stringify(next);
   if(raw===json)return true;
   localStorage.setItem(storageKey,json);
   if(!undo){historyStack.push(list);if(historyStack.length>20)historyStack.shift()}
   else historyStack.pop();
   raw=json;list=next;return true;
  }catch(e){alert(T('Chưa lưu được','未能保存','Not saved')+' – '+e.message);return false}
 }
 const open=r=>r.status!=='done';
 function matches(r,m,today=day()){
  if(m==='late')return open(r)&&!!r.deadline&&r.deadline<today;
  if(m==='due')return open(r)&&r.deadline===today;
  return m==='all'||(m==='done'?!open(r):open(r));
 }
 const scoped=()=>list.filter(r=>!factory()||r.factory===factory());
 function results(){
  const today=day(),records=filtered().filter(r=>matches(r,mode,today));
  if(sortDue)records.sort((a,b)=>(a.deadline||'9999-99-99').localeCompare(b.deadline||'9999-99-99'));
  return records;
 }
 function summary(){
  const today=day(),records=filtered();
  return Object.entries(modes).map(([k,l])=>{
   const n=records.filter(r=>matches(r,k,today)).length;
   return `<button class="pt-count eo-kpi pt-${k}" data-mode="${k}" aria-pressed="${k===mode}">${kpiContent(tr(l),n)}</button>`;
  }).join('');
 }
 function dashboardLinks(){
  if(locked)return '';
  const a=scoped(),today=day();
  return ['open','late','due'].map(k=>`<button class="eo-kpi" data-personal="${k}">${kpiContent((k==='open'?tr(pages.tasks)+' · ':'')+tr(modes[k]),a.filter(r=>matches(r,k,today)).length)}</button>`).join('');
 }
 const labels={
  batch:L('Dán nhiều dòng','批量粘贴','Paste rows'),add:L('Thêm việc','新增任务','Add task'),
  undo:L('Hoàn tác','撤销','Undo'),import:L('Nhập Excel','导入 Excel','Import Excel'),
  export:L('Xuất Excel','导出 Excel','Export Excel'),template:L('Tải mẫu','下载模板','Template'),
  remove:L('Xóa công việc','删除任务','Delete task'),toggle:L('Đánh dấu hoàn thành','标记完成','Mark complete'),
  reopen:L('Mở lại','重新打开','Reopen'),blank:L('Nhập hoặc dán từ Excel…','输入或从 Excel 粘贴…','Type or paste from Excel…')
 };
 const statusDict={todo:statuses.todo,doing:statuses.doing,hold:statuses.hold,done:statuses.done};
 const priorityDict={high:priorities.high,normal:priorities.normal,low:priorities.low};
 const title=f=>tr(f.l);
 const normalize=s=>normalizedSearch(String(s??'').trim()).replace(/[\s()/%_–-]+/g,'');
 const aliases=[
  ['tên công việc','nội dung công việc','việc cần làm','đầu công việc','task name','work','任务','任务名称','事项'],
  ['ngày hết hạn','hạn xử lý','hạn','deadline','due','到期日'],['mức ưu tiên','priority level'],
  ['tình trạng','进展'],['% hoàn thành','tiến độ','progress','完成度'],['nhà máy','工厂代码'],
  ['ghi chú','notes','note','next step','remarks','备注'],['ngày hoàn thành','completed date','完成时间']
 ];
 function parseDate(x){
  if(!x)return '';
  let input=x.replace(/^(\d{1,2})[.-](\d{1,2})[.-](\d{4})$/,'$1/$2/$3');
  if(/^\d+([.]\d+)?$/.test(input)&&(+input<10000||+input>2958465))throw Error('DD/MM/YYYY');
  input=input.replace(/^(\d{4})-(\d{1,2})-(\d{1,2})$/,(s,y,m,d)=>y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0'));
  const date=EO819.isoDate(input);
  if(!date)throw Error('DD/MM/YYYY');
  return date;
 }
 function parseValue(f,rawValue){
  const x=String(rawValue??'').trim();
  if(f.t==='date')return parseDate(x);
  if(f.t==='number'){
   if(!x)return 0;
   const n=Number(x.replace(/%$/,'').replace(',','.'));
   if(!Number.isFinite(n)||n<0||n>100)throw Error('0–100%');
   return n;
  }
  if(f.k==='priority'||f.k==='status'){
   const priority=f.k==='priority';
   if(!x)return priority?'normal':'todo';
   const dict=priority?priorityDict:statusDict;
   const more=priority?{high:['urgent','khẩn','khẩn cấp','紧急'],normal:['normal','vừa','bình thường','普通']}:
    {todo:['chưa bắt đầu','chưa hoàn thành','not started','to do','open','未完成','未开始'],doing:['đang làm','đang thực hiện','đang xử lý','处理中'],done:['đã hoàn thành','xong','complete','完成'],hold:['chờ','chờ phản hồi','paused','暂停']};
   const key=Object.keys(dict).find(k=>[k,...dict[k],...(more[k]||[])].some(l=>normalize(x)===normalize(l)));
   if(!key)throw Error(Object.values(dict).map(tr).join(' / '));
   return key;
  }
  if(f.k==='factory'){
   if(x&&!factories.includes(x.toUpperCase()))throw Error(factories.join(', '));
   return x.toUpperCase();
  }
  return x;
 }
 function update(row,patch){
  const next={...row,...patch};
  if(!next.name)throw Error(T('Cần tên công việc','请填写工作事项','Task name required'));
  const has=k=>Object.hasOwn(patch,k);
  if(has('status')&&patch.status!=='done'&&has('progress')&&patch.progress===100)
   throw Error(T('Tiến độ 100% cần trạng thái hoàn thành','进度 100% 时状态应为已完成','100% requires completed status'));
  if(has('progress')&&!has('status')){
   if(next.progress===100)next.status='done';
   else if(!open(row)||row.status==='todo'&&next.progress>0)next.status=next.progress?'doing':'todo';
  }
  if(has('completed')&&next.completed&&!has('status')&&!has('progress'))next.status='done';
  if(next.status==='done'){
   if(open(row)){next.priorStatus=row.status;next.priorProgress=row.progress}
   next.completed=next.completed||day();next.progress=100;
  }else{
   if(has('completed')&&patch.completed)throw Error(T('Việc chưa xong không có ngày hoàn thành','未完成的任务不能有完成日期','Open tasks cannot have a completion date'));
   next.completed='';
   if(next.progress===100)next.progress=next.priorProgress??0;
  }
  return next;
 }
 // Excel's clipboard uses tabs, with quoted line breaks and doubled quotes.
 function splitClipboard(text){
  const rows=[];let row=[],value='',quoted=false;
  const s=text.replace(/\r\n?/g,'\n').replace(/^\uFEFF/,'');
  for(let i=0;i<s.length;i++){
   const c=s[i];
   if(quoted){
    if(c!=='"')value+=c;
    else if(s[i+1]==='"'){value+='"';i++}
    else quoted=false;
   }else if(c==='"'&&!value&&/^"(?:[^"]|"")*"(?:\t|\n|$)/.test(s.slice(i)))quoted=true;
   else if(c==='\t'||c==='\n'){
    row.push(value);value='';
    if(c==='\n'){rows.push(row);row=[]}
   }else value+=c;
  }
  if(value||row.length){row.push(value);rows.push(row)}
  return rows;
 }
 function applyRows(input,anchor=null,file=false){
  const nonempty=r=>r.some(v=>String(v??'').trim());
  const rows=input.slice();
  while(rows.length&&!nonempty(rows[0]))rows.shift();
  if(!rows.length)throw Error(T('Chưa có dữ liệu','没有数据','No data'));
  const indexes=Array.from(rows[0],v=>fields.findIndex((f,i)=>[...f.l,...aliases[i],f.k].some(l=>normalize(l)===normalize(v))));
  const header=indexes.includes(0)&&(indexes.filter(i=>i>=0).length>=2||rows[0].length===1&&(file||rows.length>1));
  if(header){
   const known=indexes.filter(i=>i>=0);
   if(new Set(known).size!==known.length)throw Error(T('Trùng tiêu đề cột','列名重复','Duplicate headers'));
   rows.shift();
  }
  const visible=anchor?.id?columns:fields;
  const column=anchor?visible.indexOf(fields[anchor.col]):0;
  const byId=anchor?.id?new Map(list.map(r=>[r.id,r])):null;
  const view=byId?Array.from(get('pt-body').rows,r=>byId.get(r.dataset.id)).filter(Boolean):[];
  const start=view.findIndex(r=>r.id===anchor?.id);
  const replacements=new Map(),appended=[];
  rows.forEach((line,n)=>{
   if(!nonempty(line))return;
   const existing=start>=0?view[start+n]:null,patch={};
   let label='';
   try{
    for(let i=0;i<line.length;i++){
     const f=header?fields[indexes[i]]:visible[column+i],v=String(line[i]??'').trim();
     if(!f){if(v)throw Error(T('Cột ngoài mẫu','模板以外的列','Unexpected column')+' '+(i+1));continue}
     label=title(f);
     if(!v&&(!existing||file))continue;
     patch[f.k]=parseValue(f,v);
    }
    label='';
    const r=update(existing||initial(),patch);
    if(existing)replacements.set(r.id,r);else appended.push(r);
   }catch(e){throw Error(T('Dòng ','行 ','Row ')+(n+(header?2:1))+' · '+[label,e.message].filter(Boolean).join(' – '))}
  });
  if(!appended.length&&!replacements.size)throw Error(T('Không có dòng công việc','无任务行','No task rows'));
  if((file||replacements.size)&&!confirm(T('Thêm ','新增 ','Add ')+appended.length+T(' việc, cập nhật ',' 项，更新 ',' tasks, update ')+replacements.size+'?'))return false;
  const next=[...list.map(r=>replacements.get(r.id)||r),...appended];
  if(!commit(next))return false;
  if(appended.length){
   filters={};term='';sortDue=false;
   if(!appended.every(r=>matches(r,mode)))mode='all';
   if(factory()&&appended.some(r=>r.factory!==factory()))get('factory').value='';
  }
  render();
  if(appended.length)focusCell(appended[0].id,0);
  message(T('Đã thêm ','已新增 ','Added ')+appended.length+T(' · Đã cập nhật ',' · 已更新 ',' · Updated ')+replacements.size);
  return true;
 }
 const message=text=>{if(get('pt-message'))get('pt-message').textContent=text};
 const emptyRow=()=>({...initial(),id:'',priority:'',status:'',progress:'',factory:''});
 const options=(values,active)=>[['','—'],...Object.entries(values)].map(([k,l])=>
  `<option value="${k}" ${k===active?'selected':''}>${k?tr(l):l}</option>`).join('');
 function input(r,f,i){
  const v=r[f.k]??'',attr=`aria-label="${title(f)}" data-col="${i}" data-field="${f.k}"`;
  if(f.k==='completed')return `<span class="pt-date">${showDate(v)}</span>`;
  if(f.k==='priority'||f.k==='status'||f.k==='factory'){
   const values=f.k==='priority'?priorityDict:f.k==='status'?statusDict:Object.fromEntries(factories.map(x=>[x,L(x,x,x)]));
   return `<select ${attr} class="pt-${v}">${options(values,v)}</select>`;
  }
  if(f.t==='long')return `<textarea rows="1" ${attr} title="${esc(v)}" placeholder="${f.k==='name'&&!r.id?tr(labels.blank):''}">${esc(v)}</textarea>`;
  if(f.t==='number')return `<input ${attr} value="${esc(v)}" inputmode="decimal" style="--progress:${+v}%">`;
  return `<input ${attr} autocomplete="off" placeholder="DD/MM/YYYY" value="${showDate(v)}">`;
 }
 function tableRow(r){
  const line=document.createElement('tr');
  line.innerHTML=`<td class="row-select"></td><td class="eo-actions"></td>
   <td class="pt-check"><input type="checkbox" data-toggle></td>`+
   columns.map(f=>`<td class="pt-c-${f.k}" ${gridCellAttrs(f.k,layout)}>${input(r,f,fields.indexOf(f))}</td>`).join('');
  paintRow(line,r);
  return line;
 }
 function paintRow(line,r){
  line.dataset.id=r.id;
  line.className=!r.id?'pt-blank':!open(r)?'pt-finished':matches(r,'late')?'pt-overdue':matches(r,'due')?'pt-today':'';
  const box=line.querySelector('[data-toggle]');
  box.checked=!open(r);box.disabled=!r.id;
  box.title=tr(open(r)?labels.toggle:labels.reopen);
  box.setAttribute('aria-label',box.title+' '+r.name);
  if(r.id&&!line.querySelector('[data-pick]')){
   const select=document.createElement('input');
   select.type='checkbox';select.dataset.pick='';select.dataset.id=r.id;
   select.setAttribute('aria-label',T('Chọn hàng','选择行','Select row'));
   line.querySelector('.row-select').append(select);
   line.querySelector('.eo-actions').innerHTML=rowActions();
  }
  line.classList.toggle('row-selected',selected.has(r.id));
  line.querySelector('.pt-date').textContent=showDate(r.completed);
  for(const el of line.querySelectorAll('[data-field]')){
   const k=el.dataset.field,v=r[k]??'';
   el.value=k==='deadline'?showDate(v):v;
   if(el.matches('select'))el.className='pt-'+v;
   if(k==='progress')el.style.setProperty('--progress',(+v||0)+'%');
   if(el.matches('textarea'))el.title=v;
  }
 }
 function panel(){
  if(locked)return '<div class="panel">'+T('Không đọc được việc cá nhân. Dữ liệu cũ được giữ nguyên.','无法读取个人任务，已保留原数据。','Could not read your list. Existing data is unchanged.')+'</div>';
  const button=(k,cls='')=>`<button id="pt-${k}" class="${cls}">${k==='add'?'＋ ':''}${tr(labels[k])}</button>`;
  layout=gridLayout('tasks',fields,innerWidth<750?[]:['name']);
  columns=gridFields(fields,layout);
  const del=T('Xóa các hàng đã chọn','删除所选行','Delete selected rows');
  const search=T('Tìm công việc, ghi chú…','搜索工作事项、备注…','Search tasks or notes…');
  return `<section id="personal-tasks">
   <div id="pt-counts" class="eo-indicators">${summary()}</div>
   <div class="pt-tools">
    ${button('add','primary')}${button('batch')}
    <input type="search" id="pt-search" placeholder="${search}" aria-label="${search}" value="${esc(term)}">
    <button id="pt-sort" aria-pressed="${sortDue}">${sortDue?T('Theo thứ tự nhập','按录入顺序','Entry order'):T('Hạn gần nhất ↑','截止日期 ↑','Earliest due ↑')}</button>
    <button id="pt-reset">${T('Bỏ lọc','清除筛选','Reset')}${Object.keys(filters).length?' ('+Object.keys(filters).length+')':''}</button>
    ${button('undo')}${button('template')}${button('import')}${button('export')}
    <button id="pt-delete" class="bulk-delete" title="${del}" aria-label="${del}" disabled>${trashIcon()}<span id="pt-selected"></span></button>
    <input id="pt-file" type="file" hidden accept=".xlsx">
   </div>
   <div class="pt-info"><b id="pt-total"></b><span>${T('Dán bảng Excel vào dòng trống. Tab sang phải, Enter xuống dòng.','可将 Excel 表格粘贴至空白行。Tab 向右，Enter 向下。','Paste Excel cells into a blank row. Tab moves right, Enter moves down.')}</span>
   <span role="status" id="pt-message"></span></div>
   ${gridWarning()}
   <div id="pt-grid" class="eo-grid"><table>
    <thead><tr><th class="row-select" data-width="36"><input id="pt-all" type="checkbox" aria-label="${T('Chọn tất cả hàng hiển thị','全选可见行','Select all visible rows')}"></th>
    <th class="eo-actions" data-width="76">${T('Thao tác','操作','Actions')}</th>
    <th class="pt-check" data-width="54" title="${tr(labels.toggle)}">${T('Xong','完成','Done')}</th>
    ${columns.map(f=>gridHeader(f,layout,width[f.k],'pt-c-'+f.k)).join('')}</tr></thead>
    <tbody id="pt-body"></tbody>
   </table></div>
   <div class="pt-foot">${T('Tự lưu trên trình duyệt này. Xuất Excel để sao lưu tất cả công việc.','自动保存在此浏览器中。导出 Excel 可备份所有任务。','Saved in this browser. Export to Excel to back up all tasks.')}</div>
  </section>`;
 }
 function sync(){
  const boxes=Array.from(get('pt-body').querySelectorAll('[data-pick]'));
  const n=syncSelection(boxes,selected,get('pt-all'));
  get('pt-delete').disabled=!n;
  get('pt-selected').textContent=n?' ('+n+')':'';
 }
 function refresh(){
  sync();
  const n=get('pt-body').querySelectorAll('tr:not(.pt-blank)').length;
  const today=day(),records=filtered();
  for(const btn of get('pt-counts').children){
   btn.querySelector('.eo-number').textContent=records.filter(r=>matches(r,btn.dataset.mode,today)).length;
  }
  get('pt-total').textContent=tr(modes[mode])+' ('+n+')';
  get('pt-undo').disabled=!historyStack.length;
  get('pt-export').disabled=!list.length;
 }
 function draw(){
  const body=get('pt-body');
  const fragment=document.createDocumentFragment();
  for(const r of results())fragment.append(tableRow(r));
  for(let i=0;i<5;i++)fragment.append(tableRow(emptyRow()));
  body.replaceChildren(fragment);refresh();
 }
 function focusCell(id,col){
  const row=Array.from(get('pt-body')?.rows||[]).find(r=>r.dataset.id===id);
  const cell=row?.querySelector('[data-col="'+col+'"]');
  if(!cell)return;
  cell.focus({preventScroll:true});cell.select?.();
  cell.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 function changeCell(el){
  const row=el.closest('tr'),id=row.dataset.id,f=fields[+el.dataset.col];
  const old=id?list.find(r=>r.id===id):initial();
  if(!old)return false;
  if(!id&&!el.value.trim())return true;
  let next;
  try{
   next=update(old,{[f.k]:parseValue(f,el.value)});
  }catch(e){
   message(title(f)+' — '+e.message);el.setAttribute('aria-invalid','true');
   return false;
  }
  el.removeAttribute('aria-invalid');
  if(!commit(id?list.map(r=>r===old?next:r):[...list,next]))return false;
  if(!id){
   get('pt-body').append(tableRow(emptyRow()));
   if(!matches(next,mode)||term||sortDue||Object.keys(filters).length){
    clearView();render();focusCell(next.id,0);return true;
   }
  }
  paintRow(row,next);
  refresh();
  message(T('Đã lưu','已保存','Saved'));
  return true;
 }
 function batchDialog(){
  const m=get('modal');
  m.innerHTML=`<form id="pt-batch-form"><h2>${tr(labels.batch)}</h2>
   <p>${T('Mỗi dòng là một việc. Dán nhiều cột theo thứ tự dưới đây hoặc kèm hàng tiêu đề. Chỉ cần tên công việc.','每行一个任务。按以下列顺序粘贴，或附带表头。只需填写工作事项。','One task per line. Use this column order or include headers. Only the task name is required.')}</p>
   <div>${fields.slice(0,-1).map(f=>`<span>${title(f)}</span>`).join('')}</div>
   <textarea required aria-label="${tr(labels.batch)}" rows="10" wrap="off" placeholder="${tr(labels.blank)}"></textarea>
   <p role="alert"></p><footer><button type="button">${T('Hủy','取消','Cancel')}</button><button class="primary">${tr(labels.add)}</button></footer></form>`;
  m.querySelector('button').onclick=()=>m.close();
  const area=m.querySelector('textarea');
  m.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   try{if(applyRows(splitClipboard(area.value))){m.close();focusCell('',0)}}
   catch(err){m.querySelector('[role=alert]').textContent=err.message}
  };
  m.showModal();area.focus();
 }
 function editor(r){
  const modal=get('modal');
  modal.innerHTML=`<form id="pt-editor"><h2>${editDetailsLabel()}</h2>
   <div class="fields">${fields.map((f,i)=>`<label class="${f.t==='long'?'wide':''}">${title(f)}
   ${f.k==='completed'?`<output>${showDate(r.completed)||'—'}</output>`:input(r,f,i)}</label>`).join('')}</div>
   <p role="alert"></p><footer><button type="button">${T('Hủy','取消','Cancel')}</button>
   <button class="primary">${T('Lưu lại','保存','Save')}</button></footer></form>`;
  const form=get('pt-editor');
  form.querySelector('button').onclick=()=>modal.close();
  form.onsubmit=e=>{
   e.preventDefault();
   const patch={};
   let el;
   try{
    for(const field of form.querySelectorAll('[data-field]')){
     el=field;
     const f=fields[+field.dataset.col],v=parseValue(f,field.value);
     if(v!==r[f.k])patch[f.k]=v;
    }
    el=null;
    const next=update(r,patch);
    if(commit(list.map(x=>x.id===r.id?next:x))){modal.close();draw();message(T('Đã lưu','已保存','Saved'))}
   }catch(err){
    form.querySelector('[role=alert]').textContent=(el?title(fields[+el.dataset.col])+' · ':'')+err.message;
    el?.focus();
   }
  };
  modal.showModal();
 }
 function bind(){
  if(locked)return;
  get('subtitle').textContent=T('Theo dõi công việc cá nhân và thời hạn','跟进个人任务和截止日期','Personal tasks and deadlines');
  const body=get('pt-body');
  draw();
  bindGrid(get('pt-grid'),layout,columnFilter);
  get('pt-reset').onclick=()=>{clearView();render()};
  get('pt-all').onchange=e=>{
   selected.clear();
   if(e.target.checked)for(const b of body.querySelectorAll('[data-pick]'))selected.add(b.dataset.id);
   sync();
  };
  get('pt-delete').onclick=()=>{
   sync();
   const n=selected.size;
   if(n&&confirm(T('Xóa '+n+' việc đã chọn?','删除已选的 '+n+' 个任务？','Delete '+n+' selected tasks?'))&&commit(list.filter(r=>!selected.has(r.id))))draw();
  };
  get('pt-counts').onclick=e=>{
   const btn=e.target.closest('[data-mode]');if(!btn)return;
   mode=btn.dataset.mode;term='';render();
  };
  get('pt-add').onclick=()=>{
   if(mode!=='open'||term||sortDue||Object.keys(filters).length){clearView();render()}
   focusCell('',0);
  };
  get('pt-batch').onclick=batchDialog;
  get('pt-sort').onclick=()=>{sortDue=!sortDue;render()};
  get('pt-search').oninput=e=>{term=e.target.value;draw();get('pt-grid').scrollTop=0};
  get('pt-undo').onclick=()=>{
   if(historyStack.length&&commit(historyStack.at(-1),true)){clearView();mode='all';render();message(T('Đã hoàn tác','已撤销','Undone'))}
  };
  get('pt-template').onclick=()=>downloadExcel('My-tasks-template',fields,[]);
  get('pt-export').onclick=()=>downloadExcel('My-tasks',fields,list);
  get('pt-import').onclick=()=>get('pt-file').click();
  get('pt-file').onchange=async e=>{
   const file=e.target.files[0];e.target.value='';
   if(!file)return;
   try{
    const input=await EO819.sheetRows(file);
    if(body.isConnected)applyRows(input,null,true);
   }catch(err){alert(err.message)}
  };
  body.onclick=e=>{
   const btn=e.target.closest('[data-remove],[data-edit]');
   if(!btn)return;
   const id=btn.closest('tr').dataset.id,r=list.find(x=>x.id===id);
   if(r&&btn.hasAttribute('data-edit'))return editor(r);
   if(r&&confirm(tr(labels.remove)+' “'+r.name+'”?')&&commit(list.filter(x=>x!==r)))draw();
  };
  body.onchange=e=>{
   const el=e.target,row=el.closest('tr'),r=list.find(x=>x.id===row.dataset.id);
   if(el.matches('[data-pick]')){
    if(el.checked)selected.add(row.dataset.id);else selected.delete(row.dataset.id);
    sync();return;
   }
   if(el.matches('[data-toggle]')){
    if(!r)return;
    const patch=open(r)?{status:'done'}:{status:r.priorStatus||'todo',progress:r.priorProgress??0};
    const next=update(r,patch);
    if(commit(list.map(x=>x===r?next:x))){
     draw();message(open(next)?T('Đã mở lại','已重新打开','Reopened'):T('Đã hoàn thành','已完成','Completed'));
    }else el.checked=!el.checked;
    return;
   }
   if(!el.matches('[data-field]'))return;
   if(!changeCell(el))return;
   if(body.isConnected){
    const current=list.find(x=>x.id===row.dataset.id);
    if(current&&!results().includes(current))draw();
   }
  };
  body.onkeydown=e=>{
   const el=e.target;
   if(!el.matches('[data-field]')||e.isComposing)return;
   if(e.key==='Escape'){
    e.preventDefault();
    const row=el.closest('tr');
    paintRow(row,list.find(r=>r.id===row.dataset.id)||emptyRow());
    el.removeAttribute('aria-invalid');message('');return;
   }
   if(!['Tab','Enter','ArrowDown','ArrowUp'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
   if(el.matches('select')&&e.key.startsWith('Arrow'))return;
   e.preventDefault();
   let y=el.closest('tr').sectionRowIndex,x=+el.dataset.col;
   if(e.key==='Tab'){
    const editable=columns.filter(f=>f.k!=='completed');
    let index=editable.indexOf(fields[x])+(e.shiftKey?-1:1);
    if(index>=editable.length){index=0;y++}else if(index<0){index=editable.length-1;y--}
    x=fields.indexOf(editable[index]);
   }else y+=e.shiftKey||e.key==='ArrowUp'?-1:1;
   const oldRow=el.closest('tr'),before=oldRow.sectionRowIndex;
   el.blur();
   if(!oldRow.isConnected&&y>before)y--;
   if(el.getAttribute('aria-invalid')){el.focus();return}
   const next=get('pt-body').rows[Math.max(0,y)];
   const target=next?.querySelector('[data-col="'+x+'"]');
   target?.focus();target?.select?.();
  };
  body.onpaste=e=>{
   const el=e.target.closest('[data-col]');
   if(!el)return;
   const text=e.clipboardData.getData('text/plain');
   if(!text)return;
   e.preventDefault();
   try{
    const rows=splitClipboard(text);
    if(rows.length===1&&rows[0].length===1){
     if(el.matches('textarea,input'))el.setRangeText(rows[0][0],el.selectionStart,el.selectionEnd,'end');
     else el.value=parseValue(fields[+el.dataset.col],rows[0][0]);
     if(changeCell(el)&&body.isConnected){
      const current=list.find(r=>r.id===el.closest('tr').dataset.id);
      if(current&&!results().includes(current))draw();
     }
    }else applyRows(rows,{id:el.closest('tr').dataset.id,col:+el.dataset.col});
   }catch(err){alert(err.message)}
  };
 }
 const oldTable=tablePage,oldRender=render,oldFollow=followPanel;
 tablePage=function(){return page==='tasks'?panel():oldTable()};
 followPanel=function(){return oldFollow()+dashboardLinks()};
 render=function(){
  if(page!=='tasks')selected.clear();
  oldRender();
  if(page==='tasks'){
   if(!location.hash)history.replaceState(null,'','#my-tasks');
   bind();
  }
  else if(location.hash==='#my-tasks')history.replaceState(null,'',location.pathname+location.search);
  document.querySelectorAll('[data-personal]').forEach(btn=>btn.onclick=()=>{
   mode=btn.dataset.personal;term='';go('tasks');
  });
 };
 document.addEventListener('paste',e=>{
  if(page!=='tasks'||locked||e.defaultPrevented||document.querySelector('dialog[open]')||
     e.target.closest('input,textarea,select,[contenteditable]'))return;
  const text=e.clipboardData?.getData('text/plain');
  if(!text)return;
  e.preventDefault();
  try{applyRows(splitClipboard(text))}catch(err){alert(err.message)}
 });
 window.addEventListener('storage',e=>{
  if(e.key!==storageKey&&e.key!==null)return;
  if(page==='tasks'&&get('pt-body')?.contains(document.activeElement))return;
  load();if(page==='tasks'||page==='dashboard')render();
 });
 window.addEventListener('pagehide',()=>{
  if(page==='tasks'&&document.activeElement?.matches('#pt-body [data-field]'))document.activeElement.blur();
 });
 window.addEventListener('hashchange',()=>{if(location.hash==='#my-tasks')go('tasks')});
 if(location.hash==='#my-tasks')go('tasks');else render();
})();
