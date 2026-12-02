(()=>{
'use strict';
const paths={
 logo:'<path d="m3 8 9-5 9 5-9 5z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 incidents:'<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h5"/>',
 tasks:'<rect x="5" y="4.5" width="15" height="17" rx="2"/><rect x="9" y="2.5" width="7" height="4" rx="1.5"/><path d="m8 14 2.5 2.5 5-5"/>',
 improvements:'<path d="M9 18h6M10 21h4M8 14a6.5 6.5 0 1 1 8 0l-1 2H9z"/>',
 projects:'<path d="M3 21V10l6 3V8l6 4V4h4l2 17zM6 17h1m4 0h1m4 0h1"/>',
 orders:'<path d="M9.5 6.7a2.5 2.5 0 1 1 4 2c-.9.6-1.5 1-1.5 2.3l8.6 5.6c1.4 1 .6 2.8-.9 2.8H4.3c-1.5 0-2.3-1.8-.9-2.8L12 11"/>',
 sops:'<path d="M3 5c4-1.4 6-1.2 9 1 3-2.2 5-2.4 9-1v14c-4-1.4-6-1.2-9 1-3-2.2-5-2.4-9-1zM12 6v14"/>',
 plans:'<rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v3M16 3v3M7 13h5m-2 4h7"/>',
 truck:'<path d="M2 5h12v12H2zM14 10h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
 bell:'<path d="M4 17h16c-2-2-2.5-3.6-2.5-7a5.5 5.5 0 1 0-11 0c0 3.4-.5 5-2.5 7zM10 20a2 2 0 0 0 4 0"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',collapse:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m7-11-3 3 3 3"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',chevron:'<path d="m9 6 6 6-6 6"/>',
 layers:'<path d="m3 7 9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4"/>',chart:'<path d="M3 3v17h18M7 14l4-5 4 2 5-7"/>'
};
function icon(k){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(paths[k]||paths.layers)+'</svg>'}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors=[['#ebefff','#5771c9'],['#eee9fb','#8361bf'],['#def4ef','#358c7f'],['#fff0df','#b97d30'],['#fae7e9','#c86772']];
const tint=i=>'--tint:'+colors[i][0]+';--hue:'+colors[i][1];
let narrow=false, factory='';
function render(opts){
 const {root,lang='vi',module='dashboard',modules=[],records={},avatar,onNavigate,onLanguage,onAvatar,onOpen}=opts;
 const l=(vi,zh,en)=>({vi,zh,en}[lang]||vi),num=n=>Number(n||0).toLocaleString(l('vi-VN','zh-CN','en-US'));
 const mods=Array.isArray(modules)?modules:Object.entries(modules).map(([id,v])=>({id,...v}));
 const labels={dashboard:l('Tổng quan','总览','Overview')};
 mods.forEach(m=>labels[m.id]=typeof m.label==='string'?m.label:(window.EO?.txt?.(m.label,lang)||m.id));
 let actions=[];const action=fn=>'data-eo-action="'+(actions.push(fn)-1)+'"';
 const go=(id,p)=>onNavigate?.(id,p);
 const activeLabel=labels[module]||module, scope=factory?(r=>r.factory===factory):(()=>true);
 const all=id=>(records[id]||[]).filter(scope);
 const navigate=(id,p=()=>true)=>go(id,r=>scope(r)&&p(r));
 const date=new Date(),today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(date);
 const dateLabel=new Intl.DateTimeFormat(l('vi-VN','zh-CN','en-GB'),{day:'numeric',month:'long',year:'numeric',weekday:'long',timeZone:'Asia/Ho_Chi_Minh'}).format(date);
 const nav=(id)=>'<button class="eo-nav '+(module===id?'active':'')+'" '+action(()=>go(id))+' title="'+esc(labels[id])+'">'+icon(id)+'<span>'+esc(labels[id])+'</span></button>';
 const side='<aside class="eo-side"><button class="eo-brand" '+action(()=>go('dashboard'))+'><span class="eo-brandmark">'+icon('logo')+'</span><span>Executive Office</span></button><div class="eo-rail"><div class="eo-eyebrow eo-nav-label">'+l('Không gian làm việc','工作空间','Workspace')+'</div>'+nav('dashboard')+'<div class="eo-eyebrow eo-nav-label" style="margin-top:25px">'+l('Phân hệ','业务模块','Modules')+'</div>'+mods.filter(m=>m.id!=='dashboard').map(m=>nav(m.id)).join('')+'</div><div class="eo-sidefoot"><button class="eo-nav" '+action(()=>{if(innerWidth<=900){root.querySelector('.eo-shell').classList.remove('mobile-open');return}narrow=!narrow;root.querySelector('.eo-shell').classList.toggle('narrow',narrow)})+'>'+icon('collapse')+'<span>'+l('Thu gọn menu','收起菜单','Collapse menu')+'</span></button></div></aside>';
 const top='<header class="eo-top"><div class="eo-crumb"><button class="eo-iconbtn eo-mobilebtn" aria-label="Menu" '+action(()=>root.querySelector('.eo-shell').classList.toggle('mobile-open'))+'>'+icon('menu')+'</button><span>Executive Office</span><span>'+icon('chevron')+'</span><strong>'+esc(activeLabel)+'</strong></div><div class="eo-tools"><label class="eo-lang">'+icon('globe')+'<select aria-label="'+l('Ngôn ngữ','语言','Language')+'" id="eo-language">'+Object.entries({vi:'Tiếng Việt',zh:'中文',en:'English'}).map(([v,s])=>'<option value="'+v+'" '+(lang===v?'selected':'')+'>'+s+'</option>').join('')+'</select></label><label class="eo-avatar" title="'+l('Đổi ảnh đại diện','更换头像','Change avatar')+'">'+(avatar?'<img alt="" src="'+esc(avatar)+'">':'EO')+'<input type="file" accept="image/*" id="eo-avatar" aria-label="'+l('Đổi ảnh đại diện','更换头像','Change avatar')+'"></label></div></header>';
 const allRecords=Object.values(records).flat(),factories=[...new Set(allRecords.map(r=>r.factory).filter(Boolean))].sort();
 if(!factories.includes(factory))factory='';
 function dashboard(){
 const orders=all('orders'),metrics=window.EO?.metrics?.(orders)||{},rows=all('tasks'),open=r=>r.status!=='done';
 const grouped=new Map();for(const r of orders){const k=r.mps||r.id,s=window.EO.orderStatus(r),prev=grouped.get(k);if(prev!=='late'&&(s==='late'||!prev||s==='unknown'))grouped.set(k,s)}
 const late=r=>grouped.get(r.mps||r.id)==='late';const onTime=r=>grouped.get(r.mps||r.id)==='onTime';
 const card=(id,value,title,detail,k,i,p)=>'<button class="eo-metric" '+action(()=>navigate(id,p))+'><span class="eo-tabicon" style="'+tint(i)+'">'+icon(k)+'</span><span class="eo-metric-label">'+title+'</span><strong>'+num(value)+'</strong><small>'+detail+'</small></button>';
 const head='<section class="eo-hero"><div><div class="eo-eyebrow">ARTIVERSE &nbsp;/&nbsp; EXECUTIVE OFFICE</div><h1>'+l('Tổng quan điều hành','运营总览','Executive overview')+'</h1><div class="eo-date">'+icon('plans')+esc(dateLabel)+'</div></div></section>';
 const fSelect='<select id="eo-factory" aria-label="'+l('Lọc nhà máy','筛选工厂','Filter factory')+'" style="background:white;border:1px solid var(--border);border-radius:7px;padding:6px 8px;font-size:13px"><option value="">'+l('Tất cả nhà máy','全部工厂','All factories')+'</option>'+factories.map(f=>'<option '+(f===factory?'selected':'')+'>'+esc(f)+'</option>').join('')+'</select>';
 const heading=(title,end='')=>'<div class="eo-sec-head"><h2>'+title+'</h2>'+end+'</div>';
 const kpis='<div class="eo-kpis">'+card('orders',metrics.styles,l('Tổng số Style','款式总数','Total styles'),l('Mã hàng đang theo dõi','跟进款式','Tracked styles'),'orders',0)+card('orders',metrics.mps,l('Tổng số MPS','MPS 总数','Total MPS'),l('Kế hoạch sản xuất','生产计划','Production schedules'),'layers',1)+card('orders',metrics.onTime,l('Đơn đúng tiến độ','进度正常订单','On-track orders'),l('Theo lịch giao hàng','按交期跟进','Against delivery dates'),'truck',2,onTime)+card('orders',metrics.late,l('Đơn trễ hạn','延期订单','Late orders'),l('Cần theo dõi xử lý','需要跟进','Requires follow-up'),'clock',3,late)+'</div>';
 const months=[];const latest=orders.map(r=>String(r.due||r.shipDate||'').slice(0,7)).filter(s=>/^\d{4}-\d{2}$/.test(s)).sort().pop()||today.slice(0,7);
 const [year,month]=latest.split('-').map(Number);
 for(let i=-5;i<=0;i++){let d=new Date(Date.UTC(year,month-1+i,1));months.push(d.toISOString().slice(0,7))}
 const series=[months.map(m=>orders.reduce((s,r)=>s+(String(r.due||'').startsWith(m)?Number(r.qty)||0:0),0)),months.map(m=>orders.reduce((s,r)=>s+(String(r.shipDate||'').startsWith(m)?Number(r.shipped)||0:0),0))];
 const cap=Math.max(...series.flat(),1),x=i=>50+i*85,y=v=>123-v/cap*98;
 function path(vals){return vals.reduce((s,v,i)=>i?s+' C'+(x(i)-43)+' '+y(vals[i-1])+' '+(x(i)-43)+' '+y(v)+' '+x(i)+' '+y(v):'M'+x(i)+' '+y(v),'')}
 const trend='<div class="eo-panel"><div class="eo-panelhead"><h2>'+l('Xu hướng đơn hàng','订单趋势','Order trends')+'</h2><span class="eo-sample">'+l('6 tháng','近6个月','6 months')+'</span></div><div class="eo-panel-sub">'+l('Số lượng đặt hàng và xuất hàng theo tháng','每月订单数量与出货数量','Monthly order and shipment quantities')+'</div><svg class="eo-trend" viewBox="0 0 500 152" role="img" aria-label="'+l('Biểu đồ đơn hàng và xuất hàng','订单及出货图表','Orders and shipments chart')+'"><defs><linearGradient id="eo-fill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#97acee" stop-opacity=".3"/><stop offset="1" stop-color="#97acee" stop-opacity="0"/></linearGradient></defs>'+[0,1,2,3].map(i=>'<path d="M45 '+y(i*cap/3)+' H485" stroke="#e2e7f1" stroke-dasharray="3 4"/><text x="37" y="'+(4+y(i*cap/3))+'" text-anchor="end" fill="#73809b" font-size="11">'+(cap>=3000?Math.round(i*cap/300)/10+'k':Math.round(i*cap/3))+'</text>').join('')+'<path d="'+path(series[0])+' L475 123 H50Z" fill="url(#eo-fill)"/>'+series.map((vals,j)=>'<path d="'+path(vals)+'" fill="none" stroke="'+['#5f7ed4','#ab8ad1'][j]+'" stroke-width="3"/>'+vals.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="3" fill="white" stroke="'+['#5f7ed4','#ab8ad1'][j]+'" stroke-width="2"><title>'+months[i]+': '+num(v)+'</title></circle>').join('')).join('')+months.map((m,i)=>'<text x="'+x(i)+'" y="146" text-anchor="middle" fill="#68758d" font-size="11">'+esc(m.slice(5)+'/'+m.slice(2,4))+'</text>').join('')+'</svg><div class="eo-legend"><span><i style="background:#6682d6"></i>'+l('Đặt hàng','订单数量','Ordered')+'</span><span><i style="background:#ad8bcf"></i>'+l('Xuất hàng','出货数量','Shipped')+'</span></div></div>';
 const buckets=[['bell',1,'tasks',r=>open(r)&&String(r.remind||'').slice(0,10)===today,l('Đến ngày nhắc','今日提醒','Due for reminder')],['clock',4,'tasks',r=>open(r)&&r.due&&r.due<today,l('Nhiệm vụ quá hạn','逾期任务','Overdue tasks')],['projects',3,'projects',r=>open(r),l('Dự án cần xử lý','待跟进项目','Projects to follow up')]];
 const reminders='<div class="eo-panel"><h2>'+l('Theo dõi điều hành','运营跟进','Executive follow-up')+'</h2><div class="eo-panel-sub">'+l('Các việc cần chú ý','需要关注的事项','Items requiring attention')+'</div>'+buckets.map(([k,i,id,p,label])=>{let a=all(id).filter(p);return '<button class="eo-rem" style="'+tint(i)+'" '+action(()=>navigate(id,p))+'><span class="eo-rem-icon">'+icon(k)+'</span><span><b>'+label+'</b><small>'+esc(a[0]?.title||l('Chưa có mục cần xử lý','暂无待办','No items to follow up'))+'</small></span><strong class="eo-count">'+num(a.length)+'</strong></button>'}).join('')+'</div>';
 const rank=(name,rate,fn,i=0)=>'<button class="eo-rank" '+action(fn)+'><b>'+esc(name)+'</b><span class="eo-bar"><i style="width:'+Math.min(rate,100)+'%;background:'+['#8199df','#998bd0','#77b3ab'][i]+'"></i></span><strong>'+num(rate)+'%</strong></button>';
 const rate=(n,d)=>d?Math.round(100*n/d):0;
 const ranks=(factory?[factory]:factories).map(f=>{const a=orders.filter(o=>o.factory===f);return rank(f,rate(window.EO.metrics(a).onTime,new Set(a.map(r=>r.mps||r.id)).size),()=>navigate('orders',r=>r.factory===f))}).join('');
 const performance='<div class="eo-matrix"><div class="eo-panel"><h2>'+l('Hiệu suất theo nhà máy','工厂绩效','Factory performance')+'</h2><div class="eo-panel-sub">'+l('Tỷ lệ đơn đúng tiến độ','进度正常订单占比','Share of on-track orders')+'</div><div class="eo-ranks">'+(ranks||'—')+'</div></div><div class="eo-panel"><h2>'+l('Tiến độ sản xuất','生产进度','Production progress')+'</h2><div class="eo-panel-sub">'+l('Sản lượng lũy kế so với số lượng đặt hàng','累计产量占订单数量比率','Cumulative output against order quantity')+'</div><div class="eo-ranks">'+[['cut',l('Cắt','裁剪','Cut')],['sewn',l('May','车缝','Sewn')],['packed',l('Đóng thùng','装箱','Packed')]].map(([field,name],i)=>rank(name,rate(metrics[field]||0,metrics.qty),()=>navigate('orders'),i)).join('')+'</div></div></div>';
 const sums='<div class="eo-modules">'+mods.filter(m=>m.id!=='dashboard').map((m,i)=>'<button class="eo-module" '+action(()=>navigate(m.id))+'><span class="eo-tabicon" style="'+tint(i%5)+'">'+icon(m.id)+'</span><span class="eo-modname">'+esc(labels[m.id])+'</span><strong>'+num(all(m.id).length)+'</strong></button>').join('')+'</div>';
 return head+heading(l('Chỉ số vận hành','运营指标','Operating indicators'),fSelect)+kpis+'<div class="eo-analysis">'+trend+reminders+'</div>'+performance+heading(l('Tổng hợp phân hệ','模块汇总','Module summary'),allRecords.some(r=>r.sample)?'<span class="eo-sample">'+l('Có dữ liệu minh họa','含示例数据','Includes sample data')+'</span>':'')+sums;
 }
 root.innerHTML='<div class="eo-shell '+(narrow?'narrow':'')+'"><div class="eo-overlay" '+action(()=>root.querySelector('.eo-shell').classList.remove('mobile-open'))+'></div>'+side+'<div class="eo-body">'+top+'<main class="eo-main">'+(module==='dashboard'?dashboard():'<div id="module-content"></div>')+'</main></div></div>';
 root.querySelectorAll('[data-eo-action]').forEach(el=>el.onclick=actions[+el.dataset.eoAction]);
 root.querySelector('#eo-language').onchange=e=>onLanguage?.(e.target.value);
 root.querySelector('#eo-avatar').onchange=e=>{if(e.target.files[0])onAvatar?.(e.target.files[0])};
 const f=root.querySelector('#eo-factory');if(f)f.onchange=e=>{factory=e.target.value;render(opts)};
 return root.querySelector('#module-content')
}
window.ExecutiveUI={render,icon};
})();
