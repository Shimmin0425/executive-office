/* Executive Office V8.19 — presentation and live filters */
'use strict';
(function(){
 for(const [key,vi,zh,en,type] of [
  ['todayTask','Công việc trong ngày','今日事项','Today\'s work','long'],
  ['responsible','Người phụ trách','负责人','Owner','text'],
  ['deadline','Hạn xử lý','截止日期','Due date','date']
 ])if(!schemas.projects.some(f=>f.k===key))schemas.projects.push(F(key,vi,zh,en,type));
})();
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

 updateLayoutLabels();
};
const eoOldTablePage=tablePage;
tablePage=function(){
 const original=eoOldTablePage();
 return original.replace('<button onclick="exportExcel()">','<button onclick="exportExcel(true)">'+T('Tải mẫu Excel','下载 Excel 模板','Download Excel template')+'</button> <button onclick="exportExcel()">');
};
const eoOldOrderOverview=orderOverview;
orderOverview=function(){
 const overview=eoOldOrderOverview();
 const end=overview.lastIndexOf('<div class="toolbar">');
 const detail=tablePage();
 const start=detail.indexOf('<div class="toolbar">');
 if(end<0||start<0)return overview;
 return overview.slice(0,end)+'<section class="eo-order-detail"><div id="moduleSummary" hidden></div>'+detail.slice(start)+'</section>';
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
const eoOriginalRender=render;
render=function(){
 eoOriginalRender();
 document.querySelectorAll('#nav button,#tabs button').forEach(btn=>{
  if((btn.getAttribute('onclick')||'').includes("go('tasks')"))btn.remove();
 });
 const size=localStorage.getItem('eo-text-size')||'medium';
 document.body.classList.toggle('eo-compact',size==='small');

};
render();
