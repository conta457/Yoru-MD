const colorEnabled=Boolean(process.stdout.isTTY)&&!Object.hasOwn(process.env,'NO_COLOR')&&process.env.TERM!=='dumb';
const accent="34";
export const safeText=(value,max=100)=>String(value??'').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,max);
const paint=(value,code=accent)=>colorEnabled?`\x1b[${code}m${value}\x1b[0m`:value;
const stamp=()=>new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour12:false});
const row=(s)=>`│ ${safeText(s,110)}`;
export const terminal={
 header(config){console.log('\n'+paint("┌────────────────────────────────────")+'\n'+paint("☾  "+config.name.toUpperCase()+'  /  '+"ECLIPSE",'1;'+accent)+'\n'+row('Versão '+config.version+'  •  Node '+process.version)+'\n'+paint("└────────────────────────────────────")+'\n');},
 section(title){console.log('\n'+paint('☾ '+safeText(title).toUpperCase(),'1;'+accent)+'\n'+paint('──────────────────────────────────────'));},
 info(message){console.log(`${paint(stamp(),'90')} ${paint('›')} ${safeText(message,180)}`);},
 ok(message){console.log(`${paint(stamp(),'90')} ${paint('✓','32')} ${safeText(message,180)}`);},
 warn(message){console.warn(`${paint(stamp(),'90')} ${paint('!','33')} ${safeText(message,180)}`);},
 error(message){console.error(`${paint(stamp(),'90')} ${paint('×','31')} ${safeText(message,180)}`);},
 question(label){return paint(' › ')+safeText(label,160)+' ';},
 connected(config,identity,count,status){this.section('WhatsApp conectado');for(const line of ['Bot: '+config.name,'Comandos: '+count,'Prefixo: '+config.prefix,'Dono: '+identity.owner.name,'Criador: '+identity.creator.name,'Banco: '+status,'Sessão: ativa'])console.log(row(line));console.log(paint('──────────────────────────────────────')+'\n');}
};
