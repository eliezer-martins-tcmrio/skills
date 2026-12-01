// Servidor local (127.0.0.1:9911) que recebe os snapshots enviados por snap.js e grava em captures/[pasta/].
import { fileURLToPath as __f } from 'node:url'; import __p from 'node:path'; process.chdir(__p.dirname(__f(import.meta.url)));
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dir = path.resolve('captures'); fs.mkdirSync(dir,{recursive:true});
http.createServer((req,res)=>{
  res.setHeader('Access-Control-Allow-Origin','*');
  res.setHeader('Access-Control-Allow-Headers','*');
  res.setHeader('Access-Control-Allow-Private-Network','true');
  if(req.method==='OPTIONS'){res.end();return;}
  const u=new URL(req.url,'http://x'), clean=s=>(s||'').replace(/[^\w-]/g,'');
  const name=clean(u.searchParams.get('name'))||'x', sub=path.join(dir,clean(u.searchParams.get('pasta')));
  fs.mkdirSync(sub,{recursive:true});
  let b=[]; req.on('data',c=>b.push(c)); req.on('end',()=>{fs.writeFileSync(path.join(sub,name+'.html'),Buffer.concat(b)); res.end('ok '+name);});
}).listen(9911,'127.0.0.1',()=>console.log('ouvindo em http://127.0.0.1:9911 — gravando em', dir));
