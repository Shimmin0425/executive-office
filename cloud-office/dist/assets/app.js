(()=>{
 const root=document.getElementById('app');
 let lang=localStorage.getItem('eo-lang')||'vi',active=location.hash.slice(1)||'dashboard',subset=null,state,writing=false;
 const t=(...labels)=>EO.txt(labels,lang);
 const fail=(error)=>alert(error.message||String(error));
 async function read(){
  const r=await fetch('/api/state',{cache:'no-store'});if(!r.ok)throw Error(t('Không tải được dữ liệu trực tuyến. Vui lòng tải lại trang.','无法读取云端数据，请刷新页面。','Could not load online data. Please reload.'));
  return r.json();
 }
 async function write(body,version){
  const r=await fetch('/api/state',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,revision:version})});
  if(!r.ok)throw Error(r.status===409?t('Dữ liệu vừa thay đổi trên thiết bị khác. Hãy tải lại trang và kiểm tra trước khi lưu lại.','其他设备已更新资料，请刷新后再保存。','Another device updated the data. Reload and review before saving.'):t('Không lưu được thay đổi. Hãy kiểm tra kết nối và thử lại.','保存失败，请检查网络并重试。','Could not save changes. Check the connection and retry.'));
 }
 function navigate(id,filter){active=EO.modules[id]?id:'dashboard';subset=typeof filter==='function'?filter:null;history.replaceState(null,'','#'+active);render()}
 const conf=(id,rows)=>{const revision=state.revision;return {key:id,module:EO.modules[id],rows:rows||state.records[id],lang,save:async patch=>{writing=true;try{await write({module:id,...patch},revision);state=await read()}finally{writing=false}},reload:render}};
 async function avatar(file){
  try{const bmp=await createImageBitmap(file),cv=document.createElement('canvas');cv.width=cv.height=192;
   const size=Math.min(bmp.width,bmp.height);cv.getContext('2d').drawImage(bmp,(bmp.width-size)/2,(bmp.height-size)/2,size,size,0,0,192,192);bmp.close();
   await write({avatar:cv.toDataURL('image/jpeg',0.85)},state.revision);state=await read();render()}catch(e){fail(e)}
 }
 function render(){
  if(!state)return; document.documentElement.lang=lang==='zh'?'zh-CN':lang;
  if(!EO.modules[active])active='dashboard';
  for(const id of ['orders','plans'])state.records[id]=state.records[id].map(r=>EO.normalize(id,r));
  const host=ExecutiveUI.render({root,lang,module:active,modules:Object.values(EO.modules).map(m=>({id:m.id,label:EO.txt(m.label,lang)})),records:state.records,avatar:state.avatar,onNavigate:navigate,onLanguage:v=>{lang=v;localStorage.setItem('eo-lang',v);render()},onAvatar:avatar,onCreate:id=>OfficeGrid.edit(conf(id)),onOpen:(id,row)=>OfficeGrid.edit(conf(id),row)});
  if(active==='dashboard')return;
  const rows=subset?state.records[active].filter(subset):state.records[active],cfg=conf(active,rows),mount=host||document.querySelector('#module-content');
  if(subset){const reset=document.createElement('button');reset.textContent=t('Bỏ lọc · Xem tất cả','清除筛选 · 查看全部','Clear filter · View all');reset.onclick=()=>navigate(active);mount.before(reset)}
  if(active==='orders')EO.renderProduction(mount,{rows,lang,onImport:()=>OfficeGrid.importRows(conf(active)),onExport:filtered=>OfficeGrid.exportRows(cfg,filtered||rows),onCreate:()=>OfficeGrid.edit(cfg),onOpen:row=>OfficeGrid.edit(cfg,row),productionUrl:'https://ods.artiverseknit.com/'});
  else OfficeGrid.render(mount,cfg);
 }
 async function start(){
  try{state=await read();if(!state.revision){try{await write({seed:EO.seed()},0)}catch(e){state=await read();if(!state.revision)throw e}state=await read()}render()}catch(e){root.replaceChildren();const p=document.createElement('p');p.style.cssText='margin:3rem;font:16px system-ui';p.textContent=e.message;root.append(p)}
 }
 let refreshing=false;
 async function refresh(){if(!state||document.hidden||writing||refreshing||document.querySelector('dialog[open], [aria-modal="true"],.og-modal')||document.activeElement?.matches('input,textarea,select'))return;
  refreshing=true;try{const latest=await read();if(!writing&&latest.revision!==state.revision&&!document.querySelector('dialog[open], [aria-modal="true"],.og-modal')){state=latest;render()}}catch{}finally{refreshing=false}}
 window.addEventListener('focus',refresh);setInterval(refresh,20000);start();
})();
