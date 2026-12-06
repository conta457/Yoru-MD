import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {verify} from 'node:crypto';
const key="-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEA1A2X3iGuCF241VwJ+FWpwVLYyhg9htP3JZG6jaV3VAc=\n-----END PUBLIC KEY-----\n";
const token='eyJuYW1lIjoiWW9ydS1NRCIsImlkIjoieW9ydS1tZCJ9', signature='rJnhlGnrGCupRlY9cCkTyIOKJv14B8wBE2REInCfxxYdZVojiTTByVNp3bvulxZLWz5KyKRzI0obFVarMh2CAQ==';
export function loadConfig(root){
 const bytes=Buffer.from(token,'base64');
 if(!verify(null,bytes,key,Buffer.from(signature,'base64')))throw Error('Identidade do bot inválida.');
 const brand=JSON.parse(bytes.toString('utf8'));
 const config=JSON.parse(readFileSync(resolve(root,'config.json'),'utf8'));
 return {...config,...brand,version:'19.0.0'};
}
