# BarberBlend — marketplace de barbearias

Plataforma web de agendamento em várias barbearias: o cliente procura
barbearias, vê serviços com preço e duração, reserva horário (estado
**pendente** até confirmação) e acompanha/cancela as suas reservas. O
administrador gere barbearias, serviços e estados dos agendamentos em
`/admin`, sem mexer no banco de dados.

> Produto distinto de apps de barbearia única: aqui várias barbearias
> coexistem na mesma plataforma.

## Funcionalidades

- Busca e listagem de barbearias, página de cada barbearia com serviços
- Login com Google (NextAuth)
- Reserva com duração do serviço e verificação de conflito de horário
  no servidor (transação com lock por barbearia)
- Estados do agendamento: `PENDENTE → CONFIRMADO → REALIZADO / CANCELADO`
- Cancelamento só pelo dono da reserva; o registo fica no histórico
- Área `/admin` (só e-mails em `ADMIN_EMAILS`): CRUD de barbearias e
  serviços (com duração), mudança de estado dos agendamentos
- Headers de segurança, validação zod no servidor e rate limit básico
  nas ações sensíveis

## Stack

Next.js 14 · React 18 · TypeScript · Tailwind/shadcn · NextAuth 4 ·
Prisma 5 · PostgreSQL

## Instalação local

```bash
cp .env.example .env   # preencha os seus valores
npm install
npx prisma migrate deploy
npm run dev
```

Seed de demonstração (opcional, sem segredos): `npx prisma db seed`

## Variáveis de ambiente

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | PostgreSQL (ex.: Supabase/Neon) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | OAuth do Google (projeto próprio) |
| `NEXTAUTH_SECRET` | Segredo da sessão (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | URL pública da app |
| `ADMIN_EMAILS` | E-mails admin, separados por vírgula |

**Virar admin:** ponha o seu e-mail Google em `ADMIN_EMAILS`, faça login
e abra `/admin`.

## Deploy (Vercel + PostgreSQL)

1. Crie a base PostgreSQL (Supabase/Neon) e copie a `DATABASE_URL`.
2. Importe o repositório na Vercel e defina as variáveis acima.
3. No Google Cloud, crie credenciais OAuth próprias com redirect
   `https://<dominio>/api/auth/callback/google`.
4. Corra `npx prisma migrate deploy` contra a base de produção.
5. Defina `ADMIN_EMAILS` e confirme o acesso a `/admin`.

## ⚠️ Segurança — ação obrigatória do dono

Versões antigas deste repositório tinham um `.env` versionado. Ele foi
removido da árvore e o `.gitignore` passou a ignorar `.env*` (exceto
`.env.example`), **mas os valores antigos continuam no histórico do
Git**. Antes de vender/entregar:

- [ ] Rotacionar `DATABASE_URL` (senha da base), `GOOGLE_CLIENT_SECRET`
      e o segredo NextAuth que estiveram nesse `.env`
- [ ] Criar credenciais OAuth e base de dados próprias do cliente
- [ ] Nunca versionar `.env` real; usar só `.env.example`
- [ ] Confirmar `ADMIN_EMAILS` apenas com e-mails do cliente/dono
- [ ] Testar fluxo completo: login → reserva → admin confirma → cliente vê
- [ ] Domínio próprio + HTTPS (Vercel faz automático)

## Licença

MIT — Copyright (c) 2024 Israel Kilday (autor original). Uso,
modificação e venda permitidos mantendo o aviso de copyright e a
licença (ver `LICENSE`).
