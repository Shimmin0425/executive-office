// Common presentation for dashboard indicators and data-entry modules.
function kpiContent(label,value){
 return `<span class="eo-label">${esc(label)}</span><b class="eo-number">${esc(value)}</b>`;
}
function rowActions(){
 const deleteLabel=T('Xóa','删除','Delete');
 return `<div class="actions">
  <button type="button" data-edit title="${editDetailsLabel()}" aria-label="${editDetailsLabel()}">${pencilIcon()}</button>
  <button type="button" data-remove title="${deleteLabel}" aria-label="${deleteLabel}">${trashIcon()}</button>
 </div>`;
}
function saveLayout(key,layout){
 sheetLayouts[key]=layout;
 try{localStorage.setItem('eo-sheet-layouts',JSON.stringify(sheetLayouts))}
 catch(e){alert(T('Không lưu được bố cục','无法保存布局','Could not save layout')+' – '+e.message)}
}
function gridLayout(key,fields,defaults=[]){
 const saved=sheetLayouts[key];
 const pins=Array.isArray(saved?.pinned)?saved.pinned:defaults;
 const pinned=fields.map(f=>f.k).filter(k=>pins.includes(k));
 const widths={};
 for(const f of fields){
  const w=saved?.widths?.[f.k];
  if(Number.isFinite(w))widths[f.k]=Math.max(90,Math.min(1600,w));
 }
 return {pinned,widths};
}
function gridFields(fields,layout){
 return [...fields.filter(f=>layout.pinned.includes(f.k)),...fields.filter(f=>!layout.pinned.includes(f.k))];
}
function gridHeader(f,layout,width,cls=''){
 const key=f.k,label=esc(tr(f.l)),frozen=layout.pinned.includes(key);
 const pinTitle=T('Ghim / bỏ ghim','冻结 / 取消冻结','Freeze / unfreeze')+' · '+label;
 const filterTitle=T('Lọc','筛选','Filter')+' · '+label;
 const resizeTitle=T('Kéo để đổi độ rộng. Nhấp đúp để đặt lại.','拖动调整列宽，双击恢复默认值。','Drag to resize. Double-click to reset.');
 return `<th class="${cls}" data-key="${key}" data-width="${width}" scope="col">
  <div class="eo-col-heading">
   <button class="pin" data-pin="${key}" aria-pressed="${frozen}" title="${pinTitle}" aria-label="${pinTitle}">${frozen?'◆':'◇'}</button>
   <span title="${label}">${label}</span>
   <button class="excel-filter ${Object.hasOwn(filters,key)?'filtered':''}" data-filter="${key}" aria-haspopup="dialog" title="${filterTitle}" aria-label="${filterTitle}">▾</button>
  </div>
  <span class="resize" title="${resizeTitle}"></span>
 </th>`;
}
// Both parts of a frozen column read the same offset, including while resizing.
function gridCellAttrs(key,layout){
 return layout.pinned.includes(key)?`style="position:var(--pos-${key},static);left:var(--left-${key},auto);z-index:2"`:'';
}
let gridObserver;
function bindGrid(grid,layout,filter){
 const key=page,table=grid.querySelector('table');
 const head=[...table.tHead.rows[0].cells];
 const fields=head.filter(h=>h.dataset.key);
 const warning=grid.parentElement.querySelector('.eo-overflow');
 const keep=()=>saveLayout(key,layout);
 function measure(){
  const max=grid.clientWidth-85;
  let total=0,fixed=0,overflow=false;
  for(const th of head){
   const k=th.dataset.key,w=layout.widths[k]||Number(th.dataset.width);
   th.style.width=w+'px';
   if(!k||layout.pinned.includes(k)){
    const fits=!k||total+w<=max;
    if(!fits)overflow=true;
    th.style.left=fits?total+'px':'auto';
    th.classList.toggle('eo-fixed',fits);
    if(k){
     table.style.setProperty('--pos-'+k,fits?'sticky':'static');
     table.style.setProperty('--left-'+k,th.style.left);
    }
    if(fits)fixed=total+w;
   }
   total+=w;
  }
  table.style.width=total+'px';
  grid.style.scrollPaddingLeft=fixed+'px';
  if(warning)warning.hidden=!overflow;
 }
 for(const th of fields){
  const k=th.dataset.key,grip=th.querySelector('.resize');
  th.querySelector('[data-filter]').onclick=e=>filter(e,k);
  th.querySelector('[data-pin]').onclick=()=>{
   const pinned=layout.pinned;
   layout.pinned=pinned.includes(k)?pinned.filter(id=>id!==k):[...pinned,k];
   const y=grid.scrollTop;
   keep();render();
   const next=document.querySelector('.eo-grid');
   if(next){next.scrollTop=y;next.scrollLeft=0}
  };
  grip.ondblclick=()=>{delete layout.widths[k];measure();keep()};
  grip.onpointerdown=e=>{
   if(e.button!==0)return;
   e.preventDefault();
   const x=e.clientX,w=th.offsetWidth;
   grip.setPointerCapture(e.pointerId);
   grip.onpointermove=ev=>{
    layout.widths[k]=Math.round(Math.max(90,Math.min(1600,w+ev.clientX-x)));
    measure();
   };
   grip.onlostpointercapture=()=>{grip.onpointermove=null;keep()};
  };
 }
 measure();
 gridObserver?.disconnect();
 gridObserver=new ResizeObserver(measure);
 gridObserver.observe(grid);
}
function gridWarning(){
 return `<small hidden class="eo-overflow">${T('Một số cột ghim chưa đủ chỗ. Thu hẹp cột hoặc mở rộng bảng.','部分冻结列超出可用宽度，请缩小列宽或扩大表格。','Some frozen columns do not fit. Narrow the columns or widen the table.')}</small>`;
}
function syncSelection(boxes,selected,master){
 const ids=new Set(boxes.map(b=>b.dataset.id));
 for(const id of selected)if(!ids.has(id))selected.delete(id);
 for(const b of boxes){
  b.checked=selected.has(b.dataset.id);
  b.closest('tr').classList.toggle('row-selected',b.checked);
 }
 const n=selected.size;
 master.checked=!!n&&n===boxes.length;
 master.indeterminate=n>0&&n<boxes.length;
 master.disabled=!boxes.length;
 return n;
}
