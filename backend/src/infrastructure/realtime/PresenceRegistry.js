const userSockets = new Map();

function normalizeUserId(userId) {
  return String(userId ?? "");
}

export const presenceRegistry = {
  register(userId, socketId) {
    const normalizedUserId = normalizeUserId(userId);
    if (!normalizedUserId || !socketId) {
      return { becameOnline: false };
    }

    if (!userSockets.has(normalizedUserId)) {
      userSockets.set(normalizedUserId, new Set());
    }

    const sockets = userSockets.get(normalizedUserId);
    const becameOnline = sockets.size === 0;
    sockets.add(socketId);

    return { becameOnline };
  },

  unregister(userId, socketId) {
    const normalizedUserId = normalizeUserId(userId);
    const sockets = userSockets.get(normalizedUserId);

    if (!sockets) {
      return { wentOffline: false };
    }

    sockets.delete(socketId);

    if (sockets.size === 0) {
      userSockets.delete(normalizedUserId);
      return { wentOffline: true };
    }

    return { wentOffline: false };
  },

  isOnline(userId) {
    const sockets = userSockets.get(normalizeUserId(userId));
    return Boolean(sockets && sockets.size > 0);
  },

  getOnlineUserIds() {
    return [...userSockets.keys()];
  },

  getSocketIds(userId) {
    return userSockets.get(normalizeUserId(userId)) ?? new Set();
  },
};

export function applyLivePresenceToPeer(peer) {
  if (!peer?.id) return peer;

  const online = presenceRegistry.isOnline(peer.id);

  return {
    ...peer,
    status: online ? "online" : "offline",
    lastSeen: online ? null : peer.lastSeen ?? null,
  };
}

export function applyLivePresenceToConversation(conversation) {
  if (!conversation?.peer) return conversation;

  return {
    ...conversation,
    peer: applyLivePresenceToPeer(conversation.peer),
  };
}
