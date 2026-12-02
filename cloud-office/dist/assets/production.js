(() => {
 const labels={
    production:['Tiến độ sản xuất','生产进度','Production progress'],lateCustomers:['Đơn trễ theo khách hàng','按客户统计逾期订单','Late orders by customer'],units:['sản phẩm','件','pieces'],
    styles:['Số Style','款数','Styles'],mps:['Số MPS','MPS数','MPS'],onTime:['Đơn đúng tiến độ','按期订单','On-track orders'],late:['Đơn trễ hạn','逾期订单','Late orders'],cutShort:['Thiếu hụt cắt','裁剪缺口','Cut shortage'],shipShort:['Thiếu để xuất hàng','待出货缺口','Packing shortage'],
    upload:['Nhập Excel','导入 Excel','Import Excel'],download:['Xuất Excel','导出 Excel','Export Excel'],web:['Mở web sản xuất','打开生产系统','Open production site'],all:['Tất cả nhà máy','全部工厂','All factories'],empty:['Chưa có dữ liệu','暂无数据','No records'],clear:['Đóng danh sách','关闭列表','Close list'],details:['Danh sách tương ứng','对应清单','Matching orders'],shortHelp:['Thiếu để xuất hàng = tổng phần số lượng đặt còn thiếu so với số đã đóng thùng của từng dòng.','待出货缺口为各行订单数量减已装箱数量的正差之和。','Packing shortage sums each line’s outstanding quantity to pack.'],cut:['Đã cắt','已裁','Cut'],sewn:['Đã may','已车缝','Sewn'],packed:['Đã đóng thùng','已装箱','Packed'],unknown:['Chưa đủ dữ liệu','资料不全','Insufficient data']
 };
 const iconPaths={styles:'M3 17l8-6c-2-1-1-4 1-4 2 0 3 3 1 4l8 6q1 2-1 2H4q-2 0-1-2z',mps:'M4 4h15v16H4z M8 8h7 M8 12h7 M8 16h4',onTime:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M8 12l3 3 5-6',late:'M12 4l9 16H3z M12 9v5 M12 17v.1',cutShort:'M5 4l14 15 M19 4L8 14 M3 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M15 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',shipShort:'M2 6h12v11H2z M14 10h4l4 4v3h-8 M5 19a2 2 0 1 0 0-4 2 2 0 1 0 0 4 M18 19a2 2 0 1 0 0-4 2 2 0 1 0 0 4'};
 function svg(name){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('aria-hidden','true');const p=document.createElementNS(n.namespaceURI,'path');p.setAttribute('d',iconPaths[name]);n.append(p);return n}
 const style=document.createElement('style');style.textContent=`
 .eo-prod{color:#252647;font-family:inherit}.eo-prod *{box-sizing:border-box}.eo-prod button,.eo-prod select,.eo-prod a{font:inherit}.eo-prod .prod-bar,.eo-prod .prod-actions{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}.eo-prod .prod-bar{justify-content:space-between;margin:1rem 0}.eo-prod button,.eo-prod select,.eo-prod a{border:1px solid #dcdff0;background:#fff;color:#424963;border-radius:8px;padding:.55rem .85rem;cursor:pointer;text-decoration:none}.eo-prod .prod-main{background:#6156ad;color:white;border-color:#6156ad}.eo-prod .prod-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:.8rem}.eo-prod .prod-tile,.eo-prod .prod-panel{border:1px solid #e3e5f0;border-radius:13px;background:#fff;box-shadow:0 3px 12px #43477a08}.eo-prod .prod-tile{display:grid;text-align:left;padding:1rem;gap:.35rem}.eo-prod .prod-tile:hover{border-color:#aaa1d9}.eo-prod .prod-tile b{font-size:1.5rem;line-height:1.3}.eo-prod .prod-tile span{font-size:.86rem}.eo-prod svg{width:21px;height:21px;stroke:#7066af;fill:none;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}.eo-prod .prod-charts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr));gap:1rem;margin:1rem 0}.eo-prod .prod-panel{padding:1.15rem}.eo-prod h3{font-size:1rem;margin:0 0 1rem}.eo-prod .prod-stat{display:flex;justify-content:space-between;align-items:center;gap:.5rem;margin:.9rem 0 .3rem;font-size:.9rem}.eo-prod .prod-rail{background:#f0f1f7;height:.55rem;border-radius:5rem;overflow:hidden}.eo-prod .prod-rail i{display:block;height:100%;border-radius:inherit}.eo-prod .prod-detail{overflow:auto}.eo-prod table{border-collapse:collapse;width:100%;font-size:.9rem}.eo-prod th,.eo-prod td{text-align:left;border-bottom:1px solid #e2e4ee;padding:.6rem;white-space:nowrap}.eo-prod .prod-note{font-size:.85rem;color:#636982}
 `;document.head.append(style);
 function renderProduction(host,c){
   const {rows=[],lang='vi'}=c;
   let fac='',chosen='';
   const t=k=>EO.txt(labels[k],lang),num=n=>Number(n||0).toLocaleString({vi:'vi-VN',zh:'zh-CN',en:'en-US'}[lang]),make=(tag,cls,content)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(content!=null)e.textContent=content;return e};
   const btn=(label,fn,cls)=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b};
   function paint(){
     const box=make('div','eo-prod'),bar=make('div','prod-bar'),select=make('select');select.setAttribute('aria-label',t('all'));
     for(const v of ['',...new Set(rows.map(r=>r.factory).filter(Boolean))]){const o=make('option','',v||t('all'));o.value=v;o.selected=v===fac;select.append(o)}
     select.onchange=()=>{fac=select.value;paint()};bar.append(select);const actions=make('div','prod-actions');const filtered=rows.filter(r=>!fac||r.factory===fac);
     if(c.onImport)actions.append(btn(t('upload'),()=>c.onImport(),'prod-main'));if(c.onExport)actions.append(btn(t('download'),()=>c.onExport(filtered)));
     try{const url=new URL(c.productionUrl||'https://ods.artiverseknit.com/');if(['https:','http:'].includes(url.protocol)){const a=make('a','',t('web'));a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';actions.append(a)}}catch{}
     bar.append(actions);box.append(bar);const m=EO.metrics(filtered),tiles=make('div','prod-tiles');
     for(const k of Object.keys(iconPaths)){const tile=btn('',()=>{chosen=chosen===k?'':k;paint()},'prod-tile');tile.append(svg(k),make('span','',t(k)),make('b','',num(m[k])));tile.setAttribute('aria-expanded',String(chosen===k));tiles.append(tile)}
     box.append(tiles);
     const charts=make('div','prod-charts'),panel=(label)=>{const p=make('section','prod-panel');p.append(make('h3','',label));return p};
     const rail=(p,label,value,pct,color)=>{const line=make('div','prod-stat');line.append(make('span','',label),make('b','',value));const bg=make('div','prod-rail'),fill=make('i');fill.style.width=Math.min(100,Math.max(0,pct))+'%';fill.style.background=color;bg.append(fill);p.append(line,bg)};
     const a=panel(t('production'));for(const [i,k] of ['cut','sewn','packed'].entries()){const pct=m.qty?Math.round(m[k]/m.qty*100):0;rail(a,t(k),num(m[k])+' · '+pct+'%',pct,['#649be0','#8979cc','#61aba1'][i])}
     const lateGroups=new Map();for(const r of filtered.filter(r=>EO.orderStatus(r)==='late')){const cust=r.customer||'—';if(!lateGroups.has(cust))lateGroups.set(cust,new Set());lateGroups.get(cust).add(r.mps||r.id)}
     const b=panel(t('lateCustomers'));const by=[...lateGroups].sort((a,b)=>b[1].size-a[1].size);if(!by.length)b.append(make('p','prod-note',m.late?'—':'0'));for(const [customer,ids] of by)rail(b,customer,num(ids.size),100*ids.size/by[0][1].size,'#bc8cb9');charts.append(a,b);box.append(charts,make('p','prod-note',t('shortHelp')));
     if(chosen){const p=panel(t(chosen)+' · '+t('details'));p.classList.add('prod-detail');p.append(btn(t('clear'),()=>{chosen='';paint()}));
       const byMps=new Map();for(const r of filtered){const k=r.mps||r.id;byMps.set(k,[...(byMps.get(k)||[]),r])}
       const sub=filtered.filter(r=>{if(chosen==='late'||chosen==='onTime'){const g=byMps.get(r.mps||r.id);const st=g.some(x=>EO.orderStatus(x)==='late')?'late':g.some(x=>EO.orderStatus(x)==='unknown')?'unknown':'onTime';return st===chosen}return chosen==='cutShort'?+r.cut<+r.qty:chosen==='shipShort'?+r.packed<+r.qty:true});
       const tbl=make('table'),h=make('tr'),keys=['mps','style','factory','customer','destination','qty','cut','sewn','packed','due'];for(const k of keys)h.append(make('th','',EO.txt(EO.modules.orders.fields.find(x=>x.key===k).label,lang)));tbl.append(h);for(const r of sub){const row=make('tr');for(const k of keys)row.append(make('td','',r[k]??'—'));tbl.append(row)}p.append(tbl);if(!sub.length)p.append(make('p','prod-note',t('empty')));box.append(p)}
     host.replaceChildren(box);
   }
   paint();
 }
 window.EO.renderProduction=renderProduction;
})();
