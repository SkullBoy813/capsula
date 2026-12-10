# Universo Flag — infraestrutura e custos do site

> Documento de infraestrutura do cliente **Universo Flag** (site Cápsula).
> Pesquisa de preços feita em **10/12/2026**. Câmbio usado: **US$ 1 = R$ 5,72**
> (PTAX de 08/12/2026). Preços de hospedagem e câmbio mudam: confira no carrinho
> antes de pagar.

---

## 1. Resumo: a opção mais barata

| Item | Escolha | Preço |
| --- | --- | --- |
| Domínio | **universoflag.com.br** (Registro.br) | **R$ 40/ano** (≈ R$ 3,33/mês) |
| Hospedagem | **Hostinger Node.js Unlimited** | **R$ 12,99/mês** (contrato de 48 meses) |
| HTTPS | Caddy (Let's Encrypt) | R$ 0 |
| Banco | SQLite no próprio servidor | R$ 0 |
| IA de logo | Cloudflare Workers AI (free) | R$ 0 até 10.000 neurons/dia |
| Checkout | WhatsApp (`wa.me`) | R$ 0 |
| **Total** | | **≈ R$ 16,32/mês · R$ 195,88/ano** |

Pagamento inicial (48 meses de hospedagem + 1 ano de domínio):
**R$ 623,52 + R$ 40,00 = R$ 663,52**.

Se o cliente preferir não fechar contrato longo, a opção mensal mais barata é
**Cloudzy VPS 1 GB** (US$ 3,48 ≈ R$ 19,91/mês), total **≈ R$ 23,24/mês**.

> **O cliente só quer pagar mês a mês?** Veja a **seção 8**: opção mensal
> sem fidelidade a partir de **R$ 16,68/mês** (ou R$ 29,65/mês com servidor
> no Brasil). O domínio é a única parte que não existe mensal: o Registro.br
> cobra por ano.

---

## 2. Domínio: comparativo

Disponibilidade consultada no Registro.br em 10/12/2026:
**universoflag.com.br está disponível** (status 0). Confirme de novo no momento
da compra.

| Opção | Registro | Renovação | Por mês | Observação |
| --- | --- | --- | --- | --- |
| **universoflag.com.br** (Registro.br) | **R$ 40/ano** | **R$ 40/ano** | **≈ R$ 3,33** | Mais barato do mercado. Exige CPF/CNPJ do titular |
| universoflag.com (Cloudflare Registrar) | US$ 11,17 ≈ R$ 63,89/ano | mesmo preço | ≈ R$ 5,32 | Sem exigência de CPF; nome "sem Brasil" |
| universoflag.com (Spaceship) | US$ 9,68 ≈ R$ 55,37 no 1º ano | US$ 10,88 ≈ R$ 62,23 | ≈ R$ 5,19 | Mais barato no 1º ano, mas a renovação iguala a Cloudflare |

**Escolha: `.com.br` no Registro.br.** É o menor preço no Brasil e o domínio
fica no nome do cliente (CPF/CNPJ dele).

Outros períodos no Registro.br (mais anos = desconto pequeno):

| Período | Preço | Por ano |
| --- | --- | --- |
| 1 ano | R$ 40,00 | R$ 40,00 |
| 2 anos | R$ 76,00 | R$ 38,00 |
| 3 anos | R$ 112,00 | R$ 37,33 |
| 5 anos | R$ 184,00 | R$ 36,80 |
| 10 anos | R$ 364,00 | R$ 36,40 |

---

## 3. Hospedagem: comparativo

O projeto precisa de: Node.js 20+, disco persistente (SQLite + imagens) e
pelo menos 1 GB de RAM (o `npm run build` do React consome memória).

| Provedor / plano | Preço | Contrato | Renovação | Recursos | Observação |
| --- | --- | --- | --- | --- | --- |
| **Hostinger Node.js Unlimited** | **R$ 12,99/mês** | 48 meses (R$ 623,52) | R$ 64,99/mês | 2 vCPU, 3 GB RAM, 50 GB NVMe | Mais barato no 1º contrato |
| Integrator Node Start | R$ 13,76/mês | 12 meses (R$ 165,13) | consultar | 256 MB RAM, 3 GB SSD | RAM baixa: risco no build |
| KingHost Node I | R$ 14,45/mês | trimestral | consultar | 256 MB RAM, 1 GB disco | RAM baixa |
| Cloudzy VPS 1 GB | US$ 3,48 ≈ R$ 19,91/mês | mensal | US$ 6,95 ≈ R$ 39,75 | 1 GB RAM, 25 GB NVMe | Sem contrato longo |
| HostGator VPS NVMe 2 | R$ 20,99/mês | 36 meses (R$ 755,64) | ≈ R$ 54,98/mês | 2 GB RAM, 50 GB NVMe | Datacenter no Brasil |

**Escolha:**
- **Mais barata agora:** Hostinger Node.js (R$ 12,99/mês).
- **Melhor custo-benefício em produção:** HostGator VPS 2 GB (R$ 20,99/mês,
  datacenter no Brasil) ou Cloudzy 1 GB se não quiser fidelidade.

Atenção: os R$ 12,99 da Hostinger valem para o contrato de 48 meses; depois a
renovação é R$ 64,99/mês. O contrato da HostGator renova a ≈ R$ 54,98/mês.

---

## 4. Stack escolhida (a mais barata que funciona)

```text
Cliente ──https──▶ Caddy (443) ──▶ Node/Express (4000) ──▶ SQLite
                              └──▶ React compilado (client/dist)
```

| Camada | Ferramenta | Custo |
| --- | --- | --- |
| Domínio | universoflag.com.br · Registro.br | R$ 40/ano |
| Servidor | VPS/Node hosting 1–2 GB | R$ 12,99–20,99/mês |
| Sistema | Ubuntu 24.04 LTS | R$ 0 |
| Runtime | Node.js 22 LTS + PM2 | R$ 0 |
| Proxy + HTTPS | Caddy (certificado automático) | R$ 0 |
| Banco | SQLite (`server/data/capsula.db`) | R$ 0 |
| Imagens | Disco do servidor (`server/uploads/`) | R$ 0 |
| IA de logo | Cloudflare Workers AI | R$ 0 (limite diário grátis) |
| Pedidos | WhatsApp | R$ 0 |
| Backup | Script próprio + cron | R$ 0 |

---

## 5. Custos totais (bolso do cliente)

| Cenário | Agora | Todo mês | Todo ano |
| --- | --- | --- | --- |
| Mais barato (Hostinger 48x + .com.br 1 ano) | R$ 663,52 | R$ 16,32 | R$ 195,88 |
| Sem fidelidade (Cloudzy + .com.br) | R$ 40,00 | R$ 23,24 (promo) | R$ 278,87 |
| Melhor produção (HostGator 36x + .com.br) | R$ 795,64 | R$ 24,32 | R$ 291,88 |

> Depois do contrato, a hospedagem renova pelo preço cheio (R$ 54,98–64,99/mês
> nos casos acima). Renegocie ou migre antes do vencimento.

---

## 6. Passo a passo da contratação

- [ ] Confirmar disponibilidade de `universoflag.com.br` no Registro.br
- [ ] Registrar o domínio no **CPF/CNPJ do cliente** (nunca no seu)
- [ ] Contratar a hospedagem no nome do cliente (ou reembolso combinado)
- [ ] Apontar DNS: registro **A** de `@` e `www` para o IP do servidor
- [ ] Seguir o `DEPLOY.md` deste projeto, trocando `SEUDOMINIO.com.br` por
      `universoflag.com.br`
- [ ] Preencher o `server/.env` de produção (item 7 abaixo)
- [ ] Testar loja, editor, logo IA, pedido e painel `/admin`
- [ ] Ativar backup diário e monitoramento (UptimeRobot)

---

## 7. Dados que ainda faltam do cliente

| Variável | Valor | Status |
| --- | --- | --- |
| `WHATSAPP_NUMBER` | número que recebe os pedidos | **pendente** |
| `ADMIN_EMAIL` | e-mail do painel | **pendente** |
| `ADMIN_PASSWORD` | senha forte | **pendente** |
| `SESSION_SECRET` | `openssl rand -hex 32` | gerar no deploy |
| `CLOUDFLARE_ACCOUNT_ID` | conta de IA | já existe no `.env` de dev |
| `CLOUDFLARE_API_TOKEN` | token Workers AI | já existe no `.env` de dev (gerar um novo para produção) |
| Chave Pix | exibida no pedido | **pendente** (configurável no `/admin`) |

---

## 8. Opção 100% mensal (sem fidelidade) — pesquisa de 10/12/2026

O **domínio não existe em plano mensal**: o Registro.br cobra por ano
(mínimo de 1 ano, R$ 40). Mas a **hospedagem** pode ser paga mês a mês,
sem contrato e sem multa.

| Provedor / plano | Preço mensal | Recursos | Observação |
| --- | --- | --- | --- |
| **Webdock VPS Essential** | **US$ 2,33 ≈ R$ 13,35** + impostos | 1 core, 2 GB RAM, 15 GB NVMe, 1 TB | Mais barata do mundo em dez/2026, cobrança mensal. Europa: latência maior |
| AlphaVPS Cheap C2G | US$ 3,24 ≈ R$ 18,53 | 2 cores, 2 GB RAM, 30 GB NVMe | Cobrança mensal |
| Cloudzy VPS 1 GB | US$ 3,48 ≈ R$ 19,91 (normal US$ 6,95 ≈ R$ 39,75) | 1 vCPU, 1 GB RAM, 25 GB NVMe | Promoção de 50% |
| Locaweb VPS 1 GB | R$ 23,92/mês (renovação) | 1 GB RAM | Promoção de R$ 15,90 exige contrato de 24 meses |
| **EletricHost VPS 2 GB (Brasil)** | **R$ 26,32/mês** (cupom `VPS`) | 2 vCPU, 2 GB RAM, 30 GB SSD, São Paulo | Sem fidelidade, Pix, suporte em português |
| HostGator VPS 2 GB | R$ 20,99/mês só em contrato de 36 meses; mensal ≈ R$ 54,98 | 2 GB RAM, 50 GB NVMe | O mensal sem contrato é o preço cheio |

**Totais por mês (hospedagem + domínio):**

| Escolha | Mensal | Primeiro ano |
| --- | --- | --- |
| Mais barata: Webdock + `.com.br` | **≈ R$ 16,68/mês** | ≈ R$ 200,20 |
| Brasileira: EletricHost + `.com.br` | **≈ R$ 29,65/mês** | ≈ R$ 355,84 |

Contas: US$ 2,33 × R$ 5,72 ≈ R$ 13,35 (cota em euro: € 2,15 × R$ 6,21);
domínio R$ 40/12 = R$ 3,33 por mês.

**Recomendação:** para uma loja de cliente, a EletricHost (R$ 26,32/mês, no
Brasil, sem fidelidade) é a melhor escolha mensal. A Webdock é a mais barata,
mas fica na Europa (mais lentidão para o cliente brasileiro) e pode somar
impostos. Confira IPv4 e impostos no carrinho dos dois.

O plano de R$ 26,32 da EletricHost inclui: 2 vCPUs, 2 GB RAM, 30 GB SSD,
IPv4 dedicado, root, tráfego ilimitado, backup automático, SLA de 99,95%,
proteção DDoS, suporte em português e garantia de 7 dias. É um servidor
"cru" (self-managed): Node, Caddy e o deploy você mesmo instala seguindo o
`DEPLOY.md`. O domínio e o e-mail com o nome do site são cobrados à parte.

---

## 9. Fontes e datas

- Registro.br, tabela de preços: `registro.br/ajuda/pagamento-de-dominio` (consultada em 10/12/2026)
- Disponibilidade `universoflag.com.br`: consulta pública do Registro.br (10/12/2026)
- Cloudflare Registrar, preço de `.com`: página pública de preços (dez/2026)
- Spaceship `.com`: comparativo público de registradores (08/12/2026)
- Hostinger Node.js: `hostinger.com.br/nodejs-hosting` (09/12/2026)
- HostGator VPS NVMe: `hostgator.com.br/servidor-vps/hospedagem-nodejs` (09/12/2026)
- Integrator Node: `integrator.com.br/plano-hospedagem-node`
- KingHost Node: `king.host/node-js`
- Cloudzy VPS: `cloudzy.com/pt/node-js-vps`
- Webdock / comparativo StackRates de VPS pagos mensalmente (09/12/2026)
- EletricHost VPS: `eletrichost.com.br` (10/12/2026)
- Locaweb VPS: preço de renovação citado pela Agnus Cloud (11/11/2026)
- Câmbio PTAX: Banco Central, 08/12/2026 (R$ 5,7726 por dólar)
