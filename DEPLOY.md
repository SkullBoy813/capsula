# Deploy profissional da Cápsula (VPS + domínio + HTTPS)

> Para o site do cliente **Universo Flag**, os preços pesquisados de domínio,
> hospedagem e custos totais estão em
> [`INFRA-UNIVERSO-FLAG.md`](./INFRA-UNIVERSO-FLAG.md).
> Domínio definido: `universoflag.com.br` (troque `SEUDOMINIO.com.br` por ele).

Este guia coloca o site no ar em um servidor próprio (VPS), com domínio,
HTTPS automático, processo gerenciado (PM2), firewall e backup.

Resultado final:

```
Cliente ──https──▶ Caddy (porta 443) ──▶ Node/Express (porta 4000) ──▶ SQLite
                                    └──▶ React compilado (client/dist)
```

Tempo estimado: 1 a 2 horas na primeira vez.
Custo: ~R$ 28–50/mês (VPS + domínio) + R$ 40–90/ano do domínio.

---

## 0. O que você vai precisar

| Item | Onde conseguir |
| --- | --- |
| VPS com Ubuntu 24.04, 2 GB RAM | Hetzner, Contabo, DigitalOcean, Hostinger, Magalu Cloud… |
| Domínio (`capsula.com.br` ou `.com`) | Registro.br (`.com.br`) ou Cloudflare/Namecheap (`.com`) |
| IP do servidor | O painel da VPS mostra (ex.: `203.0.113.10`) |
| Chave de IA (Cloudflare) | Já configurada no seu `server/.env` |

Neste guia usamos o domínio de exemplo `SEUDOMINIO.com.br` e o IP
`SEU_IP`. Troque pelos seus valores.

---

## 1. Comprar domínio e apontar para o servidor

1. Compre o domínio no Registro.br (ou Cloudflare).
2. No painel de DNS do domínio, crie dois registros **A**:

| Tipo | Nome | Valor |
| --- | --- | --- |
| A | `@` | `SEU_IP` |
| A | `www` | `SEU_IP` |

3. Espere 5–30 minutos e confira no seu computador:

```powershell
Resolve-DnsName SEUDOMINIO.com.br
```

Deve aparecer o IP do servidor. (Sem isso, o HTTPS do passo 7 não funciona.)

> Dica: mantenha o DNS no Cloudflare/Registro.br, mas **não** ative proxy
> (nuvem laranja) antes de configurar o HTTPS. Direto no IP é mais simples.

---

## 2. Primeiro acesso ao servidor (SSH)

No painel da VPS, escolha Ubuntu 24.04 e adicione sua chave SSH (ou uma senha
forte). Depois, no seu computador:

```powershell
ssh root@SEU_IP
```

### 2.1. Criar um usuário para o site (não use root no dia a dia)

```bash
adduser deploy
usermod -aG sudo deploy
```

Copie sua chave SSH para ele:

```bash
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy
```

Teste em outra janela:

```powershell
ssh deploy@SEU_IP
```

### 2.2. Atualizar o sistema e instalar o básico

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl build-essential python3 ufw
```

### 2.3. Firewall (só SSH e web entram)

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

> A porta 4000 (API) **não** é liberada: só o Caddy fala com ela.

### 2.4. (Recomendado) Travar o SSH por senha

Com a chave SSH funcionando:

```bash
sudo nano /etc/ssh/sshd_config
```

Ajuste estas linhas:

```
PermitRootLogin no
PasswordAuthentication no
```

Salve (`Ctrl+O`, `Enter`, `Ctrl+X`) e reinicie:

```bash
sudo systemctl restart ssh
```

---

## 3. Instalar Node 22 LTS

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v   # deve mostrar v22.x
npm -v
```

Instale o PM2 (gerenciador do processo em produção):

```bash
sudo npm install -g pm2
```

---

## 4. Enviar o projeto para o servidor

### Opção A (recomendada) — via GitHub

No seu computador, na pasta do projeto:

```powershell
git init
git add .
git commit -m "deploy"
```

Crie um repositório **privado** no GitHub e envie:

```powershell
git remote add origin https://github.com/SEU_USUARIO/capsula.git
git push -u origin main
```

No servidor:

```bash
sudo mkdir -p /var/www && sudo chown deploy:deploy /var/www
git clone https://github.com/SEU_USUARIO/capsula.git /var/www/capsula
cd /var/www/capsula
```

> Confirme que `server/.env`, `server/data/` e `server/uploads/` **não** foram
> para o Git (o `.gitignore` já cobre isso).

### Opção B — direto do seu PC com SCP

```powershell
scp -r "C:\caminho\prototipo-capinha" deploy@SEU_IP:/var/www/capsula
```

(Exclua antes `node_modules` para não demorar.)

---

## 5. Configurar o `.env` de produção

```bash
cd /var/www/capsula
cp server/.env.example server/.env
nano server/.env
```

Conteúdo recomendado:

```env
PORT=4000

# Número que recebe os pedidos (só dígitos: país + DDD + número)
WHATSAPP_NUMBER=5511987654321

# Login do painel /admin (criado no primeiro start)
ADMIN_EMAIL=seuemail@exemplo.com
ADMIN_PASSWORD=uma-senha-bem-forte-aqui

# Segredo de sessão (gere um novo, NUNCA use o mesmo do desenvolvimento)
SESSION_SECRET=COLE_AQUI_O_RESULTADO_DO_COMANDO_ABAIXO

# IA de logo (Cloudflare Workers AI)
IMAGE_API_KEY=
CLOUDFLARE_ACCOUNT_ID=SEU_ACCOUNT_ID
CLOUDFLARE_API_TOKEN=SEU_TOKEN
CLOUDFLARE_IMAGE_MODEL=@cf/black-forest-labs/flux-1-schnell
CLOUDFLARE_IMAGE_STEPS=4
```

Gere o segredo com:

```bash
openssl rand -hex 32
```

E proteja o arquivo:

```bash
chmod 600 server/.env
```

> O admin só é criado quando o banco está vazio, usando `ADMIN_EMAIL` e
> `ADMIN_PASSWORD`. Depois disso, mudar o `.env` não muda a senha.
> A senha padrão `capsula123` **não** pode ir para produção.

---

## 6. Instalar dependências, compilar e subir com PM2

```bash
cd /var/www/capsula
npm ci
npm run build          # compila o React em client/dist
npm test               # opcional: roda os testes do servidor
```

Teste manual rápido:

```bash
npm start &
curl http://127.0.0.1:4000/api/health
# {"ok":true,"service":"capsula-api"}
kill %1
```

Crie o arquivo `ecosystem.config.cjs` na raiz do projeto:

```js
module.exports = {
  apps: [
    {
      name: 'capsula',
      cwd: './server',
      script: 'src/index.js',
      instances: 1,
      autorestart: true,
      max_memory_restart: '512M',
      env: { NODE_ENV: 'production' },
    },
  ],
};
```

Suba o processo:

```bash
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
# rode o comando que o pm2 imprimir (uma linha com sudo) para iniciar no boot
```

Verifique:

```bash
pm2 status
pm2 logs capsula --lines 30
curl http://127.0.0.1:4000/api/health
```

---

## 7. HTTPS com Caddy (domínio + certificado automático)

```bash
sudo apt install -y caddy
sudo nano /etc/caddy/Caddyfile
```

Substitua o conteúdo por:

```
SEUDOMINIO.com.br, www.SEUDOMINIO.com.br {
	encode zstd gzip
	reverse_proxy 127.0.0.1:4000
}
```

Aplique:

```bash
sudo systemctl reload caddy
sudo systemctl status caddy --no-pager
```

Abra no navegador: `https://SEUDOMINIO.com.br`.

O Caddy pede o certificado Let's Encrypt sozinho (precisa da porta 80 e 443
livres e do DNS já apontando para o servidor).

> Alternativa: Nginx + Certbot. Se usar Nginx, não esqueça de
> `client_max_body_size 16m;` (o editor envia imagens grandes em base64).

---

## 8. Testar tudo (checklist)

- [ ] `https://SEUDOMINIO.com.br` abre a loja
- [ ] `https://SEUDOMINIO.com.br/editor` monta uma capinha e baixa a prévia
- [ ] Logo com IA gera imagem (`/api/logo-providers` mostra o provedor)
- [ ] Adiciona ao carrinho e finaliza um pedido de teste
- [ ] O WhatsApp abre com o resumo e o link da prévia (`https://.../uploads/...`)
- [ ] `https://SEUDOMINIO.com.br/admin` entra com o e-mail/senha do `.env`
- [ ] No admin, o pedido de teste aparece e o número do WhatsApp está certo
- [ ] `http://SEUDOMINIO.com.br` redireciona sozinho para `https://`
- [ ] `http://SEU_IP:4000` **não** abre de fora (firewall bloqueando)

---

## 9. Backup automático (não pule este passo)

Crie o script:

```bash
sudo nano /usr/local/bin/backup-capsula.sh
```

```bash
#!/usr/bin/env bash
set -euo pipefail

APP_DIR=/var/www/capsula
BACKUP_DIR=/var/backups/capsula
STAMP=$(date +%F-%H%M)
mkdir -p "$BACKUP_DIR"

cd "$APP_DIR/server"

# Backup consistente do SQLite (mesmo com o site rodando)
node -e "
const Database = require('better-sqlite3');
const db = new Database('data/capsula.db', { readonly: true });
db.backup('$BACKUP_DIR/capsula-$STAMP.db')
  .then(() => process.exit(0))
  .catch((e) => { console.error(e); process.exit(1); });
"

# Imagens enviadas pelos clientes
tar -czf "$BACKUP_DIR/uploads-$STAMP.tar.gz" uploads

# Mantém 14 dias
find "$BACKUP_DIR" -type f -mtime +14 -delete

echo "backup ok: $STAMP"
```

```bash
sudo chmod +x /usr/local/bin/backup-capsula.sh
sudo /usr/local/bin/backup-capsula.sh
```

Agende todo dia às 3h:

```bash
sudo crontab -e
```

```
0 3 * * * /usr/local/bin/backup-capsula.sh >> /var/log/backup-capsula.log 2>&1
```

> Profissional de verdade: copie a pasta `/var/backups/capsula` para fora do
> servidor (Google Drive via `rclone`, S3/R2, ou baixe de vez em quando).

---

## 10. Atualizar o site depois

```bash
cd /var/www/capsula
git pull
npm ci
npm run build
pm2 restart capsula
pm2 logs capsula --lines 20
```

Cada deploy leva menos de 2 minutos.

---

## 11. Monitoramento e logs

```bash
pm2 status              # o processo está online?
pm2 logs capsula        # erros e acessos
pm2 monit               # CPU/memória ao vivo
sudo journalctl -u caddy -n 50
```

Recomendado: crie um monitor gratuito no [UptimeRobot](https://uptimerobot.com)
apontando para `https://SEUDOMINIO.com.br/api/health` (alerta se cair).

---

## 12. Problemas comuns

| Sintoma | Causa provável | Solução |
| --- | --- | --- |
| Certificado HTTPS não emite | DNS não aponta para o IP, ou porta 80 fechada | confira `Resolve-DnsName` e `ufw status` |
| Site abre mas `/api` dá erro 502 | Node caiu | `pm2 status`, `pm2 logs capsula` |
| Login do admin não “gruda” | `NODE_ENV=production` exige HTTPS; ou cookies bloqueados | acesse por `https://`, não por IP |
| `better-sqlite3` falha no `npm ci` | faltou compilador | `sudo apt install -y build-essential python3` e rode de novo |
| Imagem grande falha no upload | limite do proxy | no Nginx: `client_max_body_size 16m;` (Caddy não precisa) |
| Links de prévia saem com `http://` | não há `trust proxy` no Express | funciona (redireciona), ou adicione `app.set('trust proxy', 1)` |
| Porta 4000 em uso | processo antigo | `pm2 delete capsula` e suba de novo |
| Esqueci a senha do admin | banco já tem admin | apague a linha da tabela `admins` no SQLite e reinicie com nova senha no `.env` |

---

## 13. Checklist de segurança antes de divulgar

- [ ] Senha forte no admin (nada de `capsula123`)
- [ ] `SESSION_SECRET` único, gerado com `openssl rand -hex 32`
- [ ] `server/.env` fora do Git e com permissão `600`
- [ ] SSH só por chave, root desabilitado
- [ ] Firewall ativo (22/80/443 apenas)
- [ ] Backup rodando e testado (restauração!)
- [ ] Token da Cloudflare com escopo mínimo
- [ ] Monitoramento ativo

---

## 14. Dar acesso a outro programador (e revogar depois)

Existem **três acessos diferentes**, e cada um serve para uma coisa:

| Acesso | Para quê serve | Como liberar |
| --- | --- | --- |
| SSH na VPS | mexer no servidor, ver logs, reiniciar | usuário próprio + chave SSH |
| GitHub | ver/alterar o código | colaborador no repositório |
| Painel `/admin` | ver pedidos, configurações | conta de admin própria |

> Regra de ouro: **nunca compartilhe a sua senha nem a sua chave SSH**.
> Cada pessoa usa a própria conta: você sabe quem fez o quê e consegue
> revogar um acesso sem trancar os outros.

### 14.1. Acesso ao servidor (SSH)

A pessoa gera a chave no computador dela:

```bash
ssh-keygen -t ed25519 -C "dev@exemplo.com"
cat ~/.ssh/id_ed25519.pub
```

Ela te manda **só a chave pública** (a linha que começa com `ssh-ed25519`).
No servidor:

```bash
ssh deploy@SEU_IP
sudo adduser dev2
sudo usermod -aG sudo dev2                    # só se ela for administrar o servidor
sudo mkdir -p /home/dev2/.ssh
sudo nano /home/dev2/.ssh/authorized_keys     # cola a chave pública
sudo chmod 700 /home/dev2/.ssh
sudo chmod 600 /home/dev2/.ssh/authorized_keys
sudo chown -R dev2:dev2 /home/dev2/.ssh
```

Teste em outra janela: `ssh dev2@SEU_IP`.

Para ela também conseguir atualizar o site em `/var/www/capsula`:

```bash
sudo usermod -aG deploy dev2
sudo chmod -R g+w /var/www/capsula
```

Saia e entre de novo no SSH para o grupo valer.

> O PM2 roda na conta `deploy`, então para reiniciar o site use:
> `sudo -u deploy pm2 restart capsula`
>
> Atalho mais simples (menos controle): adicione a chave dela direto em
> `/home/deploy/.ssh/authorized_keys` e todos usam a conta `deploy`.

### 14.2. Acesso ao código (GitHub)

No GitHub: **Settings → Collaborators → Add people**.

Nunca mande o `server/.env` por WhatsApp ou e-mail. Use um gerenciador de
senhas (Bitwarden, 1Password) ou preencha o arquivo direto no servidor.

### 14.3. Conta própria no painel `/admin`

O painel não tem tela de cadastro, mas dá para criar outra conta no servidor.
Crie o arquivo `server/scripts/set-admin.mjs`:

```js
import { openDatabase, hashPassword } from '../src/db.js';

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.error('uso: node scripts/set-admin.mjs email@exemplo.com SenhaForte');
  process.exit(1);
}

const db = openDatabase('data/capsula.db');
const { hash, salt } = hashPassword(password);
const existing = db.prepare('SELECT id FROM admins WHERE email = ?').get(email.toLowerCase());

if (existing) {
  db.prepare('UPDATE admins SET password_hash = ?, password_salt = ? WHERE id = ?')
    .run(hash, salt, existing.id);
  console.log(`senha atualizada: ${email}`);
} else {
  db.prepare('INSERT INTO admins (email, password_hash, password_salt, created_at) VALUES (?, ?, ?, ?)')
    .run(email.toLowerCase(), hash, salt, new Date().toISOString());
  console.log(`admin criado: ${email}`);
}
```

Rodando:

```bash
cd /var/www/capsula/server
node scripts/set-admin.mjs dev2@exemplo.com "SenhaForte123"
```

O mesmo comando também troca a senha de um admin que já existe.

### 14.4. Quando a pessoa sair (revogar)

```bash
# no servidor
sudo deluser --remove-home dev2

# confira que não sobrou chave antiga
sudo grep -r "ssh-ed25519" /home/*/.ssh/authorized_keys
```

- Remova do GitHub (**Settings → Collaborators → Remove**).
- Apague a conta de admin do banco:

```bash
cd /var/www/capsula/server
sudo apt install -y sqlite3   # se ainda não tiver
sqlite3 data/capsula.db "DELETE FROM admins WHERE email = 'dev2@exemplo.com';"
```

- Troque o que a pessoa conhecia:
  - `SESSION_SECRET` no `.env` → `pm2 restart capsula` (derruba todas as sessões)
  - Senha do admin (rode o `set-admin.mjs` de novo)
  - Token da Cloudflare no painel
  - Qualquer senha que tenha sido compartilhada

---

## 15. Resumo rápido (cola)

```text
1. Domínio comprado + DNS A @ e www → IP da VPS
2. SSH: usuário deploy, ufw (22/80/443), chave SSH
3. Node 22 + pm2
4. Código em /var/www/capsula
5. server/.env com WHATSAPP_NUMBER, ADMIN_*, SESSION_SECRET, Cloudflare
6. npm ci && npm run build
7. pm2 start ecosystem.config.cjs && pm2 save && pm2 startup
8. Caddy: SEUDOMINIO.com.br { reverse_proxy 127.0.0.1:4000 }
9. Testar loja, editor, pedido, admin
10. Backup diário + UptimeRobot
```
