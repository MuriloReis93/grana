import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

// Erro "esperado": algo que o usuário fez de errado (404, 401, 409...).
// Quando uma rota lança um HttpError, o middleware lá embaixo sabe qual status devolver.
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Valida o ":id" que vem na URL. Sem isso, um "/api/categories/abc" chegaria até o
 * Postgres e voltaria como erro 500, quando na verdade é só um recurso que não existe.
 */
export function parseId(value: string): number {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(404, "Registro não encontrado");
  }
  return id;
}

// Middleware de erro do Express. Ele é reconhecido por ter 4 parâmetros.
// Toda exceção lançada dentro das rotas acaba caindo aqui.
export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // Dados inválidos no corpo da requisição (validação do zod)
  if (error instanceof ZodError) {
    res.status(400).json({
      error: "Dados inválidos",
      // Ex.: { email: ["Email inválido"] }, assim o front mostra o erro no campo certo
      fields: error.flatten().fieldErrors,
    });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }

  // Qualquer outra coisa é bug nosso. Mostro no terminal e não vazo detalhes pro cliente.
  console.error(error);
  res.status(500).json({ error: "Erro interno no servidor" });
};
