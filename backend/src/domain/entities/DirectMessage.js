import { ValidationError } from "../errors/AppError.js";
import { EntityId } from "../value-objects/EntityId.js";

export const DIRECT_MESSAGE_STATUS = {
  SENT: "sent",
  DELIVERED: "delivered",
  SEEN: "seen",
};

const STATUS_RANK = {
  [DIRECT_MESSAGE_STATUS.SENT]: 1,
  [DIRECT_MESSAGE_STATUS.DELIVERED]: 2,
  [DIRECT_MESSAGE_STATUS.SEEN]: 3,
};

export function canAdvanceDirectMessageStatus(currentStatus, nextStatus) {
  return (STATUS_RANK[nextStatus] ?? 0) > (STATUS_RANK[currentStatus] ?? 0);
}

export class DirectMessage {
  constructor({
    id = null,
    conversationId,
    senderId,
    content,
    status = DIRECT_MESSAGE_STATUS.SENT,
    deliveredAt = null,
    seenAt = null,
    createdAt = null,
  }) {
    this.id = id ? (id instanceof EntityId ? id : EntityId.create(id)) : null;
    this.conversationId = conversationId instanceof EntityId
      ? conversationId
      : EntityId.create(conversationId);
    this.senderId = String(senderId);
    this.content = content?.trim();
    this.status = status || DIRECT_MESSAGE_STATUS.SENT;
    this.deliveredAt = deliveredAt;
    this.seenAt = seenAt;
    this.createdAt = createdAt;

    this.validate();
  }

  validate() {
    if (!this.senderId) {
      throw new ValidationError("El remitente del mensaje directo es obligatorio.");
    }

    if (!this.content) {
      throw new ValidationError("El contenido del mensaje directo es obligatorio.");
    }

    if (!Object.values(DIRECT_MESSAGE_STATUS).includes(this.status)) {
      throw new ValidationError("Estado de mensaje directo inválido.");
    }
  }

  toPersistence() {
    return {
      _id: this.id?.value,
      conversationId: this.conversationId.value,
      senderId: this.senderId,
      content: this.content,
      status: this.status,
      deliveredAt: this.deliveredAt,
      seenAt: this.seenAt,
    };
  }

  static fromPersistence(document) {
    if (!document) return null;

    return new DirectMessage({
      id: document._id ?? document.id,
      conversationId: document.conversationId?._id ?? document.conversationId,
      senderId: document.senderId?._id ?? document.senderId,
      content: document.content,
      status: document.status ?? DIRECT_MESSAGE_STATUS.SENT,
      deliveredAt: document.deliveredAt ?? null,
      seenAt: document.seenAt ?? null,
      createdAt: document.createdAt,
    });
  }
}
