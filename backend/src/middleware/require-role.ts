import type { Request, Response } from "express";

export function requireRole(
  request: Request,
  response: Response,
  allowed: string[]
): boolean {
  const role = request.sessionUser?.role ?? "support";
  if (allowed.includes(role)) return true;
  response.status(403).json({
    error: { message: `Your role (${role}) can't perform this action` },
  });
  return false;
}
