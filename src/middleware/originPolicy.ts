import { environment } from "../config/environment";

const configuredOrigins = new Set(
  environment.CLIENT_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => new URL(origin).origin),
);

export function isAllowedOrigin(origin: string): boolean {
  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }

  if (configuredOrigins.has(parsedOrigin.origin)) return true;
  if (environment.NODE_ENV !== "development") return false;

  return (
    ["http:", "https:"].includes(parsedOrigin.protocol) &&
    ["localhost", "127.0.0.1", "[::1]"].includes(parsedOrigin.hostname)
  );
}
