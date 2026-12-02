import fs from 'node:fs';
const files={'/': ['text/html; charset=utf-8',fs.readFileSync('index.html','utf8')]};
for(const name of fs.readdirSync('dist/assets')){
 const type=name.endsWith('.js')?'application/javascript':name.endsWith('.css')?'text/css':name.endsWith('.svg')?'image/svg+xml':'text/plain';
 files['/assets/'+name]=[type,fs.readFileSync('dist/assets/'+name,'utf8')];
}
const source=fs.readFileSync('worker/api.mjs','utf8');
fs.mkdirSync('dist/server',{recursive:true});
fs.writeFileSync('dist/server/index.js',source+'\nconst files='+JSON.stringify(files)+';\n'+`export default { async fetch(request,env){try{const p=new URL(request.url).pathname;if(p==='/api/state')return await api(request,env);const asset=Object.hasOwn(files,p)&&files[p];if(!asset)return new Response('Not found',{status:404});return new Response(asset[1],{headers:{'Content-Type':asset[0],'X-Content-Type-Options':'nosniff','Cache-Control':'no-cache'}})}catch{return json({error:'Storage unavailable'},503)}}}`);
