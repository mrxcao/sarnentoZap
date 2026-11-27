# CLAUDE.md

## Visão geral

Bot de WhatsApp para o grupo de família. Tem dois papéis:

1. **Agenda da família:** identifica datas de consultas médicas, eventos, provas e outros compromissos nas mensagens e guarda cada um como um registro com status (agendado, realizado, cancelado). O histórico é mantido e nunca apagado automaticamente.
2. **Consulta de arquivos e mensagens:** responde perguntas sobre o conteúdo do grupo quando alguém pede. Este papel é secundário e vem depois do primeiro.
3. **Caso não seja pergunta de eventos** usar API do IA (Claude ou Gemini) para responder com base nas 50 ultimas mensagens enviadas armazenado em memória (estudar viabilidade).

Stack: Node.js, Baileys (`@whiskeysockets/baileys`), MongoDB, API da Claude, rodando direto no VPS.

## Arquitetura

1. **Conexão** (`src/whatsapp/`): Baileys em modo multi-device. Login por QR code uma vez; credenciais persistidas em volume. Reconexão automática.
2. **Ingestão** (`src/ingest/`): escuta `messages.upsert` e grava a mensagem (grupo, remetente, timestamp, tipo, texto). Mídia é baixada com `downloadMediaMessage`, salva em disco com hash SHA-256 e referenciada no MongoDB.
3. **Extração de eventos** (`src/events/`): para cada mensagem de texto, envia só o texto à API da Claude com instrução para devolver JSON:
   - Sem evento: nada é gravado.
   - Evento novo: cria documento em `eventos` com `status: "agendado"` e registra o mesmo evento no Google Calendar.
   - Atualização ("fui ao dermato hoje", "a prova foi cancelada"): altera `status` e `atualizadoEm` do evento correspondente.
   - Ambiguidade (data sem ano, pessoa não identificada): gravar com campo `revisar: true` e perguntar no grupo, sem inventar dados.
4. **Extração de arquivos** (`src/extract/`): converte arquivos em texto quando o papel 2 for ativado:
   - PDF: `pdf-parse`. `pdftotext` fica registrado como alternativa para testes comparativos futuros.
   - DOCX: `mammoth`
   - XLSX/CSV: SheetJS
   - Imagem: OCR com Tesseract, rodando localmente no VPS.
   - Áudio: transcrição com Whisper local (whisper.cpp), rodando no VPS. Não envia áudio a terceiros.
5. **Armazenamento** (`src/db/`): MongoDB com as coleções:
   - `eventos`: registros da agenda (ver schema abaixo).
   - `mensagens`: texto original das mensagens, com retenção configurável. Usado para auditoria e para o papel 2.
   - `arquivos`: metadados e texto extraído de cada arquivo, com referência ao caminho em disco.
6. **Consulta** (`src/qa/`): ativada quando alguém:
   - responde a uma mensagem do bot;
   - menciona o bot pelo nome (`BOT_NAME`, ex.: "Cachorro, quando é a consulta?"), no texto ou com @menção; ou
   - usa o prefixo `!ask`.
   O nome é reconhecido sem diferenciar maiúsculas e minúsculas, e só como palavra inteira. Assim, "Cachorro" ativa o bot, mas "cachorrinho" não.
   - Perguntas sobre datas e compromissos: consulta direta em `eventos`, sem enviar histórico à API. A resposta sai do banco.
   - Perguntas sobre conteúdo de arquivos: busca nos textos extraídos (índice de texto do MongoDB) e envio só dos trechos relevantes à API da Claude. A resposta cita remetente, data e arquivo de origem.
7. **Deploy**: o bot roda direto no VPS com Node.js, sem Docker, gerenciado pelo PM2 para reiniciar em caso de queda. O MongoDB em outro servidor. A conexão é feita pela `MONGODB_URI` no `.env`.

## Schema de `eventos`

```js
{
  _id: ObjectId,
  tipo: "consulta" | "prova" | "evento" | "outro",
  titulo: String,              // ex.: "Consulta dermatologia"
  dataEvento: Date,            // com fuso, em UTC
  pessoa: String | null,       // quem tem o compromisso
  profissional: String | null, // médico, professor etc. (só consulta)
  local: String | null,
  status: "agendado" | "realizado" | "cancelado",
  mensagemOrigemId: String,    // id da mensagem no WhatsApp
  textoOrigem: String | null,  // opcional, para auditoria
  revisar: Boolean,            // true quando a extração teve dúvida
  criadoEm: Date,
  atualizadoEm: Date
}
```

Índices na inicialização: `{ pessoa: 1, dataEvento: 1 }`, `{ tipo: 1, status: 1 }`, `{ mensagemOrigemId: 1 }` (único).

## Estrutura esperada

```
src/
  whatsapp/   conexão e eventos da Baileys
  ingest/     gravação de mensagens e mídia
  events/     extração de eventos via API e atualização de status
  extract/    conversão de arquivos em texto
  db/         conexão com MongoDB, schemas de validação e índices
  qa/         consultas à agenda e recuperação de contexto para a API
  config/     leitura de variáveis de ambiente
data/         credenciais, arquivos e dados locais (fora do git)
```

## Convenções

- Código em nodeJS Javascript.
- Validar variáveis de ambiente na inicialização e falhar cedo se faltar alguma.
- MongoDB sem schema rígido: validar com `$jsonSchema` na criação das coleções e com validação de tipos na camada de `src/db/`.
- Saída da extração sempre validada antes de gravar. JSON inválido vira log de erro e a mensagem é marcada para revisão; nunca grava lixo.
- Erros de extração não derrubam o processo: registrar, marcar como falho e seguir.
- Logs estruturados (JSON). Nunca logar texto de mensagens, datas de consultas ou conteúdo de arquivos em nível `info`.
- Testes unitários para a extração (com respostas simuladas da API) e para as consultas da agenda. Testes de integração com a Baileys ficam fora do CI.

## Segurança e privacidade

- Segredos (chave da API, credenciais da Baileys, URI do MongoDB) só no `.env`, com permissão restrita ao usuário que roda o bot (`chmod 600`). Nunca commitar `.env` nem a pasta `data/`.
- MongoDB escutando só em `localhost` (ou na interface privada), com autenticação habilitada. A porta 27017 nunca fica aberta para a internet; confirmar no firewall do VPS.
- Dados de saúde: a coleção `eventos` terá histórico de consultas médicas. Criptografar o volume em repouso (criptografia de disco do VPS ou MongoDB Enterprise com encryption at rest) e criptografar os backups.
- Usar número secundário para o bot. A Baileys viola os termos do WhatsApp e pode levar ao banimento.
- Todos os membros do grupo devem ser avisados de que mensagens e arquivos são armazenados e de que consultas médicas viram registros na agenda.
- A retenção de `eventos` é indefinida, por pedido do responsável. A retenção de `mensagens` e `arquivos` é configurável (`RETENTION_DAYS`) e apagada por job diário.
- Mensagens com texto de saúde também passam pela API da Claude na extração. Registrar essa decisão e avaliar um modelo local se o incômodo aumentar.
- Antes de qualquer mudança que aumente a coleta de dados (novos tipos de mídia, novos grupos), confirmar com o responsável.
- Google Calendar: eventos identificados também são enviados ao Google Calendar, incluindo consultas médicas. Isso leva dados de saúde a um serviço de terceiros (Google), além da API da Claude. Registrar essa decisão e confirmar com o responsável antes de ativar a integração.

## Variáveis de ambiente

Carregadas com `dotenv`: importar `dotenv/config` no ponto de entrada, antes de qualquer outro módulo. O arquivo `.env` fica na raiz e não vai para o git.

```
ANTHROPIC_API_KEY=
MONGODB_URI=             # ex.: mongodb://usuario:senha@localhost:27017/?authSource=admin
MONGODB_DB=familia_bot
GROUP_IDS=               # ids dos grupos monitorados, separados por vírgula
TRIGGER_PREFIX=!ask
BOT_NAME=Cachorro        # nome que ativa o bot quando mencionado
RETENTION_DAYS=90        # aplica a mensagens e arquivos, não a eventos
MAX_FILE_MB=16           # arquivos acima disso são recusados e registrados
DATA_DIR=./data
LOG_LEVEL=info
```

## Comandos

Preencher quando o projeto tiver scripts definidos:

- Desenvolvimento: `npm run dev` (lê o `.env` da raiz)
- Testes: `npm test`
- Listar grupos e ids para o `GROUP_IDS`: `npm run list-groups` (pede o QR code na primeira vez)
- Build: não há. Node puro, sem etapa de compilação.
- Subir no VPS (PM2): `npm run pm2:start`. Reiniciar: `npm run pm2:restart`. Logs: `npm run pm2:logs`.

## Limitações conhecidas

- O bot só recebe mensagens a partir do momento em que entra no grupo. O histórico da primeira sincronização é parcial e não garantido.
- Arquivos muito grandes podem exceder os limites do WhatsApp ou da extração. Definir `MAX_FILE_MB` e registrar os casos recusados.
- Extração de datas depende da qualidade da mensagem. Datas ambíguas ficam com `revisar: true` até alguém confirmar no grupo.