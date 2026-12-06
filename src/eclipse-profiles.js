import {sendMenu} from './eclipse-banners.js';
import {readFileSync} from 'node:fs';
import {duration, norm} from './eclipse-core.js';
const style={"icon": "🌙", "profile": "Diário do Eclipse", "brand": "ECLIPSE", "bio": "Praticidade e boas ideias a qualquer hora.", "divider": "───── · ─────"};
const avatarUrl=new URL('../assets/avatar.jpg',import.meta.url);
let image;
const avatar=()=>image??=readFileSync(avatarUrl);
const clean=(value,max=64)=>Array.from(String(value??'').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}*_`~]/gu,' ').replace(/\s+/g,' ').trim()).slice(0,max).join('');
const number=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(Number(v)))):0;
const format=n=>new Intl.NumberFormat('pt-BR').format(n);
async function card(c,text,config){
 if(config.menuImages===false||!c.sock?.sendMessage||!c.chat)return c.reply(text);
 try{await c.sock.sendMessage(c.chat,{image:avatar(),caption:text},{quoted:c.message});}catch{return c.reply(text);}
}
export function addProfiles({add,commands,config}){
 const p=config.prefix, heading=label=>`${style.icon} *${config.name.toUpperCase()}*\n${label}\n${style.divider}`;
 const name=c=>clean(c.store.user(c.user).profileAlias||c.message?.pushName||'Visitante',36)||'Visitante';
 const access=c=>c.owner?'Responsável pelo bot':c.admin?'Administrador do grupo':c.group?'Membro':'Usuário';
 const own={owner:true,private:true};
 commands.get('perfil').run=c=>{const u=c.store.user(c.user),points=number(u.points),progress=points%100,fill=Math.floor(progress/10),level=1+Math.floor(points/100);return card(c,[heading(style.profile),`Nome: ${name(c)}`,`Acesso: ${access(c)}`,`Pontos virtuais: ${format(points)}`,`Nível: ${format(level)}`,`${'▰'.repeat(fill)}${'▱'.repeat(10-fill)} ${progress}/100`,u.lastDaily&&Date.now()-u.lastDaily<86400000?'Recompensa diária: recebida':'Recompensa diária: disponível',style.divider,`${p}daily · ${p}nivel · ${p}menuperfil`].join('\n'),config);};
 commands.get('perfil').description='Consultar seu cartão pessoal e progresso';
 add('menuperfil','normal','Central de perfis',c=>sendMenu(c,[heading('Perfis'),`${p}perfil · Meu cartão`,`${p}perfilbot · Conhecer o bot`,...(c.owner&&!c.group?[`${p}fotobot · Foto oficial`,`${p}aplicarperfil · Personalizar conta`]:[]),`${p}apelidoperfil · Editar apelido no privado`,`${p}resetperfil · Restaurar apelido no privado`,`${p}menu · Voltar`].join('\n'),config));
 add('perfilbot','normal','Conhecer o bot',c=>card(c,[heading(style.brand),style.bio,`Versão: ${config.version}`,`Prefixo: ${p}`,`Comandos: ${commands.size}`,`Modo: ${c.store.data.mode==='private'?'Privado':'Público'}`,`Online há: ${duration(process.uptime())}`,`Dono: ${clean(config.identity?.owner?.name||'Não cadastrado',38)}`,`Criador: ${clean(config.identity?.creator?.name||'Não cadastrado',38)}`,style.divider,`${p}menu · ${p}ajuda`].join('\n'),config));
 add('apelidoperfil','normal','Definir seu apelido local no privado',c=>{const alias=clean(c.arg,36);if(!alias)return c.reply(`Use ${p}apelidoperfil Seu apelido`);c.store.setUser(c.user,{...c.store.user(c.user),profileAlias:alias});return c.reply('Apelido atualizado. Ele aparece apenas no seu cartão quando você o solicita.');},{private:true});
 add('resetperfil','normal','Restaurar seu apelido sem apagar dados',c=>{if(c.arg!=='confirmar')return c.reply(`Para restaurar apenas o apelido, use ${p}resetperfil confirmar.`);const u={...c.store.user(c.user)};delete u.profileAlias;c.store.setUser(c.user,u);return c.reply('Apelido restaurado. Seus pontos e outros dados foram mantidos.');},{private:true});
 add('fotobot','owner','Prévia da foto oficial do bot',c=>card(c,`${heading('Foto oficial')}\n${p}aplicarperfil foto confirmar · Aplicar na conta vinculada`,config),own);
 add('aplicarperfil','owner','Aplicar foto ou recado à conta vinculada',async c=>{
  if(!c.owner||c.group||!c.message?.key?.fromMe)return c.reply('Use este comando no privado, enviando pela própria conta vinculada.');
  const [part,confirm]=c.args||[];
  if(!['foto','recado'].includes(part)||confirm!=='confirmar'||c.args.length!==2)return c.reply(`Esta ação altera seu perfil real do WhatsApp.\n${p}aplicarperfil foto confirmar\n${p}aplicarperfil recado confirmar`);
  const jid=norm(c.sock?.user?.id);if(!/@(?:s\.whatsapp\.net|lid)$/.test(jid))return c.reply('Não consegui confirmar a conta vinculada.');
  if(part==='foto'){if(typeof c.sock.updateProfilePicture!=='function')return c.reply('A conexão atual não oferece atualização de foto.');await c.sock.updateProfilePicture(jid,avatar());}
  else{if(typeof c.sock.updateProfileStatus!=='function')return c.reply('A conexão atual não oferece atualização de recado.');await c.sock.updateProfileStatus(`${config.name} | ${style.bio}`);}
  return c.reply(part==='foto'?'Foto de perfil atualizada.':'Recado do perfil atualizado.');
 },own);
}
