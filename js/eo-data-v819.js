// Shared Excel reader and date handling. Leave archived plan and output records untouched.
'use strict';
const EO819 = (() => {
 const norm = x=>String(x??'').trim();
 const isoDate = value=>{
  let s=norm(value);
  if(!s)return '';
  if(/^\d+(\.\d+)?$/.test(s)){let dt=new Date(Date.UTC(1899,11,30)+Math.floor(Number(s))*86400000);return Number.isNaN(dt.valueOf())?'':dt.toISOString().slice(0,10)}
  if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)){let [d,m,y]=s.split('/');s=y+'-'+m.padStart(2,'0')+'-'+d.padStart(2,'0')}
  if(!/^\d{4}-\d\d-\d\d$/.test(s))return '';
  const d=new Date(s+'T00:00:00Z');
  return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===s?s:'';
 };
 async function sheetRows(file){
  const b=new Uint8Array(await file.arrayBuffer()),v=new DataView(b.buffer),u=p=>v.getUint16(p,true),w=p=>v.getUint32(p,true),dec=new TextDecoder();
  let end=b.length-22;
  while(end>=Math.max(0,b.length-65557)&&w(end)!==0x06054b50)end--;
  if(end<0||w(end)!==0x06054b50)throw Error('Invalid XLSX ZIP');
  let p=w(end+16),files={};
  for(let i=0;i<u(end+10);i++){
   const method=u(p+10),size=w(p+20),nl=u(p+28),name=dec.decode(b.slice(p+46,p+46+nl)),off=w(p+42),start=off+30+u(off+26)+u(off+28);
   if(name.endsWith('.xml')||name.endsWith('.rels')){
    let bytes=b.slice(start,start+size);
    if(method===8)bytes=new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    else if(method!==0)throw Error('Unsupported ZIP method');
    files[name]=dec.decode(bytes);
   }
   p+=46+nl+u(p+30)+u(p+32);
  }
  const parse=x=>new DOMParser().parseFromString(x,'application/xml'),els=(x,n)=>Array.from(x.getElementsByTagNameNS('*',n));
  const shared=files['xl/sharedStrings.xml']?els(parse(files['xl/sharedStrings.xml']),'si').map(x=>els(x,'t').map(t=>t.textContent).join('')):[];
  const raw=files['xl/worksheets/sheet1.xml']||files[Object.keys(files).find(x=>/^xl\/worksheets\/sheet[^/]+\.xml$/.test(x))];
  if(!raw)throw Error('No worksheet');
  return els(parse(raw),'row').map(row=>{
   let a=[];
   for(const c of els(row,'c')){
    const ref=(c.getAttribute('r')||'A').match(/^[A-Z]+/)?.[0]||'A';
    let col=0;for(const ch of ref)col=col*26+ch.charCodeAt(0)-64;
    const t=c.getAttribute('t'),value=els(c,'v')[0]?.textContent??'';
    a[col-1]=t==='s'?shared[Number(value)]:t==='inlineStr'?els(c,'t').map(z=>z.textContent).join(''):value;
   }
   return a;
  });
 }
 return {sheetRows,isoDate};
})();
