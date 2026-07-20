import {
  advanceDirectMessageStatusUseCase,
  deleteDirectMessageUseCase,
  directConversationRepository,
  editDirectMessageUseCase,
  sendDirectMessageUseCase,
  sendMessageUseCase,
  userRepository,
} from "../composition/container.js";
import { presenceRegistry } from "../../infrastructure/realtime/PresenceRegistry.js";
import { emitSocketError } from "./utils/SocketErrorHandler.js";
import { createSocketAuthMiddleware } from "./socketAuth.middleware.js";

const connectedUsers = new Map();

function getAuthedUser(socket) {
  return socket.data?.user ?? null;
}

function registerUserSocket(userId, socket) {
  const normalizedUserId = String(userId);
  const result = presenceRegistry.register(normalizedUserId, socket.id);
  socket.join(`user:${normalizedUserId}`);
  return result;
}

function unregisterUserSocket(socket) {
  const userData = connectedUsers.get(socket.id);

  if (!userData?.userId) {
    return { wentOffline: false, userId: null };
  }

  const result = presenceRegistry.unregister(userData.userId, socket.id);
  return { ...result, userId: String(userData.userId) };
}

function isUserOnline(userId) {
  return presenceRegistry.isOnline(userId);
}

function isUserViewingConversation(userId, conversationId) {
  const normalizedUserId = String(userId);
  const normalizedConversationId = String(conversationId);

  for (const socketId of presenceRegistry.getSocketIds(normalizedUserId)) {
    const userData = connectedUsers.get(socketId);
    if (String(userData?.activeDmConversationId) === normalizedConversationId) {
      return true;
    }
  }

  return false;
}

function getUnreadCount(conversation, userId) {
  const unreadCounts = conversation?.unreadCounts;

  if (unreadCounts instanceof Map) {
    return Number(unreadCounts.get(String(userId))) || 0;
  }

  if (unreadCounts && typeof unreadCounts === "object") {
    return Number(unreadCounts[String(userId)]) || 0;
  }

  return 0;
}

async function broadcastUserPresence(io, userId, status, lastSeen = null) {
  io.emit("user_presence_update", {
    userId: String(userId),
    status,
    lastSeen,
  });

  io.emit("presence_snapshot", {
    onlineUserIds: presenceRegistry.getOnlineUserIds(),
  });
}

async function emitUnreadUpdate(io, conversation, userId) {
  const unreadCount = getUnreadCount(conversation, userId);

  io.to(`user:${userId}`).emit("dm_unread_update", {
    conversationId: String(conversation._id ?? conversation.id),
    unreadCount,
  });
}

async function markConversationRead(io, userId, conversationId) {
  const updatedConversation = await directConversationRepository.resetUnread(
    conversationId,
    userId,
  );

  if (updatedConversation) {
    await emitUnreadUpdate(io, updatedConversation, userId);
  }
}

async function advanceAndNotify(io, { userId, conversationId, status }) {
  const result = await advanceDirectMessageStatusUseCase.execute({
    userId,
    conversationId,
    status,
  });

  if (!result.updates?.length) {
    return result;
  }

  for (const update of result.updates) {
    io.to(`user:${update.senderId}`).emit("dm_status_update", update);
    io.to(`dm:${conversationId}`).emit("dm_status_update", update);
  }

  return result;
}

export function configureChatSocket(io) {
  io.use(createSocketAuthMiddleware());

  io.on("connection", (socket) => {
    console.log("🟢 Cliente conectado:", socket.id);

    socket.on("join_user", async ({ username, avatarUrl } = {}) => {
      const authed = getAuthedUser(socket);
      if (!authed?.id) {
        emitSocketError(socket, "Sesión de socket inválida.");
        return;
      }

      const userId = String(authed.id);
      const resolvedUsername = username || authed.username;
      const resolvedAvatar = avatarUrl ?? authed.avatarUrl;

      const previous = connectedUsers.get(socket.id) ?? {};

      connectedUsers.set(socket.id, {
        ...previous,
        userId,
        username: resolvedUsername,
        avatarUrl: resolvedAvatar,
      });

      const { becameOnline } = registerUserSocket(userId, socket);

      const snapshot = {
        onlineUserIds: presenceRegistry.getOnlineUserIds(),
      };

      socket.emit("presence_snapshot", snapshot);

      if (becameOnline) {
        try {
          await userRepository.updatePresence(userId, {
            status: "online",
            lastSeen: null,
          });
          await broadcastUserPresence(io, userId, "online", null);
        } catch (error) {
          console.warn("No se pudo actualizar presencia online:", error.message);
        }
      }
    });

    socket.on("request_presence_snapshot", () => {
      socket.emit("presence_snapshot", {
        onlineUserIds: presenceRegistry.getOnlineUserIds(),
      });
    });

    socket.on("join_channel", ({ username, channelId, avatarUrl } = {}) => {
      const authed = getAuthedUser(socket);
      if (!authed?.id || !channelId) return;

      socket.join(channelId);

      const previous = connectedUsers.get(socket.id) ?? {};

      connectedUsers.set(socket.id, {
        ...previous,
        username: username || authed.username,
        channelId,
        avatarUrl: avatarUrl ?? authed.avatarUrl,
        userId: String(authed.id),
      });

      // No registrar presencia aquí: solo join_user controla online/offline.
    });

    socket.on("join_dm", async ({ conversationId }) => {
      try {
        const user = connectedUsers.get(socket.id);

        if (!user?.userId || !conversationId) {
          throw new Error("Debes registrar tu sesión antes de abrir un mensaje directo.");
        }

        const previousConversationId = user.activeDmConversationId;

        if (previousConversationId && previousConversationId !== String(conversationId)) {
          socket.leave(`dm:${previousConversationId}`);
          socket.to(`dm:${previousConversationId}`).emit("dm_typing_update", {
            conversationId: previousConversationId,
            userId: user.userId,
            username: user.username,
            isTyping: false,
          });
        }

        socket.join(`dm:${conversationId}`);
        connectedUsers.set(socket.id, {
          ...user,
          activeDmConversationId: String(conversationId),
        });

        await markConversationRead(io, user.userId, conversationId);

        await advanceAndNotify(io, {
          userId: user.userId,
          conversationId,
          status: "delivered",
        });

        await advanceAndNotify(io, {
          userId: user.userId,
          conversationId,
          status: "seen",
        });
      } catch (error) {
        emitSocketError(socket, error, "No se pudo abrir la conversación directa.");
      }
    });

    socket.on("leave_dm", ({ conversationId }) => {
      const user = connectedUsers.get(socket.id);
      if (!user?.userId) return;

      const targetConversationId = String(conversationId || user.activeDmConversationId || "");

      if (!targetConversationId) return;

      socket.leave(`dm:${targetConversationId}`);
      socket.to(`dm:${targetConversationId}`).emit("dm_typing_update", {
        conversationId: targetConversationId,
        userId: user.userId,
        username: user.username,
        isTyping: false,
      });

      connectedUsers.set(socket.id, {
        ...user,
        activeDmConversationId: null,
      });
    });

    socket.on("send_message", async ({ username, channelId, message }) => {
      try {
        const data = await sendMessageUseCase.execute({
          username,
          channelId,
          content: message,
          type: "public",
        });

        io.to(channelId).emit("receive_message", data);
      } catch (error) {
        emitSocketError(
          socket,
          error,
          "No se pudo guardar el mensaje en la base de datos.",
        );
      }
    });

    socket.on("send_dm", async ({ conversationId, content }) => {
      try {
        const sender = connectedUsers.get(socket.id);

        if (!sender?.userId) {
          throw new Error("Debes registrar tu sesión de usuario antes de enviar mensajes directos.");
        }

        const data = await sendDirectMessageUseCase.execute({
          userId: sender.userId,
          conversationId,
          content,
        });

        // Emitir al socket actual y a todos los sockets del remitente
        // para que el mensaje siempre se vea en su UI.
        socket.emit("receive_dm", data);
        io.to(`user:${sender.userId}`).emit("receive_dm", data);

        if (data.recipientId) {
          io.to(`user:${data.recipientId}`).emit("receive_dm", data);

          const updatedConversation = await directConversationRepository.findById(conversationId);

          if (updatedConversation) {
            if (!isUserViewingConversation(data.recipientId, conversationId)) {
              await emitUnreadUpdate(io, updatedConversation, data.recipientId);
            } else {
              await markConversationRead(io, data.recipientId, conversationId);
            }
          }

          if (isUserOnline(data.recipientId)) {
            await advanceAndNotify(io, {
              userId: data.recipientId,
              conversationId,
              status: "delivered",
            });
          }

          if (isUserViewingConversation(data.recipientId, conversationId)) {
            await advanceAndNotify(io, {
              userId: data.recipientId,
              conversationId,
              status: "seen",
            });
          }
        }
      } catch (error) {
        emitSocketError(socket, error, "No se pudo enviar el mensaje directo.");
      }
    });

    socket.on("edit_dm", async ({ messageId, content }) => {
      try {
        const user = connectedUsers.get(socket.id);

        if (!user?.userId) {
          throw new Error("Debes registrar tu sesión antes de editar un mensaje.");
        }

        const data = await editDirectMessageUseCase.execute({
          userId: user.userId,
          messageId,
          content,
        });

        io.to(`user:${user.userId}`).emit("dm_message_updated", data);

        if (data.recipientId) {
          io.to(`user:${data.recipientId}`).emit("dm_message_updated", data);
        }

        io.to(`dm:${data.conversationId}`).emit("dm_message_updated", data);
      } catch (error) {
        emitSocketError(socket, error, "No se pudo editar el mensaje.");
      }
    });

    socket.on("delete_dm", async ({ messageId, mode }) => {
      try {
        const user = connectedUsers.get(socket.id);

        if (!user?.userId) {
          throw new Error("Debes registrar tu sesión antes de eliminar un mensaje.");
        }

        const result = await deleteDirectMessageUseCase.execute({
          userId: user.userId,
          messageId,
          mode,
        });

        if (result.mode === "me") {
          socket.emit("dm_message_deleted", {
            mode: "me",
            messageId: result.message.id,
            conversationId: result.message.conversationId,
          });
          return;
        }

        const payload = {
          mode: "everyone",
          message: result.message,
        };

        io.to(`user:${user.userId}`).emit("dm_message_deleted", payload);

        if (result.peerId) {
          io.to(`user:${result.peerId}`).emit("dm_message_deleted", payload);
        }

        io.to(`dm:${result.message.conversationId}`).emit("dm_message_deleted", payload);
      } catch (error) {
        emitSocketError(socket, error, "No se pudo eliminar el mensaje.");
      }
    });

    socket.on("dm_typing_start", ({ conversationId }) => {
      const user = connectedUsers.get(socket.id);
      if (!user?.userId || !conversationId) return;

      socket.to(`dm:${conversationId}`).emit("dm_typing_update", {
        conversationId: String(conversationId),
        userId: user.userId,
        username: user.username,
        isTyping: true,
      });
    });

    socket.on("dm_typing_stop", ({ conversationId }) => {
      const user = connectedUsers.get(socket.id);
      if (!user?.userId || !conversationId) return;

      socket.to(`dm:${conversationId}`).emit("dm_typing_update", {
        conversationId: String(conversationId),
        userId: user.userId,
        username: user.username,
        isTyping: false,
      });
    });

    socket.on("typing_start", ({ username, channelId }) => {
      if (!username || !channelId) return;

      socket.to(channelId).emit("typing_update", {
        username,
        isTyping: true,
      });
    });

    socket.on("typing_stop", ({ username, channelId }) => {
      if (!username || !channelId) return;

      socket.to(channelId).emit("typing_update", {
        username,
        isTyping: false,
      });
    });

    socket.on("get_users", ({ channelId }) => {
      const users = [];

      for (const [socketId, userData] of connectedUsers.entries()) {
        if (userData.channelId === channelId) {
          users.push({
            socketId,
            username: userData.username,
            avatarUrl: userData.avatarUrl,
          });
        }
      }

      socket.emit("users_list", users);
    });

    socket.on("disconnect", async () => {
      const userData = connectedUsers.get(socket.id);

      if (userData?.channelId) {
        socket.to(userData.channelId).emit("typing_update", {
          username: userData.username,
          isTyping: false,
        });
      }

      if (userData?.activeDmConversationId && userData.userId) {
        socket.to(`dm:${userData.activeDmConversationId}`).emit("dm_typing_update", {
          conversationId: userData.activeDmConversationId,
          userId: userData.userId,
          username: userData.username,
          isTyping: false,
        });
      }

      const { wentOffline, userId: disconnectedUserId } = unregisterUserSocket(socket);
      connectedUsers.delete(socket.id);

      if (disconnectedUserId && wentOffline) {
        const lastSeen = new Date();

        try {
          await userRepository.updatePresence(disconnectedUserId, {
            status: "offline",
            lastSeen,
          });
          await broadcastUserPresence(io, disconnectedUserId, "offline", lastSeen);
        } catch (error) {
          console.warn("No se pudo actualizar presencia offline:", error.message);
        }
      }

      console.log("🔴 Cliente desconectado:", socket.id);
    });
  });
}
