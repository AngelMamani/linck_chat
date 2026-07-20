import { API_BASE_URL } from "../config/appConfig.js";

let unauthorizedHandler = null;

/** Registra callback global para 401 (limpiar sesión / ir a login). */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === "function" ? handler : null;
}

export class HttpClient {
  constructor(tokenStorage) {
    this.tokenStorage = tokenStorage;
  }

  async request(path, options = {}) {
    const token = this.tokenStorage.getToken();
    const isFormData = options.body instanceof FormData;

    const headers = {
      ...(!isFormData ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 401) {
        unauthorizedHandler?.();
      }

      const error = new Error(
        data?.message ?? data?.error ?? "No se pudo completar la solicitud",
      );
      error.status = response.status;
      error.details = data?.details ?? null;
      throw error;
    }

    return data;
  }
}
