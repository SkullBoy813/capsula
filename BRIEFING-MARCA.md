# Briefing de marca — Cápsula

> Preencha os campos abaixo e devolva com os arquivos.
> Itens sem resposta serão mantidos como estão no site atual.

---

## 1. Identidade verbal

| Campo | Resposta do cliente |
| --- | --- |
| Nome da marca (exato, com acentuação) | |
| Grafia curta / wordmark (ex.: `cápsula.`) | |
| Slogan ou frase da marca | |
| Descrição em uma frase | |
| Tom de voz (3 palavras) | |
| História da marca (opcional) | |

**Onde aplica:** header, footer, títulos do navegador, painel admin, mensagens do WhatsApp e documentos.

---

## 2. Identidade visual

### Logo
- [ ] Logo principal em **SVG** (preferido) ou PNG com fundo transparente, mínimo 2000 px
- [ ] Variação horizontal (logo + nome lado a lado)
- [ ] Variação vertical (logo acima do nome)
- [ ] Símbolo isolado (para favicon e adesivos)
- [ ] Versão monocromática (preta) e negativa (branca)
- [ ] Ícone do app / favicon 512×512

### Cores
Paleta atual do site: papel `#F3EFE6`, tinta `#151515`, laranja `#FF4D1F`, lilás `#C9B6FF`, rosa `#FFB4C8`, limão `#D9F45B`, menta `#8FD9CB`.

| Papel | Cor desejada (hex) |
| --- | --- |
| Fundo principal | |
| Texto / tinta | |
| Cor de destaque 1 (botões) | |
| Cor de destaque 2 | |
| Cor de destaque 3 | |

### Tipografia
Fontes atuais: Archivo Black (títulos), Space Grotesk (texto), Instrument Serif (destaques), Caveat (manuscrito).

- [ ] O cliente tem fontes próprias? Enviar arquivos + licença
- [ ] Ou autoriza manter/adaptar as fontes atuais?

### Outros materiais
- [ ] Manual de marca (se existir)
- [ ] Estampas, texturas ou elementos gráficos
- [ ] Referências visuais do que gosta e do que não gosta

---

## 3. Contato e dados comerciais

| Campo | Valor |
| --- | --- |
| WhatsApp que recebe pedidos (DDI + DDD + número) | |
| E-mail de contato | |
| Instagram / TikTok / outras redes | |
| Chave Pix (e-mail, telefone, CPF/CNPJ ou aleatória) | |
| Endereço / cidade para o rodapé | |
| CNPJ (se for emitir nota fiscal) | |
| Horário de atendimento | |

---

## 4. Conteúdo da loja

- **Modelos de celular atendidos:** ______________________
- **Acabamentos e preços:** ______________________
- **Prazo de produção:** ______________________
- **Regra de frete:** ______________________
- **Trocas e devoluções:** ______________________

### Fotos
- [ ] Fotos reais das capinhas (frente, verso e detalhes)
- [ ] Fotos de estilo de vida / no celular
- [ ] Foto ou render por modelo de aparelho

**Formato:** JPG/WebP, pelo menos 2000 px no lado maior, sem marca d'água.

### Textos
- [ ] Textos da home, "como funciona" e "quem somos"
- [ ] Perguntas frequentes
- [ ] Política de privacidade e termos (ou autorização para usar os modelos atuais)

---

## 5. Infraestrutura e acessos

| Item | Quem fornece |
| --- | --- |
| Domínio desejado (ex.: lojamarca.com.br) | |
| Hospedagem / VPS | |
| Conta Cloudflare (IA de imagem gratuita) | |
| Conta Recraft (se quiser logo vetorial pago) | |
| Google Analytics 4 | |
| Meta Pixel | |
| E-mail para o admin do painel | |

> Recomendação: todas as contas no nome/CNPJ do cliente, com o desenvolvedor apenas com acesso.

---

## 6. Formatos aceitos

| Material | Formato | Tamanho mínimo |
| --- | --- | --- |
| Logo | SVG ou PNG transparente | 2000 px |
| Favicon | PNG | 512×512 |
| Fotos | JPG / WebP | 2000 px |
| Fontes | TTF / OTF / WOFF2 | + licença de uso |
| Textos | DOCX / TXT / MD | — |
| Manual de marca | PDF | — |

---

## 7. Observações técnicas

- **Marca visível:** trocar nome, logo, cores e fontes afeta a loja inteira e o painel.
- **Cores e fontes:** centralizadas em `client/src/styles.css` (variáveis CSS) e no `client/index.html`.
- **WhatsApp e Pix:** configurados pelo painel `/admin` → Configurações.
- **Não precisa mudar:** nomes internos como `capsula.db`, chaves do carrinho no navegador e nomes de pacotes não aparecem pro cliente final.
- **Identidade atual:** o wordmark "cápsula." é texto; se o cliente tiver logo em imagem, ele será aplicado no lugar.

---

## Checklist antes de começar

- [ ] Logo e variações recebidos
- [ ] Paleta e fontes definidas
- [ ] WhatsApp, Pix e redes confirmados
- [ ] Fotos e textos recebidos
- [ ] Domínio definido
- [ ] Acessos criados no nome do cliente
