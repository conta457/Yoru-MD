import {existsSync,readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {createStore} from './eclipse-core.js';
const digest=s=>createHash('sha256').update(s).digest('hex');
const serialize=d=>JSON.stringify(d);
function atomic(file,text){writeFileSync(file+'.tmp',text,{mode:0o600});renameSync(file+'.tmp',file);}
function valid(d){return d&&typeof d==='object'&&!Array.isArray(d)&&['groups','users'].every(k=>d[k]&&typeof d[k]==='object'&&!Array.isArray(d[k]));}
export async function openDatabase(root,id,{env=process.env,driver,report=console.warn}={}){
 const dir=resolve(root,'data'),file=resolve(dir,'database.json'),marker=resolve(dir,'mysql-sync.json');
 mkdirSync(dir,{recursive:true,mode:0o700});
 if(!env.BOT_MYSQL_URL)return {store:createStore(file),close:async()=>{},status:()=> 'JSON local'};
 let url;try{url=new URL(env.BOT_MYSQL_URL);}catch{throw Error('BOT_MYSQL_URL inválida.');}if(url.protocol!=='mysql:'||!url.pathname.slice(1))throw Error('BOT_MYSQL_URL inválida.');
 const localHost=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
 if(!localHost&&!env.BOT_MYSQL_CA)throw Error('MySQL remoto requer BOT_MYSQL_CA para TLS validado.');
 const mysql=driver|| (await import('mysql2/promise')).default;
 const pool=mysql.createPool({host:url.hostname.replace(/^\[|\]$/g,''),port:Number(url.port||3306),user:decodeURIComponent(url.username),password:decodeURIComponent(url.password),database:decodeURIComponent(url.pathname.slice(1)),connectTimeout:8000,connectionLimit:2,waitForConnections:true,queueLimit:5, ...(env.BOT_MYSQL_CA?{ssl:{ca:readFileSync(env.BOT_MYSQL_CA),rejectUnauthorized:true}}:{})});
 const run=(sql,args=[])=>pool.execute({sql,timeout:8000},args);
 let store,remoteHash=null,tail=Promise.resolve(),dirty=false,closed=false,conflict=false,timer,reported=false;
 const remember=hash=>atomic(marker,JSON.stringify({id,hash}));
 async function flush(){
  if(!dirty||conflict)return;
  const payload=serialize(store.data),hash=digest(payload);dirty=false;
  if(hash===remoteHash){remember(hash);return;}
  try{
   if(remoteHash===null){await run('INSERT INTO bot_state_v9 (bot_id, payload, checksum) VALUES (?, ?, ?)',[id,payload,hash]);}
   else{const [result]=await run('UPDATE bot_state_v9 SET payload=?, checksum=? WHERE bot_id=? AND checksum=?',[payload,hash,id,remoteHash]);if(result.affectedRows!==1){conflict=true;throw Error('Conflito de revisão');}}
   remoteHash=hash;remember(hash);reported=false;
  }catch(e){dirty=true;if(e.code==='ER_DUP_ENTRY')conflict=true;if(!reported){report(conflict?'MySQL: conflito de revisão; JSON preservado. Confira README.':'MySQL indisponível; alterações preservadas no JSON.');reported=true;}if(conflict)throw e;}
 }
 function schedule(){dirty=true;}
 function enqueue(){tail=tail.catch(()=>{}).then(flush);return tail;}
 try{
  await run('CREATE TABLE IF NOT EXISTS bot_state_v9 (bot_id VARCHAR(64) PRIMARY KEY, payload LONGTEXT NOT NULL, checksum CHAR(64) NOT NULL, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB');
  const [rows]=await run('SELECT payload, checksum FROM bot_state_v9 WHERE bot_id=?',[id]);const row=rows[0];
  if(row){const remote=JSON.parse(row.payload);if(!valid(remote)||digest(row.payload)!==row.checksum)throw Error('Snapshot MySQL inválido.');remoteHash=row.checksum;if(!existsSync(file))atomic(file,row.payload);}
  store=createStore(file,schedule);
  let last;try{const saved=JSON.parse(readFileSync(marker,'utf8'));if(saved.id===id)last=saved.hash;}catch{}
  if(row&&digest(serialize(store.data))!==remoteHash&&last!==remoteHash&&env.BOT_MYSQL_RESOLVE!=='local')throw Error('JSON e MySQL divergentes. Faça backup e consulte README antes de escolher a versão local.');
  dirty=true;await flush();if(dirty)throw Error('Não foi possível sincronizar o MySQL inicial.');
  timer=setInterval(()=>{if(dirty&&!closed&&!conflict)enqueue().catch(()=>{});},1500);timer.unref();
  return {store,status:()=>conflict?'MySQL: conflito (JSON preservado)':dirty?'MySQL: sincronização pendente':'MySQL + JSON sincronizados',async close(){if(closed)return;closed=true;clearInterval(timer);try{await enqueue();}catch{}finally{await pool.end();}}};
 }catch(e){await pool.end().catch(()=>{});if(e.code)throw Error(`MySQL: falha de inicialização (${e.code}). Confira a configuração local.`);throw e;}
}
