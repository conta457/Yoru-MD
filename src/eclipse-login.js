export function createLogin({number='',registered=()=>false,alive=()=>true,request,render,showCode,notice=()=>{},onError=()=>{},now=Date.now}){
 let pending=false,issued=false,tries=0,lastAttempt=-Infinity,lastQr='';
 return {async update(u){
  if(!alive()||registered()||u.connection==='close'||u.connection==='open'||!u.qr)return;
  if(!number){if(u.qr!==lastQr){lastQr=u.qr;render(u.qr);}return;}
  if(pending||issued||tries>=2||now()-lastAttempt<15000)return;
  pending=true;tries++;lastAttempt=now();
  try{const code=await request(number);if(!alive()||registered())return;
   const normalized=String(code??'').replace(/[-\s]/g,'');if(!/^[A-Z0-9]{8}$/i.test(normalized))throw Error('Resposta de pareamento inválida');
   issued=true;showCode(normalized.slice(0,4)+'-'+normalized.slice(4));
  }catch(e){if(alive()&&!registered()){onError(e);notice(tries<2?'Aguardando próximo desafio para tentar novamente.':'Limite de tentativas nesta conexão. Se necessário, reinicie ou escolha QR Code.');}}
  finally{pending=false;}
 }};
}
export function disconnectStatus(error){const raw=error?.output?.statusCode??error?.statusCode??error?.data?.statusCode;const n=Number(raw);return Number.isInteger(n)&&n>=100&&n<=599?n:undefined;}
export function classifyDisconnect(status,reasons){
 if(status===reasons.restartRequired&&status!==undefined)return 'restart';
 if([reasons.loggedOut,reasons.connectionReplaced,reasons.badSession,reasons.forbidden,reasons.multideviceMismatch,401,403,411,440,500].filter(Number.isInteger).includes(status))return 'stop';
 return 'retry';
}
