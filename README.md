# 🤖 sarnentoZap

> Bot de WhatsApp para o **grupo de família** 👨‍👩‍👧‍👦
> Guarda a **agenda de compromissos** (consultas, provas, eventos) e responde perguntas sobre o que foi enviado no grupo.

> ⚠️ Uso pessoal. Não é para clientes.

---

## ✨ O que ele faz

| Papel | Descrição | Status |
|---|---|---|
| 📅 **Agenda da família** | Identifica datas de consultas, provas e eventos nas mensagens e guarda cada um com status (`agendado`, `realizado`, `cancelado`). | 🟡 Em construção |
| 🗓️ **Google Calendar** | Registra os eventos identificados no calendário. | 🟡 Planejado |
| 🔎 **Consulta de arquivos** | Responde perguntas sobre PDFs, planilhas, imagens e áudios do grupo. | 🟡 Planejado (papel secundário) |
| 🧠 **Perguntas gerais** | Responde com a API da IA usando as últimas 50 mensagens. | 🔬 Em estudo |

---

## 🧱 Stack

- 🟢 **Node.js** (ESM, Node 20+)
- 💬 **Baileys** (`@whiskeysockets/baileys`), conexão multi-device com o WhatsApp
- 🍃 **MongoDB**, com validação `$jsonSchema`
- 🧠 **API da Claude** (Anthropic)
- ⚙️ **PM2**, para manter o bot no ar no VPS

---

## 📊 Situação atual

| Módulo | Estado |
|---|---|
| ✅ Configuração e validação do `.env` | Pronto |
| ✅ Logger estruturado (JSON) | Pronto |
| ✅ Conexão com WhatsApp (QR code, reconexão automática) | Pronto |
| ✅ Listagem de grupos (`npm run list-groups`) | Pronto |
| ✅ Conexão com MongoDB, coleções, validadores e índices | Pronto |
| ⬜ Ingestão de mensagens (`src/ingest/`) | Próximo passo |
| ⬜ Extração de arquivos (PDF, DOCX, planilhas, OCR, áudio) | Pendente |
| ⬜ Extração de eventos pela API da Claude | Pendente |
| ⬜ Integração com Google Calendar | Pendente, aguarda confirmação do responsável |
| ⬜ Consultas (menção pelo nome ou `!ask`) | Pendente |
| ⬜ Job diário de retenção | Pendente |
| ⬜ Deploy no VPS com PM2 | Pendente |

---

## 🛠️ Pré-requisitos

- 🟩 Node.js 20 ou superior
- 🍃 MongoDB acessível pela `MONGODB_URI` (com autenticação)
- 🔑 Chave da API da Anthropic (veja [console.anthropic.com](https://console.anthropic.com), em **API Keys**)
- 📱 Um **número secundário** de WhatsApp para o bot (a Baileys viola os termos do WhatsApp e pode levar ao banimento)

---

## 🚀 Instalação

```bash
# 1. Instalar dependências
npm install

# 2. Criar o .env a partir do modelo
cp .env.example .env     # no Windows: copy .env.example .env

# 3. Preencher o .env (veja a tabela abaixo)

# 4. Descobrir o id do grupo da família
npm run list-groups      # escaneie o QR code com o número do bot

# 5. Copiar o id do grupo para GROUP_IDS no .env

# 6. Subir o bot
npm run dev
```

---

## 🔐 Variáveis de ambiente

Ficam no `.env`, na raiz do projeto. **Nunca commitar esse arquivo.**

| Variável | Obrigatória | Padrão | Para que serve |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ | — | Chave da API da Claude |
| `MONGODB_URI` | ✅ | — | Conexão com o MongoDB |
| `MONGODB_DB` | ❌ | `familia_bot` | Nome do banco |
| `GROUP_IDS` | ✅ | — | Ids dos grupos monitorados, separados por vírgula |
| `BOT_NAME` | ❌ | `Cachorro` | Nome que ativa o bot quando mencionado no grupo |
| `TRIGGER_PREFIX` | ❌ | `!ask` | Prefixo alternativo para perguntas ao bot |
| `RETENTION_DAYS` | ❌ | `90` | Dias de retenção de mensagens e arquivos (não se aplica a eventos) |
| `MAX_FILE_MB` | ❌ | `16` | Tamanho máximo de arquivo aceito |
| `DATA_DIR` | ❌ | `./data` | Pasta de dados locais (sessão do WhatsApp, arquivos baixados) |
| `LOG_LEVEL` | ❌ | `info` | `debug`, `info`, `warn` ou `error` |

O bot valida tudo na inicialização e **falha cedo** listando o que está errado.

---

## 🧰 Comandos

| Comando | O que faz |
|---|---|
| `npm run dev` | Roda o bot com o `.env` |
| `npm start` | Roda o bot (é o que o PM2 usa em produção) |
| `npm test` | Roda os testes unitários |
| `npm run list-groups` | Lista os grupos do WhatsApp e seus ids |
| `npm run pm2:start` | Sobe o bot no PM2 (VPS) |
| `npm run pm2:restart` | Reinicia o bot no PM2 |
| `npm run pm2:logs` | Mostra os logs do PM2 |

---

## 🗂️ Estrutura

```
sarnentoZap/
├── src/
│   ├── index.js          🚪 ponto de entrada
│   ├── config/           ⚙️  leitura e validação do .env
│   ├── logger/           📝 logs estruturados (JSON)
│   ├── whatsapp/         💬 conexão com a Baileys
│   └── db/               🍃 MongoDB: conexão, schemas e índices
├── scripts/
│   └── list-groups.js    🔍 lista grupos e ids
├── test/                 🧪 testes unitários
├── data/                 🔒 sessão do WhatsApp e arquivos (fora do git)
├── ecosystem.config.js   🔁 configuração do PM2
├── .env.example          📋 modelo de variáveis
├── CLAUDE.md             🧭 regras do projeto para o Claude Code
└── README.md
```

Módulos ainda por vir: `src/ingest/`, `src/events/`, `src/extract/`, `src/qa/`.

---

## 🔒 Privacidade e segurança

Este bot guarda dados pessoais e de saúde. Antes de usar, leia com atenção:

- 📢 **Avise todos os membros do grupo.** Mensagens e arquivos são armazenados, e consultas médicas viram registros na agenda.
- 🩺 **Dados de saúde** passam pela API da Claude na extração. A integração com o Google Calendar, quando existir, também envia esses dados ao Google. Ela só será ativada com confirmação do responsável.
- 🗄️ **Eventos** são mantidos sem prazo de exclusão, por pedido do responsável. **Mensagens e arquivos** são apagados após `RETENTION_DAYS`.
- 🔐 **Criptografia:** o volume do banco e os backups devem ser criptografados.
- 🚪 **MongoDB** deve ficar só em `localhost` ou na rede privada, com autenticação. A porta 27017 não pode estar aberta na internet.
- 🔑 **`.env` e `data/`** nunca vão para o git. No VPS, aplique `chmod 600 .env`.
- ⚠️ **Número secundário:** a Baileys não é oficial e pode levar ao banimento do número.

---

## 🧭 Limitações conhecidas

- ⏳ O bot só recebe mensagens a partir do momento em que entra no grupo. O histórico anterior não é garantido.
- 📦 Arquivos grandes podem ser recusados pelo WhatsApp ou pela extração. Recusas são registradas.
- 📅 Datas ambíguas (sem ano, pessoa não identificada) ficam marcadas para revisão até alguém confirmar no grupo.

---

## 📚 Documentação interna

- [`CLAUDE.md`](CLAUDE.md): arquitetura, schema do banco, convenções e regras de privacidade.

---

<p align="center">
  Feito com ☕, 🧠 e um pouco de 💚 pela família
</p>
