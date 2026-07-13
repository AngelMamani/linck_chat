import { ValidationError } from "../errors/AppError.js";
import { EntityId } from "../value-objects/EntityId.js";

export function normalizeParticipantId(participant) {
  if (!participant) return "";

  if (typeof participant === "string" || typeof participant === "number") {
    return String(participant);
  }

  if (typeof participant === "object") {
    return String(participant._id ?? participant.id ?? "");
  }

  return String(participant);
}

export function buildParticipantPair(userIdA, userIdB) {
  const normalizedA = normalizeParticipantId(userIdA);
  const normalizedB = normalizeParticipantId(userIdB);

  if (!normalizedA || !normalizedB) {
    throw new ValidationError("Los participantes de la conversación son obligatorios.");
  }

  if (normalizedA === normalizedB) {
    throw new ValidationError("No puedes iniciar un mensaje privado contigo mismo.");
  }

  return [normalizedA, normalizedB].sort();
}

export class DirectConversation {
  constructor({
    id = null,
    participantIds = [],
    lastMessageAt = null,
    lastMessagePreview = "",
    lastSenderId = null,
    createdAt = null,
    updatedAt = null,
  }) {
    this.id = id ? (id instanceof EntityId ? id : EntityId.create(id)) : null;
    this.participantIds = participantIds.map((participantId) =>
      normalizeParticipantId(participantId),
    );
    this.lastMessageAt = lastMessageAt;
    this.lastMessagePreview = lastMessagePreview ?? "";
    this.lastSenderId = lastSenderId
      ? normalizeParticipantId(lastSenderId)
      : null;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;

    this.validate();
  }

  validate() {
    if (this.participantIds.length !== 2) {
      throw new ValidationError("Una conversación privada requiere exactamente dos participantes.");
    }
  }

  includesUser(userId) {
    const normalizedUserId = normalizeParticipantId(userId);
    return this.participantIds.includes(normalizedUserId);
  }

  getPeerId(userId) {
    const normalizedUserId = normalizeParticipantId(userId);
    return this.participantIds.find((participantId) => participantId !== normalizedUserId) ?? null;
  }

  toPersistence() {
    return {
      _id: this.id?.value,
      participantIds: this.participantIds,
      lastMessageAt: this.lastMessageAt,
      lastMessagePreview: this.lastMessagePreview,
      lastSenderId: this.lastSenderId,
    };
  }

  static fromPersistence(document) {
    if (!document) return null;

    return new DirectConversation({
      id: document._id ?? document.id,
      participantIds: document.participantIds,
      lastMessageAt: document.lastMessageAt,
      lastMessagePreview: document.lastMessagePreview,
      lastSenderId: document.lastSenderId,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }
}
