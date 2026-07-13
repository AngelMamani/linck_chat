export function toDirectMessageSocketDto({
  savedMessage,
  conversationId,
  sender,
  recipientId,
  deletedForMe = false,
}) {
  const senderId = sender?._id ?? sender?.id ?? savedMessage.senderId?._id ?? savedMessage.senderId;
  const deletedForEveryone = Boolean(savedMessage.deletedForEveryone);

  return {
    id: String(savedMessage._id ?? savedMessage.id),
    _id: String(savedMessage._id ?? savedMessage.id),
    conversationId: String(conversationId),
    senderId: String(senderId),
    senderUsername: sender?.username ?? null,
    senderName: sender?.name ?? sender?.username ?? null,
    senderAvatarUrl: sender?.avatarUrl ?? null,
    recipientId: recipientId ? String(recipientId) : null,
    content: deletedForEveryone ? "" : savedMessage.content,
    mensaje: deletedForEveryone ? "" : savedMessage.content,
    status: savedMessage.status ?? "sent",
    deliveredAt: savedMessage.deliveredAt ?? null,
    seenAt: savedMessage.seenAt ?? null,
    editedAt: savedMessage.editedAt ?? null,
    deletedForEveryone,
    deletedForMe,
    deletedAt: savedMessage.deletedAt ?? null,
    createdAt: savedMessage.createdAt,
    updatedAt: savedMessage.updatedAt ?? null,
    hora: new Date(savedMessage.createdAt ?? Date.now()).toLocaleTimeString(),
  };
}

export function toDirectMessageStatusDto(update) {
  return {
    id: String(update.id ?? update._id),
    conversationId: String(update.conversationId),
    senderId: String(update.senderId),
    status: update.status,
    deliveredAt: update.deliveredAt ?? null,
    seenAt: update.seenAt ?? null,
  };
}

function resolveParticipantId(participant) {
  if (!participant) return "";
  if (typeof participant === "string" || typeof participant === "number") {
    return String(participant);
  }
  return String(participant._id ?? participant.id ?? "");
}

export function toDirectConversationDto(conversation, currentUserId) {
  const participantDocs = conversation.participantIds ?? [];
  const normalizedCurrentUserId = resolveParticipantId(currentUserId);
  const peer =
    participantDocs.find(
      (participant) => resolveParticipantId(participant) !== normalizedCurrentUserId,
    ) ?? null;

  const hasPeerProfile = Boolean(peer?.username || peer?.name);

  const peerUser = hasPeerProfile
    ? {
        id: resolveParticipantId(peer),
        name: peer.name,
        username: peer.username,
        avatarUrl: peer.avatarUrl ?? null,
        status: peer.status,
        lastSeen: peer.lastSeen,
      }
    : peer
      ? { id: resolveParticipantId(peer) }
      : null;

  const unreadCounts = conversation.unreadCounts;
  let unreadCount = 0;

  if (unreadCounts instanceof Map) {
    unreadCount = unreadCounts.get(normalizedCurrentUserId) ?? 0;
  } else if (unreadCounts && typeof unreadCounts === "object") {
    unreadCount = unreadCounts[normalizedCurrentUserId] ?? 0;
  }

  return {
    id: String(conversation._id ?? conversation.id),
    participantIds: participantDocs.map((participant) => resolveParticipantId(participant)),
    peer: peerUser,
    lastMessageAt: conversation.lastMessageAt,
    lastMessagePreview: conversation.lastMessagePreview ?? "",
    lastSenderId: conversation.lastSenderId ? String(conversation.lastSenderId) : null,
    unreadCount: Number(unreadCount) || 0,
    updatedAt: conversation.updatedAt,
    createdAt: conversation.createdAt,
  };
}
