export function createDispatcher({maxPending=250,onError=()=>{}}={}){
 let pending=0, tail=Promise.resolve();
 return {push(fn){if(pending>=maxPending)return false;pending++;tail=tail.then(fn).catch(async e=>{try{await onError(e);}catch{}}).finally(()=>{pending--;});return true;},get pending(){return pending;},drain(){return tail;}};
}
export function createSeen({max=5000,ttl=600000}={}){
 const map=new Map();return {hit(key,now=Date.now()){const old=map.get(key);if(old!==undefined&&now-old<ttl)return true;map.delete(key);map.set(key,now);while(map.size>max)map.delete(map.keys().next().value);return false;}};
}
export function retryDelay(attempt,random=Math.random){return Math.min(60000,Math.round(1500*2**Math.min(attempt,6)*(0.8+random()*0.4)));}
