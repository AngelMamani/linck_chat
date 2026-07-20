import { validateSessionUseCase } from "../composition/container.js";

function extractSocketToken(socket) {
  const fromAuth = socket.handshake?.auth?.token;
  if (typeof fromAuth === "string" && fromAuth.trim()) {
    return fromAuth.trim();
  }

  const authHeader = socket.handshake?.headers?.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length).trim();
  }

  return null;
}

function toSocketUser(user) {
  return {
    id: String(user.id?.value ?? user.id ?? user._id),
    username: user.username?.value ?? user.username ?? "usuario",
    name: user.name ?? null,
    avatarUrl: user.avatarUrl ?? null,
  };
}

/**
 * Exige JWT válido en handshake (auth.token o Authorization Bearer).
 * Deja el usuario autenticado en socket.data.user.
 */
export function createSocketAuthMiddleware() {
  return async (socket, next) => {
    try {
      const token = extractSocketToken(socket);

      if (!token) {
        return next(new Error("UNAUTHORIZED"));
      }

      const user = await validateSessionUseCase.execute({ token });
      socket.data.user = toSocketUser(user);
      return next();
    } catch {
      return next(new Error("UNAUTHORIZED"));
    }
  };
}
