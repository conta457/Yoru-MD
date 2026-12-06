import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = resolve(root, '.build');
const executable = resolve(build, process.platform === 'win32' ? 'math.exe' : 'math');
let active = 0;
const available = {python:false, java:false, cpp:false};
export function nativePaths(){return {root,build,executable};}
export function sourceHash(name){const path={python:'native/python/stats.py',java:'native/java/TextEngine.java',cpp:'native/cpp/math.cpp'}[name];return createHash('sha256').update(readFileSync(resolve(root,path))).digest('hex');}
export function nativeStatus(){return {...available};}
export function subprocess(file,args,input='',{timeout=3000,maxOutput=1024,cwd=root}={}){
  return new Promise((res,rej)=>{
    let child, done=false, timer, out=[], bytes=0;
    const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);if(error){try{child?.kill();}catch{}rej(error);}else res(value);};
    try{child=spawn(file,args,{cwd,shell:false,windowsHide:true,stdio:['pipe','pipe','ignore']});}catch(e){finish(e);return;}
    timer=setTimeout(()=>finish(Error('Tempo limite do módulo')),timeout);
    child.on('error',e=>finish(e));
    child.stdout.on('data',chunk=>{bytes+=chunk.length;if(bytes>maxOutput){finish(Error('Saída excedeu limite'));return;}out.push(chunk);});
    child.stdin.on('error',e=>finish(e));
    child.on('close',code=>code===0?finish(null,Buffer.concat(out).toString('utf8').trim()):finish(Error('Módulo indisponível')));
    child.stdin.end(input);
  });
}
export function fallbackStats(a){const s=[...a].sort((x,y)=>x-y),n=s.length;return [n,s.reduce((x,y)=>x+y,0),s[0],s[n-1],s[Math.floor((n-1)/2)]+s[Math.floor(n/2)]];}
export function fallbackHash(s){return [createHash('sha256').update(s,'utf8').digest('hex'),Buffer.byteLength(s,'utf8')];}
export function fallbackMath(a,b){let x=Math.abs(a),y=Math.abs(b);while(y){[x,y]=[y,x%y];}return [x,x?Math.abs(a/x*b):0];}
let python='python3';
function built(name,path){try{return existsSync(path)&&readFileSync(resolve(build,name+'.sha256'),'utf8').trim()===sourceHash(name);}catch{return false;}}
function spec(name,input){if(name==='python')return [python,[resolve(root,'native/python/stats.py')],input];if(name==='java')return ['java',['-Xmx32m','-cp',build,'TextEngine'],input];return [executable,[],input];}
async function invoke(name,input){if(active>=6)throw Error('Módulos ocupados');active++;try{return await subprocess(...spec(name,input));}finally{active--;}}
function parse(name,raw){const parts=raw.split(' ');if(name==='java'){if(parts.length!==2||! /^[0-9a-f]{64}$/.test(parts[0])||! /^\d+$/.test(parts[1]))throw Error('Saída inválida');return [parts[0],Number(parts[1])];}if(parts.length!==(name==='python'?5:2)||parts.some(x=>! /^-?\d+$/.test(x)||!Number.isSafeInteger(Number(x))))throw Error('Saída inválida');return parts.map(Number);}
export async function initializeNative(){
 for(const p of (process.platform==='win32'?['python','python3']:['python3','python'])){python=p;try{if(JSON.stringify(parse('python',await invoke('python','[1,2,3]')))===JSON.stringify([3,6,1,3,4])){available.python=true;break;}}catch{}}
 for(const [name,path,input,expected] of [['java',resolve(build,'TextEngine.class'),'abc',fallbackHash('abc')],['cpp',executable,'12 18',fallbackMath(12,18)]]){if(!built(name,path))continue;try{available[name]=JSON.stringify(parse(name,await invoke(name,input)))===JSON.stringify(expected);}catch{available[name]=false;}}
 return nativeStatus();
}
async function run(name,input,fallback){if(available[name]&&active<6){try{return {engine:name,value:parse(name,await invoke(name,input))};}catch{available[name]=false;}}return {engine:'node',value:fallback()};}
export async function stats(a){if(!Array.isArray(a)||!a.length||a.length>200||a.some(x=>!Number.isInteger(x)||Math.abs(x)>1e9))throw Error('Use de 1 a 200 inteiros entre -1 bilhão e 1 bilhão.');return run('python',JSON.stringify(a),()=>fallbackStats(a));}
export async function hash(s){if(typeof s!=='string'||!s.length||Buffer.byteLength(s)>8192)throw Error('Envie texto de até 8192 bytes.');return run('java',s,()=>fallbackHash(s));}
export async function math(a,b){if(![a,b].every(x=>Number.isInteger(x)&&Math.abs(x)<=1e6))throw Error('Use dois inteiros entre -1000000 e 1000000.');return run('cpp',`${a} ${b}`,()=>fallbackMath(a,b));}
