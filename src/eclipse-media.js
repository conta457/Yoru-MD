import { spawn } from 'node:child_process';
import { getBody, context } from './eclipse-core.js';
const MAX_INPUT=5*1024*1024;
export function ordinaryMedia(message,type){
 const body=getBody(message), quoted=context(message).quotedMessage;
 const field=type==='sticker'?'imageMessage':'stickerMessage';
 const value=body?.[field]||quoted?.[field];
 if(!value||value.viewOnce||value.isAnimated||Number(value.fileLength||0)>MAX_INPUT)return null;
 return value;
}
export async function collectMedia(stream,{limit=MAX_INPUT,timeout=15000}={}){
 let timer,stopped=false;const chunks=[];let size=0;
 const work=(async()=>{for await(const chunk of stream){if(stopped)throw Error('Download cancelado');size+=chunk.length;if(size>limit)throw Error('Mídia muito grande.');chunks.push(Buffer.from(chunk));}return Buffer.concat(chunks);})();
 try{return await Promise.race([work,new Promise((_,rej)=>{timer=setTimeout(()=>rej(Error('Tempo limite do download.')),timeout);})]);}finally{stopped=true;clearTimeout(timer);stream.destroy?.();}
}
function format(b){if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP')return 'webp_pipe';if(b.length>=8&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png_pipe';if(b.length>=3&&b[0]===255&&b[1]===216&&b[2]===255)return 'jpeg_pipe';return '';}
export function convertMedia(input,target){
 if(!Buffer.isBuffer(input)||input.length>MAX_INPUT||!['sticker','image'].includes(target))return Promise.reject(Error('Mídia inválida.'));
 const f=format(input);if(!f||(target==='image'&&f!=='webp_pipe'))return Promise.reject(Error('Formato não suportado. Use JPEG, PNG ou WebP.'));
 return new Promise((res,rej)=>{let child,timer,done=false,size=0;const chunks=[];const limit=target==='sticker'?100*1024:4*1024*1024;
 const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);if(err){try{child?.kill();}catch{}rej(err);}else res(value);};
 const args=['-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','pipe','-threads','1','-f',f,'-i','pipe:0','-frames:v','1','-an','-filter_threads','1',...(target==='sticker'?['-vf','scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,format=rgba','-c:v','libwebp','-quality','65','-f','webp']:['-vf','scale=512:512:force_original_aspect_ratio=decrease','-c:v','png','-f','image2pipe']),'-threads','1','pipe:1'];
 try{child=spawn('ffmpeg',args,{shell:false,windowsHide:true,stdio:['pipe','pipe','ignore']});}catch(e){finish(e);return;}
 timer=setTimeout(()=>finish(Error('Tempo limite da conversão.')),12000);child.on('error',e=>finish(e));child.stdout.on('data',chunk=>{size+=chunk.length;if(size>limit)finish(Error('Resultado excedeu limite.'));else chunks.push(chunk);});child.stdin.on('error',()=>{});child.on('close',code=>{if(code!==0||!size)return finish(Error('Conversão indisponível.'));finish(null,Buffer.concat(chunks));});child.stdin.end(input);
 });
}
export async function mediaCommand(c,target){
 const media=ordinaryMedia(c.message,target);if(!media)return c.reply('Responda a uma imagem comum (JPEG/PNG) ou figurinha estática compatível. Mídia de visualização única não é processada.');
 if(!c.downloadMedia)return c.reply('Download de mídia indisponível.');
 try{const stream=await c.downloadMedia(media,target==='sticker'?'image':'sticker');const result=await convertMedia(await collectMedia(stream),target);await c.sock.sendMessage(c.chat,target==='sticker'?{sticker:result}:{image:result},{quoted:c.message});}catch(e){return c.reply('Não consegui converter. Confira se FFmpeg está instalado e use mídia comum de até 5 MB.');}
}
