import { randomInt } from 'node:crypto';
import { clampText, onOff } from './eclipse-core.js';
export const extraFilters = Object.freeze({antiaudio:'antiaudio',antidocumento:'antidocument'});
export function addUtilities({add,commands,config}){
 const p=config.prefix, priv={private:true}, adm={group:true,admin:true}, owner={owner:true,private:true};
 const r=(c,t)=>c.reply(t), use=(c,s)=>r(c,`Use ${p}${s}`);
 const text=(n,d,fn)=>add(n,'tools',d,c=>c.arg?r(c,fn(clampText(c.arg,1500))):use(c,n+' texto'));
 text('semacentos','Remover acentos',s=>s.normalize('NFD').replace(/\p{M}/gu,''));
 text('titulo','Iniciais maiúsculas',s=>s.toLocaleLowerCase('pt-BR').replace(/(^|\s)\p{L}/gu,x=>x.toLocaleUpperCase('pt-BR')));
 add('temperatura','tools','Celsius para Fahrenheit: 25',c=>{const n=Number(c.args[0]);return Number.isFinite(n)?r(c,`${n} °C = ${Number((n*1.8+32).toFixed(2))} °F`):use(c,'temperatura 25');});
 add('mediana','tools','Mediana de uma lista',c=>{const a=c.args.map(Number).sort((a,b)=>a-b);if(!a.length||a.length>100||a.some(n=>!Number.isFinite(n)||Math.abs(n)>1e12))return use(c,'mediana 3 5 7');const i=Math.floor(a.length/2);return r(c,`Mediana: ${a.length%2?a[i]:(a[i-1]+a[i])/2}`);});
 add('area','tools','Área de retângulo: largura altura',c=>{const [a,b]=c.args.map(Number);return a>0&&b>0&&Number.isFinite(a*b)?r(c,`Área: ${a*b}`):use(c,'area 4 5');});
 add('menucompleto','home','Índice de todos os comandos',c=>r(c,[...new Set([...commands.values()].map(x=>x.category))].map(cat=>`${cat.toUpperCase()}\n${[...commands.values()].filter(x=>x.category===cat).map(x=>p+x.name).join(' • ')}`).join('\n\n')));
 add('tarefanova','org','Adicionar tarefa privada',c=>{const t=clampText(c.arg,200),u=c.store.user(c.user),a=u.tasks||[];if(!t)return use(c,'tarefanova Estudar');if(a.length>=30)return r(c,'Limite de 30 tarefas.');c.store.setUser(c.user,{...u,tasks:[...a,t]});return r(c,'Tarefa salva.');},priv);
 add('minhastarefas','org','Consultar tarefas no privado',c=>r(c,(c.store.user(c.user).tasks||[]).map((x,i)=>`${i+1}. ${x}`).join('\n')||'Sem tarefas.'),priv);
 add('tarefafeita','org','Concluir tarefa pelo número',c=>{const u=c.store.user(c.user),a=[...(u.tasks||[])],i=Number(c.args[0])-1;if(!Number.isInteger(i)||i<0||i>=a.length)return use(c,'tarefafeita 1');a.splice(i,1);c.store.setUser(c.user,{...u,tasks:a});return r(c,'Tarefa concluída.');},priv);
 add('notasalvar','org','Salvar nota privada',c=>{const t=clampText(c.arg,800);if(!t)return use(c,'notasalvar texto');c.store.setUser(c.user,{...c.store.user(c.user),note:t});return r(c,'Nota salva.');},priv);
 add('notaler','org','Ler nota privada',c=>r(c,c.store.user(c.user).note||'Sem nota.'),priv);
 add('notaapagar','org','Apagar nota privada',c=>{if(c.arg!=='confirmar')return use(c,'notaapagar confirmar');c.store.setUser(c.user,{...c.store.user(c.user),note:''});return r(c,'Nota apagada.');},priv);
 add('colecao','games','Ver coleção de itens virtuais',c=>{const a=c.store.user(c.user).collection||[];return r(c,a.length?a.join(' • '):'Coleção vazia. Use '+p+'explorar.');});
 add('explorar','games','Descobrir item virtual a cada hora',c=>{const u=c.store.user(c.user),now=Date.now();if(now-(u.lastExplore||0)<3600000)return r(c,'Explore novamente daqui a uma hora.');const items=['Cristal azul','Folha dourada','Estrela de papel','Pedra lunar','Flor de gelo','Concha'];const item=items[randomInt(items.length)];const a=[...new Set([...(u.collection||[]),item])];c.store.setUser(c.user,{...u,collection:a,lastExplore:now});return r(c,`Você encontrou: ${item}! Coleção: ${a.length}/${items.length}.`);});
 add('nivel','games','Consultar nível e progresso',c=>{const u=c.store.user(c.user),xp=Math.max(0,Number(u.points)||0);return r(c,`Nível ${1+Math.floor(xp/100)}\nXP: ${xp%100}/100\n${'■'.repeat(Math.floor(xp%100/10))}${'□'.repeat(10-Math.floor(xp%100/10))}`);});
 for(const [name,key] of Object.entries(extraFilters))add(name,'security',`Filtrar ${name==='antiaudio'?'áudio':'documentos'} on/off`,c=>{const v=onOff(c.args[0]);if(v===null)return use(c,name+' on/off');c.store.setGroup(c.chat,key,v);return r(c,`${name}: ${v?'ON':'OFF'}`);},adm);
 add('configgp','adm','Resumo das configurações',c=>{const g=c.store.group(c.chat);return r(c,Object.entries(g).filter(([,v])=>typeof v==='boolean').map(([k,v])=>`${k}: ${v?'ON':'OFF'}`).join('\n'));},adm);
 add('pausarprotecoes','security','Desativar filtros com confirmação',c=>{if(c.arg!=='confirmar')return use(c,'pausarprotecoes confirmar');const keys=['antilink','antiflood','antiRepeat','antiimage','antivideo','antisticker','anticontact','antiaudio','antidocument'];c.store.patchGroup(c.chat,Object.fromEntries(keys.map(k=>[k,false])));return r(c,'Filtros desativados. Outras configurações foram preservadas.');},adm);
 add('saude','owner','Indicadores locais de funcionamento',c=>{const m=c.metrics||{};return r(c,`Fila: ${m.pending??'—'}\nMensagens processadas: ${m.processed??'—'}\nComandos executados: ${m.executed??'—'}\nErros: ${m.errors??'—'}\nDescartes por fila cheia: ${m.dropped??'—'}\nReconexões: ${m.reconnects??'—'}\nMemória: ${Math.round(process.memoryUsage().rss/1048576)} MB`);},owner);
 for(const n of ['tarefa','tarefas','concluir','nota','minhanota'])if(commands.has(n))commands.get(n).private=true;
 for(const n of ['protecoes','seguranca']){const x=commands.get(n),old=x.run;x.run=async c=>{const g=c.store.group(c.chat);return old({...c,reply:t=>r(c,`${t}\nÁudios: ${g.antiaudio?'ON':'OFF'}\nDocumentos: ${g.antidocument?'ON':'OFF'}\nAntispam: ${g.antiRepeat?'ON':'OFF'}`)});};}
}
