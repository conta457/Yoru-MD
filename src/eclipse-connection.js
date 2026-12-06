import {accessFor} from './eclipse-permissions.js';
import {terminal} from './eclipse-terminal.js';
import {createRepeatGuard} from './eclipse-independent.js';
import {participantNotice,requestNotice,relevantMessage} from './eclipse-group-events.js';
import {linkAction} from './eclipse-linkfilter.js';
import * as baileys from 'baileys';
import { loadConfig } from './eclipse-brand.js';
import { openDatabase } from './eclipse-database.js';
import makeWASocket, { DisconnectReason, useMultiFileAuthState, Browsers, downloadContentFromMessage } from 'baileys';
import pino from 'pino';
import qr from 'qrcode-terminal';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLogin, disconnectStatus, classifyDisconnect } from './eclipse-login.js';
import { createDispatcher, createSeen, retryDelay } from './eclipse-dispatch.js';
import { mkdirSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { ids, same, phoneJid, senderIds, isAdmin, participantIds, parse, messageText, createFlood, protectionActive, blockedMedia } from './eclipse-core.js';
import { makeCommands } from './eclipse-commands.js';
import { readIdentity, mergeIdentity } from './eclipse-identity.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const baseConfig=loadConfig(root);
const identity=readIdentity(root);
if(!identity)throw Error('Execute npm start para cadastrar dono e criador.');
const config=mergeIdentity(baseConfig,identity);
if(typeof config.prefix!=='string'||!config.prefix.trim()||config.prefix.length>5||!Array.isArray(config.ownerNumbers)||config.ownerNumbers.some(x=>!phoneJid(x)))throw Error('Confira prefix e ownerNumbers em config.json.');
const arg=process.argv.indexOf('--pair');
const pairing=arg>=0?String(process.argv[arg+1]||'').replace(/\D/g,''):'';
if(arg>=0&&!phoneJid(pairing))throw Error('Use npm start -- --pair 5511999999999 (seu próprio número).');
const logger=pino({level:process.env.LOG_LEVEL||'silent'});
const dir=resolve(root,'sessions');mkdirSync(dir,{recursive:true,mode:0o700});
const lock=resolve(dir,'.running');let fd;try{fd=openSync(lock,'wx',0o600);}catch(e){throw Error('Já existe uma instância ou trava antiga. Se nenhum processo estiver ativo, remova somente sessions/.running.',{cause:e});}
let active, timer, stopped=false, attempt=0, flushCredentials=async()=>{}, drain=async()=>{};
function cleanup(){try{closeSync(fd);unlinkSync(lock);}catch{}}
process.once('exit',cleanup);
async function stop(){if(stopped)return;stopped=true;clearTimeout(timer);try{active?.end?.(undefined);}catch{}await drain();await flushCredentials();await database.close();process.exitCode=0;}
const database=await openDatabase(root,config.id);
process.once('SIGINT',()=>stop().catch(()=>{process.exitCode=1;}));process.once('SIGTERM',()=>stop().catch(()=>{process.exitCode=1;}));
const store=database.store;
let protocol;
if(typeof baileys.fetchLatestBaileysVersion==='function'){try{const result=await baileys.fetchLatestBaileysVersion({signal:AbortSignal.timeout(5000)});if(Array.isArray(result?.version)&&result.version.length===3&&result.version.every(Number.isInteger))protocol=result.version;}catch{terminal.warn('Versão remota indisponível; usando versão padrão do Baileys.');}}
const repeats=createRepeatGuard();
const commands=makeCommands(config), flood=createFlood(), seen=createSeen(), cooldown=new Map(), cache=new Map();
const metrics={processed:0,executed:0,errors:0,dropped:0,reconnects:0};
const ownerIds=ids(config.ownerNumbers.map(phoneJid));
function selfIds(sock){return ids(sock.user?.id,sock.user?.lid,sock.user?.phoneNumber, sock.user?.phoneNumber&&phoneJid(sock.user.phoneNumber));}
async function connect(){
 if(stopped)return;
 const {state,saveCreds}=await useMultiFileAuthState(dir);
 const sock=makeWASocket({auth:state,logger,...(protocol?{version:protocol}:{}),keepAliveIntervalMs:25000,browser:Browsers.ubuntu('Chrome'),markOnlineOnConnect:false,syncFullHistory:false,connectTimeoutMs:30000,defaultQueryTimeoutMs:15000, cachedGroupMetadata:async jid=>{const e=cache.get(jid);return e&&Date.now()-e.at<30000?e.value:undefined;}});
 active=sock;cache.clear();let closed=false, opened=false, credentials=Promise.resolve();
 flushCredentials=()=>credentials;
 const error=(label,e)=>{metrics.errors++;terminal.error(`${label}: ${e?.name||'Error'} (${e?.output?.statusCode||e?.code||'sem código'})`);};
 const dispatcher=createDispatcher({maxPending:250,onError:e=>error('Fila',e)});drain=()=>dispatcher.drain();
 async function metadata(jid,fresh=false){const old=cache.get(jid);if(!fresh&&old&&Date.now()-old.at<30000)return old.value;const value=await sock.groupMetadata(jid);cache.set(jid,{value,at:Date.now()});if(cache.size>500)cache.delete(cache.keys().next().value);return value;}
 sock.ev.on('creds.update',()=>{credentials=credentials.then(()=>saveCreds()).catch(e=>error('Falha ao salvar sessão',e));});
 const login=createLogin({number:pairing,registered:()=>state.creds.registered,alive:()=>!closed&&!stopped&&active===sock&&!opened,
  request:n=>sock.requestPairingCode(n),render:value=>{terminal.section('Vincular por QR Code');terminal.info('WhatsApp > Aparelhos conectados > Conectar um aparelho. Não compartilhe o QR.');qr.generate(value,{small:true});},
  showCode:code=>{terminal.section('Código de pareamento');console.log('   '+code+'\n');terminal.info('WhatsApp > Aparelhos conectados > Conectar um aparelho > Conectar com número de telefone. Não compartilhe o código.');},
  notice:message=>terminal.info(message),onError:e=>error('Falha ao solicitar código de pareamento',e)});
 let announced=false;
 async function connectionUpdate(u){
  if(closed||stopped||active!==sock)return;
  if(u.connection==='close'){
   closed=true;await dispatcher.drain();await credentials;if(stopped)return;
   const status=disconnectStatus(u.lastDisconnect?.error),action=classifyDisconnect(status,DisconnectReason);
   if(action==='stop'){console.error(`Sessão encerrada (${status}). Nenhum arquivo apagado. Confira os aparelhos conectados; para nova vinculação, consulte o README.`);stopped=true;await database.close();process.exitCode=1;return;}
   if(attempt>=6){console.error('Limite de reconexões consecutivas atingido. Verifique a internet e execute npm start novamente.');stopped=true;await database.close();process.exitCode=1;return;}
   metrics.reconnects++;const delay=action==='restart'?1000:retryDelay(attempt);attempt++;
   terminal.warn(`Conexão encerrada (${status||'?'}) — ${action==='restart'?'reinício solicitado pelo WhatsApp':'reconexão'} em ${delay/1000}s.`);timer=setTimeout(()=>connect().catch(fatal),delay);return;
  }
  if(u.connection==='open'){opened=true;attempt=0;await credentials;if(!closed&&!stopped)terminal.connected(config,identity,commands.size,database.status());return;}
  if(u.connection==='connecting'&&!announced){announced=true;terminal.info(state.creds.registered?'Reconectando sessão salva...':pairing?'Aguardando autorização para gerar o código...':'Aguardando QR Code do WhatsApp...');}
  await login.update(u);
 }
 sock.ev.on('connection.update',u=>{connectionUpdate(u).catch(e=>{error('Evento de conexão',e);});});
 sock.ev.on('groups.update',events=>{if(closed||active!==sock)return;for(const g of events)if(g.id)cache.delete(g.id);});
 const eventSeen=createSeen({max:1000,ttl:4000});
 function notify(event,kind){
  if(!event?.id?.endsWith('@g.us')||stopped||closed||active!==sock)return;
  cache.delete(event.id);
  const g=store.group(event.id),payload=kind==='participant'?participantNotice(event,g,selfIds(sock)):requestNotice(event,g,config.prefix);
  if(!payload)return;
  const key=JSON.stringify([event.id,kind,event.action,event.author,event.participant,event.participants?.map(x=>participantIds(x)[0]).sort()]);
  if(eventSeen.hit(key))return;
  if(!dispatcher.push(async()=>{if(!stopped&&!closed&&active===sock)await sock.sendMessage(event.id,payload);}))metrics.dropped++;
 }
 sock.ev.on('group-participants.update',event=>notify(event,'participant'));
 sock.ev.on('group.join-request',event=>notify(event,'request'));
 async function handle(m){
  if(stopped||closed||active!==sock||!m?.message||!m.key?.id)return;
  const chat=m.key.remoteJid||'';const group=chat.endsWith('@g.us');if(!group&&!/@(?:s\.whatsapp\.net|lid)$/.test(chat))return;
  const dedup=`${chat}:${m.key.id}:${m.key.participant||''}`;if(seen.hit(dedup))return;metrics.processed++;
  let self=selfIds(sock),sender=senderIds(m,self);if(!sender.length)return;let owner=m.key.fromMe||same(sender,ownerIds)||same(sender,self),admin=false,botAdmin=false,memberConfirmed=false,meta;
  const text=messageText(m),cmd=parse(text,config.prefix),g=group?store.group(chat):null;
  if(!cmd&&(!group||!protectionActive(g)))return;
  const received=Date.now(),reply=s=>sock.sendMessage(chat,{text:String(s).slice(0,12000)},{quoted:m});
  if(group&&(cmd||protectionActive(g))){
   try{const needsFresh=!!cmd||!!linkAction(text,g)||!!blockedMedia(m,g);meta=await metadata(chat,needsFresh);if(!Array.isArray(meta?.participants))throw Error('Metadados inválidos');const access=accessFor(meta,sender,self,ownerIds,m.key.fromMe);({sender,self,owner,admin,botAdmin,memberConfirmed}=access);}catch(e){meta=undefined;admin=false;botAdmin=false;error('Metadados do grupo',e);if(cmd&&(commands.get(cmd.name)?.group||commands.get(cmd.name)?.admin||commands.get(cmd.name)?.botAdmin||g.onlyadmin))return reply('Não consegui confirmar as permissões do grupo. Tente novamente.');}
   if(!owner&&!admin&&meta&&memberConfirmed){const blocked=blockedMedia(m,g);if(blocked&&botAdmin){await sock.sendMessage(chat,{delete:m.key});return reply(`${blocked} não são permitidos pelas regras deste grupo.`);}const action=linkAction(text,g);if(action==='delete'&&botAdmin){await sock.sendMessage(chat,{delete:m.key});return reply('Link removido pelas regras do grupo.');}if(action==='warn')return reply('Atenção: evite compartilhar links neste grupo.');if(g.antiRepeat&&repeats.hit(chat,sender[0],text,g.repeatLimit||3)){await reply('Evite repetir a mesma mensagem.');}if(g.antiflood&&flood.hit(`${chat}:${sender[0]}`)){await reply('Evite enviar muitas mensagens em sequência.');}}
  }
  if(!cmd||store.data.mode==='private'&&!owner)return;const command=commands.get(cmd.name);if(!command)return;
  const user=sender.find(x=>x.endsWith('@lid'))||sender[0];const ck=`${chat}:${user}`,now=Date.now();if(now-(cooldown.get(ck)||0)<900)return;cooldown.set(ck,now);if(cooldown.size>4000)cooldown.delete(cooldown.keys().next().value);
  if(command.group&&!group)return reply('Esse comando funciona dentro de grupos.');if(command.private&&group)return reply('Me envie esse comando no privado.');
  if(command.owner&&!owner)return reply('Esse comando é exclusivo do dono.');
  if((command.admin||group&&g.onlyadmin)&&!admin&&!owner)return reply('Esse comando é reservado aos administradores.');
  if(command.botAdmin&&!botAdmin)return reply('Preciso ser administrador do grupo para fazer isso.');
  try{metrics.executed++;await command.run({...cmd,metrics:{...metrics,pending:dispatcher.pending},chat,group,sender,self,user,owner,admin,botAdmin,received,message:m,store,databaseStatus:database.status(),sock,reply,downloadMedia:(media,type)=>downloadContentFromMessage(media,type),metadata:async()=>meta||metadata(chat)});if(group&&command.botAdmin)cache.delete(chat);}catch(e){error(`Comando ${cmd.name}`,e);await reply('Não consegui concluir esse comando. Confira as permissões e tente de novo.');}
 }
 sock.ev.on('messages.upsert',({messages,type})=>{if(type!=='notify')return;for(const m of messages){if(!relevantMessage(m,store,config.prefix))continue;if(!dispatcher.push(()=>handle(m)))metrics.dropped++;}});
}
async function fatal(e){console.error('Falha ao iniciar:',e?.name||'Error',e?.code||'');stopped=true;clearTimeout(timer);try{active?.end?.(undefined);}catch{}await database.close();process.exitCode=1;}
await connect().catch(fatal);
