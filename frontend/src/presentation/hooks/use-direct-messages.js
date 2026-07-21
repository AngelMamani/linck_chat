import { useCallback, useEffect, useRef, useState } from "react";
import {
  getDirectMessagesUseCase,
  listDirectConversationsUseCase,
  openDirectConversationUseCase,
} from "../composition/container.js";
import { createAuthenticatedSocket } from "../../infrastructure/socket/appSocket.js";

const openConversationRequests = new Map();
const STATUS_RANK = {
  sent: 1,
  delivered: 2,
  seen: 3,
};

function openConversationOnce(targetUserId) {
  const key = String(targetUserId);

  if (openConversationRequests.has(key)) {
    return openConversationRequests.get(key);
  }

  const request = openDirectConversationUseCase
    .execute({ targetUserId })
    .finally(() => {
      openConversationRequests.delete(key);
    });

  openConversationRequests.set(key, request);
  return request;
}

function normalizeMessage(message) {
  return {
    id: String(message.id ?? message._id),
    conversationId: String(message.conversationId),
    senderId: String(message.senderId),
    senderUsername: message.senderUsername,
    senderName: message.senderName,
    senderAvatarUrl: message.senderAvatarUrl ?? null,
    content: message.content ?? message.mensaje ?? "",
    status: message.status ?? "sent",
    deliveredAt: message.deliveredAt ?? null,
    seenAt: message.seenAt ?? null,
    editedAt: message.editedAt ?? null,
    deletedForEveryone: Boolean(message.deletedForEveryone),
    deletedForMe: Boolean(message.deletedForMe),
    deletedAt: message.deletedAt ?? null,
    createdAt: message.createdAt ?? new Date().toISOString(),
    updatedAt: message.updatedAt ?? null,
    optimistic: Boolean(message.optimistic),
  };
}

function upsertMessage(currentMessages, incomingMessage) {
  const alreadyExists = currentMessages.some(
    (message) => String(message.id) === String(incomingMessage.id),
  );

  if (alreadyExists) {
    return currentMessages.map((message) =>
      String(message.id) === String(incomingMessage.id)
        ? { ...message, ...incomingMessage, optimistic: false }
        : message,
    );
  }

  const withoutOptimistic = currentMessages.filter(
    (message) =>
      !(
        message.optimistic &&
        String(message.senderId) === String(incomingMessage.senderId) &&
        message.content === incomingMessage.content
      ),
  );

  return [...withoutOptimistic, incomingMessage];
}

function applyStatusUpdate(currentMessages, update) {
  return currentMessages.map((message) => {
    if (String(message.id) !== String(update.id)) {
      return message;
    }

    const currentRank = STATUS_RANK[message.status] ?? 0;
    const nextRank = STATUS_RANK[update.status] ?? 0;

    if (nextRank <= currentRank) {
      return message;
    }

    return {
      ...message,
      status: update.status,
      deliveredAt: update.deliveredAt ?? message.deliveredAt,
      seenAt: update.seenAt ?? message.seenAt,
    };
  });
}

function updatePeerPresence(entity, userId, status, lastSeen) {
  if (!entity?.peer || String(entity.peer.id) !== String(userId)) {
    return entity;
  }

  return {
    ...entity,
    peer: {
      ...entity.peer,
      status,
      lastSeen,
    },
  };
}

function sortConversations(conversations) {
  return [...conversations].sort((left, right) => {
    const leftDate = new Date(left.lastMessageAt ?? left.updatedAt ?? 0).getTime();
    const rightDate = new Date(right.lastMessageAt ?? right.updatedAt ?? 0).getTime();
    return rightDate - leftDate;
  });
}

function enrichPeerFromMessages(conversation, messages, currentUserId) {
  if (!conversation) return conversation;

  if (conversation.peer?.username || conversation.peer?.name) {
    return conversation;
  }

  const peerMessage = messages.find(
    (message) =>
      String(message.senderId) !== String(currentUserId) &&
      (message.senderUsername || message.senderName),
  );

  if (!peerMessage) {
    return conversation;
  }

  return {
    ...conversation,
    peer: {
      ...conversation.peer,
      id: conversation.peer?.id ?? peerMessage.senderId,
      username: peerMessage.senderUsername ?? conversation.peer?.username,
      name: peerMessage.senderName ?? conversation.peer?.name,
      avatarUrl: peerMessage.senderAvatarUrl ?? conversation.peer?.avatarUrl ?? null,
    },
  };
}

function patchConversationPeer(conversations, conversationId, peer) {
  if (!peer?.username && !peer?.name) {
    return conversations;
  }

  return conversations.map((conversation) =>
    String(conversation.id) === String(conversationId)
      ? {
          ...conversation,
          peer: {
            ...conversation.peer,
            ...peer,
            id: peer.id ?? conversation.peer?.id,
          },
        }
      : conversation,
  );
}

function mergeTargetUserIntoPeer(peer, targetUser) {
  if (!targetUser) return peer;

  return {
    ...peer,
    id: targetUser.id ?? peer?.id,
    username: targetUser.username ?? peer?.username,
    name: targetUser.name ?? peer?.name,
    avatarUrl: targetUser.avatarUrl ?? peer?.avatarUrl ?? null,
    // La presencia se resuelve en vivo; no confiar en status del miembro.
    status: peer?.status ?? "offline",
    lastSeen: peer?.lastSeen ?? targetUser.lastSeen ?? null,
  };
}

function applyOnlineSetToConversations(conversations, onlineSet) {
  return conversations.map((conversation) => {
    if (!conversation.peer?.id) return conversation;

    const online = onlineSet.has(String(conversation.peer.id));

    return {
      ...conversation,
      peer: {
        ...conversation.peer,
        status: online ? "online" : "offline",
        lastSeen: online ? null : conversation.peer.lastSeen ?? null,
      },
    };
  });
}

function applyOnlineSetToConversation(conversation, onlineSet) {
  if (!conversation?.peer?.id) return conversation;

  const online = onlineSet.has(String(conversation.peer.id));

  return {
    ...conversation,
    peer: {
      ...conversation.peer,
      status: online ? "online" : "offline",
      lastSeen: online ? null : conversation.peer.lastSeen ?? null,
    },
  };
}

export function useDirectMessages({ currentUser, activeConversationId, activeTargetUser }) {
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [error, setError] = useState("");
  const [isLoadingConversations, setIsLoadingConversations] = useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const socketRef = useRef(null);
  const activeConversationIdRef = useRef(activeConversationId);
  const loadedConversationIdRef = useRef(null);
  const onlineUserIdsRef = useRef(new Set());
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  useEffect(() => {
    activeConversationIdRef.current =
      activeConversationId || activeConversation?.id || null;
  }, [activeConversation?.id, activeConversationId]);

  const refreshConversations = useCallback(async () => {
    const loadedConversations = await listDirectConversationsUseCase.execute();
    const withPresence = applyOnlineSetToConversations(
      loadedConversations,
      onlineUserIdsRef.current,
    );
    setConversations(withPresence);
    return withPresence;
  }, []);

  const applyPresenceUpdate = useCallback((userId, status, lastSeen) => {
    const normalizedId = String(userId);

    if (status === "online") {
      onlineUserIdsRef.current.add(normalizedId);
    } else {
      onlineUserIdsRef.current.delete(normalizedId);
    }

    setConversations((currentConversations) =>
      currentConversations.map((conversation) =>
        updatePeerPresence(conversation, userId, status, lastSeen),
      ),
    );

    setActiveConversation((currentConversation) =>
      updatePeerPresence(currentConversation, userId, status, lastSeen),
    );
  }, []);

  const applyUnreadUpdate = useCallback((conversationId, unreadCount) => {
    setConversations((currentConversations) =>
      currentConversations.map((conversation) =>
        String(conversation.id) === String(conversationId)
          ? { ...conversation, unreadCount }
          : conversation,
      ),
    );
  }, []);

  const applyPresenceSnapshot = useCallback((onlineUserIds = []) => {
    const onlineSet = new Set(onlineUserIds.map((id) => String(id)));
    onlineUserIdsRef.current = onlineSet;

    setConversations((currentConversations) =>
      applyOnlineSetToConversations(currentConversations, onlineSet),
    );

    setActiveConversation((currentConversation) =>
      applyOnlineSetToConversation(currentConversation, onlineSet),
    );
  }, []);

  useEffect(() => {
    if (!currentUser?.id) return undefined;

    let isActive = true;

    refreshConversations()
      .then(() => {
        if (!isActive) return;
        socketRef.current?.emit("request_presence_snapshot");
      })
      .catch((currentError) => {
        if (isActive) setError(currentError.message);
      })
      .finally(() => {
        if (isActive) setIsLoadingConversations(false);
      });

    return () => {
      isActive = false;
    };
  }, [currentUser?.id, refreshConversations]);

  useEffect(() => {
    if (!currentUser?.id) return undefined;

    const socket = createAuthenticatedSocket();
    socketRef.current = socket;

    const onConnect = () => {
      setIsSocketConnected(true);
      socket.emit("join_user", {
        username: currentUser.username,
        avatarUrl: currentUser.avatarUrl,
      });

      if (activeConversationIdRef.current) {
        socket.emit("join_dm", {
          conversationId: activeConversationIdRef.current,
        });
      }
    };

    socket.on("connect", onConnect);

    socket.on("receive_dm", (data) => {
      const incomingMessage = normalizeMessage(data);
      const activeId = activeConversationIdRef.current;
      const isActiveConversation =
        Boolean(activeId) &&
        String(incomingMessage.conversationId) === String(activeId);
      const isOwnMessage = String(incomingMessage.senderId) === String(currentUser.id);
      const isIncoming = !isOwnMessage;

      setMessages((currentMessages) => {
        const belongsToOpenChat =
          isActiveConversation ||
          currentMessages.some(
            (message) =>
              String(message.conversationId) === String(incomingMessage.conversationId),
          );

        // Tus mensajes siempre se insertan si el chat abierto es ese
        if (isOwnMessage && isActiveConversation) {
          return upsertMessage(currentMessages, incomingMessage);
        }

        if (!belongsToOpenChat) {
          return currentMessages;
        }

        return upsertMessage(currentMessages, incomingMessage);
      });

      if (isOwnMessage || isActiveConversation) {
        activeConversationIdRef.current = incomingMessage.conversationId;
      }

      setConversations((currentConversations) => {
        const existing = currentConversations.find(
          (conversation) => String(conversation.id) === String(incomingMessage.conversationId),
        );

        if (!existing) {
          refreshConversations().catch(() => {});
          return currentConversations;
        }

        const nextConversations = sortConversations(
          currentConversations.map((conversation) => {
            if (String(conversation.id) !== String(incomingMessage.conversationId)) {
              return conversation;
            }

            const unreadCount =
              isActiveConversation || !isIncoming
                ? conversation.unreadCount ?? 0
                : (conversation.unreadCount ?? 0) + 1;

            const peerNeedsProfile = !conversation.peer?.username && !conversation.peer?.name;
            const peerFromMessage =
              isIncoming && peerNeedsProfile
                ? {
                    id: incomingMessage.senderId,
                    username: incomingMessage.senderUsername,
                    name: incomingMessage.senderName,
                    avatarUrl: incomingMessage.senderAvatarUrl,
                  }
                : null;

            return {
              ...conversation,
              peer: peerFromMessage
                ? { ...conversation.peer, ...peerFromMessage }
                : conversation.peer,
              lastMessageAt: incomingMessage.createdAt,
              lastMessagePreview: incomingMessage.deletedForEveryone
                ? "Mensaje eliminado"
                : incomingMessage.content,
              lastSenderId: incomingMessage.senderId,
              lastMessageId: String(incomingMessage.id),
              lastMessageStatus: incomingMessage.status ?? "sent",
              unreadCount: isActiveConversation || isOwnMessage ? 0 : unreadCount,
            };
          }),
        );

        return applyOnlineSetToConversations(nextConversations, onlineUserIdsRef.current);
      });

      if (isActiveConversation && isIncoming) {
        setActiveConversation((currentConversation) =>
          applyOnlineSetToConversation(
            enrichPeerFromMessages(
              currentConversation,
              [incomingMessage],
              currentUser.id,
            ),
            onlineUserIdsRef.current,
          ),
        );
      }

      if (isActiveConversation || isOwnMessage) {
        applyUnreadUpdate(incomingMessage.conversationId, 0);
      }
    });

    socket.on("dm_message_updated", (data) => {
      const updatedMessage = normalizeMessage(data);

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          String(message.id) === String(updatedMessage.id)
            ? { ...message, ...updatedMessage, optimistic: false }
            : message,
        ),
      );
    });

    socket.on("dm_message_deleted", (payload) => {
      if (payload.mode === "me") {
        setMessages((currentMessages) =>
          currentMessages.filter((message) => String(message.id) !== String(payload.messageId)),
        );
        return;
      }

      const updatedMessage = normalizeMessage(payload.message);

      setMessages((currentMessages) =>
        currentMessages.map((message) =>
          String(message.id) === String(updatedMessage.id)
            ? { ...message, ...updatedMessage, optimistic: false }
            : message,
        ),
      );
    });

    socket.on("dm_status_update", (update) => {
      if (!update?.id) return;

      setMessages((currentMessages) => applyStatusUpdate(currentMessages, update));

      setConversations((currentConversations) =>
        currentConversations.map((conversation) => {
          if (String(conversation.id) !== String(update.conversationId)) {
            return conversation;
          }

          const isLastMessage =
            !conversation.lastMessageId ||
            String(conversation.lastMessageId) === String(update.id) ||
            (String(conversation.lastMessageId).startsWith("temp-") &&
              String(conversation.lastSenderId) === String(update.senderId));

          if (!isLastMessage) {
            return conversation;
          }

          const currentRank = STATUS_RANK[conversation.lastMessageStatus] ?? 0;
          const nextRank = STATUS_RANK[update.status] ?? 0;

          if (nextRank <= currentRank) {
            return conversation;
          }

          return {
            ...conversation,
            lastMessageId: String(update.id),
            lastMessageStatus: update.status,
          };
        }),
      );
    });

    socket.on("dm_unread_update", ({ conversationId, unreadCount }) => {
      applyUnreadUpdate(conversationId, unreadCount);
    });

    socket.on("user_presence_update", ({ userId, status, lastSeen }) => {
      applyPresenceUpdate(userId, status, lastSeen);
    });

    socket.on("presence_snapshot", ({ onlineUserIds = [] }) => {
      applyPresenceSnapshot(onlineUserIds);
    });

    socket.on("dm_typing_update", (payload) => {
      if (String(payload.conversationId) !== String(activeConversationIdRef.current)) {
        return;
      }

      if (String(payload.userId) === String(currentUser.id)) {
        return;
      }

      setPeerTyping(Boolean(payload.isTyping));
    });

    socket.on("error_message", (data) => {
      setError(data.message ?? "Error en la conexión del socket");
    });

    socket.on("disconnect", () => {
      setIsSocketConnected(false);
      setPeerTyping(false);
    });

    return () => {
      if (activeConversationIdRef.current) {
        socket.emit("leave_dm", {
          conversationId: activeConversationIdRef.current,
        });
      }

      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setIsSocketConnected(false);
      setPeerTyping(false);
    };
  }, [
    applyPresenceSnapshot,
    applyPresenceUpdate,
    applyUnreadUpdate,
    currentUser,
    refreshConversations,
  ]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket || !isSocketConnected) return undefined;

    const conversationId = activeConversationId || activeConversation?.id;

    if (!conversationId) {
      setPeerTyping(false);
      return undefined;
    }

    activeConversationIdRef.current = conversationId;
    socket.emit("join_dm", { conversationId });
    applyUnreadUpdate(conversationId, 0);
    setPeerTyping(false);

    return () => {
      socket.emit("leave_dm", { conversationId });
      if (isTypingRef.current) {
        socket.emit("dm_typing_stop", { conversationId });
        isTypingRef.current = false;
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = null;
      }
      setPeerTyping(false);
    };
  }, [activeConversation?.id, activeConversationId, applyUnreadUpdate, isSocketConnected]);

  useEffect(() => {
    if (!currentUser?.id) return undefined;

    let isActive = true;

    async function loadConversation() {
      setError("");

      if (activeConversationId) {
        const alreadyLoaded =
          String(loadedConversationIdRef.current) === String(activeConversationId);

        if (!alreadyLoaded) {
          setIsLoadingMessages(true);
        }

        try {
          const data = await getDirectMessagesUseCase.execute({
            conversationId: activeConversationId,
          });

          if (!isActive) return;

          const normalizedMessages = (data.messages ?? []).map(normalizeMessage);
          const enrichedConversation = applyOnlineSetToConversation(
            enrichPeerFromMessages(
              {
                ...data.conversation,
                peer: mergeTargetUserIntoPeer(data.conversation?.peer, activeTargetUser),
              },
              normalizedMessages,
              currentUser.id,
            ),
            onlineUserIdsRef.current,
          );

          loadedConversationIdRef.current = String(activeConversationId);
          activeConversationIdRef.current = activeConversationId;
          setActiveConversation(enrichedConversation);
          setMessages((currentMessages) => {
            // Nunca borrar mensajes optimistas/propios al recargar
            const serverMessages = normalizedMessages;
            const optimisticMessages = currentMessages.filter((message) => message.optimistic);

            if (!alreadyLoaded && optimisticMessages.length === 0) {
              return serverMessages;
            }

            const merged = [...serverMessages];

            for (const localMessage of currentMessages) {
              const exists = merged.some(
                (message) => String(message.id) === String(localMessage.id),
              );

              if (exists) continue;

              if (localMessage.optimistic) {
                const confirmed = merged.some(
                  (message) =>
                    String(message.senderId) === String(localMessage.senderId) &&
                    message.content === localMessage.content,
                );

                if (!confirmed) {
                  merged.push(localMessage);
                }
              }
            }

            return merged;
          });
          setConversations((currentConversations) => {
            const lastMessage = normalizedMessages[normalizedMessages.length - 1];

            return applyOnlineSetToConversations(
              patchConversationPeer(
                currentConversations,
                activeConversationId,
                enrichedConversation.peer,
              ).map((conversation) =>
                String(conversation.id) === String(activeConversationId) && lastMessage
                  ? {
                      ...conversation,
                      lastMessageId: String(lastMessage.id),
                      lastMessageStatus: lastMessage.status ?? "sent",
                      lastSenderId: String(lastMessage.senderId),
                      lastMessagePreview: lastMessage.deletedForEveryone
                        ? "Mensaje eliminado"
                        : lastMessage.content,
                      lastMessageAt: lastMessage.createdAt,
                    }
                  : conversation,
              ),
              onlineUserIdsRef.current,
            );
          });
          applyUnreadUpdate(activeConversationId, 0);
        } catch (currentError) {
          if (isActive) setError(currentError.message);
        } finally {
          if (isActive) setIsLoadingMessages(false);
        }

        return;
      }

      if (activeTargetUser?.id) {
        setIsLoadingMessages(true);

        try {
          const conversation = await openConversationOnce(activeTargetUser.id);

          if (!isActive) return;

          const data = await getDirectMessagesUseCase.execute({
            conversationId: conversation.id,
          });

          if (!isActive) return;

          const normalizedMessages = (data.messages ?? []).map(normalizeMessage);
          const enrichedConversation = applyOnlineSetToConversation(
            enrichPeerFromMessages(
              {
                ...data.conversation,
                peer: mergeTargetUserIntoPeer(data.conversation?.peer, activeTargetUser),
              },
              normalizedMessages,
              currentUser.id,
            ),
            onlineUserIdsRef.current,
          );

          loadedConversationIdRef.current = String(conversation.id);
          activeConversationIdRef.current = conversation.id;
          setActiveConversation(enrichedConversation);
          setConversations((currentConversations) => {
            const withPeer = applyOnlineSetToConversations(
              patchConversationPeer(
                currentConversations,
                conversation.id,
                enrichedConversation.peer,
              ),
              onlineUserIdsRef.current,
            );

            const alreadyExists = withPeer.some(
              (item) => String(item.id) === String(conversation.id),
            );

            return alreadyExists ? withPeer : [enrichedConversation, ...withPeer];
          });

          setMessages(normalizedMessages);
          applyUnreadUpdate(conversation.id, 0);
        } catch (currentError) {
          if (isActive) setError(currentError.message);
        } finally {
          if (isActive) setIsLoadingMessages(false);
        }

        return;
      }

      loadedConversationIdRef.current = null;
      setActiveConversation(null);
      setMessages([]);
      setIsLoadingMessages(false);
    }

    loadConversation();

    return () => {
      isActive = false;
    };
  }, [activeConversationId, activeTargetUser?.id, applyUnreadUpdate, currentUser?.id]);

  function notifyTyping(isTyping) {
    const conversationId = activeConversation?.id || activeConversationId;
    if (!socketRef.current || !conversationId) return;

    if (isTyping) {
      if (!isTypingRef.current) {
        socketRef.current.emit("dm_typing_start", { conversationId });
        isTypingRef.current = true;
      }

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current?.emit("dm_typing_stop", { conversationId });
        isTypingRef.current = false;
        typingTimeoutRef.current = null;
      }, 1400);

      return;
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    if (isTypingRef.current) {
      socketRef.current.emit("dm_typing_stop", { conversationId });
      isTypingRef.current = false;
    }
  }

  async function sendMessage(content) {
    if (!activeConversation?.id || !content.trim()) return;

    if (!socketRef.current || !isSocketConnected) {
      setError("No hay conexión activa con el socket");
      return;
    }

    const trimmedContent = content.trim();
    const conversationId = String(activeConversation.id);

    activeConversationIdRef.current = conversationId;
    loadedConversationIdRef.current = conversationId;
    notifyTyping(false);

    const optimisticMessage = normalizeMessage({
      id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      conversationId,
      senderId: String(currentUser.id),
      senderUsername: currentUser.username,
      senderName: currentUser.name,
      senderAvatarUrl: currentUser.avatarUrl ?? null,
      content: trimmedContent,
      status: "sent",
      createdAt: new Date().toISOString(),
      optimistic: true,
    });

    setMessages((currentMessages) => [...currentMessages, optimisticMessage]);
    setConversations((currentConversations) =>
      sortConversations(
        currentConversations.map((conversation) =>
          String(conversation.id) === conversationId
            ? {
                ...conversation,
                lastMessageAt: optimisticMessage.createdAt,
                lastMessagePreview: trimmedContent,
                lastSenderId: String(currentUser.id),
                lastMessageId: String(optimisticMessage.id),
                lastMessageStatus: "sent",
              }
            : conversation,
        ),
      ),
    );

    socketRef.current.emit("send_dm", {
      conversationId,
      content: trimmedContent,
    });
  }

  function editMessage(messageId, content) {
    if (!socketRef.current || !isSocketConnected || !content?.trim()) return;

    socketRef.current.emit("edit_dm", {
      messageId,
      content: content.trim(),
    });
  }

  function deleteMessage(messageId, mode = "me") {
    if (!socketRef.current || !isSocketConnected) return;

    if (mode === "me") {
      setMessages((currentMessages) =>
        currentMessages.filter((message) => String(message.id) !== String(messageId)),
      );
    }

    socketRef.current.emit("delete_dm", {
      messageId,
      mode,
    });
  }

  const totalUnreadCount = conversations.reduce(
    (total, conversation) => total + (conversation.unreadCount ?? 0),
    0,
  );

  return {
    conversations,
    messages,
    activeConversation,
    error,
    isLoadingConversations,
    isLoadingMessages,
    isSocketConnected,
    peerTyping,
    totalUnreadCount,
    sendMessage,
    editMessage,
    deleteMessage,
    notifyTyping,
    refreshConversations,
    setActiveConversation,
  };
}
