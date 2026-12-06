import {terminal} from './eclipse-terminal.js';
import { readFileSync, existsSync, mkdirSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { loadConfig } from './eclipse-brand.js';
import { cleanNumber, readIdentity, saveIdentity, collectIdentity } from './eclipse-identity.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export function npmInvocation(args,env=process.env){if(!env.npm_execpath)throw Error('Inicie usando npm start.');return {file:process.execPath,args:[env.npm_execpath,...args]};}
export function dependencyArgs(hasLock){return [hasLock?'ci':'install','--omit=dev','--no-fund','--no-audit'];}
function runNpm(args,stdio){const cmd=npmInvocation(args);return spawnSync(cmd.file,cmd.args,{cwd:root,stdio,env:process.env});}
function ensureDependencies(){
 const check=runNpm(['ls','--omit=dev','--all','--json'],'ignore');
 if(!check.error&&check.status===0){terminal.ok('Dependências prontas.');return;}
 terminal.section('Instalação de dependências');const result=runNpm(dependencyArgs(existsSync(resolve(root,'package-lock.json'))),'inherit');
 if(result.error||result.status!==0)throw Error('Instalação não concluída. Confira internet, Node.js, Git e permissões. Depois execute npm start novamente.');
 const verify=runNpm(['ls','--omit=dev','--all','--json'],'ignore');if(verify.error||verify.status!==0)throw Error('Dependências incompletas após a instalação. Confira os erros do npm.');
 terminal.ok('Dependências instaladas e verificadas.');
}
function sessionRegistered(){const file=resolve(root,'sessions','creds.json');if(!existsSync(file))return false;try{return JSON.parse(readFileSync(file,'utf8')).registered===true;}catch{throw Error('Credenciais ilegíveis. Preserve a pasta sessions e consulte o README para nova vinculação.');}}
async function main(){
 if(Number(process.versions.node.split('.')[0])<22)throw Error('Use Node.js 22 ou superior (22 ou 24 LTS recomendado).');
 const config=loadConfig(root);
 if(existsSync(resolve(root,'.env')))process.loadEnvFile(resolve(root,'.env'));
 const args=process.argv.slice(2);let force=false,qr=false,pair='';
 for(let i=0;i<args.length;i++){if(args[i]==='--setup')force=true;else if(args[i]==='--qr')qr=true;else if(args[i]==='--pair'){pair=cleanNumber(args[++i]);if(!pair)throw Error('Número de pareamento inválido.');}else throw Error(`Opção desconhecida: ${args[i]}`);}
 if(qr&&pair)throw Error('Escolha apenas --qr ou --pair.');
 mkdirSync(resolve(root,'sessions'),{recursive:true,mode:0o700});const startupLock=resolve(root,'sessions','.startup');
 let fd;try{fd=openSync(startupLock,'wx',0o600);}catch{throw Error('Outra inicialização ativa ou trava antiga. Com todos os processos parados, remova apenas sessions/.startup.');}
 process.once('exit',()=>{try{closeSync(fd);unlinkSync(startupLock);}catch{}});
 if(existsSync(resolve(root,'sessions','.running')))throw Error('Sessão em uso ou trava antiga. Pare o outro processo antes de continuar.');
 terminal.header(config);
 let identity;try{identity=readIdentity(root);}catch(e){if(!force)throw e;console.warn('Cadastro anterior inválido; será substituído somente após confirmação.');}
 const registered=sessionRegistered();
 if(force||!identity||!identity.prefix||(!registered&&!qr&&!pair)){
  if(!process.stdin.isTTY)throw Error('Abra um terminal interativo para cadastrar o dono e escolher a conexão.');
  const rl=createInterface({input:process.stdin,output:process.stdout});const ask=q=>rl.question(terminal.question(q));const interrupt=()=>{rl.close();process.exitCode=130;};rl.on('SIGINT',interrupt);
  try{
   if(force||!identity||!identity.prefix){terminal.section('Cadastro local');const next=await collectIdentity(ask,{previous:identity,legacy:config.ownerNumbers,defaultPrefix:config.prefix,say:message=>terminal.info(message)});if(!next){console.log('Cadastro cancelado. Nenhum dado alterado.');return;}identity=saveIdentity(root,next);terminal.ok('Cadastro salvo localmente.');}
   if(!registered&&!qr&&!pair){for(;;){const option=(await ask('Conexão: [1] Código de pareamento (padrão) | [2] QR Code: ')).trim()||'1';if(option==='2'){qr=true;break;}if(option==='1'){const n=cleanNumber(await ask('Número do WhatsApp a vincular (DDI + DDD): '));if(n){pair=n;break;}console.log('Número inválido.');}else console.log('Escolha 1 ou 2.');}}
  }finally{rl.close();}
 }
 terminal.section('Inicialização');terminal.info(`Prefixo ativo: ${identity.prefix||config.prefix} | Banco: ${process.env.BOT_MYSQL_URL?'MySQL + JSON':'JSON local'}`);
 if(registered)terminal.ok('Sessão existente encontrada. Reconectando sem novo pareamento.');
 else terminal.info(pair?'Modo: código de pareamento por número.':'Modo: QR Code.');
 ensureDependencies();
 try{const {buildNative}=await import('./eclipse-build.js');await buildNative();}catch{terminal.warn('Build auxiliar indisponível; usando JavaScript.');}
 process.argv=[...process.argv.slice(0,2),...(!registered&&pair?['--pair',pair]:[])];
 await import('./eclipse-connection.js');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{terminal.error(`Falha: ${e.message}`);process.exitCode=1;});
