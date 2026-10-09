import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { useAuth } from "./context/AuthContext";
import { AuthPage } from "./pages/AuthPage";
import { CategoriesPage } from "./pages/CategoriesPage";
import { DashboardPage } from "./pages/DashboardPage";
import { TransactionsPage } from "./pages/TransactionsPage";

export function App() {
  const { user, loading } = useAuth();

  // Evita a tela de login "piscar" enquanto ainda confiro o token salvo
  if (loading) {
    return <p className="page-loading">Carregando...</p>;
  }

  // Sem login, só existem as telas de entrar e cadastrar
  if (!user) {
    return (
      <Routes>
        <Route path="/entrar" element={<AuthPage mode="login" />} />
        <Route path="/cadastro" element={<AuthPage mode="register" />} />
        <Route path="*" element={<Navigate to="/entrar" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/transacoes" element={<TransactionsPage />} />
        <Route path="/categorias" element={<CategoriesPage />} />
      </Route>
      {/* Qualquer endereço desconhecido (inclusive /entrar, já logado) volta pro início */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
