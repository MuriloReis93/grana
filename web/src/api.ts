// Todas as chamadas à API passam por aqui.
// Centralizar evita repetir em cada tela: endereço, token, JSON e tratamento de erro.

const TOKEN_KEY = "grana:token";

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Erro com a mensagem que a API mandou, pra mostrar direto na tela */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string[]>,
  ) {
    super(message);
  }
}

// Quem quiser saber quando a sessão expirou (o AuthContext) se inscreve aqui
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const token = tokenStorage.get();

  const response = await fetch(`/api${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      // Só manda o cabeçalho se tiver token guardado
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  // 204 = sucesso sem corpo (ex.: depois de apagar algo)
  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // Token vencido ou inválido: desloga, a não ser que seja a própria tela de login
    if (response.status === 401 && !path.startsWith("/auth/login")) {
      onUnauthorized();
    }
    throw new ApiError(data.error ?? "Algo deu errado", response.status, data.fields);
  }

  return data as T;
}
