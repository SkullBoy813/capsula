# Cápsula. — capinhas personalizadas

E-commerce de capinhas de celular personalizáveis com **editor próprio**, feito em **Node + React**, e **checkout via WhatsApp**.

## Stack

- **Front-end:** React 19 + Vite + React Router (`client/`)
- **Back-end:** Node.js + Express (`server/`)
- **Catálogo compartilhado** entre loja e API (`shared/catalog.js`)

## Como rodar

Pré-requisito: Node.js 20+.

```bash
npm install
```

Configure o número que vai receber os pedidos:

```bash
# Windows (PowerShell)
Copy-Item server/.env.example server/.env

# macOS / Linux
cp server/.env.example server/.env
```

Edite `server/.env` e troque `WHATSAPP_NUMBER` pelo seu número no formato
`DDI + DDD + número` (ex.: `5511987654321`, só dígitos).

A geração de logos com IA é opcional. Sem chave, o site usa um gerador demo local
(logos vetoriais). Para usar um provedor real, preencha no `server/.env`:

```
IMAGE_API_KEY=sua-chave
IMAGE_API_URL=https://api.openai.com/v1
IMAGE_MODEL=gpt-image-1
```

Qualquer API compatível com o formato de imagens da OpenAI funciona. Para logos
vetoriais, a recomendação é a **Recraft** (saída SVG editável):

```
IMAGE_API_KEY=seu-token-recraft
IMAGE_API_URL=https://external.api.recraft.ai/v1
IMAGE_MODEL=recraftv4_1_vector
```

### Opção gratuita

**Cloudflare Workers AI** tem 10.000 Neurons/dia grátis no plano Free (dá pra
gerar dezenas de imagens por dia com FLUX.1 schnell). Crie a conta em
[dash.cloudflare.com](https://dash.cloudflare.com), gere um API token com
permissão de Workers AI e preencha:

```
CLOUDFLARE_ACCOUNT_ID=seu-account-id
CLOUDFLARE_API_TOKEN=seu-token
CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell
```

Sem nenhuma chave configurada, o editor continua usando o gerador demo local.
Prioridade: API genérica (`IMAGE_API_KEY`) → Cloudflare → demo.

Para desenvolvimento (API + site juntos):

```bash
npm run dev
```

- Loja: http://localhost:5173 (se a porta estiver ocupada, o Vite mostra a porta usada no terminal)
- API: http://localhost:4000

Para produção:

```bash
npm run build
npm start
```

O site compilado fica disponível em http://localhost:4000 (a API também serve o React).

## O que já funciona

- **Loja:** hero, catálogo de acabamentos (Crystal, Matte e MagSafe), como funciona e footer.
- **Editor:** canvas com camadas de imagem, texto e adesivos; arraste, redimensione, rotacione,
  mude opacidade, fontes, cores e fundos; upload por botão ou arrastando a imagem; undo/redo;
  download da prévia.
- **Logo com IA:** descreva o logo, escolha o estilo e adicione o resultado à capinha em um clique.
  Funciona em modo demo sem chave, ou com um provedor de imagens configurado.
- **Carrinho:** persistido no `localStorage`, com quantidades, remoção e regra de frete grátis.
- **Checkout via WhatsApp:** o pedido é registrado na API e o WhatsApp abre com o resumo
  completo já preenchido (itens, total, nome, endereço, CEP e pagamento).

## Estrutura

```
client/                React + Vite
  src/pages/Home.jsx   loja
  src/pages/Editor.jsx editor de capinhas (canvas)
  src/components/      header, footer, carrinho, checkout
server/                API Express
  src/index.js         rotas /api
  src/logo.js          geração de logos (IA ou demo)
  uploads/             prévias dos designs salvas (geradas em runtime)
  data/orders/         pedidos em JSON (gerados em runtime)
shared/catalog.js      produtos, fontes, adesivos e paletas compartilhados
```

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | status da API |
| GET | `/api/catalog` | acabamentos e modelos disponíveis |
| POST | `/api/designs` | salva a prévia do editor e devolve a URL |
| POST | `/api/logos` | gera um logo (IA ou demo) e devolve a URL |
| POST | `/api/orders` | registra o pedido e devolve o link do WhatsApp |

Os arquivos `index.html`, `editor.html` e `js/` na raiz são o protótipo estático original,
mantidos como referência.
