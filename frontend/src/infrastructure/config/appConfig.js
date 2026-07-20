/**
 * URLs del backend para REST y Socket.IO.
 * En producción, si faltan VITE_*, usamos el API público de LinkChat
 * (evita caer en localhost o en el host de Vercel).
 */
const PRODUCTION_API = "https://linck-chat.onrender.com";

function resolveApiBaseUrl() {
  const fromEnv = import.meta.env.VITE_API_URL;
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    return fromEnv.trim().replace(/\/$/, "");
  }
  if (import.meta.env.PROD) return PRODUCTION_API;
  return "";
}

function resolveSocketUrl() {
  const fromEnv = import.meta.env.VITE_SOCKET_URL;
  if (typeof fromEnv === "string" && fromEnv.trim()) {
    return fromEnv.trim().replace(/\/$/, "");
  }
  if (import.meta.env.PROD) return PRODUCTION_API;
  return "http://localhost:4000";
}

export const API_BASE_URL = resolveApiBaseUrl();
export const SOCKET_URL = resolveSocketUrl();
