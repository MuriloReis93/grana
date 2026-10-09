-- Estrutura do banco do Grana.
-- Uso "IF NOT EXISTS" em tudo para poder rodar este arquivo mais de uma vez sem quebrar nada.

CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  password_hash TEXT        NOT NULL,   -- nunca a senha em si, só o hash gerado pelo bcrypt
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id                  SERIAL PRIMARY KEY,
  user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name                TEXT    NOT NULL,
  type                TEXT    NOT NULL CHECK (type IN ('income', 'expense')),
  color               TEXT    NOT NULL DEFAULT '#64748b',

  -- Meta de gasto por mês, em centavos. Fica NULL quando a pessoa não definiu meta.
  monthly_limit_cents INTEGER CHECK (monthly_limit_cents > 0),

  -- O mesmo usuário não pode ter duas categorias "Mercado" de despesa, por exemplo
  UNIQUE (user_id, name, type)
);

CREATE TABLE IF NOT EXISTS transactions (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Se a categoria for apagada, a transação continua existindo, só fica "sem categoria"
  category_id  INTEGER REFERENCES categories(id) ON DELETE SET NULL,

  description  TEXT    NOT NULL,

  -- Dinheiro guardado em centavos (inteiro). Com float, 0.1 + 0.2 dá 0.30000000000000004,
  -- e isso em sistema financeiro vira dor de cabeça rápido.
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),

  type         TEXT    NOT NULL CHECK (type IN ('income', 'expense')),
  occurred_on  DATE    NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Quase toda consulta filtra por usuário + período, então esse índice é o que mais ajuda.
CREATE INDEX IF NOT EXISTS idx_transactions_user_date
  ON transactions (user_id, occurred_on);
