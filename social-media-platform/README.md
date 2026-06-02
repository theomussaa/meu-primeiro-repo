# 📱 Social Media Management Platform

Plataforma de gestão de redes sociais com IA integrada, construída com Node.js, Supabase, Claude AI e Instagram Graph API.

## ✨ Funcionalidades

- **Dashboard** com métricas em tempo real
- **Inbox inteligente** de comentários pendentes com análise de sentimento
- **Sugestões de resposta** geradas pelo Claude AI (com thinking adaptativo)
- **Análise automática** de comentários: sentimento, categoria, prioridade
- **Gestão de posts** e visualização de comentários
- **Configurações de marca** por conta (tom, idioma, instruções personalizadas)
- **OAuth seguro** com Instagram Business API
- **Rate limiting** para proteger a API

## 🏗️ Arquitetura

```
social-media-platform/
├── backend/          # Node.js + Express
│   └── src/
│       ├── config/   # Supabase, env
│       ├── routes/   # instagram, ai, dashboard
│       ├── services/ # claude.js, instagram.js
│       └── middleware/auth.js
├── frontend/         # React + Vite
│   └── src/
│       ├── pages/    # Dashboard, Inbox, Posts, Accounts, Settings
│       ├── components/
│       ├── hooks/    # useAuth
│       └── lib/      # api.js, supabase.js
└── supabase/
    └── schema.sql    # Esquema completo com RLS
```

## 🚀 Configuração

### 1. Supabase

1. Cria um projeto em [supabase.com](https://supabase.com)
2. Vai ao **SQL Editor** e corre `supabase/schema.sql`
3. Activa a **Autenticação por Email** em Authentication > Providers

### 2. Meta for Developers (Instagram)

1. Cria uma App em [developers.facebook.com](https://developers.facebook.com)
2. Adiciona o produto **Instagram Basic Display** ou **Instagram Graph API**
3. Permissões necessárias:
   - `instagram_basic`
   - `instagram_manage_comments`
   - `instagram_manage_messages`
   - `instagram_content_publish`
   - `pages_read_engagement`
4. Configura o **Redirect URI**: `http://localhost:3001/api/instagram/callback`

### 3. Backend

```bash
cd backend
cp .env.example .env
# Edita o .env com as tuas credenciais

npm install
npm run dev
```

### 4. Frontend

```bash
cd frontend
cp .env.example .env
# Edita o .env com VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY

npm install
npm run dev
```

Abre [http://localhost:5173](http://localhost:5173)

## 🔑 Variáveis de Ambiente

### Backend (`backend/.env`)

| Variável | Descrição |
|----------|-----------|
| `SUPABASE_URL` | URL do teu projeto Supabase |
| `SUPABASE_SERVICE_KEY` | Service Role Key (secreta!) |
| `ANTHROPIC_API_KEY` | Chave API do Claude |
| `INSTAGRAM_APP_ID` | ID da App Meta |
| `INSTAGRAM_APP_SECRET` | Segredo da App Meta |
| `JWT_SECRET` | Chave para assinar JWTs |

### Frontend (`frontend/.env`)

| Variável | Descrição |
|----------|-----------|
| `VITE_SUPABASE_URL` | URL do teu projeto Supabase |
| `VITE_SUPABASE_ANON_KEY` | Anon Key pública do Supabase |

## 📡 API Endpoints

### Instagram
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/instagram/auth` | Obter URL de autorização OAuth |
| GET | `/api/instagram/callback` | Callback OAuth |
| GET | `/api/instagram/accounts` | Listar contas |
| GET | `/api/instagram/accounts/:id/posts` | Posts de uma conta |
| GET | `/api/instagram/accounts/:id/posts/:pid/comments` | Comentários |
| POST | `/api/instagram/accounts/:id/comments/:cid/reply` | Responder |
| GET | `/api/instagram/accounts/:id/conversations` | DMs |

### IA (Claude)
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/ai/suggest-reply` | Gerar sugestões de resposta |
| POST | `/api/ai/analyze-comment` | Analisar sentimento |
| GET/PUT | `/api/ai/brand-settings/:accountId` | Configurações da marca |

### Dashboard
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/dashboard/stats` | Estatísticas gerais |
| GET | `/api/dashboard/inbox` | Comentários pendentes |

## 🛡️ Segurança

- **Row Level Security (RLS)** no Supabase — utilizadores só acedem aos seus dados
- **Rate limiting** — 100 req/15min globais, 20 req/min para IA
- **JWT validation** em todas as rotas protegidas
- **Tokens Instagram** guardados de forma segura (em produção usar encriptação adicional)

## 🤖 Como o Claude AI funciona

O Claude `claude-opus-4-8` com **adaptive thinking** é usado para:

1. **Analisar comentários** → determina sentimento, categoria, prioridade
2. **Gerar sugestões** → 3 respostas diferentes com abordagens distintas (descontraído, profissional, empático)
3. **Personalizar pelo tom da marca** → respeita as configurações de cada conta

Exemplo de sugestão gerada:
```json
{
  "text": "Obrigado pelo teu feedback! 🙏 Ficamos muito contentes que tenhas gostado. Qualquer dúvida estamos aqui!",
  "tone": "profissional",
  "reasoning": "Resposta calorosa que agradece o elogio e mantém a porta aberta para contacto futuro"
}
```

## 🗄️ Estrutura da Base de Dados

- `instagram_accounts` — Contas Instagram ligadas
- `instagram_posts` — Posts sincronizados
- `instagram_comments` — Comentários com análise de IA
- `responses_sent` — Histórico de respostas enviadas
- `brand_settings` — Configurações de marca por conta
- `ai_usage_log` — Log de uso da IA
