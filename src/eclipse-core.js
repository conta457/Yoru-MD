import { readFileSync, writeFileSync, chmodSync, renameSync, mkdirSync, copyFileSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { randomInt } from 'node:crypto';
export const defaults = Object.freeze({welcome:false, goodbye:false, adminAlerts:true, requestAlerts:true, antilink:false, antiflood:false, antiimage:false, antivideo:false, antisticker:false, anticontact:false, antiaudio:false, antidocument:false, onlyadmin:false, rules:'Respeite os membros. Não envie spam.', welcomeText:'Bem-vindo(a) ao grupo!', goodbyeText:'Até logo!'});
export const norm = j => typeof j === 'string' ? j.replace(/:\d+(?=@)/,'').trim().toLowerCase() : '';
export const ids = (...values) => [...new Set(values.flat().map(norm).filter(Boolean))];
export const same = (a,b) => a.some(x=>b.includes(x));
export const phoneJid = x => /^\d{8,15}$/.test(String(x)) ? `${x}@s.whatsapp.net` : '';
export const participantIds = p => ids(typeof p==='string'?p:'',p?.id,p?.jid,p?.lid,p?.phoneNumber,p?.phoneNumber && phoneJid(p.phoneNumber),p?.phoneNumber && phoneJid(String(p.phoneNumber).replace(/^\+/,'')));
export const senderIds = (m,self=[]) => m.key.fromMe ? self : ids(m.key.participant,m.key.participantAlt,m.key.remoteJid?.endsWith('@g.us')?'':m.key.remoteJid,m.key.remoteJidAlt);
export const isAdmin = (metadata,who) => !!metadata?.participants?.some(p=>(['admin','superadmin'].includes(p.admin)||p.isAdmin===true||p.isSuperAdmin===true)&&same(participantIds(p),who));
export const getBody = m => { let c=m?.message; for(let i=0;i<3 && c?.ephemeralMessage;i++) c=c.ephemeralMessage.message; return c; };
export const messageText = m => {const c=getBody(m);return c?.conversation??c?.extendedTextMessage?.text??c?.imageMessage?.caption??c?.videoMessage?.caption??c?.documentMessage?.caption??c?.documentWithCaptionMessage?.message?.documentMessage?.caption??'';};
export const context = m => {const c=getBody(m);return c?.extendedTextMessage?.contextInfo??c?.imageMessage?.contextInfo??c?.videoMessage?.contextInfo??{};};
export const parse = (text,prefix) => {if(typeof text!=='string'||!text.startsWith(prefix))return null;const [raw,...args]=text.slice(prefix.length).trim().split(/\s+/);return raw?{name:raw.toLowerCase(),args,arg:args.join(' ')}:null;};
export const onOff = x => ['on','off'].includes(x) ? x==='on' : null;
export const choose = items => items[randomInt(items.length)];
export const clampText = (s,max=400) => String(s??'').trim().slice(0,max);
export const duration = n => `${Math.floor(n/3600)}h ${Math.floor(n%3600/60)}m ${Math.floor(n%60)}s`;
export function createStore(path,onSave=()=>{}){
  mkdirSync(dirname(path),{recursive:true,mode:0o700});
  let data;try{data=JSON.parse(readFileSync(path,'utf8'));}catch(e){if(e.code!=='ENOENT')throw new Error(`Não foi possível ler ${path}; preserve o arquivo e corrija o JSON.`,{cause:e}); data={groups:{},users:{},mode:'public'};}
  if(!data||typeof data!=='object'||!data.groups||Array.isArray(data.groups)||typeof data.groups!=='object'||!data.users||Array.isArray(data.users)||typeof data.users!=='object')throw new Error('Banco de dados inválido; não será sobrescrito.');
  const save=()=>{writeFileSync(`${path}.tmp`,JSON.stringify(data),{mode:0o600});chmodSync(`${path}.tmp`,0o600);renameSync(`${path}.tmp`,path);onSave();};
  const commit=(collection,j,v,remove=false)=>{const had=Object.hasOwn(collection,j),old=collection[j];if(remove)delete collection[j];else collection[j]=v;try{save();}catch(e){if(had)collection[j]=old;else delete collection[j];throw e;}};
  const backup=()=>{save();const folder=join(dirname(path),'backups');mkdirSync(folder,{recursive:true,mode:0o700});const f=`database-${new Date().toISOString().replace(/[:.]/g,'-')}-${randomInt(1000,9999)}.json`;copyFileSync(path,join(folder,f));chmodSync(join(folder,f),0o600);const all=readdirSync(folder).filter(n=>/^database-[0-9T-Z-]+\.json$/.test(n)).sort();for(const old of all.slice(0,-5))unlinkSync(join(folder,old));return f;};
  return {data,save,backup,setMode(v){if(!['public','private'].includes(v))throw Error('Modo inválido');commit(data,'mode',v);},patchGroup(j,v){commit(data.groups,j,{...(Object.hasOwn(data.groups,j)?data.groups[j]:{}),...v});},group:j=>({...defaults,...(Object.hasOwn(data.groups,j)?data.groups[j]:{})}),setGroup(j,k,v){commit(data.groups,j,{...(Object.hasOwn(data.groups,j)?data.groups[j]:{}),[k]:v});},user(j){return {points:0,lastDaily:0,...(Object.hasOwn(data.users,j)?data.users[j]:{})};},setUser(j,v){commit(data.users,j,v);},deleteUser(j){commit(data.users,j,null,true);}};
}
export function calculate(s){
 const source=s.replace(/,/g,'.').replace(/\s/g,''); if(!source||source.length>100||!/^[\d.+*/()%\-]+$/.test(source))throw Error('Expressão inválida.');
 const t=source.match(/\d+(?:\.\d+)?|[()+*/%\-]/g)||[];if(t.join('')!==source)throw Error('Expressão inválida.');let i=0;
 function atom(){const a=t[i++];if(a==='('){const n=expr();if(t[i++]!==')')throw Error('Parênteses inválidos.');return n;}if(a==='-')return -atom();if(a==='+')return atom();if(!a||!/^\d/.test(a))throw Error('Número esperado.');return Number(a);}
 function term(){let n=atom();while(['*','/','%'].includes(t[i])){const op=t[i++],b=atom();n=op==='*'?n*b:op==='/'?n/b:n%b;}return n;}
 function expr(){let n=term();while(['+','-'].includes(t[i])){const op=t[i++],b=term();n=op==='+'?n+b:n-b;}return n;}
 const n=expr();if(i!==t.length||!Number.isFinite(n))throw Error('Resultado inválido.');return Number(n.toPrecision(12));
}
export function createFlood(limit=7,windowMs=12000){const map=new Map();return {hit(key,now=Date.now()){const old=map.get(key)||[];const arr=old.filter(t=>now-t<windowMs);arr.push(now);if(arr.length>limit+2)arr.splice(0,arr.length-limit-2);map.set(key,arr);if(map.size>4000)map.delete(map.keys().next().value);return arr.length===limit+1;}};}
export const hasLink = s => /(?:https?:\/\/|www\.|chat\.whatsapp\.com\/|wa\.me\/)/i.test(s);

export const protectionActive=g=>!!(g&&(g.antilink||g.antiflood||g.antiRepeat||g.antiimage||g.antivideo||g.antisticker||g.anticontact||g.antiaudio||g.antidocument));
export function blockedMedia(m,g){const b=getBody(m);if(!b)return '';if(g.antiimage&&b.imageMessage)return 'Imagens';if(g.antivideo&&b.videoMessage)return 'Vídeos';if(g.antisticker&&b.stickerMessage)return 'Figurinhas';if(g.anticontact&&(b.contactMessage||b.contactsArrayMessage))return 'Contatos';if(g.antiaudio&&b.audioMessage)return 'Áudios';if(g.antidocument&&(b.documentMessage||b.documentWithCaptionMessage))return 'Documentos';return '';}
