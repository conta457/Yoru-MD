import {existsSync,readFileSync,accessSync,constants} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadConfig} from './eclipse-brand.js';
import {readIdentity} from './eclipse-identity.js';
import {makeCommands} from './eclipse-commands.js';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export function diagnose(root){
 const rows=[];const check=(label,fn)=>{try{rows.push({label,ok:true,detail:String(fn()??'OK')});}catch{rows.push({label,ok:false,detail:'Verifique este item.'});}};
 check('Node.js >= 22',()=>{if(+process.versions.node.split('.')[0]<22)throw Error();return process.version;});
 check('Configuração',()=>{const c=loadConfig(root);if(!c.name||typeof c.prefix!=='string'||!c.prefix.trim()||c.prefix.length>5)throw Error();return `${c.name} • ${makeCommands(c).size} comandos`;});
 check('Pasta gravável',()=>accessSync(root,constants.W_OK));
 check('Cadastro',()=>readIdentity(root)?'Cadastrado':'Pendente: npm start');
 for(const [name,path] of [['Banco','data/database.json'],['Sessão','sessions/creds.json']])check(name,()=>{const f=resolve(root,path);if(!existsSync(f))return 'Ainda não criado';const data=JSON.parse(readFileSync(f,'utf8'));if(!data||typeof data!=='object'||Array.isArray(data))throw Error();if(name==='Banco'&&(!data.groups||!data.users))throw Error();return 'JSON legível';});
 check('Dependências',()=>['baileys','pino','qrcode-terminal','mysql2'].every(x=>existsSync(resolve(root,'node_modules',x)))?'Pastas presentes; npm start valida a árvore':'Pendentes: npm start');
 for(const [label,tools] of [['Python opcional',['python3','python']],['Java opcional',['javac']],['C++ opcional',['g++','clang++']]]){const found=tools.some(t=>{const r=spawnSync(t,['--version'],{stdio:'ignore',timeout:2000,windowsHide:true});return r.status===0;});rows.push({label,ok:true,detail:found?'Disponível; npm run build verifica o módulo':'Alternativa JavaScript'});}
 return rows;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){const rows=diagnose(root);for(const x of rows)console.log(`${x.ok?'[OK]':'[!]'} ${x.label}: ${x.detail}`);if(rows.some(x=>!x.ok))process.exitCode=1;}
