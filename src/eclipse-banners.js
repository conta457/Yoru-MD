import {readFileSync} from 'node:fs';
const asset = new URL('../assets/banner.jpg', import.meta.url);
let cached;
export function banner() { return cached ??= readFileSync(asset); }
const theme = {"core": "eclipse", "style": "🌙", "lead": "Organize sua rotina e encontre o que precisa.", "divider": "───── · ─────", "bullet": "–", "greet": "Olá", "titles": ["Rotina", "Biblioteca", "Convívio", "Grupo"], "sections": [["org", "project", "normal", "extra"], ["study", "tools", "math", "tech"], ["media", "creative", "play", "games", "economy"], ["community", "adm", "security", "owner"]], "admOrder": ["avisos", "gestao", "entrada", "membros", "comunidade"], "welcome": "Seja bem-vindo. Fique à vontade!", "bye": "Até logo, boa jornada!", "promote": "Administrador promovido", "demote": "Administrador rebaixado", "request": "Uma nova solicitação de entrada chegou."};
const clean = (s, n=80) => String(s ?? '').replace(/[\p{Cc}\p{Cf}*_`~]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n);
const norm = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const yes = v => v ? 'Sim' : 'Não';
const state = v => v ? 'Ativo' : 'Desligado';
const categories = {
 fun:['menubrincadeiras','Brincadeiras'],
 normal:['menunormal','Principal'], adm:['menuadm','Administração'], security:['menuseg','Segurança'], owner:['menudono','Dono'], extra:['menuextra','Especiais'], tools:['menuferramentas','Ferramentas'], org:['menuorg','Organização'], games:['menurpg','RPG'], tech:['menutech','Tecnologia'], play:['menujogos','Jogos'], economy:['menueconomia','Economia'], study:['menuestudos','Estudos'], media:['menumidia','Mídia'], community:['menucomunidade','Comunidade'], creative:['menucriativo','Criatividade'], math:['menumat','Matemática'], project:['menuprojetos','Projetos']
};
const adminSections = {
 gestao:['menuadmgestao','Gestão do grupo','grupo aberto fechado nomegp descgp editargrupo temporarias adicaomembros configgp contagemgp linkgp resetlink checkgrupo permissoesadm diagnosticoadm revisarseguranca manualmoderacao'],
 membros:['menuadmmembros','Membros e moderação','ban promover rebaixar del advertir advertencias retiraraviso resumoadvertencias vercargo'],
 entrada:['menuadmentrada','Entrada e boas-vindas','aprovacao solicitacoes pedidosgp aprovarpedido recusarpedido configentrada bemvindo saida setbemvindo setsaida testebemvindo testesaida resetbemvindo resetsaida'],
 avisos:['menuadmavisos','Avisos e regras','avisoadm avisosolicitacao avisosgp eventosgp comunicado aviso enquete setaviso limparaviso setregras topico limpartopico setfaqgp limparfaqgp setagenda setboaspraticas plantao agendagpadd agendagprem recadotemporario recadorem'],
 comunidade:['menuadmcomunidade','Organização do grupo','']
};
const priority = 'ajuda ping status info perfil menuperfil perfilbot play musicas figurinha regras infogp guiagp meucargo estadogp totalmembros totaladms hora calc daily dado moeda sorteio'.split(' ');
const examples = {grupo:'grupo abrir',aberto:'aberto',fechado:'fechado',ban:'ban @membro',promover:'promover @membro',rebaixar:'rebaixar @membro',del:'del (responda à mensagem)',advertir:'advertir @membro motivo',retiraraviso:'retiraraviso CODIGO confirmar',bemvindo:'bemvindo on',saida:'saida on',setbemvindo:'setbemvindo Seja bem-vindo!',setsaida:'setsaida Até mais!',setregras:'setregras Respeite os membros.',antilink:'antilink on',antilinkgp:'antilinkgp on',antilinkhard:'antilinkhard on',antilinkeasy:'antilinkeasy on',antiflood:'antiflood on',aprovacao:'aprovacao on',avisoadm:'avisoadm on',avisosolicitacao:'avisosolicitacao on',pedidosgp:'pedidosgp',aprovarpedido:'pedidosgp (gera o código para aprovar)',recusarpedido:'pedidosgp (gera o código para recusar)',enquete:'enquete Qual dia? | Hoje | Amanhã',play:'play nome da música',calc:'calc 2+2',nomegp:'nomegp Novo nome',descgp:'descgp Nova descrição',temporarias:'temporarias 24h',adicaomembros:'adicaomembros adm',comunicado:'comunicado Reunião às 18h',buscarcmd:'buscarcmd música',menucompleto:'menucompleto 2'};
export async function sendMenu(c,text,config) {
 if(config.menuImages===false||!c.sock?.sendMessage||!c.chat) return c.reply(text);
 const lines=String(text).split('\n'), pages=[];let part='';
 for(const line of lines){
  const chunks=[];let piece='';for(const char of line){if(piece.length+char.length>800){chunks.push(piece);piece='';}piece+=char;}chunks.push(piece);
  for(const chunk of chunks){const next=part?`${part}\n${chunk}`:chunk;if(next.length>900){pages.push(part);part=chunk;}else part=next;}
 }
 if(part||!pages.length)pages.push(part);
 for(const page of pages){
  try { await c.sock.sendMessage(c.chat,{image:banner(),caption:page},{quoted:c.message}); }
  catch { await c.reply(page); }
 }
}
export function installMenus({commands,config}) {
 const p=config.prefix, mark=theme.bullet;
 const title=label=>`${theme.style} *${config.name.toUpperCase()}*\n${label}\n${theme.divider}`;
 const show=(c,t)=>sendMenu(c,t,config);
 const visible=(x,c)=>!x.hidden&&(!x.owner||c.owner)&&(!x.admin||c.admin||c.owner)&&(!x.private||!c.group)&&(!x.group||c.group);
 const put=(name,description,run,options={})=>commands.set(name,{name,category:'home',description,run,...options});
 for(const [name,label] of Object.values(adminSections)) put(name,label,async()=>{}, {group:true,admin:true});
 put('menuprincipal','Comandos principais',async()=>{});
 put('menuadmgeral','Todos os comandos de administração',async()=>{},{group:true,admin:true});
 Object.assign(commands.get('menuadm'),{group:true,admin:true});
 Object.assign(commands.get('menudono'),{owner:true});
 put('menubrincadeiras','Brincadeiras',async()=>{});
 put('menuentretenimento','Entretenimento',async()=>{});
 put('menubrincadeira','Brincadeiras',async()=>{});
 const ordered=[...commands.values()].filter(x=>!x.hidden&&x.category!=='home').sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 const byCat=new Map(Object.keys(categories).map(k=>[k,ordered.filter(x=>x.category===k)]));
 const items=(cat,c)=>(byCat.get(cat)||[]).filter(x=>visible(x,c));
 const admItems=c=>ordered.filter(x=>visible(x,c)&&(x.category==='adm'||(x.group&&x.admin&&x.category!=='security')));
 const classified=new Set(Object.values(adminSections).flatMap(x=>x[2].split(' ').filter(Boolean)));
 classified.add('paineladm');
 const line=x=>`${mark} ${p}${x.name}${x.botAdmin?' · Bot ADM':''}\n   ${clean(x.description,46)}`;
 const empty='Não há comandos disponíveis nesta seção.';
 function page(c,list,label,name,raw=c.args?.[0]||'1',nav=name) {
  const size=6,total=Math.max(1,Math.ceil(list.length/size)),n=Number(raw);
  if(!/^\d{1,4}$/.test(String(raw))||!Number.isInteger(n)||n<1||n>total) return show(c,`${title(label)}\nEscolha uma página de 1 a ${total}.\nEx.: ${p}${nav} 1`);
  const body=list.slice((n-1)*size,n*size).map(line).join('\n')||empty;
  const navigation=[n>1?`${p}${nav} ${n-1} · Anterior`:'',n<total?`${p}${nav} ${n+1} · Próxima`:''].filter(Boolean).join('\n');
  return show(c,`${title(label)}\nPágina ${n}/${total} · ${list.length} comandos\n\n${body}\n\n${theme.divider}\n${navigation?navigation+'\n':''}${p}${name.startsWith('menuadm')&&name!=='menuadm'?'menuadm':'menu'} · Voltar\n${p}ajudacmd nome · Detalhes`);
 }
 const section=(name,label)=>`${mark} ${p}${name} · ${label}`;
 const userName=c=>clean(c.message?.pushName||'visitante',28)||'visitante';
 put('menucategorias','Catálogo de categorias',async()=>{});
 const homeTitle="Portal do Eclipse", directoryTitle="Índice da noite";
 const accessLabel=c=>c.owner?'Dono':c.admin?'Administrador':c.group?'Membro':'Privado';
 commands.get('menu').run=c=>{
  const shortcuts=[["menuperfil", "Meu perfil"], ["menuorg", "Organização"], ["menuprincipal", "Comandos principais"], ["menumidia", "Mídia e play"], ["menubrincadeiras", "Brincadeiras"], ["menuentretenimento", "Entretenimento"], ["menucategorias", "Todas as categorias"]];
  if(c.group&&(c.admin||c.owner))shortcuts.unshift(['menuadm','Administração'],['menuseg','Segurança']);
  if(c.owner)shortcuts.push(['menudono','Painel do dono']);
  return show(c,`${title(homeTitle)}\n${theme.greet}, ${userName(c)}!\n${theme.lead}\nAcesso: ${accessLabel(c)} · V${config.version}\n\n${shortcuts.filter(([name])=>commands.has(name)&&visible(commands.get(name),c)).map(x=>section(...x)).join('\n')}\n\n${theme.divider}\n${p}buscarcmd assunto · Buscar\n${p}ajuda · Como usar`);
 };
 commands.get('menucategorias').run=c=>{
  const groups=theme.sections.map((cats,i)=>[theme.titles[i].toUpperCase(),...cats.filter(k=>items(k,c).length).map(k=>section(...categories[k]))]).filter(a=>a.length>1).map(a=>a.join('\n'));
  const raw=c.args?.[0];if(raw&&(!/^\d+$/.test(raw)||Number(raw)<1||Number(raw)>groups.length))return show(c,`${title(directoryTitle)}\nEscolha uma seção de 1 a ${groups.length}.\n${p}menucategorias · Índice`);
  const body=raw?groups[Number(raw)-1]:groups.map((g,i)=>`${i+1}. ${g.split('\n')[0]} · ${p}menucategorias ${i+1}`).join('\n');
  return show(c,`${title(directoryTitle)}\n\n${body}\n\n${theme.divider}\n${raw?`${p}menucategorias · Índice\n`:''}${p}menucompleto · Todos os comandos\n${p}menu · Início`);
 };
 for(const [cat,[name,label]] of Object.entries(categories)) commands.get(name).run=c=>page(c,items(cat,c),label,name);
 commands.get('menubrincadeira').run=c=>page(c,items('fun',c),'Brincadeiras','menubrincadeira');
 commands.get('menuentretenimento').run=c=>page(c,ordered.filter(x=>visible(x,c)&&['fun','play','games','media','economy'].includes(x.category)),'Entretenimento','menuentretenimento');
 const rank=x=>priority.includes(x.name)?priority.indexOf(x.name):priority.length;
 const mainItems=c=>items('normal',c).sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'pt-BR'));
 commands.get('menuprincipal').run=c=>page(c,mainItems(c),'Comandos principais','menuprincipal');
 commands.get('menunormal').run=c=>page(c,mainItems(c),'Comandos principais','menunormal');
 const gate=c=>c.group&&(c.admin||c.owner);
 const denied=c=>c.reply('Abra este menu em um grupo onde você seja administrador.');
 for(const [key,[name,label,names]] of Object.entries(adminSections)) commands.get(name).run=c=>gate(c)?page(c,admItems(c).filter(x=>key==='comunidade'?!classified.has(x.name):names.split(' ').includes(x.name)),label,name):denied(c);
 commands.get('menuadmgeral').run=c=>gate(c)?page(c,admItems(c),'Administração completa','menuadmgeral'):denied(c);
 commands.get('menuadm').run=c=>{
  if(!gate(c))return denied(c);
  if(c.args?.length)return page(c,admItems(c),'Administração completa','menuadm');
  return show(c,`${title('Administração')}\n${c.owner?'Acesso de proprietário':'Acesso de administrador'}\nBot administrador: ${yes(c.botAdmin)}\n\n${section('paineladm','Situação do grupo')}\n${section('permissoesadm','Permissões atuais')}\n${theme.admOrder.map(k=>section(...adminSections[k])).join('\n')}\n${section('menuseg','Filtros e proteção')}\n${section('menuadmgeral','Lista administrativa')}\n\n${theme.divider}\n${p}menu · Voltar`);
 };
 commands.get('paineladm').run=async c=>{
  if(!gate(c))return denied(c);
  const m=await c.metadata(),g=c.store.group(c.chat),members=Array.isArray(m.participants)?m.participants:[],adms=members.filter(x=>x.admin==='admin'||x.admin==='superadmin'||x.isAdmin||x.isSuperAdmin).length;
  const filters=[['Flood','antiflood'],['Spam','antiRepeat'],['Imagens','antiimage'],['Vídeos','antivideo'],['Áudios','antiaudio'],['Figurinhas','antisticker'],['Contatos','anticontact'],['Documentos','antidocument']].filter(([,k])=>g[k]).map(([n])=>n);
  const mode=g.antilink?({all:'Todos os links',invite:'Convites',warn:'Somente aviso'}[g.antilinkMode]||'Todos os links'):'Desligado';
  const warnings=Array.isArray(g.moderationWarnings)?g.moderationWarnings.length:0;
  return show(c,`${title('Painel do grupo')}\n${clean(m.subject,65)||'Grupo'}\n${members.length} membros · ${adms} administradores\nBot ADM: ${yes(c.botAdmin)}\nSeu acesso: ${c.admin?'Administrador':c.owner?'Dono do bot':'Membro'}\n\nGRUPO\nMensagens: ${m.announce?'Só ADMs':'Todos'}\nEdição: ${m.restrict?'Só ADMs':'Todos'}\nEntrada com aprovação: ${state(m.joinApprovalMode)}\n\nPROTEÇÃO\nAnti-link: ${mode}\nFiltros: ${filters.join(', ')||'Nenhum ativo'}\nComandos só ADM: ${state(g.onlyadmin)}\nAdvertências: ${warnings}\n\nAVISOS\nBoas-vindas: ${state(g.welcome)}\nSaída: ${state(g.goodbye)}\nCargos: ${state(g.adminAlerts!==false)}\nPedidos: ${state(g.requestAlerts!==false)}\n\n${theme.divider}\n${p}menuadm · Administração\n${p}menuseg · Segurança\n${p}pedidosgp · Pedidos`);
 };
 commands.get('menucompleto').run=c=>page(c,ordered.filter(x=>visible(x,c)),'Todos os comandos','menucompleto');
 commands.get('buscarcmd').run=c=>{
  const [term,rawPage,...rest]=String(c.arg||'').split('|');const query=clean(term,60),q=norm(query);
  if(!q||rest.length)return show(c,`${title('Busca de comandos')}\nEx.: ${p}buscarcmd música\n${p}menu · Início`);
  const matches=[...commands.values()].filter(x=>visible(x,c)&&(norm(x.name).includes(q)||norm(x.description).includes(q))).sort((a,b)=>(norm(a.name)===q?-1:0)-(norm(b.name)===q?-1:0)||a.name.localeCompare(b.name,'pt-BR'));
  const total=Math.max(1,Math.ceil(matches.length/6)),raw=rawPage?.trim()||'1',n=Number(raw);
  if(!/^\d{1,4}$/.test(raw)||n<1||n>total)return show(c,`${title('Busca de comandos')}\nEscolha uma página de 1 a ${total}.\n${p}buscarcmd ${query} | 1`);
  const body=matches.slice((n-1)*6,n*6).map(line).join('\n')||'Não encontrei esse comando. Tente outra palavra.';
  const nav=[n>1?`${p}buscarcmd ${query} | ${n-1} · Anterior`:'',n<total?`${p}buscarcmd ${query} | ${n+1} · Próxima`:''].filter(Boolean).join('\n');
  return show(c,`${title('Busca de comandos')}\n${matches.length} resultado(s) · ${n}/${total}\n${query}\n\n${body}\n\n${nav?nav+'\n':''}${p}ajudacmd nome · Detalhes\n${p}menu · Voltar`);
 };
 commands.get('ajudacmd').run=c=>{
  let n=String(c.args?.[0]||'').toLowerCase();if(n.startsWith(p))n=n.slice(p.length);
  const x=commands.get(n);if(!x||!visible(x,c))return c.reply(`Comando não disponível. Use ${p}buscarcmd para encontrar uma opção.`);
  const access=[x.owner?'Dono':x.admin?'Administrador':'Todos',x.group?'Grupo':x.private?'Privado':'',x.botAdmin?'Bot precisa ser ADM':''].filter(Boolean).join(' · ');
  return show(c,`${title('Como usar')}\n${p}${x.name}\n${clean(x.description,120)}\n\nAcesso: ${access}\n${examples[n]?`Exemplo: ${p}${examples[n]}\n`:''}\n${p}menu · Voltar`);
 };
 commands.get('ajuda').run=c=>show(c,`${title('Precisa de ajuda?')}\nUse ${p}menu para ver as categorias.\nProcure por um assunto com ${p}buscarcmd.\nEx.: ${p}buscarcmd música\n\nPara saber como usar um comando:\n${p}ajudacmd play\n\n${p}menuprincipal · Comandos do dia a dia${c.group&&(c.admin||c.owner)?`\n${p}menuadm · Administração`:''}`);
 commands.get('info').run=c=>show(c,`${title('Sobre o bot')}\n${theme.lead}\nVersão: ${config.version}\nPrefixo: ${p}\nDono: ${clean(config.identity?.owner?.name||'Não cadastrado',40)}\nCriador: ${clean(config.identity?.creator?.name||'Não cadastrado',40)}\n\n${p}menu · Voltar`);
}
