import { io } from "socket.io-client";
import { SOCKET_URL } from "../config/appConfig.js";
import { LocalAuthTokenStorage } from "../storage/LocalAuthTokenStorage.js";

const tokenStorage = new LocalAuthTokenStorage();

/**
 * Socket.IO autenticado con JWT (handshake.auth.token).
 */
export function createAuthenticatedSocket(options = {}) {
  const token = options.token ?? tokenStorage.getToken();

  return io(SOCKET_URL, {
    auth: token ? { token } : {},
    transports: ["websocket", "polling"],
    autoConnect: options.autoConnect !== false,
    ...(options.ioOptions ?? {}),
  });
}

function emitJoinUser(socket, user) {
  if (!user?.id || !socket) return;
  socket.emit("join_user", {
    username: user.username,
    avatarUrl: user.avatarUrl,
  });
}

/**
 * Hub compartido: una sola conexión para presencia / unread / DMs.
 */
class AppSocketHub {
  constructor() {
    this._socket = null;
    this._user = null;
    this._refCount = 0;
  }

  acquire(user) {
    this._user = user ?? this._user;
    this._refCount += 1;

    if (!this._socket) {
      this._socket = createAuthenticatedSocket();
      this._socket.on("connect", () => {
        emitJoinUser(this._socket, this._user);
      });
      this._socket.on("connect_error", (error) => {
        console.warn("[socket] connect_error:", error?.message ?? error);
      });
    } else if (this._socket.connected) {
      emitJoinUser(this._socket, this._user);
    } else {
      this._socket.auth = { token: tokenStorage.getToken() };
      this._socket.connect();
    }

    return this._socket;
  }

  release() {
    this._refCount = Math.max(0, this._refCount - 1);
    if (this._refCount > 0) return;

    if (this._socket) {
      this._socket.removeAllListeners();
      this._socket.disconnect();
      this._socket = null;
    }
    this._user = null;
  }

  get socket() {
    return this._socket;
  }
}

export const appSocketHub = new AppSocketHub();
