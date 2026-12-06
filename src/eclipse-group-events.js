import {ids,same,participantIds,onOff,parse,messageText,protectionActive,blockedMedia} from './eclipse-core.js';
import {linkAction} from './eclipse-linkfilter.js';
const validJid=j=>typeof j==='string'&&/^\d+@(?:s\.whatsapp\.net|lid)$/.test(j);
const mention=j=>`@${j.split('@')[0]}`;
export function relevantMessage(m,store,prefix){
 if(!m?.message||!m.key?.id)return false;
 const chat=m.key.remoteJid||'',group=chat.endsWith('@g.us');
 if(!group&&!/@(?:s\.whatsapp\.net|lid)$/.test(chat))return false;
 const text=messageText(m);if(parse(text,prefix))return true;
 if(!group||m.key.fromMe)return false;
 const g=store.group(chat);if(!protectionActive(g))return false;
 return !!(g.antiflood||g.antiRepeat||blockedMedia(m,g)||linkAction(text,g));
}
export function participantNotice(event,g,self=[]){
 if(!event?.id?.endsWith('@g.us'))return null;
 const a=event.action;
 if(a==='add'&&!g.welcome||a==='remove'&&!g.goodbye||['promote','demote'].includes(a)&&g.adminAlerts===false)return null;
 if(!['add','remove','promote','demote'].includes(a))return null;
 const members=[...new Set((event.participants||[]).map(x=>participantIds(x).filter(validJid)).filter(x=>x.length&&(!['add','remove'].includes(a)||!same(x,self))).map(x=>x[0]))].slice(0,30);
 if(!members.length)return null;
 const actor=ids(event.author,event.authorPn).find(validJid);
 const lines=members.map(mention).join(' ');
 if(a==='add'||a==='remove')return {text:`${a==='add'?'👋':'🌙'} ${a==='add'?(g.welcomeText==='Bem-vindo(a) ao grupo!'?"Seja bem-vindo. Fique à vontade!":g.welcomeText):(g.goodbyeText==='Até logo!'?"Até logo, boa jornada!":g.goodbyeText)}\n${lines}`,mentions:members};
 return {text:`${a==='promote'?"🌙 Administrador promovido":"🌙 Administrador rebaixado"}\n${lines}${actor?`\nResponsável: ${mention(actor)}`:''}`,mentions:[...new Set([...members,...(actor?[actor]:[])])]};
}
export function requestNotice(event,g,prefix){
 if(!event?.id?.endsWith('@g.us')||g.requestAlerts===false||event.action!=='created')return null;
 return {text:`📩 Uma nova solicitação de entrada chegou.\nADMs: usem ${prefix}pedidosgp para consultar os pedidos.`};
}
export function addGroupEvents({add,config}){
 const p=config.prefix, admin={group:true,admin:true}, botAdmin={...admin,botAdmin:true};
 const toggle=(name,key,label)=>add(name,'adm',label,async c=>{const v=onOff(c.args[0]);if(v===null)return c.reply(`${label}: ${c.store.group(c.chat)[key]?'ON':'OFF'}\nUse ${p}${name} on/off`);c.store.setGroup(c.chat,key,v);return c.reply(`${label}: ${v?'ativado':'desativado'}.`);},admin);
 toggle('avisoadm','adminAlerts','Avisos de promoção/rebaixamento');
 toggle('avisosolicitacao','requestAlerts','Avisos de pedidos de entrada');
 add('eventosgp','adm','Estado dos avisos de grupo',c=>{const g=c.store.group(c.chat);const flag=x=>x?'ON':'OFF';return c.reply(`Eventos do grupo\n\nBoas-vindas: ${flag(g.welcome)}\nSaída: ${flag(g.goodbye)}\nPromoções e rebaixamentos: ${flag(g.adminAlerts)}\nSolicitações: ${flag(g.requestAlerts)}`);},admin);
 add('aprovacao','adm','Exigir aprovação para entrar',async c=>{const v=onOff(c.args[0]);if(v===null){const m=await c.metadata();return c.reply(`Aprovação: ${m.joinApprovalMode?'ON':'OFF'}\nUse ${p}aprovacao on/off`);}if(typeof c.sock.groupJoinApprovalMode!=='function')return c.reply('Controle indisponível nesta conexão. Use as configurações do WhatsApp.');await c.sock.groupJoinApprovalMode(c.chat,v?'on':'off');return c.reply(`Aprovação de entrada ${v?'ativada':'desativada'}.`);},botAdmin);
 add('solicitacoes','adm','Consultar pedidos pendentes',async c=>{if(typeof c.sock.groupRequestParticipantsList!=='function')return c.reply('Consulte as solicitações no WhatsApp.');const list=await c.sock.groupRequestParticipantsList(c.chat);if(!Array.isArray(list))throw Error('Resposta inválida');return c.reply(`${list.length} solicitação(ões) pendente(s).\nAbra as solicitações do grupo no WhatsApp para identificar, aprovar ou recusar cada pessoa.`);},botAdmin);
}
