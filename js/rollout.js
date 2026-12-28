// Factory rollout is one record per function, shared across all five factories.
// Keep it optional so older private workspaces are still accepted by cloudSync.
(() => {
 'use strict';
 pages.rollout=L('Triển khai hệ thống','系统实施跟进','System rollout');
 const sites=['VA1','VA2','VAG','CA1','VAS'];
 const trainingStates={
  trained:L('Đã đào tạo','已培训','Trained'), training:L('Đang đào tạo','培训中','In training'),
  pending:L('Chưa đào tạo','未培训','Untrained')
 };
 const usageStates={
  live:L('Đang dùng','已使用','In use'), trial:L('Chạy thử','试运行','Trial'),
  waiting:L('Chưa dùng','未使用','Not in use yet'), unused:L('Không dùng','不使用','Not used')
 };
 const fields=[
  F('sys','Hệ thống','系统','System'), F('module','Phân hệ','模块','Module'),
  F('group','Nhóm phân hệ','系统模块','System module'), F('fn','Chức năng','功能分组','Function'),
  F('description','Mô tả chức năng','功能说明','Description','long'),
  F('dept','Bộ phận','部门','Department'), F('notes','Ghi chú','备注','Remarks'),
  ...sites.flatMap(site=>[
   {...F(site+'T','Đào tạo','培训','Training'),site,options:trainingStates},
   {...F(site+'U','Sử dụng','使用','Usage'),site,options:usageStates}
  ]),
  F('sop','SOP','SOP','SOP STT','check'),
  F('dev','Bắt đầu phát triển','研发开始','DEV time','date'),
  F('plan','Kế hoạch test','测试计划','Test plan date','date'),
  F('test','Bắt đầu test','测试开始','Test date','date'),
  F('release','Ngày vận hành','运行开始','Release date','date')
 ];
 const byKey=Object.fromEntries(fields.map(f=>[f.k,f]));
 const all=()=>data.rollout||[];
 const get=id=>document.getElementById(id);
 const currentSite=()=>get('factory').value;
 const name=f=>(f.site?f.site+' ':'')+tr(f.l);
 const keyOf=row=>JSON.stringify(fields.slice(0,4).map(f=>row[f.k].trim().toLowerCase()));
 const value=(r,f)=>f.t==='check'?String(!!r.sop):r[f.k]||'';
 function display(r,f){
  const v=value(r,f);
  if(f.t==='check')return r.sop?T('Đã có','已有','Ready'):T('Chưa có','暂无','Missing');
  return f.options&&v?tr(f.options[v]):v;
 }
 function saveRows(records){
  const next={...data,rollout:records};
  try{localStorage.setItem('eo-v1',JSON.stringify(next));data=next;return true}
  catch(e){alert(T('Chưa lưu được','未能保存','Save failed')+' – '+e.message);return false}
 }
 let mode='all',lastSite='',scrollX=0,scrollY=0;
 const selected=new Set();
 const visibleField=f=>f.site?mode!=='dates'&&(!currentSite()||f.site===currentSite()):
   mode==='all'||['sys','fn','dept','sop'].includes(f.k)||
   (mode==='dates'&&(f.t==='date'||f.k==='group'));
 function filtered(exclude){
  const q=quickQuery.toLowerCase().trim();
  return all().filter(r=>(!q||fields.some(f=>display(r,f).toLowerCase().includes(q)))&&
   Object.entries(filters).every(([k,list])=>k===exclude||list.includes(value(r,byKey[k]))));
 }
 function reset(){filters={};quickQuery='';scrollX=scrollY=0;selected.clear()}
 function changeView(next){
  mode=next;
  for(const k of Object.keys(filters))if(!visibleField(byKey[k]))delete filters[k];
  scrollX=scrollY=0;render();
 }
 const addLabel=()=>T('Thêm chức năng','新增功能','Add function');
 function panel(){
  if(lastSite!==currentSite()){
   lastSite=currentSite();scrollX=0;
   for(const k of Object.keys(filters))if(byKey[k].site&&!visibleField(byKey[k]))delete filters[k];
  }
  const records=filtered();
  const ids=new Set(records.map(r=>r.id));
  for(const id of selected)if(!ids.has(id))selected.delete(id);
  const count=(site,suffix,state)=>records.filter(r=>r[site+suffix]===state).length;
  const stats=sites.map(site=>{
   const live=count(site,'U','live'),trial=count(site,'U','trial'),done=count(site,'T','trained');
   const n=records.filter(r=>r[site+'U']||r[site+'T']).length;
   const stat=(label,v)=>`<span>${label} <b>${n?v:'–'}</b></span>`;
   return `<button class="eo-kpi" data-site="${site}" aria-pressed="${site===currentSite()}">
    <span class="eo-site-count" title="${T('Số chức năng đã cập nhật','已更新功能数','Functions with updates')}">${kpiContent(site,n)}</span>
    <span class="eo-site-detail">${n?stat(T('Đã đào tạo','已培训','Trained'),done)+stat(T('Chạy thử','试运行','Trial'),trial)+stat(T('Đang dùng','已使用','In use'),live):T('Chưa có dữ liệu','暂无数据','No data')}</span></button>`;
  }).join('');
  const views={all:T('Tất cả cột','全部列','All columns'),usage:T('Nhà máy','工厂','Factories'),dates:T('Tiến độ','进度','Milestones')};
  const btn=(id,title,cls='')=>`<button id="ro-${id}" class="${cls}">${title}</button>`;
  return `<section id="rollout">
   <div class="ro-stats eo-indicators">${stats}</div>
   <div class="ro-tools">
    <div class="ro-views">${Object.entries(views).map(([k,l])=>`<button data-view="${k}" aria-pressed="${k===mode}">${l}</button>`).join('')}</div>
    <input type="search" id="ro-search" placeholder="${T('Tìm chức năng, bộ phận…','搜索功能、部门…','Search functions, departments…')}" value="${esc(quickQuery)}">
    ${btn('reset',T('Bỏ lọc','清除筛选','Reset')+(Object.keys(filters).length?' ('+Object.keys(filters).length+')':''))}
    ${btn('add','＋ '+addLabel(),'primary')}
    ${btn('import',T('Nhập Excel','导入 Excel','Import Excel'))}<input id="ro-file" hidden type="file" accept=".xlsx">
    ${btn('export',T('Xuất Excel','导出 Excel','Export Excel'))}
    ${btn('delete',trashIcon(),'danger')}
   </div>
   <div class="ro-info"><b>${records.length} / ${all().length} ${T('chức năng','项功能','functions')}</b>
   <span>${T('Chọn bút hoặc tên chức năng để chỉnh sửa.','点击铅笔或功能名称编辑详情。','Select the pencil or function name to edit.')}</span>
   <span class="ro-hint">${T('Kéo tên cột để di chuyển, kéo mép phải để đổi độ rộng.','拖动列名调整顺序，拖动右边缘调整列宽。','Drag headers to move columns or right edges to resize.')}</span>
   <span id="ro-overflow" hidden>${T('Một số cột ghim chưa đủ chỗ. Thu hẹp cột hoặc mở rộng bảng.','部分冻结列超出可用宽度，请缩小列宽或扩大表格。','Some frozen columns do not fit. Narrow the columns or widen the table.')}</span>
   <span id="ro-picked"></span>
   ${btn('columns',layoutText())}</div>
   ${records.length?grid(records):`<div class="ro-empty"><h3>${all().length?T('Không có kết quả','无匹配项','No matching functions'):T('Chưa có chức năng nào','暂无功能','No functions yet')}</h3>
    <p>${all().length?T('Thử bỏ bộ lọc hoặc đổi từ khóa.','请清除筛选或更改关键词。','Clear filters or change your search.'):T('Nhập bảng Excel hoặc thêm chức năng để theo dõi đào tạo và sử dụng tại 5 nhà máy.','导入 Excel 或新增功能，跟进五家工厂的培训与使用情况。','Import Excel or add a function to track training and usage at five factories.')}</p>
    ${all().length?'':btn('template',T('Tải mẫu Excel','下载 Excel 模板','Download Excel template'))}</div>`}
   </section>`;
 }
 function select(f,v){
  return `<select data-field="${f.k}" class="${esc(v)}" aria-label="${name(f)}"><option value="">—</option>`+
   Object.entries(f.options).map(([code,label])=>`<option value="${code}" ${v===code?'selected':''}>${tr(label)}</option>`).join('')+'</select>';
 }
 // Column presentation is independent of the fixed import/export schema.
 const defaultWidth=k=>({sys:110,module:116,group:141,fn:149,description:260,dept:132,notes:120,sop:88}[k]||(byKey[k].site?130:148));
 const defaults=()=>({
  order:fields.map(f=>f.k), pinned:innerWidth<=1100?['fn']:['sys','module','group','fn'], widths:{}
 });
 const clampWidth=n=>Math.min(1600,Math.max(64,Math.round(n)));
 function readLayout(){
  const layout=sheetLayouts.rollout,base=defaults();
  if(!layout||!Array.isArray(layout.order)||!Array.isArray(layout.pinned))return base;
  const order=[...new Set([...layout.order,...base.order])].filter(k=>base.order.includes(k));
  const widths={};
  for(const k of order)if(Number.isFinite(layout.widths?.[k]))widths[k]=clampWidth(layout.widths[k]);
  return {order,pinned:order.filter(k=>layout.pinned.includes(k)),widths};
 }
 let layout=readLayout();
 const isPinned=(k,state=layout)=>state.pinned.includes(k);
 const widthOf=(k,state=layout)=>state.widths[k]??defaultWidth(k);
 const ordered=state=>[...state.order.filter(k=>isPinned(k,state)),...state.order.filter(k=>!isPinned(k,state))];
 function pinColumn(state,k,enabled){
  state.pinned=state.pinned.filter(key=>key!==k);
  if(enabled)state.pinned.push(k);
 }
 function moveColumn(state,from,to,after){
  if(from===to)return;
  // Dropping onto a different group joins that group at the indicated edge.
  pinColumn(state,from,isPinned(to,state));
  state.order=state.order.filter(k=>k!==from);
  state.order.splice(state.order.indexOf(to)+Number(after),0,from);
 }
 function persistLayout(){saveLayout('rollout',layout)}
 const freezeText=()=>T('Ghim / bỏ ghim','冻结 / 取消冻结','Freeze / unfreeze');
 const moveText=()=>T('Kéo để di chuyển cột','拖动调整列顺序','Drag to reorder');
 const sizeText=()=>T('Kéo để đổi độ rộng. Nhấp đúp để đặt lại.','拖动调整列宽，双击恢复默认值。','Drag to resize. Double-click to reset.');
 const layoutText=()=>T('Bố cục cột','列设置','Columns');
 function layoutEditor(){
  const m=get('modal');
  let draft=structuredClone(layout);
  const directions=[T('Sang trái','左移','Move left'),T('Sang phải','右移','Move right')];
  m.innerHTML=`<form id="ro-column-form"><h2>${layoutText()}</h2>
   <p>${T('Cột ghim nằm bên trái. Di chuyển qua ranh giới này sẽ đổi trạng thái ghim.','冻结列在左侧。跨区移动列时会自动切换冻结状态。','Frozen columns stay on the left. Moving across the divider changes freeze status.')}</p>
   <div class="ro-column-line ro-column-heading"><span>${T('Ghim','冻结','Pin')}</span><span>${T('Tên cột','列名','Column')}</span><span>${T('Độ rộng','列宽','Width')} (px)</span><span>${T('Vị trí','位置','Position')}</span></div>
   <div id="ro-list"></div>
   <footer><button type="button" data-default>${T('Mặc định','恢复默认','Reset layout')}</button><button type="button" data-cancel>${T('Hủy','取消','Cancel')}</button><button class="primary">${T('Áp dụng','应用','Apply')}</button></footer></form>`;
  const list=get('ro-list');
  function draw(focus,action){
   const keys=ordered(draft);
   list.innerHTML=keys.map((k,i)=>{
    const label=name(byKey[k]),pin=isPinned(k,draft);
    const arrow=n=>`<button type="button" data-step="${n}" title="${directions[n===1?1:0]}" aria-label="${directions[n===1?1:0]} · ${label}" ${keys[i+n]?'':'disabled'}>${n===1?'→':'←'}</button>`;
    return `<div data-key="${k}" class="ro-column-line ${pin?'ro-frozen':''}">
     <input type="checkbox" ${pin?'checked':''} aria-label="${freezeText()} · ${label}">
     <span>${label}</span><input type="number" min="64" max="1600" required value="${widthOf(k,draft)}" aria-label="${label} (px)">
     <div>${arrow(-1)}${arrow(1)}</div></div>`;
   }).join('');
   if(focus){
    const line=list.querySelector('[data-key="'+focus+'"]');
    line.scrollIntoView({block:'nearest'});
    line.querySelector(action)?.focus({preventScroll:true});
   }
  }
  draw();
  list.onchange=e=>{
   const el=e.target,k=el.closest('[data-key]').dataset.key;
   if(el.type==='checkbox'){pinColumn(draft,k,el.checked);draw(k,'input')}
   else {el.value=clampWidth(el.valueAsNumber||defaultWidth(k));draft.widths[k]=+el.value}
  };
  list.onclick=e=>{
   const el=e.target.closest('[data-step]');if(!el)return;
   const k=el.closest('[data-key]').dataset.key,n=+el.dataset.step,keys=ordered(draft);
   moveColumn(draft,k,keys[keys.indexOf(k)+n],n>0);
   draw(k,'[data-step="'+n+'"]');
  };
  m.querySelector('[data-default]').onclick=()=>{draft=defaults();draw();list.scrollTop=0};
  m.querySelector('[data-cancel]').onclick=()=>m.close();
  get('ro-column-form').onsubmit=e=>{e.preventDefault();layout=draft;persistLayout();m.close();scrollX=0;render()};
  m.showModal();
 }
 function columnHeader(f,attrs){
  const k=f.k,pin=isPinned(k);
  return `<th ${attrs} data-col="${k}" rowspan="${f.site?1:2}" scope="col">
   <div class="ro-header">
    <button class="pin" data-pin="${k}" aria-pressed="${pin}" title="${freezeText()} · ${name(f)}" aria-label="${freezeText()} · ${name(f)}">${pin?'◆':'◇'}</button>
    <span class="ro-drag" title="${name(f)} · ${moveText()}">${tr(f.l)}</span>
    <button data-filter="${k}" class="excel-filter ${filters[k]?'filtered':''}" title="${T('Lọc','筛选','Filter')} · ${name(f)}" aria-label="${T('Lọc','筛选','Filter')} · ${name(f)}">▾</button>
   </div>
   <span class="resize" title="${sizeText()}"></span>
  </th>`;
 }
 let columnObserver;
 function bindColumns(grid){
  const table=grid.querySelector('table');
  const cols=[...table.querySelectorAll('col[data-key]')];
  const headers=cols.map(c=>table.querySelector('[data-col="'+c.dataset.key+'"]'));
  const pinnedCells=new Map(cols.filter(c=>isPinned(c.dataset.key)).map(c=>{
   const k=c.dataset.key;
   return [k,table.querySelectorAll('.ro-pin.ro-'+k)];
  }));
  function measure(){
   // Keep room to scroll to the remaining columns on narrow screens.
   const limit=grid.clientWidth-110;
   let overflow=false;
   let total=38,groupEnd=0;
   for(const col of cols){
    const k=col.dataset.key,w=widthOf(k);
    col.style.width=w+'px';
    if(isPinned(k)){
     const span=table.querySelector('th.ro-'+k+'[scope="colgroup"]')?.colSpan;
     if(span===2){
      const next=col.nextElementSibling.dataset.key;
      groupEnd=total+w+widthOf(next);
     }
     const fits=Math.max(groupEnd,total+w)<=limit;
     // Overflow columns must scroll below the frozen region, including both header rows.
     if(!fits)overflow=true;
     for(const cell of pinnedCells.get(k))cell.classList.toggle('ro-unfixed',!fits);
     table.style.setProperty('--ro-left-'+k,fits?total+'px':'auto');
    }
    total+=w;
   }
   table.style.width=total+'px';
   get('ro-overflow').hidden=!overflow;
  }
  measure();
  columnObserver=new ResizeObserver(measure);
  columnObserver.observe(grid);
  for(const th of headers){
   const k=th.dataset.col;
   th.querySelector('[data-pin]').onclick=()=>{
    pinColumn(layout,k,!isPinned(k));persistLayout();render();
   };
   const grip=th.querySelector('.resize');
   grip.ondblclick=()=>{delete layout.widths[k];measure();persistLayout()};
   grip.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();closeExcelFilter();
    const x=e.clientX,start=widthOf(k);
    grip.setPointerCapture(e.pointerId);
    grip.onpointermove=p=>{layout.widths[k]=clampWidth(start+p.clientX-x);measure()};
    grip.onlostpointercapture=()=>{grip.onpointermove=null;persistLayout()};
   };
   th.onpointerdown=e=>{
    if(e.button!==0||e.target.closest('button,.resize'))return;
    e.preventDefault();closeExcelFilter();
    th.setPointerCapture(e.pointerId);
    const start=e.clientX;
    let x=start,frame,target,after,active=false;
    function indicate(){
     const bounds=grid.getBoundingClientRect();
     const delta=x>bounds.right-25?13:x<bounds.left+25?-13:0;
     if(!grid.isConnected)return;
     if(delta)grid.scrollLeft+=delta;
     const next=headers.find(h=>{const r=h.getBoundingClientRect();return x>=r.left&&x<r.right});
     target?.classList.remove('ro-before','ro-after');
     target=next;
     if(target&&target!==th){
      const rect=target.getBoundingClientRect();
      after=x>rect.left+rect.width/2;
      target.classList.add(after?'ro-after':'ro-before');
     }
     frame=requestAnimationFrame(indicate);
    }
    th.onpointermove=p=>{
     x=p.clientX;
     if(!active&&Math.abs(x-start)>5){active=true;th.classList.add('ro-moving');indicate()}
    };
    const end=()=>{
     cancelAnimationFrame(frame);th.classList.remove('ro-moving');
     target?.classList.remove('ro-before','ro-after');
     th.onpointermove=th.onpointerup=th.onlostpointercapture=null;
    };
    th.onlostpointercapture=end;
    th.onpointerup=p=>{
     if(active){x=p.clientX;cancelAnimationFrame(frame);indicate()}
     end();
     if(active&&target&&target!==th){
      moveColumn(layout,k,target.dataset.col,after);persistLayout();render();
     }
    };
   };
  }
 }
 function grid(records){
  const cols=ordered(layout).map(k=>byKey[k]).filter(visibleField);
  const styles=cols.map((f,i)=>{
   const pin=isPinned(f.k),last=pin&&!isPinned(cols[i+1]?.k);
   const start=f.site&&(cols[i-1]?.site!==f.site||isPinned(cols[i-1]?.k)!==pin);
   return `class="ro-${f.k} ${pin?'ro-pin':''} ${last?'ro-divider':''} ${start?'ro-start':''}" ${pin?'style="left:var(--ro-left-'+f.k+')"':''}`;
  });
  // Merge only adjacent factory headings within the same frozen/scrolling region.
  const paired=(f,g)=>f.site&&f.site===g?.site&&isPinned(f.k)===isPinned(g.k);
  const top=cols.map((f,i)=>{
   if(!f.site)return columnHeader(f,styles[i]);
   if(paired(f,cols[i-1]))return '';
   const pair=paired(f,cols[i+1]);
   return `<th ${styles[i]} colspan="${pair?2:1}" scope="colgroup"><div class="ro-site">${f.site}</div></th>`;
  }).join('');
  const bottom=cols.map((f,i)=>f.site?columnHeader(f,styles[i]):'').join('');
  function cell(r,f,i){
   const v=value(r,f);
   let html=esc(v);
   if(f.options)html=select(f,v);
   else if(f.t==='check')html=`<input aria-label="SOP" type="checkbox" data-field="sop" ${r.sop?'checked':''}>`;
   else if(f.k==='fn')html=`<div class="eo-fn"><button data-edit title="${editDetailsLabel()} · ${esc(v)}" aria-label="${editDetailsLabel()} · ${esc(v)}">${pencilIcon()}<span>${esc(v)}</span></button>
    <button data-remove title="${T('Xóa','删除','Delete')}" aria-label="${T('Xóa','删除','Delete')} · ${esc(v)}">${trashIcon()}</button></div>`;
   else if(f.k==='notes'&&v)html=`<span class="${v==='未开发'?'waiting':v==='在测试功能'?'trial':'note'}">${esc(v)}</span>`;
   return `<td ${styles[i]} title="${esc(display(r,f))}">${html}</td>`;
  }
  return `<div id="ro-grid"><table>
   <colgroup><col style="width:38px">${cols.map(f=>`<col data-key="${f.k}">`).join('')}</colgroup>
   <thead><tr><th rowspan="${bottom?2:1}" class="ro-pin ro-pick"><input id="ro-all" type="checkbox" aria-label="${T('Chọn tất cả','全选','Select all')}"></th>${top}</tr>
   ${bottom?'<tr>'+bottom+'</tr>':''}</thead>
   <tbody>${records.map(r=>`<tr data-id="${esc(r.id)}"><td class="ro-pin ro-pick"><input data-pick type="checkbox" aria-label="${esc(r.fn)}" ${selected.has(r.id)?'checked':''}></td>${cols.map((f,i)=>cell(r,f,i)).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
 }
 function asDate(v){
  if(!v)return '';
  const short=/^(\d{1,2})-([a-z]{3})$/i.exec(v);
  if(short){
   const m='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(short[2].toLowerCase())+1;
   if(m&&+short[1]>0&&+short[1]<=new Date(2000,m,0).getDate())return v;
  }else if(!/^\d+$/.test(v)||(+v>=1&&+v<=2958465)){
   const date=EO819.isoDate(v);if(date)return date;
  }
  throw Error(T('Ngày không hợp lệ','日期无效','Invalid date')+' – '+v+' (YYYY-MM-DD, DD/MM/YYYY, 1-Mar)');
 }
 function editor(row){
  const m=get('modal');
  const input=f=>{
   const v=row?.[f.k]||'';
   if(f.options)return select(f,v);
   if(f.t==='check')return '<input type="checkbox" data-field="sop" '+(v?'checked':'')+'>';
   if(f.t==='long')return '<textarea data-field="description" rows="3">'+esc(v)+'</textarea>';
   return `<input data-field="${f.k}" value="${esc(v)}" ${f.t==='date'?'placeholder="YYYY-MM-DD / 1-Mar"':''} ${['sys','fn'].includes(f.k)?'required pattern=".*\\S.*"':''}>`;
  };
  const field=f=>`<label class="ro-${f.k}">${tr(f.l)}${input(f)}</label>`;
  m.innerHTML=`<form id="ro-form"><h2>${row?T('Sửa chức năng','编辑功能','Edit function'):addLabel()}</h2>
   <div class="ro-fields">${fields.slice(0,7).map(field).join('')}${field(byKey.sop)}</div>
   <div class="ro-dates">${fields.slice(-4).map(field).join('')}</div>
   <div class="ro-factories">${sites.map(s=>`<section><b>${s}</b>${field(byKey[s+'T'])}${field(byKey[s+'U'])}</section>`).join('')}</div>
   <footer><button type="button">${T('Hủy','取消','Cancel')}</button><button class="primary">${T('Lưu','保存','Save')}</button></footer></form>`;
  m.querySelector('button').onclick=()=>m.close();
  m.querySelector('form').onsubmit=e=>{
   e.preventDefault();
   if(row&&!all().includes(row))return alert(T('Dữ liệu đã thay đổi. Vui lòng mở lại.','数据已变更，请重新打开。','Data changed. Reopen this record.'));
   const next={id:row?.id||uid()};
   for(const f of fields){
    const el=m.querySelector('[data-field="'+f.k+'"]');
    try{next[f.k]=f.t==='check'?el.checked:f.t==='date'?asDate(el.value.trim()):el.value.trim()}
    catch(err){el.focus();return alert(err.message)}
   }
   if(all().some(r=>r!==row&&keyOf(r)===keyOf(next)))return alert(T('Chức năng đã có trong phân hệ này.','该模块已存在此功能。','Function already exists in this module.'));
   if(saveRows(row?all().map(r=>r===row?next:r):[next,...all()])){
    m.close();if(!row)reset();render();
   }
  };
  m.showModal();
 }
 function readSheet(rows){
  const normalize=x=>String(x??'').toLowerCase().replace(/\s+/g,'');
  const matches=(x,f)=>f.l.some(l=>normalize(x).includes(normalize(l)));
  const start=rows.findIndex(a=>matches(a[0],byKey.sys)&&matches(a[3],byKey.fn));
  const bad=()=>Error(T('Hãy dùng mẫu Excel 22 cột của mục Triển khai hệ thống.','请使用系统实施跟进的22列模板。','Use the 22-column system rollout template.'));
  if(start<0)throw bad();
  const h=rows[start],sub=rows[start+1]||[];
  const grouped=!matches(h[7],fields[7])&&matches(sub[7],fields[7]);
  for(const [i,f] of fields.entries()){
   if(f.site){
    const siteHeader=h[grouped?i-(i-7)%2:i];
    if(!normalize(siteHeader).includes(f.site.toLowerCase())||!matches(grouped?sub[i]:h[i],f))throw bad();
   }else if(!matches(h[i],f)&&!(i===2&&normalize(h[i])==='module'))throw bad();
  }
  const seen=new Set(),records=[];
  for(let n=start+(grouped?2:1);n<rows.length;n++){
   const a=rows[n],r={id:uid()};
   if(!a.some((x,i)=>i<22&&i!==17&&String(x??'').trim())){
    if(/^(1|true|yes|是|✓|☑)$/i.test(a[17]))throw bad();
    continue;
   }
   for(const [i,f] of fields.entries()){
    let v=String(a[i]??'').trim();
    const error=()=>Error(T('Dòng ','第 ','Row ')+(n+1)+' – '+name(f)+' – '+(v||'—'));
    if(!v&&['sys','fn'].includes(f.k))throw error();
    if(f.options&&v){
     const state=Object.entries(f.options).find(([,labels])=>labels.some(x=>normalize(x)===normalize(v)));
     if(!state)throw error();
     v=state[0];
    }
    if(f.t==='check'){
     if(!/^(1|0|true|false|yes|no|是|否|✓|☑|☐|)$/i.test(v))throw error();
     v=/^(1|true|yes|是|✓|☑)$/i.test(v);
    }
    if(f.t==='date'){try{v=asDate(v)}catch{throw error()}}
    r[f.k]=v;
   }
   const k=keyOf(r);
   if(seen.has(k))throw Error(T('Trùng chức năng','功能重复','Duplicate function')+' – '+r.fn);
   seen.add(k);records.push(r);
  }
  if(!records.length)throw bad();
  return records;
 }
 async function upload(file){
  if(!file)return;
  try{
   const batch=readSheet(await EO819.sheetRows(file));
   if(page!=='rollout')return;
   const next=all().slice(),idx=new Map(next.map((r,i)=>[keyOf(r),i]));
   let added=0,changed=0;
   for(const r of batch){
    const i=idx.get(keyOf(r));
    if(i===undefined){added++;next.push(r)}
    else if(fields.some(f=>value(r,f)!==value(next[i],f))){
     changed++;next[i]={...r,id:next[i].id};
    }
   }
   if(!added&&!changed)return alert(T('Dữ liệu đã khớp.','数据一致。','No changes.'));
   const warning=changed?T('Dòng trùng sẽ được thay thế, kể cả ô trống.','将覆盖匹配行，包括空白单元格。','Matching rows will be overwritten, including blanks.'):'';
   if(confirm(T('Thêm ','新增 ','Add ')+added+T(' dòng, cập nhật ',' 行，更新 ',' rows, update ')+changed+'?\n'+warning)&&saveRows(next)){
    reset();mode='all';render();
   }
  }catch(e){alert(T('Không nhập được Excel','无法导入 Excel','Excel import failed')+' – '+e.message)}
 }
 // Keep all factory columns in exports, even in a single-site view.
 function download(template=false){
  const records=template?[]:filtered();
  const headers=fields.map((f,i)=>f.site?f.site+' '+f.l[2]:f.l[2]);
  const lines=[headers,...records.map(r=>fields.map(f=>f.t==='check'?r.sop:f.options&&r[f.k]?f.options[r[f.k]][1]:r[f.k]))];
  const sheetData=lines.map((line,j)=>'<row r="'+(j+1)+'">'+line.map((v,i)=>{
   const ref=String.fromCharCode(65+i)+(j+1);
   if(typeof v==='boolean')return `<c r="${ref}" t="b"><v>${+v}</v></c>`;
   return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${esc(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')}</t></is></c>`;
  }).join('')+'</row>').join('');
  const pkg='http://schemas.openxmlformats.org/package/2006/relationships';
  const doc='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const rel=(kind,target)=>`<Relationships xmlns="${pkg}"><Relationship Id="rId1" Type="${doc}/${kind}" Target="${target}"/></Relationships>`;
  const blob=zipExcel({
   '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
   '_rels/.rels':rel('officeDocument','xl/workbook.xml'),
   'xl/workbook.xml':`<workbook xmlns="${ns}" xmlns:r="${doc}"><sheets><sheet name="Rollout" sheetId="1" r:id="rId1"/></sheets></workbook>`,
   'xl/_rels/workbook.xml.rels':rel('worksheet','worksheets/sheet1.xml'),
   'xl/worksheets/sheet1.xml':`<worksheet xmlns="${ns}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="4" ySplit="1" state="frozen" topLeftCell="E2" activePane="bottomRight"/></sheetView></sheetViews><cols><col min="1" max="4" width="19" customWidth="1"/><col min="5" max="5" width="78" customWidth="1"/><col min="6" max="22" width="19" customWidth="1"/></cols><sheetData>${sheetData}</sheetData><autoFilter ref="A1:V${lines.length}"/></worksheet>`
  });
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='Executive-Rollout-'+(template?'template':today())+'.xlsx';
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
 }
 function bind(){
  const root=get('rollout'),grid=get('ro-grid');
  get('subtitle').textContent=T('Đào tạo và sử dụng theo nhà máy','各工厂培训及使用情况','Training and usage by factory');
  get('ro-columns').onclick=layoutEditor;
  if(grid){
   bindColumns(grid);
   grid.scrollTo(scrollX,scrollY);
   grid.onscroll=()=>{scrollX=grid.scrollLeft;scrollY=grid.scrollTop};
  }
  root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>changeView(b.dataset.view));
  root.querySelectorAll('[data-site]').forEach(b=>b.onclick=()=>{
   get('factory').value=currentSite()===b.dataset.site?'':b.dataset.site;
   changeView('usage');
  });
  root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=e=>{
   const k=b.dataset.filter,f=byKey[k];
   const map=new Map(filtered(k).map(r=>[value(r,f),display(r,f)]));
   for(const r of all())if(filters[k]?.includes(value(r,f)))map.set(value(r,f),display(r,f));
   valuePopup(e,k,name(f),map,filters);
  });
  get('ro-reset').onclick=()=>{reset();render()};
  get('ro-search').oninput=e=>{
   quickQuery=e.target.value;scrollY=0;const pos=e.target.selectionStart;
   render();const q=get('ro-search');q.focus();q.setSelectionRange(pos,pos);
  };
  get('ro-add').onclick=()=>editor();
  get('ro-import').onclick=()=>get('ro-file').click();
  get('ro-file').onchange=e=>{upload(e.target.files[0]);e.target.value=''};
  get('ro-export').disabled=!grid;
  get('ro-export').onclick=()=>download();
  if(get('ro-template'))get('ro-template').onclick=()=>download(true);
  const remove=get('ro-delete'),master=get('ro-all');
  remove.title=T('Xóa dòng đã chọn','删除所选行','Delete selected rows');
  remove.setAttribute('aria-label',remove.title);
  const picks=[...root.querySelectorAll('[data-pick]')];
  const sync=()=>{
   remove.disabled=!selected.size;
   get('ro-picked').textContent=selected.size?T('Đã chọn ','已选 ','Selected ')+selected.size:'';
   if(!master)return;
   master.checked=selected.size===picks.length;
   master.indeterminate=selected.size>0&&!master.checked;
   for(const p of picks){
    const tr=p.closest('tr');
    p.checked=selected.has(tr.dataset.id);tr.classList.toggle('row-selected',p.checked);
   }
  };
  sync();
  if(!grid)return;
  remove.onclick=()=>{
   if(confirm(T('Xóa các dòng đã chọn ở tất cả nhà máy','删除所选行的全部工厂数据','Delete selected rows across all factories')+' ('+selected.size+')?')&&saveRows(all().filter(r=>!selected.has(r.id))))render();
  };
  master.onchange=()=>{selected.clear();if(master.checked)for(const p of picks)selected.add(p.closest('tr').dataset.id);sync()};
  const rowOf=el=>all().find(r=>r.id===el.closest('tr').dataset.id);
  grid.onclick=e=>{
   if(e.target.closest('[data-edit]'))return editor(rowOf(e.target));
   if(!e.target.closest('[data-remove]'))return;
   const r=rowOf(e.target);
   if(r&&confirm(T('Xóa chức năng ở tất cả nhà máy','删除所有工厂的此功能','Delete this function for all factories')+' “'+r.fn+'”?')&&saveRows(all().filter(x=>x.id!==r.id)))render();
  };
  grid.onchange=e=>{
   const el=e.target;
   if(el===master)return;
   const r=rowOf(el);
   if(el.hasAttribute('data-pick')){el.checked?selected.add(r.id):selected.delete(r.id);sync();return}
   const k=el.dataset.field;
   if(!k)return;
   const v=k==='sop'?el.checked:el.value;
   saveRows(all().map(x=>x===r?{...x,[k]:v}:x));render();
  };
 }
 const originalTable=tablePage,originalRender=render;
 tablePage=function(){return page==='rollout'?panel():originalTable()};
 render=function(){
  columnObserver?.disconnect();
  if(page!=='rollout'){selected.clear();scrollX=scrollY=0}
  originalRender();
  if(page==='rollout')bind();
  else if(location.hash==='#rollout')history.replaceState(null,'',location.pathname+location.search);
 };
 if(location.hash==='#rollout')go('rollout');else render();
 window.addEventListener('hashchange',()=>{if(location.hash==='#rollout')go('rollout')});
})();
