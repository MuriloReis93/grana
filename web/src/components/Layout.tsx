import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Moldura das telas logadas: barra de cima com o menu e o conteúdo da página embaixo.
// O <Outlet /> é onde o React Router encaixa a página da rota atual.
export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">💰 Grana</span>

        <nav className="nav">
          {/* "end" faz o link "/" só ficar ativo na página inicial, e não em todas */}
          <NavLink to="/" end>
            Resumo
          </NavLink>
          <NavLink to="/transacoes">Transações</NavLink>
          <NavLink to="/categorias">Categorias</NavLink>
        </nav>

        <div className="topbar-user">
          <span>Olá, {user?.name.split(" ")[0]}</span>
          <button className="button-link" onClick={logout}>
            Sair
          </button>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
