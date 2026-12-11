import type { AuthenticatedUser } from "../middleware/requireRole";

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser;
    }
  }
}
