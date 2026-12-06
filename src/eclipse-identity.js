import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { phoneJid } from './eclipse-core.js';
export function cleanNumber(value){
 const raw=String(value??'').trim();
 if(!/^\+?[\d ()-]+$/.test(raw))return '';
 const n=raw.replace(/\D/g,'');return phoneJid(n)&&n[0]!=='0'?n:'';
}
export function cleanName(value){return String(value??'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,60);}
export function cleanPrefix(value){const p=String(value??'').trim();return /^[!.,#@$%&*+?~:;=^_\-]{1,5}$/.test(p)?p:'';}
export function validateIdentity(i){
 if(!i||i.schema!==1)throw Error('Cadastro inválido. Execute npm start -- --setup para corrigir.');
 for(const role of ['owner','creator'])if(!i[role]||!cleanName(i[role].name)||cleanNumber(i[role].number)!==i[role].number)throw Error('Cadastro de dono/criador inválido. Execute npm start -- --setup.');
 if(i.prefix!==undefined&&!cleanPrefix(i.prefix))throw Error('Prefixo inválido. Execute npm start -- --setup.');
 return i;
}
export function identityPath(root){return join(root,'data','identity.json');}
export function readIdentity(root){const path=identityPath(root);if(!existsSync(path))return null;return validateIdentity(JSON.parse(readFileSync(path,'utf8')));}
export function saveIdentity(root,i){validateIdentity(i);const path=identityPath(root);mkdirSync(dirname(path),{recursive:true,mode:0o700});writeFileSync(path+'.tmp',JSON.stringify(i,null,2)+'\n',{mode:0o600});renameSync(path+'.tmp',path);return i;}
export function mergeIdentity(config,i){validateIdentity(i);return {...config,prefix:i.prefix||config.prefix,identity:i,ownerNumbers:[...new Set([...(config.ownerNumbers||[]),i.owner.number,i.creator.number])]};}
export const maskNumber=n=>n?`***${n.slice(-4)}`:'Não cadastrado';
export async function collectIdentity(ask,{previous=null,legacy=[],defaultPrefix=',',say=console.log}={}){
 async function field(label,normalize,fallback=''){
  for(;;){const raw=(await ask(`${label}${fallback?` [${label.includes('úmero')?maskNumber(fallback):fallback}]`:''}: `)).trim();const value=normalize(raw||fallback);if(value)return value;say(label.includes('úmero')?'Informe um número válido com DDI e DDD.':label.includes('Prefixo')?'Escolha de 1 a 5 símbolos de prefixo.':'Informe um nome válido.');}
 }
 const owner={name:await field('Nome do dono',cleanName,previous?.owner.name),number:await field('Número do dono',cleanNumber,previous?.owner.number||legacy[0])};
 const creator={name:await field('Nome do criador',cleanName,previous?.creator.name||owner.name),number:await field('Número do criador',cleanNumber,previous?.creator.number||owner.number)};
 const prefix=await field('Prefixo (ex.: ! ou ,)',cleanPrefix,previous?.prefix||defaultPrefix);
 say(`Prefixo: ${prefix}`);
 say(`Dono: ${owner.name} (${maskNumber(owner.number)}) | Criador: ${creator.name} (${maskNumber(creator.number)})`);
 say('Ambos terão permissões de proprietário. A conta vinculada e os números antigos do config.json também mantêm acesso.');
 if(!/^(s|sim)$/i.test((await ask('Confirmar cadastro? (s/N): ')).trim()))return null;
 return validateIdentity({schema:1,owner,creator,prefix});
}
