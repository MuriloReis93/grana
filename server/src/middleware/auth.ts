import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { HttpError } from "../lib/errors.js";

// Aviso que a Request do Express agora pode carregar o id do usuário logado
declare global {
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET não definido. Confira o arquivo .env");
  }
  return secret;
}

/** Gera o token que o front guarda e manda de volta em toda requisição */
export function createToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, getJwtSecret(), { expiresIn: "7d" });
}

/**
 * Protege as rotas: só deixa passar quem mandar um token válido no cabeçalho
 *   Authorization: Bearer <token>
 */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");

  if (scheme !== "Bearer" || !token) {
    throw new HttpError(401, "Faça login para continuar");
  }

  try {
    // O verify confere a assinatura e a validade. Se alguém mexer no token, ele falha aqui.
    const payload = jwt.verify(token, getJwtSecret()) as jwt.JwtPayload;
    req.userId = Number(payload.sub);
    next();
  } catch {
    throw new HttpError(401, "Sessão expirada, entre de novo");
  }
};
