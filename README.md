# Yoru-MD V19.0.0 — Eclipse

Node.js 22+ (LTS atual recomendado), npm e Git. No Termux: `pkg install nodejs-lts git unzip`. Extraia em `$HOME`, entre na pasta e execute `npm start`. O primeiro início instala dependências e pede nome/número do dono, nome/número do criador e prefixo. Use sua própria conta. Não compartilhe QR, códigos ou sessões.

`npm start -- --setup` recadastra os responsáveis e prefixo; `npm start -- --qr` ou `npm start -- --pair SEUNUMERO` escolhe a conexão quando não houver sessão registrada. `npm run doctor` verifica arquivos; `npm run check` valida sintaxe; `npm run build -- --force` recompila motores opcionais. Python, Java JDK 17+, C++ e FFmpeg são opcionais, instalados pelo sistema operacional.

## MySQL opcional

Por padrão usa JSON local. Para habilitar MySQL, crie um banco e usuário com acesso somente a ele, copie `.env.example` para `.env` e configure `BOT_MYSQL_URL` (senha codificada para URL quando necessário). Para servidor remoto, use `BOT_MYSQL_CA` com a CA confiável. O bot cria `bot_state_v9`, com uma linha por identidade de bot; não execute múltiplas instalações do mesmo bot na mesma linha. O JSON continua sendo a gravação imediata; MySQL recebe snapshots com verificação de revisão em até alguns segundos. Falha de rede durante uso preserva dados locais e tenta sincronizar novamente; falha na inicialização interrompe o início quando MySQL está configurado. Sem JSON local, restaura o snapshot MySQL. Se houver divergência na primeira sincronização, faça backup de ambos e só então defina temporariamente `BOT_MYSQL_RESOLVE=local` se desejar enviar o JSON local; remova a opção depois. Nunca copie credenciais, `.env`, snapshots ou sessões para terceiros. O MySQL não armazena chaves da sessão do WhatsApp. O comando `banco` com seu prefixo mostra o estado do banco (somente dono, privado).

## Migração

Pare a versão anterior, faça backup privado e copie `sessions/` e `data/` somente do mesmo bot. Preserve prefixo e `menuImages` personalizados em `config.json` antes do cadastro. Não copie o arquivo de identidade da marca de outro bot. O nome vem de manifesto assinado Ed25519, não de `config.json`; quem controla todo o código ainda pode modificá-lo. Não é DRM. Se travas antigas impedirem o início, confirme que nenhum processo roda antes de remover apenas `sessions/.startup` e `.running`.

Baileys é não oficial (MIT): https://github.com/WhiskeySockets/Baileys. MySQL2: https://github.com/sidorares/node-mysql2. Pino: https://github.com/pinojs/pino. QRCode Terminal: https://github.com/gtanner/qrcode-terminal. Preserve licenças das dependências. Conexão real e MySQL real requerem validação no dispositivo.

## Músicas e proteção

Instale FFmpeg (`pkg install ffmpeg` no Termux). Coloque arquivos de áudio de sua autoria ou autorizados em `musicas/`. Use `play nome`, `musicas` e `playaudio` com o prefixo cadastrado. O play não pesquisa na internet. Responda a áudio/vídeo comum para converter em MP3; até 20 MB, saída limitada a 10 minutos.

`antilink on/off` e `antilinkhard on/off` bloqueiam links; `antilinkgp on/off` bloqueia convites de WhatsApp; `antilinkeasy on/off` apenas avisa. Os modos são exclusivos e respeitam dono e administradores. Para apagar mensagens o bot precisa ser administrador. `antilinkstatus` consulta o modo. Os menus têm páginas numeradas.

## Eventos do grupo

Use seu prefixo com `avisoadm on/off`, `avisosolicitacao on/off`, `eventosgp`, `bemvindo on/off`, `saida on/off`, `setbemvindo texto`, `setsaida texto`, `aprovacao on/off` e `solicitacoes`. Avisos de cargos e de solicitações ficam ativos por padrão; boas-vindas e saídas continuam respeitando a configuração anterior (desativadas por padrão). Pedidos não são aceitos automaticamente. Para aprovar ou recusar, use o próprio WhatsApp ou os comandos individuais com confirmação. Os avisos não divulgam números de solicitantes. O bot precisa ser administrador para controlar a aprovação e consultar pedidos.

## Painel administrativo
`menuadm` abre cinco seções e a lista completa; `paineladm` mostra a situação e os filtros do grupo; `menuprincipal` abre os comandos de uso geral. Use o prefixo cadastrado. Advertências são locais e não removem membros automaticamente. `pedidosgp` gera códigos temporários de uso individual; confirme a identidade no WhatsApp antes de aprovar ou recusar.

Use `ajudacmd nome` para consultar exemplos e permissões; `buscarcmd palavra` encontra comandos sem exigir acentos. Os menus usam o banner local e páginas de até seis comandos, com alternativa em texto.

## Menus adicionais

`,menubrincadeiras`, `,menuentretenimento`, `,checkgrupo`, `,antispam on`, `,limitespam 4`. Use o prefixo escolhido. Cada instalação é independente; mantenha suas próprias pastas de sessão, dados e músicas. Antispam usa hashes temporários em memória, sem guardar mensagens.

## Recursos de grupo

Use `protecaopadrao confirmar` ou `protecaoconvites confirmar` com seu prefixo. A agenda e os recados são consultáveis; não enviam notificações agendadas. Use `agendagpadd AAAA-MM-DD compromisso`, `agendagpver`, `recadotemporario 24 texto` e `recadododia`. A caixa `sugestaogp` é pública no envio e não é anônima. Modelos pessoais são acessíveis no privado.

### Administração

Use `menuadm`, `paineladm`, `permissoesadm`, `vercargo` e `botadm` com o prefixo cadastrado. O bot confirma os cargos pelos metadados do grupo. Comandos de alteração exigem que a conta do bot seja administradora. A identidade do dono do bot é distinta do cargo no grupo. A remoção de administradores exige rebaixamento prévio.

O terminal usa cores quando disponível; defina `NO_COLOR=1` para desativá-las.

## Perfis

Use `menuperfil`, `perfil` e `perfilbot` com seu prefixo. `apelidoperfil texto` e `resetperfil confirmar` funcionam apenas no privado e não alteram o nome do WhatsApp. O avatar local é independente do banner. Pela própria conta vinculada, no privado, use `aplicarperfil foto confirmar` ou `aplicarperfil recado confirmar` para alterar a foto ou o recado real do WhatsApp. Nenhuma alteração é automática. `fotobot` mostra a prévia aos responsáveis. Os cartões não buscam fotos de outros membros.

## Navegação

Os menus são listas de texto na legenda do banner local, sem botões ou listas interativas. Digite o comando com seu prefixo para navegar.
