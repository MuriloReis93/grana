import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, setUnauthorizedHandler, tokenStorage } from "../api";
import type { User } from "../types";

// O contexto deixa qualquer componente saber quem está logado,
// sem precisar passar o usuário de props em props.

interface AuthContextValue {
  user: User | null;
  loading: boolean; // true enquanto confere se o token salvo ainda vale
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

interface AuthResponse {
  token: string;
  user: User;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  function logout() {
    tokenStorage.clear();
    setUser(null);
  }

  // Roda uma vez quando o app abre
  useEffect(() => {
    // Se qualquer chamada à API voltar 401, a pessoa é deslogada
    setUnauthorizedHandler(logout);

    if (!tokenStorage.get()) {
      setLoading(false);
      return;
    }

    // Tem token guardado de outra visita? Pergunto pra API se ele ainda é válido.
    api<{ user: User }>("/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  function handleAuthSuccess(data: AuthResponse) {
    tokenStorage.set(data.token);
    setUser(data.user);
  }

  async function login(email: string, password: string) {
    const data = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: { email, password },
    });
    handleAuthSuccess(data);
  }

  async function register(name: string, email: string, password: string) {
    const data = await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: { name, email, password },
    });
    handleAuthSuccess(data);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Atalho pra usar nos componentes: const { user } = useAuth();
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth precisa estar dentro de <AuthProvider>");
  }
  return context;
}
