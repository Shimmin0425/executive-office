const allowed = new Set(['incidents','tasks','improvements','projects','orders','sops','plans']);
function json(data,status=200){return Response.json(data,{status,headers:{'Cache-Control':'no-store'}})}
async function api(request,env){
 const owner=request.headers.get('oai-authenticated-user-id');
 if(!owner)return json({error:'Sign in required'},401);
 const db=env.DB, stmt=(sql,...args)=>db.prepare(sql).bind(...args);
 const state=stmt('SELECT revision,counters,avatar FROM office_state WHERE owner=?',owner);
 if(request.method==='GET'){
  const [meta,rows]=await db.batch([state,stmt('SELECT module,payload FROM office_records WHERE owner=? ORDER BY rowid',owner)]);
  const records=Object.fromEntries([...allowed].map(k=>[k,[]]));
  for(const row of rows.results)records[row.module].push(JSON.parse(row.payload));
  const first=meta.results[0];return json({revision:first?.revision||0,avatar:first?.avatar||'',records});
 }
 if(request.method!=='POST'||request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid request'},403);
 const body=await request.json(), current=await state.first();
 if(body.revision!==(current?.revision||0))return json({error:'conflict'},409);
 const counters=JSON.parse(current?.counters||'{}'), changes=[];
 let avatar=current?.avatar||'';
 if(body.avatar!==undefined){
  if(typeof body.avatar!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(body.avatar)||body.avatar.length>160000)return json({error:'Invalid avatar'},400);
  avatar=body.avatar;
 }
 const batches=body.seed&&!current?body.seed:{[body.module]:body.upserts||[]};
 for(const [module,rows] of Object.entries(batches)){
  if(!allowed.has(module)){if(body.avatar!==undefined)continue;return json({error:'Invalid module'},400)}
  if(!Array.isArray(rows))return json({error:'Invalid rows'},400);
  const existing=(await stmt('SELECT id,payload FROM office_records WHERE owner=? AND module=?',owner,module).all()).results;
  const old=new Map(existing.map(r=>[r.id,JSON.parse(r.payload)]));
  for(const row of rows){
   if(!row||typeof row.id!=='string'||row.id.length>160)return json({error:'Invalid ID'},400);
   if(module==='incidents'||module==='sops'){
    if(module==='sops'&&!/^[A-Z0-9_-]{1,20}$/.test(row.department||''))return json({error:'Invalid department'},400);
    const prefix=module==='sops'?'SOP-'+row.department:'BB', prior=old.get(row.id);
    if(prior?.code?.startsWith(prefix+'-'))row.code=prior.code;
    else{counters[prefix]=(counters[prefix]||0)+1;row.code=prefix+'-'+String(counters[prefix]).padStart(3,'0')}
   }
   if(!body.seed&&!old.get(row.id)?.sample)delete row.sample;
   changes.push(stmt('INSERT INTO office_records(owner,module,id,payload) VALUES(?,?,?,?) ON CONFLICT(owner,module,id) DO UPDATE SET payload=excluded.payload',owner,module,row.id,JSON.stringify(row)));
  }
 }
 for(const id of body.deletes||[])changes.push(stmt('DELETE FROM office_records WHERE owner=? AND module=? AND id=?',owner,body.module,id));
 const next=body.revision+1;
 changes.unshift(current?stmt('UPDATE office_state SET revision=?, counters=?, avatar=? WHERE owner=?',next,JSON.stringify(counters),avatar,owner):stmt('INSERT INTO office_state(owner,revision,counters,avatar) VALUES(?,?,?,?)',owner,next,JSON.stringify(counters),avatar));
 changes.unshift(stmt('INSERT INTO office_revisions(owner,revision) VALUES(?,?)',owner,next));
 try{await db.batch(changes)}catch(error){if(/stale_revision|UNIQUE constraint/.test(String(error)))return json({error:'conflict'},409);throw error}
 return json({revision:next});
}
