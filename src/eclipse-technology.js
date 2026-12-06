import {stats,hash,math,nativeStatus} from './eclipse-native.js';
export function addTechnology({add,config}){
 const p=config.prefix;
 const tech=(name,description,fn)=>add(name,'tech',description,async c=>{try{return await c.reply(await fn(c));}catch(e){return c.reply(e.message);}});
 add('menutech','home','Abrir menu tecnologia',c=>c.reply(`${config.emoji} MENU TECNOLOGIA\n${p}motores — Módulos ativos\n${p}estatistica — Estatísticas de inteiros\n${p}sha256 — Resumo de texto\n${p}bytes — Tamanho UTF-8\n${p}mdc — Máximo divisor comum\n${p}mmc — Mínimo múltiplo comum\n${p}menu — Voltar`));
 tech('motores','Estado dos motores',()=>`Node.js ${process.version}\n`+Object.entries(nativeStatus()).map(([n,v])=>`${n}: ${v?'ativo':'alternativa JS'}`).join('\n'));
 tech('estatistica','Estatísticas: 1 2 3',async c=>{const {engine,value:[n,sum,min,max,med]}=await stats(c.args.map(Number));return `Quantidade: ${n}\nSoma: ${sum}\nMédia: ${sum/n}\nMediana: ${med/2}\nMínimo: ${min}\nMáximo: ${max}\nMotor: ${engine}`;});
 tech('sha256','Resumo SHA-256 de texto (não envie senhas)',async c=>{const {engine,value}=await hash(c.arg);return `${value[0]}\nMotor: ${engine}`;});
 tech('bytes','Tamanho de texto UTF-8',async c=>{const {engine,value}=await hash(c.arg);return `${value[1]} bytes\nMotor: ${engine}`;});
 for(const [name,i] of [['mdc',0],['mmc',1]])tech(name,`${name.toUpperCase()}: 12 18`,async c=>{if(c.args.length!==2)throw Error(`Use ${p}${name} 12 18`);const {engine,value}=await math(...c.args.map(Number));return `${name.toUpperCase()}: ${value[i]}\nMotor: ${engine}`;});
}
