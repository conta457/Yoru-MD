import {mkdir,readdir,open} from 'node:fs/promises';
import {constants} from 'node:fs';
import {resolve,extname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {getBody,context} from './eclipse-core.js';
import {collectMedia} from './eclipse-media.js';
const library=fileURLToPath(new URL('../musicas/',import.meta.url));
const inputLimit=20*1024*1024, outputLimit=12*1024*1024;
const extensions=new Set(['.mp3','.wav','.ogg','.opus','.m4a','.aac','.flac','.mp4','.webm']);
const normalize=s=>String(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const display=s=>String(s).replace(/[\p{Cc}\p{Cf}*_`~]/gu,' ').slice(0,100);
let libraryCache;
export async function listTracks(dir=library){if(dir===library&&libraryCache&&Date.now()-libraryCache.at<5000)return libraryCache.list.slice();await mkdir(dir,{recursive:true});const list=(await readdir(dir,{withFileTypes:true})).filter(x=>x.isFile()&&extensions.has(extname(x.name).toLowerCase())).map(x=>x.name).sort((a,b)=>a.localeCompare(b,'pt-BR')).slice(0,1000);if(dir===library)libraryCache={at:Date.now(),list};return list.slice();}
export function findTracks(list,query){const q=normalize(query);if(!q)return [];const exact=list.filter(x=>normalize(basename(x,extname(x)))===q||normalize(x)===q);return exact.length?exact:list.filter(x=>normalize(basename(x,extname(x))).includes(q));}
async function readTrack(name){const fd=await open(resolve(library,name),constants.O_RDONLY|(constants.O_NOFOLLOW||0));try{const stat=await fd.stat();if(!stat.isFile()||stat.size>inputLimit||!stat.size)throw Error('Tamanho inválido');const data=Buffer.alloc(stat.size);let pos=0;while(pos<data.length){const {bytesRead}=await fd.read(data,pos,data.length-pos,pos);if(!bytesRead)throw Error('Arquivo incompleto');pos+=bytesRead;}return data;}finally{await fd.close();}}
export function ordinaryAudio(message){for(const b of [getBody(message),context(message).quotedMessage]){if(!b||b.viewOnceMessage||b.viewOnceMessageV2||b.viewOnceMessageV2Extension)continue;for(const [field,type] of [['audioMessage','audio'],['videoMessage','video']]){const media=b[field];if(media&&!media.viewOnce&&Number(media.fileLength||0)<=inputLimit&&Number(media.seconds||0)<=600)return {media,type};}}return null;}
export function convertAudio(input){if(!Buffer.isBuffer(input)||!input.length||input.length>inputLimit)return Promise.reject(Error('Entrada inválida'));return new Promise((resolve,reject)=>{let child,timer,done=false,size=0;const chunks=[];const finish=(err,val)=>{if(done)return;done=true;clearTimeout(timer);if(err){child?.kill('SIGKILL');reject(err);}else resolve(val);};try{child=spawn('ffmpeg',['-hide_banner','-loglevel','error','-nostdin','-protocol_whitelist','pipe','-format_whitelist','mp3,wav,ogg,flac,mov,matroska,webm,aac','-threads','1','-i','pipe:0','-map','0:a:0','-vn','-sn','-dn','-map_metadata','-1','-t','600','-ac','2','-ar','44100','-c:a','libmp3lame','-b:a','128k','-threads','1','-f','mp3','pipe:1'],{shell:false,windowsHide:true,stdio:['pipe','pipe','ignore']});}catch(e){finish(e);return;}timer=setTimeout(()=>finish(Error('Tempo limite')),45000);child.on('error',e=>finish(e));child.stdout.on('data',b=>{size+=b.length;if(size>outputLimit)finish(Error('Áudio grande'));else chunks.push(b);});child.stdin.on('error',()=>{});child.on('close',code=>code===0&&size?finish(null,Buffer.concat(chunks)):finish(Error('Conversão indisponível')));child.stdin.end(input);});}
export function addAudio({add,config}){
 const p=config.prefix, active=new Set();
 add('musicas','media','Listar músicas locais',async c=>{const list=await listTracks();const raw=c.args[0]||'1', n=Number(raw), max=Math.max(1,Math.ceil(list.length/12));if(!/^\d+$/.test(raw)||n<1||n>max)return c.reply(`Use ${p}musicas 1 até ${max}.`);return c.reply(list.length?`🎵 Biblioteca local · ${n}/${max}\n\n${list.slice((n-1)*12,n*12).map(x=>`• ${display(basename(x,extname(x)))}`).join('\n')}\n\n${p}play nome da música`:'Biblioteca vazia. Coloque suas músicas autorizadas na pasta musicas do bot.');});
 async function play(c,quotedOnly=false){
  if(active.size>=2||active.has(c.user))return c.reply('Já há uma conversão em andamento. Tente novamente quando terminar.');
  let file,media;if(c.arg&&!quotedOnly){const matches=findTracks(await listTracks(),c.arg);if(!matches.length)return c.reply(`Música não encontrada na biblioteca local. Use ${p}musicas.`);if(matches.length>1)return c.reply(`Encontrei mais de uma música:\n${matches.slice(0,8).map(x=>`• ${display(x)}`).join('\n')}\nEnvie o nome completo do arquivo.`);file=matches[0];}else{media=ordinaryAudio(c.message);if(!media)return c.reply(`Use ${p}play nome da música ou responda a um áudio/vídeo comum com ${p}play. Limite: 20 MB e 10 minutos.`);}
  if(active.size>=2||active.has(c.user))return c.reply('Conversor ocupado.');active.add(c.user);
  try{await c.reply('🎵 Preparando áudio local...');}catch{active.delete(c.user);return;}
  void (async()=>{try{const data=file?await readTrack(file):await collectMedia(await c.downloadMedia(media.media,media.type),{limit:inputLimit,timeout:25000});const audio=await convertAudio(data);await c.sock.sendMessage(c.chat,{audio,mimetype:'audio/mpeg',ptt:false},{quoted:c.message});}catch{try{await c.reply('Não consegui preparar o áudio. Confira o FFmpeg, o formato e o limite de tamanho.');}catch{}}finally{active.delete(c.user);}})();
 }
 add('play','media','Enviar música local ou converter mídia',c=>play(c));
 add('playaudio','media','Extrair áudio de vídeo ou áudio respondido',c=>play(c,true));
 add('playajuda','media','Como usar o player local',c=>c.reply(`🎵 Player local\n${p}musicas — biblioteca\n${p}play nome — música local\n${p}playaudio — responda a um áudio ou vídeo comum\nFFmpeg necessário. Sem busca na internet, sem API externa.`));
}
