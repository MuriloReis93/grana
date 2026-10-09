import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiError } from "../api";
import { useAuth } from "../context/AuthContext";

interface AuthPageProps {
  mode: "login" | "register";
}

// Login e cadastro são quase iguais, então uso a mesma tela.
// A diferença é só o campo "nome" e qual função chamar no final.
export function AuthPage({ mode }: AuthPageProps) {
  const { login, register } = useAuth();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault(); // sem isso o navegador recarrega a página ao enviar o form
    setError("");
    setSubmitting(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      // Não preciso redirecionar: quando o usuário é salvo no contexto,
      // o App troca sozinho para as rotas de quem está logado.
    } catch (err) {
      if (err instanceof ApiError && err.fields) {
        // Mostra o primeiro erro de validação que a API devolveu
        const firstFieldError = Object.values(err.fields)[0]?.[0];
        setError(firstFieldError ?? err.message);
      } else {
        setError(err instanceof Error ? err.message : "Não foi possível continuar");
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="card auth-card" onSubmit={handleSubmit}>
        <h1>💰 Grana</h1>
        <p className="muted">
          {isRegister ? "Crie sua conta e comece a organizar seu dinheiro." : "Entre na sua conta."}
        </p>

        {isRegister && (
          <label>
            Nome
            <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
          </label>
        )}

        <label>
          E-mail
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus={!isRegister}
          />
        </label>

        <label>
          Senha
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={isRegister ? 8 : undefined}
            required
          />
        </label>

        {error && <p className="error">{error}</p>}

        <button className="button" disabled={submitting}>
          {submitting ? "Aguarde..." : isRegister ? "Criar conta" : "Entrar"}
        </button>

        <p className="muted auth-switch">
          {isRegister ? (
            <>
              Já tem conta? <Link to="/entrar">Entrar</Link>
            </>
          ) : (
            <>
              Ainda não tem conta? <Link to="/cadastro">Cadastre-se</Link>
            </>
          )}
        </p>
      </form>
    </div>
  );
}
