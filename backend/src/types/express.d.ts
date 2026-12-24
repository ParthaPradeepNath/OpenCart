import type { SessionUser } from "./session";

declare global {
  namespace Express {
    interface Request {
      sessionUser?: SessionUser;
    }
  }
}
