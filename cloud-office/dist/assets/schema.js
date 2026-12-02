(() => {
  const txt = (label, lang = 'vi') => Array.isArray(label) ? label[{vi:0,zh:1,en:2}[lang] ?? 0] : String(label ?? '');
  const split = s => s.split('|');
  const option = (value, s) => ({value, label:split(s)});
  const f = (key,s,type='text',extra={}) => ({key,label:split(s),type,...extra});
  const factories = ['VA1','VA2','VAG','VAS','CA1'];
  const departments = ['CEO','DEV','OMD','PUR','APS','MES','PTTN','MKR','QA','WH','SHP','IE','IT','HRA'];
  const pick = list => list.map(value=>({value,label:[value,value,value]}));
  const factory = f('factory','Nhà máy|工厂|Factory','select',{options:pick(factories),required:true});
  const department = f('department','Bộ phận phụ trách|负责部门|Lead department','select',{options:pick(departments),required:true});
  const statusOptions = [option('open','Chưa bắt đầu|未开始|Not started'),option('doing','Đang thực hiện|进行中|In progress'),option('done','Đã hoàn thành|已完成|Completed'),option('paused','Tạm dừng|已暂停|On hold')];
  const trainingOptions = [statusOptions[0],option('doing','Đang đào tạo|培训中|In training'),statusOptions[2]];
  const deliveryOptions = [option('onTime','Đúng tiến độ|按期|On track'),option('late','Trễ hạn|逾期|Late'),option('unknown','Chưa đủ dữ liệu|资料不全|Insufficient data')];
  const status = f('status','Trạng thái|状态|Status','select',{options:statusOptions,required:true});
  const due = f('due','Hạn xử lý|截止日期|Due date','date');
  const remind = f('remind','Ngày nhắc|提醒日期|Reminder date','date');
  const code = f('code','Mã số|编号|Reference','readonly');
  const title = label => f('title',label,'text',{required:true});
  const note = (key,s) => f(key,s,'textarea');
  const date = (key,s) => f(key,s,'date');
  const number = (key,s) => f(key,s,'number',{min:0});
  const priority = f('priority','Mức ưu tiên|优先级|Priority','select',{options:[option('high','Cao|高|High'),option('normal','Bình thường|普通|Normal'),option('low','Thấp|低|Low')]});
  const modules = {};
  const mod = (id,label,fields,columns) => modules[id]={id,label:split(label),fields,columns:columns.split(' ')};
  mod('incidents','Biên bản họp xử lý sự cố|异常处理会议纪要|Incident minutes',[
    {...code,label:split('Số biên bản|会议纪要编号|Minutes no.')}, title('Sự cố|异常事项|Incident'),factory,department,status,due,remind,
    note('findings','Phát hiện vấn đề|问题发现|Findings'),note('progress','Tiến độ xử lý|处理进展|Resolution progress'),
    note('improvement','Yêu cầu cải thiện|改善要求|Required improvements'),note('conclusion','Kết luận|会议结论|Conclusion'),
    f('assignments','Việc giao theo bộ phận|部门行动项|Department actions','assignments')],'code title factory department status due');
  mod('tasks','Giao việc|任务分派|Assignments',[
    title('Nội dung giao việc|任务内容|Assignment'),factory,department,f('partners','Bộ phận phối hợp|协作部门|Supporting departments'),
    note('deliverable','Kết quả cần bàn giao|交付成果|Deliverable'),priority,due,remind,status],'title factory department partners priority due status');
  mod('improvements','Cải tiến hệ thống|系统改善|System improvements',[title('Tiêu đề tóm tắt|摘要标题|Summary title'),status,factory,department,
    note('current','Hiện trạng|现状|Current state'),note('request','Yêu cầu cải tiến|改善需求|Requested change'),note('outcome','Kết quả xử lý|处理结果|Outcome'),due,remind],'title status');
  mod('projects','Dự án nhà máy|工厂项目|Factory projects',[title('Tên dự án|项目名称|Project name'),factory,{...department,label:split('Bộ phận sử dụng|使用部门|User department')},f('supplier','Nhà cung cấp|供应商|Supplier'),
    note('current','Hiện trạng|现状|Current state'),note('goal','Mục tiêu|目标|Objective'),note('progress','Tình trạng dự án|项目进展|Project update'),status,due,remind,date('completed','Ngày hoàn thành|完成日期|Completion date')],'title factory department supplier progress status due completed');
  const style=f('style','Style|款号|Style','text',{required:true}),mps=f('mps','MPS|MPS|MPS','text',{required:true}),customer=f('customer','Khách hàng|客户|Customer');
  const qty=number('qty','Số lượng đặt|订单数量|Order quantity');
  const orderFields=[factory,customer,style,mps,f('po','PO|订单号|PO'),f('destination','Nước đi|走地|Destination'),qty,
    number('cut','Đã cắt|已裁|Cut'),number('sewn','Đã may|已车缝|Sewn'),number('packed','Đã đóng thùng|已装箱|Packed'),number('shipped','Đã xuất|已出货|Shipped'),
    date('due','Lịch xuất FOB|FOB出货计划|FOB ship date'),date('shipDate','Ngày xuất thực tế|实际出货日期|Actual ship date'),
    f('status','Tiến độ đơn hàng|订单进度|Order status','readonly',{options:deliveryOptions})];
  mod('orders','Đơn hàng và tiến độ sản xuất|订单与生产进度|Orders and production',orderFields,'mps style factory customer destination qty cut sewn packed shipped due status');
  mod('sops','SOP và đào tạo|SOP与培训|SOP and training',[{...code,label:split('Mã SOP|SOP编号|SOP code')},title('Tên quy trình|流程名称|Procedure name'),department,
    f('version','Phiên bản|版本|Version'),f('sites','Nhà máy áp dụng|适用工厂|Applicable factories'),f('teams','Bộ phận áp dụng|适用部门|Applicable departments'),
    date('trainingDate','Ngày đào tạo|培训日期|Training date'),f('url','Liên kết SOP|SOP链接|SOP link','url'),
    note('differences','Khác biệt giữa các nhà máy|各厂差异|Factory differences'),f('training','Kết quả theo nhà máy|各厂实施结果|Implementation by factory','training')],'code title department version sites teams trainingDate training');
  const stages=[['fabric','Vải','面料','Fabric'],['trim','Phụ liệu','辅料','Trims'],['sample','Duyệt mẫu','样品审批','Sample approval'],['ppm','Họp PPM','产前会议','PPM'],['cut','Cắt','裁剪','Cutting'],['print','In / thêu','印绣','Print / embroidery'],['line','Lên chuyền','上线','Line input'],['sew','May','车缝','Sewing'],['packed','Đóng thùng','装箱','Packing']];
  const stageFields=stages.flatMap(([key,vi,zh,en])=>[date(key+'Plan',vi+' · kế hoạch|'+zh+'计划日期|'+en+' plan date'),date(key+'Actual',vi+' · thực tế|'+zh+'实际日期|'+en+' actual date')]);
  mod('plans','Bảng quản lý kế hoạch gia công|加工计划管理|Subcontract planning',[title('Tên kế hoạch|计划名称|Plan name'),factory,f('supplier','Đơn vị gia công|加工厂|Subcontractor'),style,mps,qty,...stageFields,
    ...['cut','sew','packed'].flatMap((k,i)=>[number(k+'Target',['SL cắt kế hoạch|计划裁数|Planned cut','SL may kế hoạch|计划车缝数|Planned sewn','SL đóng kế hoạch|计划装箱数|Planned packed'][i]),number(k+'Qty',['SL cắt thực tế|实际裁数|Actual cut','SL may thực tế|实际车缝数|Actual sewn','SL đóng thực tế|实际装箱数|Actual packed'][i])]),
    date('due','Lịch xuất FOB|FOB出货计划|FOB ship date'),f('match','Khớp lịch FOB|FOB排期匹配|FOB schedule match','readonly',{options:deliveryOptions}),note('notes','Ghi chú|备注|Notes')],'title factory supplier mps style qty linePlan lineActual packedPlan packedActual due match');
  const day=(offset=0)=>{const d=new Date();d.setDate(d.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const orderStatus=r=>{if(!r.due)return 'unknown';if(Number(r.qty)>0&&Number(r.shipped)>=Number(r.qty))return r.shipDate?(r.shipDate>r.due?'late':'onTime'):'unknown';return r.due<day()?'late':'onTime'};
  const planMatch=r=>{const target=r.packedActual||r.packedPlan;if(!r.due||!target)return 'unknown';return (target>r.due||(!r.packedActual&&r.due<day()))?'late':'onTime'};
  const normalize=(id,r)=>id==='orders'?{...r,status:orderStatus(r)}:id==='plans'?{...r,match:planMatch(r)}:{...r};
  const metrics=rows=>{const distinct=k=>new Set(rows.map(r=>String(r[k]??'').trim()).filter(Boolean)).size;
    const a={styles:distinct('style'),mps:distinct('mps'),onTime:0,late:0,cutShort:0,shipShort:0,qty:0,cut:0,sewn:0,packed:0,shipped:0};
    const groups=new Map();for(const r of rows){for(const k of ['qty','cut','sewn','packed','shipped'])a[k]+=Number(r[k])||0;
      a.cutShort+=Math.max(0,(+r.qty||0)-(+r.cut||0));a.shipShort+=Math.max(0,(+r.qty||0)-(+r.packed||0));
      const k=r.mps||r.id,s=orderStatus(r),prev=groups.get(k);if(prev!=='late'&&(s==='late'||!prev||s==='unknown'))groups.set(k,s);}
    for(const s of groups.values())if(s!=='unknown')a[s]++;return a;};
  function seed(){
    const base=(p,i,arr)=>({id:'demo-'+p+'-'+i,sample:true,title:arr[i],factory:factories[i%5],department:['QA','APS','SHP','IE','MES'][i%5],status:['doing','open','doing','done'][i%4],due:day([-2,0,4,-1,8][i%5]),remind:day(i%3-1)});
    const names={incidents:['Lệch màu giữa hai LOT vải thân áo','Thiếu nhãn size trước ngày đóng thùng','Sai số đo sau công đoạn giặt'],tasks:['Xác nhận lịch kiểm hàng cuối chuyền','Chốt phương án bù số lượng cắt thiếu','Rà soát booking cho lô hàng tháng này','Đối chiếu số lượng đóng thùng với ASN','Kiểm tra định mức chỉ may'],improvements:['Bổ sung lịch sử liên kết PICK# và công đơn','Cho phép chọn nhiều LOT trên một phiếu trải','In ngang packing list từ MES','Bổ sung bộ lọc theo nhà máy'],projects:['Lắp đặt máy kiểm vải bằng camera','Triển khai máy trải vải tự động','Chuẩn hóa tem thùng xuất khẩu','Bố trí lại khu vực kiểm vải'],sops:['Quy trình kiểm tra vải đầu vào','Quy trình bàn giao kế hoạch cắt','Quy trình đối chiếu ASN trước xuất hàng'],plans:['Kế hoạch áo polo xuất Nhật','Kế hoạch áo hoodie xuất Mỹ','Kế hoạch áo thun xuất Canada','Kế hoạch áo khoác xuất Hàn']};
    const s={};for(const [id,arr] of Object.entries(names))s[id]=arr.map((_,i)=>base(id,i,arr));
    s.incidents.forEach((r,i)=>Object.assign(r,{code:'BB-'+String(i+1).padStart(3,'0'),findings:r.title,assignments:[{department:r.department,task:'Kiểm tra và báo cáo kết quả',due:r.due}]}));
    s.tasks.forEach((r,i)=>Object.assign(r,{partners:['MES, QA','MKR, WH','SHP, OMD','WH, SHP','IE'][i],deliverable:['Biên bản xác nhận lịch kiểm','Bảng đề xuất cắt bù','Danh sách booking đã xác nhận','Bảng đối chiếu ASN','Báo cáo định mức'][i],priority:i<2?'high':'normal'}));
    s.improvements.forEach(r=>r.request=r.title);
    s.projects.forEach((r,i)=>Object.assign(r,{supplier:['Thiết bị An Phú','Kỹ thuật Minh An','In Việt','Cơ khí Đông Nam'][i],goal:r.title,progress:['Đang khảo sát mặt bằng','Chờ xác nhận lịch lắp đặt','Đang thử nghiệm mẫu tem','Đã nghiệm thu'][i],completed:r.status==='done'?day(-1):''}));
    s.sops.forEach((r,i)=>Object.assign(r,{code:'SOP-'+r.department+'-001',version:'1.0',sites:'VA1, VA2, CA1',teams:r.department,trainingDate:day(i-2),training:['VA1','VA2','CA1'].map((factory,j)=>({factory,status:['done','doing','open'][(i+j)%3]}))}));
    const customers=['Northline','Aster Apparel','Pacific Knit','Elm Studio'];
    s.orders=Array.from({length:38},(_,i)=>{const qty=(12+i%15)*100, progress=(i%12)/11;const historical=i>=20;const ageMonths=historical?1+(i-20)%5:0;const historicDate=(shift)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-ageMonths);d.setDate(8+i%13+shift);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};const ship=historical||i%8===0;return normalize('orders',{id:'demo-orders-'+i,sample:true,factory:factories[i%5],customer:customers[i%4],style:'AV-'+(2401+i%22),mps:'MPS-'+(61001+i),po:'PO-'+(730400+i),destination:['US','JP','CA','KR'][i%4],qty,cut:ship?qty:Math.round(qty*Math.min(1,progress+.36)),sewn:ship?qty:Math.round(qty*Math.min(1,progress+.16)),packed:ship?qty:Math.round(qty*progress),shipped:ship?qty:0,due:historical?historicDate(0):day((i%19)-4),shipDate:historical?historicDate(i%7===0?2:-1):ship?day(-1):''})});
    s.plans=s.plans.map((r,i)=>{const o=s.orders[i];const z={...r,style:o.style,mps:o.mps,qty:o.qty,supplier:['An Phú','Minh An','Đông Nam','Nam Việt'][i],due:day(i+2)};stages.forEach(([k],j)=>{z[k+'Plan']=day(j-5+i);z[k+'Actual']=j<5?day(j-5+i):''});for(const [k,v] of [['cut',o.cut],['sew',o.sewn],['packed',o.packed]]){z[k+'Target']=o.qty;z[k+'Qty']=v}return normalize('plans',z)});return s;
  }
  window.EO={...window.EO,txt,modules,factories,departments,trainingOptions,statusOptions,deliveryOptions,metrics,orderStatus,planMatch,normalize,seed,day};
})();
