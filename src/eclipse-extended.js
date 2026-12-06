import { randomInt, randomUUID } from 'node:crypto';
import { choose, clampText, onOff } from './eclipse-core.js';
export function extendCommands({add,commands,config}){
 const p=config.prefix, admin={group:true,admin:true}, botAdmin={...admin,botAdmin:true}, priv={private:true};
 const r=(c,t)=>c.reply(t), use=(c,t)=>r(c,`Use ${p}${t}`), cap=(c,n=250)=>clampText(c.arg,n);
 const safeAdd=(...a)=>{if(!commands.has(a[0]))add(...a);};
 const text=(name,desc,fn)=>add(name,'tools',desc,c=>c.arg?r(c,fn(cap(c,1500))):use(c,`${name} texto`));
 text('maiuscula','Converter texto em maiúsculas',s=>s.toLocaleUpperCase('pt-BR'));
 text('minuscula','Converter texto em minúsculas',s=>s.toLocaleLowerCase('pt-BR'));
 text('contar','Contar palavras e caracteres',s=>`Palavras: ${s.split(/\s+/).length}\nCaracteres: ${[...s].length}`);
 text('inverter','Inverter texto',s=>[...s].reverse().join(''));
 text('palindromo','Verificar palíndromo',s=>{const a=s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');return a&&a===[...a].reverse().join('')?'É um palíndromo.':'Não é um palíndromo.';});
 add('porcentagem','tools','Calcular porcentagem: 15 200',c=>{const [a,b]=c.args.map(x=>Number(x.replace(',','.')));return [a,b].every(x=>Number.isFinite(x)&&Math.abs(x)<=1e12)?r(c,`${a}% de ${b} = ${Number((a*b/100).toPrecision(12))}`):use(c,'porcentagem 15 200');});
 add('media','tools','Média de números: 5 8 9',c=>{const a=c.args.map(x=>Number(x.replace(',','.')));return a.length&&a.length<=100&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e12)?r(c,`Média: ${Number((a.reduce((x,y)=>x+y,0)/a.length).toPrecision(12))}`):use(c,'media 5 8 9');});
 add('uuid','tools','Gerar identificador aleatório',c=>r(c,randomUUID()));
 add('data','tools','Data de hoje em Brasília',c=>r(c,new Intl.DateTimeFormat('pt-BR',{dateStyle:'full',timeZone:'America/Sao_Paulo'}).format(new Date())));
 add('buscarcmd','tools','Pesquisar comandos pelo nome',c=>{const q=cap(c,60).toLowerCase();if(!q)return use(c,'buscarcmd grupo');const a=[...commands.values()].filter(x=>x.name.includes(q)||x.description.toLowerCase().includes(q)).slice(0,20);return r(c,a.length?a.map(x=>`${p}${x.name} — ${x.description}`).join('\n'):'Nenhum comando encontrado.');});
 add('ajudacmd','tools','Detalhes de um comando',c=>{const x=commands.get((c.args[0]||'').replace(p,'').toLowerCase());return x?r(c,`${p}${x.name}\n${x.description}\nAcesso: ${x.owner?'Dono':x.admin?'ADM':x.private?'Privado':'Público'}${x.group?' • Grupo':''}${x.botAdmin?' • Bot ADM':''}`):use(c,'ajudacmd ping');});
 const update=(c,fn)=>{const u=c.store.user(c.user);const v=fn(u);if(v)c.store.setUser(c.user,v);return v;};
 add('listaadd','org','Adicionar item à lista pessoal',c=>{const t=cap(c);if(!t)return use(c,'listaadd Comprar caderno');const u=c.store.user(c.user),a=u.list||[];if(a.length>=40)return r(c,'Limite de 40 itens.');update(c,u=>({...u,list:[...a,t]}));return r(c,'Item salvo.');},priv);
 add('lista','org','Ver lista pessoal',c=>{const a=c.store.user(c.user).list||[];return r(c,a.length?a.map((x,i)=>`${i+1}. ${x}`).join('\n'):'Lista vazia.');},priv);
 add('listarem','org','Remover item pelo número',c=>{const a=[...(c.store.user(c.user).list||[])],i=Number(c.args[0])-1;if(!Number.isInteger(i)||i<0||i>=a.length)return use(c,'listarem 1');a.splice(i,1);update(c,u=>({...u,list:a}));return r(c,'Item removido.');},priv);
 add('listalimpar','org','Limpar lista com confirmação',c=>{if(c.arg!=='confirmar')return use(c,'listalimpar confirmar');update(c,u=>({...u,list:[]}));return r(c,'Lista limpa.');},priv);
 add('lembrete','org','Salvar lembrete pessoal (sem notificação)',c=>{const t=cap(c,500);if(!t)return use(c,'lembrete Estudar amanhã');update(c,u=>({...u,reminder:t}));return r(c,'Lembrete salvo. Consulte quando quiser.');},priv);
 add('meulembrete','org','Consultar lembrete pessoal',c=>r(c,c.store.user(c.user).reminder||'Sem lembrete.'),priv);
 add('apagarlembrete','org','Remover lembrete pessoal',c=>{update(c,u=>({...u,reminder:''}));return r(c,'Lembrete removido.');},priv);
 add('meusdados','org','Consultar resumo dos próprios dados',c=>{const u=c.store.user(c.user);return r(c,`Pontos: ${u.points}\nItens: ${(u.list||[]).length}\nTarefas: ${(u.tasks||[]).length}\nNota: ${u.note?'salva':'nenhuma'}\nLembrete: ${u.reminder?'salvo':'nenhum'}`);},priv);
 add('apagarmeusdados','org','Excluir seu perfil local com confirmação',c=>{if(c.arg!=='confirmar')return use(c,'apagarmeusdados confirmar');c.store.deleteUser(c.user);return r(c,'Seu perfil local foi excluído. Configurações dos grupos e credenciais não foram alteradas.');},priv);
 add('carteira','games','Ver pontos virtuais (sem valor real)',c=>r(c,`⭐ ${c.store.user(c.user).points} pontos virtuais.`));
 add('trabalhar','games','Ganhar pontos virtuais a cada hora',c=>{const now=Date.now(),u=c.store.user(c.user);if(now-(u.lastWork||0)<3600000)return r(c,'Você já trabalhou nesta hora.');const n=randomInt(5,16);update(c,u=>({...u,points:u.points+n,lastWork:now}));return r(c,`+${n} pontos! Total: ${u.points+n}.`);});
 add('rpg','games','Consultar evolução por pontos',c=>{const n=c.store.user(c.user).points;return r(c,`Nível ${1+Math.floor(n/100)}\nXP: ${n%100}/100\nPontos: ${n}`);});
 const toggles=[['antiimagem','antiimage','Proteção contra imagens'],['antivideo','antivideo','Proteção contra vídeos'],['antisticker','antisticker','Proteção contra figurinhas'],['anticontato','anticontact','Proteção contra cartões de contato']];
 for(const [n,k,d] of toggles)add(n,'security',`${d} on/off`,c=>{const v=onOff(c.args[0]);if(v===null)return r(c,`${n}: ${c.store.group(c.chat)[k]?'on':'off'}\n${p}${n} on/off`);c.store.setGroup(c.chat,k,v);return r(c,`${n}: ${v?'ativado':'desativado'}.`);},admin);
 add('protecoes','security','Resumo de todas as proteções',c=>{const g=c.store.group(c.chat);return r(c,[['Links','antilink'],['Flood','antiflood'],['Imagens','antiimage'],['Vídeos','antivideo'],['Figurinhas','antisticker'],['Contatos','anticontact'],['Só ADM','onlyadmin']].map(([n,k])=>`${n}: ${g[k]?'ON':'OFF'}`).join('\n'));},{group:true});
 add('permissoes','security','Consultar suas permissões',c=>r(c,`Dono: ${c.owner?'sim':'não'}\nADM: ${c.admin?'sim':'não'}\nBot ADM: ${c.botAdmin?'sim':'não'}`),{group:true});
 add('resetlink','adm','Revogar convite antigo (confirmar)',async c=>{if(c.arg!=='confirmar')return use(c,'resetlink confirmar');const code=await c.sock.groupRevokeInvite(c.chat);return r(c,code?'Convite anterior revogado. Consulte o novo com linkgp.':'O WhatsApp não confirmou a operação.');},botAdmin);
 add('editargrupo','adm','Restringir edição de dados: on/off',async c=>{const v=onOff(c.args[0]);if(v===null)return use(c,'editargrupo on/off');await c.sock.groupSettingUpdate(c.chat,v?'locked':'unlocked');return r(c,'Permissão de edição atualizada.');},botAdmin);
 add('contagemgp','adm','Contagem de membros e administradores',async c=>{const m=await c.metadata();return r(c,`Membros: ${m.participants.length}\nAdministradores: ${m.participants.filter(x=>x.admin==='admin'||x.admin==='superadmin'||x.isAdmin||x.isSuperAdmin).length}`);},admin);
 add('setaviso','adm','Salvar aviso fixo do grupo',c=>{const t=cap(c,800);if(!t)return use(c,'setaviso texto');c.store.setGroup(c.chat,'notice',t);return r(c,'Aviso salvo.');},admin);
 add('avisogp','normal','Ler aviso fixo do grupo',c=>r(c,c.store.group(c.chat).notice||'Sem aviso.'),{group:true});
 add('limparaviso','adm','Limpar aviso fixo',c=>{c.store.setGroup(c.chat,'notice','');return r(c,'Aviso removido.');},admin);
 safeAdd('enquete','adm','Enquete: pergunta | opção | opção',async c=>{const [name,...values]=c.arg.split('|').map(x=>clampText(x,100));if(!name||values.length<2||values.length>10||values.some(x=>!x)||new Set(values).size!==values.length)return use(c,'enquete Pergunta | Sim | Não');await c.sock.sendMessage(c.chat,{poll:{name,values,selectableCount:1}});},admin);
 add('diagnostico','owner','Diagnóstico local sem dados privados',c=>r(c,`Node: ${process.version}\nPlataforma: ${process.platform}\nRSS: ${Math.round(process.memoryUsage().rss/1048576)} MB\nComandos: ${commands.size}\nGrupos configurados: ${Object.keys(c.store.data.groups).length}\nVersão: ${config.version}`),{owner:true});
 add('backupdb','owner','Criar backup local do banco (sem sessão)',c=>{const f=c.store.backup();return r(c,`Backup local criado: ${f}\nNão compartilhe o arquivo.`);},{owner:true,private:true});
 if(config.special==='study'){
  add('potencia','extra','Potência: 2 8',c=>{const [a,b]=c.args.map(Number),n=a**b;return Number.isFinite(n)&&Math.abs(b)<=100?r(c,String(n)):use(c,'potencia 2 8');});
  add('raiz','extra','Raiz quadrada: 81',c=>{const n=Number(c.args[0]);return Number.isFinite(n)&&n>=0?r(c,String(Math.sqrt(n))):use(c,'raiz 81');});
  add('verbos','extra','Vocabulário de verbos em inglês',c=>r(c,choose(['To read — ler','To write — escrever','To learn — aprender','To speak — falar','To listen — ouvir','To walk — caminhar'])));
  add('pitagoras','extra','Hipotenusa: 3 4',c=>{const [a,b]=c.args.map(Number);return a>0&&b>0&&Number.isFinite(Math.hypot(a,b))?r(c,`Hipotenusa: ${Math.hypot(a,b)}`):use(c,'pitagoras 3 4');});
 } else if(config.special==='games'){
  add('nick','extra','Gerar nickname aleatório',c=>r(c,`${choose(['Lunar','Nova','Pixel','Astra','Sky','Echo'])}${choose(['Fox','Wolf','Star','Core','Wave'])}${randomInt(10,100)}`));
 } else if(config.special==='community'){
  add('faqadd','extra','Salvar pergunta | resposta',c=>{const [q,a,...rest]=c.arg.split('|').map(x=>clampText(x,250));if(!q||!a||rest.length)return use(c,'faqadd Horário? | 18h');const old=c.store.group(c.chat).faq||[];if(old.length>=20)return r(c,'Limite de 20 perguntas.');c.store.setGroup(c.chat,'faq',[...old,{q,a}]);return r(c,'FAQ salva.');},admin);
  add('faq','extra','Consultar perguntas frequentes',c=>{const a=c.store.group(c.chat).faq||[];return r(c,a.length?a.map((x,i)=>`${i+1}. ${x.q}\n${x.a}`).join('\n\n'):'Sem perguntas.');},{group:true});
  add('faqrem','extra','Remover pergunta pelo número',c=>{const a=[...(c.store.group(c.chat).faq||[])],i=Number(c.args[0])-1;if(!Number.isInteger(i)||i<0||i>=a.length)return use(c,'faqrem 1');a.splice(i,1);c.store.setGroup(c.chat,'faq',a);return r(c,'Pergunta removida.');},admin);
 } else {
  add('metapessoal','extra','Salvar meta pessoal',c=>{const t=cap(c,400);if(!t)return use(c,'metapessoal Ler um livro');update(c,u=>({...u,goal:t}));return r(c,'Meta salva.');},priv);
  add('minhameta','extra','Consultar meta pessoal',c=>r(c,c.store.user(c.user).goal||'Sem meta.'),priv);
  add('concluirmeta','extra','Concluir meta pessoal',c=>{update(c,u=>({...u,goal:''}));return r(c,'Meta concluída/removida.');},priv);
 }
}
