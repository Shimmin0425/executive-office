(() => {
  'use strict';
  const words = {
    add:['Thêm mới','新增','Add record'], excel:['Nhập Excel','导入 Excel','Import Excel'], export:['Xuất Excel','导出 Excel','Export Excel'],
    pin:['Ghim cột','冻结列','Pin columns'], search:['Tìm kiếm','搜索','Search'], all:['Chọn tất cả','全选','Select all'],
    clear:['Bỏ lọc','清除筛选','Clear filters'], apply:['Áp dụng','应用','Apply'], cancel:['Hủy','取消','Cancel'],
    save:['Lưu thay đổi','保存更改','Save changes'], remove:['Xóa','删除','Delete'], edit:['Xem chi tiết','查看详情','View details'],
    chosen:['Đã chọn','已选','Selected'], bulk:['Sửa hàng loạt','批量编辑','Bulk edit'], records:['bản ghi','条记录','records'],
    empty:['Không có bản ghi phù hợp','无匹配记录','No matching records'], blank:['(Trống)','(空白)','(Blank)'],
    confirm:['Xóa vĩnh viễn số bản ghi đã chọn?','永久删除所选记录？','Permanently delete the selected records?'],
    columns:['Chọn cột cần ghim','选择要冻结的列','Choose columns to pin'], close:['Đóng','关闭','Close'],
    field:['Trường cần cập nhật','更新字段','Field to update'], load:['Đang lưu…','正在保存…','Saving…'],
    noFile:['Không tìm thấy dữ liệu trong trang tính đầu tiên.','第一张工作表没有数据。','No data in the first worksheet.'],
    noHeaders:['Không tìm thấy tiêu đề cột phù hợp. Hãy dùng tệp xuất làm mẫu.','未找到匹配的列名，请使用导出文件作模板。','No matching headers. Use an exported file as a template.'],
    missing:['Thiếu giá trị bắt buộc','缺少必填值','Required value missing'], invalid:['Giá trị không hợp lệ','无效值','Invalid value'],
    row:['Dòng','行','Row'], dept:['Bộ phận','部门','Department'], action:['Việc đã giao','分配任务','Assigned action'],
    due:['Hạn xử lý','截止日期','Deadline'], factory:['Nhà máy','工厂','Factory'], status:['Kết quả','结果','Result'],
    importTitle:['Xác nhận nhập Excel','确认导入 Excel','Confirm Excel import'], importCount:['Số dòng sẽ nhập','待导入行数','Rows to import'],
    note:['Mã đã có sẽ được cập nhật. Dòng mới được cấp mã khi lưu.','已有编号将更新，新行保存时分配编号。','Existing codes are updated. New rows receive a code when saved.'],
    error:['Không thể lưu dữ liệu','无法保存数据','Unable to save'], selection:['Chọn dòng','选择记录','Select row'],
    unlock:['Chọn giá trị để lọc','选择筛选值','Select filter values'], selectedOnly:['Sẽ cập nhật số bản ghi đã chọn','将更新选中的记录','Selected records to update'],
    invalidUrl:['Nhập đường dẫn http hoặc https','请输入 HTTP 或 HTTPS 链接','Enter an HTTP or HTTPS link'],
    detail:['Chi tiết','详情','Details'], clearAll:['Bỏ chọn tất cả','取消全选','Deselect all'], actions:['Thao tác','操作','Actions'],
    first:['Trước','上一页','Previous'],next:['Sau','下一页','Next'],reset:['Đặt lại','重置','Reset'],fileError:['Không đọc được tệp Excel','无法读取 Excel 文件','Unable to read Excel file']
  };
  const paths={eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',filter:'<path d="m4 6 8 9v5l3-2v-3l6-9Z"/>',pin:'<path d="m8 3 9 0-1 6 3 4H6l3-4-1-6ZM12 13v8"/>',plus:'<path d="M12 5v14M5 12h14"/>',up:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',down:'<path d="M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',edit:'<path d="m4 20 5-1L21 7l-4-4L5 15Z"/>'};
  const index = lang => ['zh','cn','中文'].includes(String(lang).toLowerCase()) ? 1 : ['en','english'].includes(String(lang).toLowerCase()) ? 2 : 0;
  const tr=(c,key)=>words[key]?.[index(c.lang)]??key;
  const label=(c,v)=>Array.isArray(v)?v[index(c.lang)]??v[0]:typeof v==='object'&&v?v[c.lang]??v.vi:String(v??'');
  const h=(tag,className,text)=>{const e=document.createElement(tag);if(className)e.className=className;if(text!=null)e.textContent=text;return e;};
  function iconButton(c,key,icon,action,mode='') {
    const b=h('button','og-btn '+mode);b.type='button';b.title=tr(c,key);b.setAttribute('aria-label',tr(c,key));
    if(icon)b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[icon]+'</svg>';
    if(!mode.includes('icon-only'))b.append(document.createTextNode(tr(c,key)));if(action)b.onclick=action;return b;
  }
  const opts=f=>(f.options||[]).map(o=>typeof o==='object'?o:{value:o,label:o});
  const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').toLowerCase().trim();
  const same=(a,b)=>String(a??'')===String(b??'');
  const writable=f=>f.type!=='readonly'&&!f.readonly;
  const val=(c,f,v)=>Array.isArray(v)?v.map(x=>Object.values(x).join(' · ')).join(' / '):label(c,opts(f).find(o=>same(o.value,v))?.label??v??'');
  const contexts=new WeakMap();
  function modal(c,title) {
    const d=h('dialog','og-dialog');const box=h('div','og-head');const t=h('h2','',title);
    box.append(t,iconButton(c,'close','close',()=>d.close(),'icon-only'));const form=h('form','og-form');const body=h('div','og-body');const err=h('p','og-error');err.hidden=true;err.setAttribute('role','alert');const foot=h('div','og-foot');
    form.append(body,err,foot);d.append(box,form);document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal();
    return {d,body,form,foot,error(msg){err.hidden=false;err.textContent=String(msg);},async commit(action){if(!form.reportValidity())return;const inputs=[...d.querySelectorAll('button')];inputs.forEach(b=>b.disabled=true);try{await action();d.close();}catch(e){this.error(e.message||String(e));}finally{inputs.forEach(b=>b.disabled=false);}}};
  }
  function footer(c,m,key,action,danger=false) {
    m.foot.append(iconButton(c,'cancel',null,()=>m.d.close()));const btn=iconButton(c,key,null,null,danger?'danger':'primary');btn.type='submit';m.foot.append(btn);m.form.onsubmit=e=>{e.preventDefault();m.commit(action);};
  }
  function errorDialog(c,e){const m=modal(c,tr(c,'fileError'));m.error(e.message||String(e));m.foot.append(iconButton(c,'close',null,()=>m.d.close()));}
  async function persist(c,upserts=[],deletes=[]){await c.save({upserts,deletes});await c.reload?.();}
  function nested(c,f,value) {
    const holder=h('div','og-nested');const lines=h('div');const training=f.type==='training';
    const fallback=[{value:'open',label:['Chưa bắt đầu','尚未开始','Not started']},{value:'doing',label:['Đang đào tạo','培训中','In training']},{value:'done',label:['Đã hoàn thành','已完成','Completed']}];
    const fields=training?[{key:'factory',label:tr(c,'factory')},{key:'status',type:'select',label:tr(c,'status'),options:window.EO?.trainingOptions||f.options||fallback}]:[{key:'department',label:tr(c,'dept')},{key:'task',label:tr(c,'action')},{key:'due',type:'date',label:tr(c,'due')}];
    const readers=new Map();
    function add(item={}){const row=h('div','og-subrow');const values={};for(const sub of fields){sub.required=true;const control=makeControl(c,sub,item[sub.key]);const l=h('label','',label(c,sub.label));l.append(control.node);row.append(l);values[sub.key]=control.read;}row.append(iconButton(c,'remove','trash',()=>{row.remove();readers.delete(row);},'icon-only'));lines.append(row);readers.set(row,values);}
    (Array.isArray(value)?value:[]).forEach(add);holder.append(lines,iconButton(c,'add','plus',()=>add()));return {node:holder,read:()=>Array.from(readers.values(),entry=>Object.fromEntries(Object.entries(entry).map(([k,read])=>[k,read()])))};
  }
  function makeControl(c,f,v) {
    if(['training','tasks','assignments'].includes(f.type))return nested(c,f,v);
    let input;if(f.type==='select'||opts(f).length){input=h('select');input.append(new Option('—',''));for(const o of opts(f))input.append(new Option(label(c,o.label),o.value));if(v!=null&&v!==''&&!opts(f).some(o=>same(o.value,v)))input.append(new Option(v,v));}
    else if(f.type==='textarea')input=h('textarea');else{input=h('input');input.type=['url','number','date'].includes(f.type)?f.type:'text';if(input.type==='number'){input.step='any';if(f.min!=null)input.min=f.min;}}
    input.value=v??'';input.disabled=!writable(f);input.required=!!f.required&&writable(f);
    if(f.type==='url')input.pattern='https?://.+';
    return {node:input,read:()=>f.type==='number'&&input.value!==''?Number(input.value):input.value.trim()};
  }
  function edit(c,row){
    const m=modal(c,(row?tr(c,'detail'):tr(c,'add'))+' · '+label(c,c.module.label));const fields=h('div','og-fields');m.body.append(fields);const reads={};
    for(const f of c.module.fields){if(!row&&!writable(f))continue;const field=h('label','og-field'+(['training','tasks','assignments','textarea'].includes(f.type)?' wide':''));const head=h('span','',label(c,f.label)+(f.required?' *':''));const control=makeControl(c,f,row?.[f.key]);field.append(head,control.node);if(f.type==='url'&&/^https?:\/\//i.test(row?.[f.key]||'')){const a=h('a','',row[f.key]);a.href=row[f.key];a.target='_blank';a.rel='noopener noreferrer';field.append(a);}fields.append(field);if(writable(f))reads[f.key]=control.read;}
    footer(c,m,'save',()=>persist(c,[{...(row||{}),id:row?.id||crypto.randomUUID(),...Object.fromEntries(Object.entries(reads).map(([k,fn])=>[k,fn()]))}]));
  }
  function remove(c,items){const m=modal(c,tr(c,'remove'));m.body.append(h('p','',tr(c,'confirm')+' ('+items.length+')'));footer(c,m,'remove',()=>persist(c,[],items.map(r=>r.id)),true);}
  function bulk(c,items){
    const m=modal(c,tr(c,'bulk'));const fields=c.module.fields.filter(f=>writable(f)&&!['training','tasks','assignments'].includes(f.type));const select=h('select');fields.forEach(f=>select.append(new Option(label(c,f.label),f.key)));const host=h('div','og-field');m.body.append(h('p','',tr(c,'selectedOnly')+' · '+items.length),h('label','',tr(c,'field')),select,host);let read;
    function draw(){const f=fields.find(x=>x.key===select.value);const ctrl=makeControl(c,f,'');read=ctrl.read;host.replaceChildren(h('label','',label(c,f.label)),ctrl.node);}select.onchange=draw;draw();footer(c,m,'save',()=>persist(c,items.map(r=>({...r,[select.value]:read()}))));
  }
  function exportRows(c,rows=c.rows){
    const fields=c.module.fields;const names=[...fields.map(f=>label(c,f.label)),'_id'];const matrix=[names,...rows.map(r=>[...fields.map(f=>Array.isArray(r[f.key])?JSON.stringify(r[f.key]):(opts(f).length?val(c,f,r[f.key]):r[f.key]??'')),r.id])];const book=XLSX.utils.book_new();const sheet=XLSX.utils.aoa_to_sheet(matrix);sheet['!cols']=fields.map((f,i)=>({wch:Math.min(56,Math.max(16,names[i].length+4))}));sheet['!cols'].push({hidden:true});XLSX.utils.book_append_sheet(book,sheet,c.module.id.slice(0,31));XLSX.writeFile(book,c.module.id+'.xlsx');
  }
  async function parseFile(c,file) {
    const book=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});const matrix=XLSX.utils.sheet_to_json(book.Sheets[book.SheetNames[0]],{header:1,defval:'',blankrows:false,raw:true});if(matrix.length<2)throw Error(tr(c,'noFile'));
    const fields=c.module.fields;const headers=matrix.shift();const mapping=headers.map(key=>fields.find(f=>[f.key,...(Array.isArray(f.label)?f.label:[f.label]),...(f.key==='destination'?['Label']:[])].some(s=>normalize(key)===normalize(s))));if(!mapping.some(Boolean))throw Error(tr(c,'noHeaders'));
    const seen=new Set();return matrix.map((cells,idx)=>{const rec={};const bad=(f,reason)=>Error(tr(c,'row')+' '+(idx+2)+' · '+label(c,f.label)+' · '+tr(c,reason));mapping.forEach((f,i)=>{if(!f)return;let v=cells[i]??'';if(v!==''){if(f.type==='date'){if(v instanceof Date)v=[v.getFullYear(),String(v.getMonth()+1).padStart(2,'0'),String(v.getDate()).padStart(2,'0')].join('-');else if(typeof v==='number'){const d=XLSX.SSF.parse_date_code(v);v=d?[d.y,String(d.m).padStart(2,'0'),String(d.d).padStart(2,'0')].join('-'):'';}if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||isNaN(Date.parse(v)))throw bad(f,'invalid');}
      else if(f.type==='number'){v=Number(v);if(!Number.isFinite(v)||(f.min!=null&&v<f.min))throw bad(f,'invalid');}
      else if(['tasks','assignments','training'].includes(f.type)){try{v=JSON.parse(v);if(!Array.isArray(v)||v.some(x=>!x||typeof x!=='object'))throw Error();}catch{throw bad(f,'invalid');}}
      else if(opts(f).length){const o=opts(f).find(o=>[o.value,...(Array.isArray(o.label)?o.label:[o.label])].some(a=>normalize(a)===normalize(v)));if(!o)throw bad(f,'invalid');v=o.value;}
      else if(f.type==='url'&&!/^https?:\/\//i.test(v))throw bad(f,'invalidUrl');}rec[f.key]=v;});
      const importedId=cells[headers.indexOf('_id')];const existing=c.rows.find(r=>importedId&&same(r.id,importedId))||(rec.code?c.rows.find(r=>same(r.code,rec.code)):null);if(existing&&seen.has(existing.id))throw Error(tr(c,'row')+' '+(idx+2)+' · '+rec.code);if(existing)seen.add(existing.id);
      const out={...(existing||{}),...rec,id:existing?.id||crypto.randomUUID()};for(const f of fields){if(!writable(f)&&!existing)delete out[f.key];if(writable(f)&&f.required&&(out[f.key]===''||out[f.key]==null))throw bad(f,'missing');}return out;});
  }
  function importRows(c){const picker=h('input');picker.type='file';picker.accept='.xlsx';picker.onchange=async()=>{if(!picker.files[0])return;try{const items=await parseFile(c,picker.files[0]);const m=modal(c,tr(c,'importTitle'));m.body.append(h('p','',tr(c,'importCount')+' · '+items.length),h('p','',tr(c,'note')));footer(c,m,'excel',()=>persist(c,items));}catch(e){errorDialog(c,e);}};picker.click();}
  function render(container,c){
    const mod=c.module,rows=c.rows||[];const fields=(mod.columns||mod.fields.filter(f=>f.list!==false).map(f=>f.key)).map(k=>mod.fields.find(f=>f.key===k)).filter(Boolean);
    const old=contexts.get(container);const state=old?.key===mod.id?old:{key:mod.id,pins:new Set(),filters:new Map(),widths:{},selected:new Set(),query:'',page:0};contexts.set(container,state);
    const shell=h('section','og-grid');const toolbar=h('div','og-toolbar'), tools=h('div','og-tools');const search=h('input','og-search');search.type='search';search.placeholder=tr(c,'search')+'…';search.value=state.query;search.setAttribute('aria-label',tr(c,'search'));toolbar.append(search,tools);shell.append(toolbar);
    const strip=h('div','og-strip');const wrap=h('div','og-scroll');const foot=h('div','og-pagination');shell.append(strip,wrap,foot);container.replaceChildren(shell);const size=40;
    const filterMatches=(r,except)=>fields.every(f=>f.key===except||!state.filters.has(f.key)||state.filters.get(f.key).has(val(c,f,r[f.key])))&&(!state.query||fields.some(f=>normalize(val(c,f,r[f.key])).includes(normalize(state.query))));
    const view=()=>rows.filter(r=>filterMatches(r));const selectedItems=()=>view().filter(r=>state.selected.has(r.id));
    function checkLabel(s,on,change){const l=h('label','og-check');const b=h('input');b.type='checkbox';b.checked=on;b.onchange=()=>change(b.checked);l.append(b,document.createTextNode(s));return l;}
    function pinMenu(){const m=modal(c,tr(c,'columns'));const pins=new Set(state.pins);for(const f of fields)m.body.append(checkLabel(label(c,f.label),pins.has(f.key),on=>on?pins.add(f.key):pins.delete(f.key)));footer(c,m,'apply',()=>{state.pins=pins;draw();});}
    function filterMenu(f){const m=modal(c,label(c,f.label));const choices=[...new Set(rows.filter(r=>filterMatches(r,f.key)).map(r=>val(c,f,r[f.key])))].sort((a,b)=>a.localeCompare(b));const selection=new Set(state.filters.get(f.key)||choices);const query=h('input','og-search');query.type='search';query.placeholder=tr(c,'search');const area=h('div','og-options');const actions=h('div','og-tools');m.body.append(query,actions,area);
      const available=()=>choices.filter(v=>normalize(v).includes(normalize(query.value)));
      const list=()=>{area.replaceChildren();for(const v of available())area.append(checkLabel(v||tr(c,'blank'),selection.has(v),on=>on?selection.add(v):selection.delete(v)));};
      actions.append(iconButton(c,'all',null,()=>{available().forEach(x=>selection.add(x));list();}),iconButton(c,'clearAll',null,()=>{available().forEach(x=>selection.delete(x));list();}));query.oninput=list;list();footer(c,m,'apply',()=>{if(choices.every(x=>selection.has(x)))state.filters.delete(f.key);else state.filters.set(f.key,selection);state.page=0;draw();});}
    tools.append(iconButton(c,'pin','pin',pinMenu),iconButton(c,'excel','up',()=>importRows(c)),iconButton(c,'export','down',()=>exportRows(c,view())),iconButton(c,'add','plus',()=>edit(c),'primary'));
    function refreshStrip(){strip.replaceChildren();const selected=selectedItems();if(selected.length){strip.append(h('strong','',tr(c,'chosen')+' '+selected.length),iconButton(c,'bulk','edit',()=>bulk(c,selected)),iconButton(c,'remove','trash',()=>remove(c,selected),'danger-quiet'));}if(state.filters.size||state.query)strip.append(iconButton(c,'clear',null,()=>{state.filters.clear();state.query='';search.value='';state.page=0;draw();}));strip.hidden=strip.childElementCount===0;}
    function draw(){
      refreshStrip();const records=view();const totalPages=Math.max(1,Math.ceil(records.length/size));state.page=Math.max(0,Math.min(state.page,totalPages-1));const ordered=[...fields.filter(f=>state.pins.has(f.key)),...fields.filter(f=>!state.pins.has(f.key))];
      const table=h('table','og-table');const cg=h('colgroup');const sizes=[44,...ordered.map(f=>state.widths[f.key]||(/title|name|summary|subject|task/i.test(f.key)?265:158)),92];
      sizes.forEach(w=>{const col=h('col');col.style.width=w+'px';cg.append(col);});table.append(cg);table.style.width=sizes.reduce((a,b)=>a+b,0)+'px';
      const head=h('thead'),top=h('tr'),filters=h('tr');head.append(top,filters);table.append(head);
      function stick(cell,i){if(i===0||i<=state.pins.size){cell.classList.add('og-sticky');cell.style.left=sizes.slice(0,i).reduce((a,b)=>a+b,0)+'px';}return cell;}
      const selectAll=h('input');selectAll.type='checkbox';selectAll.setAttribute('aria-label',tr(c,'all'));const selected=selectedItems().length;selectAll.checked=records.length>0&&selected===records.length;selectAll.indeterminate=selected>0&&!selectAll.checked;selectAll.onchange=()=>{for(const r of records)selectAll.checked?state.selected.add(r.id):state.selected.delete(r.id);draw();};const selectTh=stick(h('th','og-box'),0);selectTh.append(selectAll);top.append(selectTh);filters.append(stick(h('th'),0));
      ordered.forEach((f,n)=>{const i=n+1;const th=stick(h('th','',label(c,f.label)),i);th.scope='col';const handle=h('span','og-resize');handle.title=label(c,f.label);handle.onpointerdown=e=>{e.preventDefault();const start=e.clientX,w=sizes[i];handle.setPointerCapture(e.pointerId);handle.onpointermove=ev=>{sizes[i]=Math.max(85,w+ev.clientX-start);cg.children[i].style.width=sizes[i]+'px';table.style.width=sizes.reduce((a,b)=>a+b,0)+'px';for(const r of table.rows)for(let j=i+1;j<=state.pins.size;j++)if(r.cells[j])r.cells[j].style.left=sizes.slice(0,j).reduce((a,b)=>a+b,0)+'px';};handle.onpointerup=handle.onpointercancel=()=>{state.widths[f.key]=sizes[i];handle.onpointermove=null;};};th.append(handle);top.append(th);
        const fc=stick(h('th'),i);const b=iconButton(c,'unlock','filter',()=>filterMenu(f),'og-filter icon-only');const set=state.filters.get(f.key);b.classList.toggle('active',!!set);b.append(h('span','',set?String(set.size):tr(c,'all')));b.setAttribute('aria-label',label(c,f.label)+' · '+tr(c,'unlock'));fc.append(b);filters.append(fc);});
      top.append(h('th','',tr(c,'actions')));filters.append(h('th'));const body=h('tbody');table.append(body);
      for(const r of records.slice(state.page*size,(state.page+1)*size)){const row=h('tr');const ck=h('input');ck.type='checkbox';ck.setAttribute('aria-label',tr(c,'selection'));ck.checked=state.selected.has(r.id);ck.onchange=()=>{ck.checked?state.selected.add(r.id):state.selected.delete(r.id);draw();};const td=stick(h('td','og-box'),0);td.append(ck);row.append(td);ordered.forEach((f,n)=>{const cell=stick(h('td'),n+1);const v=val(c,f,r[f.key]);cell.title=v;if(/status|priority|match|progressState/i.test(f.key)&&v){const color=/done|complete|ontime|low/i.test(r[f.key])?'green':/late|high|urgent|blocked/i.test(r[f.key])?'pink':/doing|training|progress/i.test(r[f.key])?'blue':'gray';cell.append(h('span','og-badge '+color,v));}else cell.textContent=v||'—';row.append(cell);});const act=h('td','og-row-actions');act.append(iconButton(c,'edit','eye',()=>edit(c,r),'icon-only'),iconButton(c,'remove','trash',()=>remove(c,[r]),'icon-only'));row.append(act);body.append(row);}
      if(!records.length){const r=h('tr'),td=h('td','og-empty',tr(c,'empty'));td.colSpan=ordered.length+2;r.append(td);body.append(r);}
      wrap.replaceChildren(table);const count=h('span','',records.length+' '+tr(c,'records'));const nav=h('div','og-tools');const prev=iconButton(c,'first',null,()=>{state.page--;draw();}),next=iconButton(c,'next',null,()=>{state.page++;draw();});prev.disabled=state.page===0;next.disabled=state.page+1>=totalPages;nav.append(prev,h('span','',(state.page+1)+' / '+totalPages),next);foot.replaceChildren(count,nav);
    }
    search.oninput=()=>{state.query=search.value;state.page=0;draw();};draw();
  }
  window.OfficeGrid={render,edit,importRows,exportRows,parseFile};
})();
