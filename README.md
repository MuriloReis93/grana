# 💰 Grana: controle financeiro pessoal

Aplicação full stack para organizar entradas e saídas do mês, separar gastos por categoria e acompanhar metas de gasto.

![CI](https://github.com/MuriloReis93/grana/actions/workflows/ci.yml/badge.svg)

### 🔗 [Acesse o Grana online](https://grana.onrender.com)

Na tela de login, clique em **"Testar com a conta demo"** para entrar sem precisar criar conta.

> O servidor é gratuito e "dorme" quando fica sem uso. O primeiro acesso pode levar até 1 minuto.

**Stack:** React + TypeScript (Vite) · Node.js + Express · PostgreSQL · JWT · Zod · Recharts · Vitest · GitHub Actions

<!-- Dica: tire um print do dashboard, salve em docs/dashboard.png e descomente a linha abaixo -->
<!-- ![Dashboard do Grana](docs/dashboard.png) -->

## O que dá pra fazer

- Criar conta e entrar (senha com hash bcrypt e sessão com token JWT)
- Lançar, editar e apagar entradas e saídas
- Navegar mês a mês. O mês fica na URL, então dá F5 e ele continua lá.
- Ver o resumo do mês: total de entradas, saídas e saldo
- Ver o gráfico com os últimos 6 meses
- Criar categorias com cor e **meta mensal de gasto**, com barra de progresso que fica vermelha quando passa da meta
- Usar no celular (layout responsivo) e com tema escuro automático

## Decisões que tomei (e por quê)

**Dinheiro em centavos, como número inteiro.** Em JavaScript, `0.1 + 0.2` dá `0.30000000000000004`. Em sistema financeiro isso vira erro de arredondamento acumulado. Por isso o banco guarda `amount_cents INTEGER` e o front só converte na hora de mostrar.

**As somas são feitas no banco, não no JavaScript.** Os relatórios usam `SUM(...) FILTER (WHERE ...)` do Postgres. Trazer todas as transações para somar na API funcionaria, mas fica mais lento conforme os dados crescem.

**Cada usuário só enxerga os próprios dados.** Toda consulta tem `WHERE user_id = $x`, inclusive no UPDATE e no DELETE. Assim, trocar o id na URL não dá acesso ao registro de outra pessoa. A API também confere se a categoria escolhida numa transação pertence ao usuário.

**Consultas sempre parametrizadas** (`$1`, `$2`...), nunca concatenando texto no SQL. Isso evita SQL injection.

**Validação na entrada com Zod.** Se o corpo da requisição vier errado, a API responde 400 com o erro de cada campo, e o front mostra a mensagem certa.

**Cadastro em transação (BEGIN/COMMIT).** O usuário e as categorias padrão são criados juntos. Se uma parte falhar, nada fica salvo pela metade.

## Estrutura

```
grana/
├── server/                 API (Node + Express + TypeScript)
│   └── src/
│       ├── app.ts          monta o Express: middlewares e rotas
│       ├── index.ts        sobe o servidor
│       ├── db.ts           conexão com o Postgres
│       ├── db/             schema.sql, script de setup e dados de exemplo
│       ├── middleware/     autenticação JWT
│       ├── routes/         auth, categorias, transações e relatórios
│       └── lib/            dinheiro, datas e tratamento de erros (com testes)
└── web/                    Front-end (React + Vite)
    └── src/
        ├── api.ts          todas as chamadas HTTP passam por aqui
        ├── context/        quem está logado (AuthContext)
        ├── pages/          Resumo, Transações, Categorias, Login/Cadastro
        └── components/     formulário, seletor de mês, layout
```

## Rodando na sua máquina

Pré-requisitos: **Node.js 20+** e **PostgreSQL** (instalado ou via Docker).

**1. Banco de dados**

Com Docker:

```bash
docker compose up -d
```

Sem Docker, crie o usuário e o banco no Postgres instalado:

```sql
CREATE ROLE grana LOGIN PASSWORD 'grana';
CREATE DATABASE grana OWNER grana;
```

**2. API**

```bash
cd server
npm install
cp .env.example .env     # no Windows: copy .env.example .env
npm run db:setup         # cria as tabelas
npm run db:seed          # (opcional) cria uma conta demo com 6 meses de dados
npm run dev              # http://localhost:3333
```

**3. Front-end** (em outro terminal)

```bash
cd web
npm install
npm run dev              # http://localhost:5173
```

Com o seed rodado, entre com **demo@grana.dev** / **demo12345**.

## Deploy

O projeto está no ar com:

- **[Render](https://render.com):** um único serviço Node. A API também entrega o front-end já compilado, então fica tudo num endereço só. A configuração está em [`render.yaml`](render.yaml).
- **[Neon](https://neon.tech):** PostgreSQL gerenciado.

Ao subir, o servidor cria as tabelas que faltam e recria a conta demo (`SEED_DEMO=true`). Assim os dados de exemplo sempre acompanham o mês atual.

## Testes

```bash
cd server
npm test
```

O GitHub Actions roda a checagem de tipos, os testes da API e o build do front a cada push.

## Endpoints da API

| Método | Rota | O que faz |
| --- | --- | --- |
| POST | `/api/auth/register` | cria conta |
| POST | `/api/auth/login` | entra e recebe o token |
| GET | `/api/auth/me` | dados do usuário logado |
| GET/POST | `/api/categories` | lista / cria categoria |
| PUT/DELETE | `/api/categories/:id` | edita / apaga categoria |
| GET | `/api/transactions?month=2026-10` | transações do mês (filtros `type` e `categoryId`) |
| POST | `/api/transactions` | cria transação |
| PUT/DELETE | `/api/transactions/:id` | edita / apaga transação |
| GET | `/api/reports/summary?month=2026-10` | totais do mês e gasto por categoria |
| GET | `/api/reports/history?months=6` | entradas e saídas dos últimos meses |

## Próximos passos

- [ ] Transações recorrentes (lançar o aluguel todo mês automaticamente)
- [ ] Importar extrato do banco em CSV
- [ ] Testes de integração das rotas com um banco de teste

---

Feito por [Murilo Reis](https://github.com/MuriloReis93), estudante de Engenharia de Software.
