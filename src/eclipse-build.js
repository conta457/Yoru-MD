import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nativePaths, sourceHash, initializeNative } from './eclipse-native.js';
const {root,build,executable}=nativePaths();
const temporaryExecutable=resolve(build,process.platform==='win32'?'math.tmp.exe':'math.tmp');
export async function buildNative({force=false,strict=false}={}){
 mkdirSync(build,{recursive:true,mode:0o700});
 const compiled={};
 for(const [name,out,tools] of [
  ['java',resolve(build,'TextEngine.class'),[['javac',['--release','17','-encoding','UTF-8','-d',build,resolve(root,'native/java/TextEngine.java')]]]],
  ['cpp',executable,['g++','clang++'].map(c=>[c,['-std=c++17','-O2','-Wall','-Wextra',resolve(root,'native/cpp/math.cpp'),'-o',temporaryExecutable]])]
 ]){
  const stamp=resolve(build,name+'.sha256'),hash=sourceHash(name);
  if(!force&&existsSync(out)&&existsSync(stamp)&&readFileSync(stamp,'utf8').trim()===hash){compiled[name]=true;continue;}
  rmSync(stamp,{force:true});
  compiled[name]=false;
  for(const [file,args] of tools){const r=spawnSync(file,args,{cwd:root,stdio:'ignore',shell:false,windowsHide:true,timeout:60000});if(r.status===0&&existsSync(name==='cpp'?temporaryExecutable:out)){if(name==='cpp'){rmSync(out,{force:true});renameSync(temporaryExecutable,out);}writeFileSync(stamp,hash,{mode:0o600});compiled[name]=true;break;}}
 }
 const status=await initializeNative();
 for(const [name,ok] of Object.entries(status))console.log(`[${ok?'OK':'JS'}] ${name}: ${ok?'ativo':'alternativa JavaScript'}`);
 if(strict&&Object.values(status).some(x=>!x))throw Error('Build híbrida incompleta. Instale Python 3, JDK 17+ e G++/Clang.');
 return status;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))buildNative({force:process.argv.includes('--force'),strict:process.argv.includes('--strict')}).catch(e=>{console.error(e.message);process.exitCode=1;});
