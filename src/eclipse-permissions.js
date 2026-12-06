import {ids,same,phoneJid,participantIds,context,isAdmin} from './eclipse-core.js';
export const validJid=j=>typeof j==='string'&&/^\d+@(?:s\.whatsapp\.net|lid)$/.test(j);
export function confirmedMember(meta,who){
 const valid=ids(who).filter(validJid);if(!valid.length||!Array.isArray(meta?.participants))return null;
 const matches=meta.participants.filter(p=>same(participantIds(p),valid));return matches.length===1?matches[0]:null;
}
export function accessFor(meta,sender,self,ownerIds,fromMe=false){
 const member=confirmedMember(meta,sender),bot=confirmedMember(meta,self);
 const aliases=ids(sender,member?participantIds(member):[]),botAliases=ids(self,bot?participantIds(bot):[]);
 return {memberConfirmed:!!member,sender:aliases,self:botAliases,owner:fromMe||same(aliases,ownerIds)||same(aliases,botAliases),admin:!!member&&isAdmin(meta,participantIds(member)),botAdmin:!!bot&&isAdmin(meta,participantIds(bot))};
}
export function targetMember(c,meta){
 const q=context(c.message),mentioned=ids(q.mentionedJid||[]).filter(validJid),quoted=ids(q.participant,q.participantAlt).filter(validJid);
 if(mentioned.length){const members=mentioned.map(j=>confirmedMember(meta,[j]));return members.every(x=>x&&x===members[0])?members[0]:null;}
 if(quoted.length&&(!q.remoteJid||q.remoteJid===c.chat))return confirmedMember(meta,quoted);
 return null;
}
export function memberActionBlock(action,member,meta,c,ownerNumbers=[]){
 if(!member||!validJid(member.id))return 'Não consegui confirmar um único membro. Marque a pessoa ou responda à mensagem dela.';
 const who=participantIds(member),owners=ids(meta.owner,meta.ownerPn,meta.ownerLid,ownerNumbers.map(phoneJid));
 if(member.admin==='superadmin'||member.isSuperAdmin||same(who,owners)||same(who,c.self)||same(who,c.sender))return 'Este membro está protegido.';
 const admin=isAdmin(meta,who);
 if(action==='promote'&&admin)return 'Essa pessoa já é administradora.';
 if(action==='demote'&&!admin)return 'Essa pessoa não é administradora.';
 if(action==='remove'&&admin)return 'Rebaixe o administrador antes de removê-lo.';
 return '';
}
export function addAccessCommands({add,config}){
 const opt={group:true,admin:true};
 add('permissoesadm','adm','Conferir permissões atuais',async c=>{const m=await c.metadata();return c.reply(['Permissões do grupo','Seu cargo: '+(c.admin?'Administrador':c.owner?'Proprietário do bot':'Membro'),'Bot administrador: '+(c.botAdmin?'Sim':'Não'),'Envio: '+(m.announce?'Somente ADMs':'Todos'),'Edição: '+(m.restrict?'Somente ADMs':'Todos'),c.botAdmin?'Ações administrativas disponíveis.':'Promova o bot pelo WhatsApp para liberar ações de moderação.'].join('\n'));},opt);
 add('vercargo','adm','Ver cargo de um membro marcado',async c=>{const m=await c.metadata(),member=targetMember(c,m);if(!member)return c.reply('Marque um membro ou responda à mensagem dele.');return c.reply('Cargo: '+(member.admin==='superadmin'||member.isSuperAdmin||same(participantIds(member),ids(m.owner,m.ownerPn,m.ownerLid))?'Criador do grupo':isAdmin(m,participantIds(member))?'Administrador':'Membro'));},opt);
 add('botadm','normal','Verificar se o bot é administrador',c=>c.reply(c.botAdmin?'Sou administrador deste grupo.':'Ainda não sou administrador deste grupo. Peça a um ADM para me promover.'),{group:true});
}
