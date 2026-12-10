# Tutorial do zero — Cápsula + IA de logos

Este guia cobre: rodar o projeto, ativar a IA gratuita da Cloudflare, usar o
editor e solucionar problemas comuns.

---

## 1. Rodar o projeto

Pré-requisito: Node.js 20 ou superior.

```powershell
npm install
Copy-Item server/.env.example server/.env
npm run dev
```

Abra:

- Loja: http://localhost:5173 (se a porta estiver ocupada, o Vite mostra a usada no terminal)
- Editor: http://localhost:5173/editor
- API: http://localhost:4000

Sem nenhuma chave configurada, o estúdio de logo já funciona no **modo demo**
(logos vetoriais desenhados localmente).

---

## 2. Ativar a IA gratuita (Cloudflare Workers AI)

O plano Free da Cloudflare dá **10.000 Neurons por dia** para o Workers AI,
o que permite gerar dezenas de imagens por dia com o FLUX.1 schnell.

### 2.1. Criar a conta

1. Acesse https://dash.cloudflare.com/sign-up
2. Crie a conta (e-mail + senha) e confirme o e-mail.
3. Faça login em https://dash.cloudflare.com

### 2.2. Descobrir o Account ID

Com o painel aberto, olhe a URL:

```
https://dash.cloudflare.com/SEU_ACCOUNT_ID/home
```

O trecho `SEU_ACCOUNT_ID` é o valor que vai no `.env`.
Ele também aparece em **Workers & Pages** na barra lateral direita.

### 2.3. Criar o API Token

1. No painel, clique no ícone de perfil (canto superior direito)
   → **Manage Account** → **Account API Tokens**
2. Clique em **Create Token**
3. Escolha **Create Custom Token**
4. Preencha:
   - **Name:** `capsula-logo-ia`
   - **Permissions:** `Account` → `Workers AI` → `Read`
   - **Account Resources:** `Include` → sua conta
   - **TTL:** opcional (sem data expira quando você quiser revogar)
5. Clique em **Continue to summary** → **Create token**
6. Copie o token agora: ele aparece **uma única vez**.

> O token é como uma senha. Não publique, não mande em chat e não comite no Git.

### 2.4. Configurar o `server/.env`

Abra `server/.env` e deixe assim (as linhas de Cloudflare preenchidas e a chave
da API genérica vazia, pois ela tem prioridade):

```env
WHATSAPP_NUMBER=5511999999999

IMAGE_API_KEY=

CLOUDFLARE_ACCOUNT_ID=SEU_ACCOUNT_ID
CLOUDFLARE_API_TOKEN=SEU_TOKEN
CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell
CLOUDFLARE_IMAGE_STEPS=4
```

### 2.5. Reiniciar o servidor

O `.env` é lido na inicialização. Pare o `npm run dev` (Ctrl+C) e rode de novo:

```powershell
npm run dev
```

### 2.6. Testar

Opção A — pelo editor:

1. Abra http://localhost:5173/editor
2. Clique em **logo ia**
3. O texto deve mostrar `provedor: Cloudflare Workers AI · ia ativa`
4. Digite um prompt (ex.: "flor minimalista da marca Lua"), escolha o estilo
5. Clique em **gerar logo com ia**
6. Clique no resultado para adicionar à capinha

Opção B — pela API:

```powershell
$body = @{ prompt = 'estrela minimalista da marca Lua'; style = 'minimalista' } | ConvertTo-Json
Invoke-RestMethod http://localhost:4000/api/logos -Method Post -ContentType 'application/json' -Body $body
```

A resposta deve vir com `provider: "cloudflare"`.
Para conferir o provedor ativo:

```powershell
Invoke-RestMethod http://localhost:4000/api/logo-providers
```

---

## 3. Usar o estúdio de logo

- **prompt:** descreva a marca e o símbolo
- **estilos:** minimalista, geométrico, retrô, orgânico ou tipográfico
- **resultados:** clique em um logo para virar camada na capinha
- **camada de imagem:** no painel à direita, ajuste `mesclagem`:
  - `normal` para logo com fundo transparente
  - `multiply · remove branco` para logo com fundo branco
  - `screen` para efeitos sobre fundos escuros

---

## 4. Alternativa: Recraft (logo vetorial, pago)

A Recraft gera SVG vetorial de verdade, ideal para impressão.

1. Crie a conta em https://www.recraft.ai
2. Acesse a área de API e gere um token
3. No `server/.env`:

```env
IMAGE_API_KEY=SEU_TOKEN_RECRAFT
IMAGE_API_URL=https://external.api.recraft.ai/v1
IMAGE_MODEL=recraftv4_1_vector
```

4. Reinicie com `npm run dev`

---

## 5. Problemas comuns

| Sintoma | Causa provável | Solução |
| --- | --- | --- |
| Continua `modo demo` | servidor não reiniciou ou chave não carregou | pare e rode `npm run dev` de novo |
| Continua `modo demo` mesmo com Cloudflare | `IMAGE_API_KEY` preenchida | esvazie `IMAGE_API_KEY` |
| Erro 401/403 | token inválido ou sem permissão | recrie o token com `Workers AI: Read` |
| Erro 404 no modelo | nome do modelo mudou | confira o catálogo em Workers AI e ajuste `CLOUDFLARE_IMAGE_MODEL` |
| Cota esgotada | 10.000 Neurons do dia acabaram | aguarde o reset (00:00 UTC) ou faça upgrade |
| Logo com fundo branco na capinha | imagem opaca | use `multiply · remove branco` na camada |
| Porta 4000 ocupada | outro processo rodando | feche o processo antigo ou mude `PORT` no `.env` |

---

## 6. Segurança

- `server/.env` já está no `.gitignore`; nunca suba esse arquivo.
- Se um token vazar, revogue no painel da Cloudflare/Recraft e gere outro.
- O site não recebe o token: ele fica só no servidor Node.

---

## 7. Resumo rápido

```text
npm install
server/.env: CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN
npm run dev
editor → logo ia → gerar → adicionar à capinha
```
