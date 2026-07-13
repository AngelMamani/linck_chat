import {
  EntityId,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "../../../domain/index.js";
import { DirectConversation } from "../../../domain/entities/DirectConversation.js";
import {
  DIRECT_MESSAGE_STATUS,
  DirectMessage,
} from "../../../domain/entities/DirectMessage.js";
import {
  toDirectConversationDto,
  toDirectMessageSocketDto,
  toDirectMessageStatusDto,
} from "../../dto/DirectMessageDto.js";
import {
  applyLivePresenceToConversation,
  applyLivePresenceToPeer,
} from "../../../infrastructure/realtime/PresenceRegistry.js";

function mapUserToPeer(user) {
  if (!user) return null;

  return applyLivePresenceToPeer({
    id: String(user._id ?? user.id),
    name: user.name ?? null,
    username: user.username ?? null,
    avatarUrl: user.avatarUrl ?? null,
    status: user.status ?? null,
    lastSeen: user.lastSeen ?? null,
  });
}

async function enrichConversationDto(
  conversation,
  currentUserId,
  userRepository,
  knownPeer = null,
) {
  const dto = toDirectConversationDto(conversation, currentUserId);
  const normalizedCurrentUserId = String(currentUserId);

  if (knownPeer?.username || knownPeer?.name) {
    dto.peer = applyLivePresenceToPeer({
      ...dto.peer,
      ...mapUserToPeer(knownPeer),
      id: String(dto.peer?.id ?? knownPeer._id ?? knownPeer.id),
    });
    return applyLivePresenceToConversation(dto);
  }

  if (dto.peer?.username || dto.peer?.name) {
    return applyLivePresenceToConversation(dto);
  }

  const peerCandidates = [
    dto.peer?.id,
    ...(dto.participantIds ?? []).filter(
      (participantId) => String(participantId) !== normalizedCurrentUserId,
    ),
  ]
    .map((value) => String(value))
    .filter(Boolean);

  for (const peerId of peerCandidates) {
    const user = await userRepository.findById(peerId);

    if (user?.username || user?.name) {
      dto.peer = mapUserToPeer(user);
      return applyLivePresenceToConversation(dto);
    }
  }

  return applyLivePresenceToConversation(dto);
}

function resolveMessageSender(sender) {
  if (!sender) return null;

  if (sender.username || sender.name) {
    return sender;
  }

  if (sender._id || sender.id) {
    return { _id: sender._id ?? sender.id, id: sender._id ?? sender.id };
  }

  return { _id: sender, id: sender };
}

export class ListDirectConversationsUseCase {
  constructor(directConversationRepository, userRepository) {
    this.directConversationRepository = directConversationRepository;
    this.userRepository = userRepository;
  }

  async execute({ userId }) {
    EntityId.create(userId);

    const conversations = await this.directConversationRepository.findByUserId(userId);
    const enrichedConversations = await Promise.all(
      conversations.map((conversation) =>
        enrichConversationDto(conversation, userId, this.userRepository),
      ),
    );

    return {
      total: enrichedConversations.length,
      conversations: enrichedConversations,
    };
  }
}

export class GetOrCreateDirectConversationUseCase {
  constructor(directConversationRepository, userRepository) {
    this.directConversationRepository = directConversationRepository;
    this.userRepository = userRepository;
  }

  async execute({ userId, targetUserId }) {
    EntityId.create(userId);
    EntityId.create(targetUserId);

    if (String(userId) === String(targetUserId)) {
      throw new ValidationError("No puedes iniciar un mensaje directo contigo mismo.");
    }

    const targetUser = await this.userRepository.findById(targetUserId);

    if (!targetUser) {
      throw new NotFoundError("Usuario no encontrado.");
    }

    const conversation = await this.directConversationRepository.getOrCreateByParticipantPair(
      userId,
      targetUserId,
    );

    const populatedConversation = await this.directConversationRepository.findById(
      conversation._id ?? conversation.id,
    );

    const conversationDto = await enrichConversationDto(
      populatedConversation ?? conversation,
      userId,
      this.userRepository,
      targetUser,
    );

    if (!conversationDto.peer?.username && !conversationDto.peer?.name) {
      conversationDto.peer = mapUserToPeer(targetUser);
    }

    return {
      conversation: conversationDto,
    };
  }
}

export class GetDirectMessagesUseCase {
  constructor(directConversationRepository, directMessageRepository, userRepository) {
    this.directConversationRepository = directConversationRepository;
    this.directMessageRepository = directMessageRepository;
    this.userRepository = userRepository;
  }

  async execute({ userId, conversationId, limit = 50 }) {
    EntityId.create(userId);
    EntityId.create(conversationId);

    const conversation = await this.directConversationRepository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundError("Conversación directa no encontrada.");
    }

    const conversationEntity = DirectConversation.fromPersistence(conversation);

    if (!conversationEntity.includesUser(userId)) {
      throw new ForbiddenError("No tienes acceso a esta conversación directa.");
    }

    const parsedLimit = Number(limit) || 50;
    const messages = await this.directMessageRepository.findByConversationId(
      conversationId,
      parsedLimit,
      userId,
    );

    const conversationDto = await enrichConversationDto(
      conversation,
      userId,
      this.userRepository,
    );

    const enrichedMessages = await Promise.all(
      messages.map(async (message) => {
        let sender = resolveMessageSender(message.senderId);

        if (!sender?.username && !sender?.name) {
          const senderId = sender?._id ?? sender?.id ?? message.senderId;
          sender = (await this.userRepository.findById(senderId)) ?? sender;
        }

        return toDirectMessageSocketDto({
          savedMessage: message,
          conversationId,
          sender,
          recipientId: conversationEntity.getPeerId(message.senderId?._id ?? message.senderId),
        });
      }),
    );

    return {
      total: enrichedMessages.length,
      conversation: conversationDto,
      messages: enrichedMessages,
    };
  }
}

export class SendDirectMessageUseCase {
  constructor(directConversationRepository, directMessageRepository, userRepository) {
    this.directConversationRepository = directConversationRepository;
    this.directMessageRepository = directMessageRepository;
    this.userRepository = userRepository;
  }

  async execute({ userId, conversationId, content }) {
    EntityId.create(userId);
    EntityId.create(conversationId);

    if (!content?.trim()) {
      throw new ValidationError("El contenido del mensaje es obligatorio.");
    }

    const conversation = await this.directConversationRepository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundError("Conversación directa no encontrada.");
    }

    const conversationEntity = DirectConversation.fromPersistence(conversation);

    if (!conversationEntity.includesUser(userId)) {
      throw new ForbiddenError("No tienes acceso a esta conversación directa.");
    }

    const sender = await this.userRepository.findById(userId);

    if (!sender) {
      throw new NotFoundError("Usuario remitente no encontrado.");
    }

    const messageEntity = new DirectMessage({
      conversationId,
      senderId: userId,
      content,
      status: DIRECT_MESSAGE_STATUS.SENT,
    });

    const savedMessage = await this.directMessageRepository.create(
      messageEntity.toPersistence(),
    );

    await this.directConversationRepository.updateMetadata(conversationId, {
      lastMessageAt: savedMessage.createdAt ?? new Date(),
      lastMessagePreview: content.trim().slice(0, 240),
      lastSenderId: userId,
    });

    const recipientId = conversationEntity.getPeerId(userId);

    if (recipientId) {
      await this.directConversationRepository.incrementUnread(conversationId, recipientId);
    }

    return toDirectMessageSocketDto({
      savedMessage,
      conversationId,
      sender,
      recipientId,
    });
  }
}

export class AdvanceDirectMessageStatusUseCase {
  constructor(directConversationRepository, directMessageRepository) {
    this.directConversationRepository = directConversationRepository;
    this.directMessageRepository = directMessageRepository;
  }

  async execute({ userId, conversationId, status }) {
    EntityId.create(userId);
    EntityId.create(conversationId);

    if (![DIRECT_MESSAGE_STATUS.DELIVERED, DIRECT_MESSAGE_STATUS.SEEN].includes(status)) {
      throw new ValidationError("Estado de mensaje no válido.");
    }

    const conversation = await this.directConversationRepository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundError("Conversación directa no encontrada.");
    }

    const conversationEntity = DirectConversation.fromPersistence(conversation);

    if (!conversationEntity.includesUser(userId)) {
      throw new ForbiddenError("No tienes acceso a esta conversación directa.");
    }

    const updates = await this.directMessageRepository.advanceConversationStatus({
      conversationId,
      viewerUserId: userId,
      status,
    });

    return {
      conversationId: String(conversationId),
      status,
      updates: updates.map(toDirectMessageStatusDto),
      peerId: conversationEntity.getPeerId(userId),
    };
  }
}

export class EditDirectMessageUseCase {
  constructor(directConversationRepository, directMessageRepository, userRepository) {
    this.directConversationRepository = directConversationRepository;
    this.directMessageRepository = directMessageRepository;
    this.userRepository = userRepository;
  }

  async execute({ userId, messageId, content }) {
    EntityId.create(userId);
    EntityId.create(messageId);

    if (!content?.trim()) {
      throw new ValidationError("El contenido del mensaje es obligatorio.");
    }

    const message = await this.directMessageRepository.findById(messageId);

    if (!message) {
      throw new NotFoundError("Mensaje no encontrado.");
    }

    if (message.deletedForEveryone) {
      throw new ValidationError("No puedes editar un mensaje eliminado.");
    }

    if (String(message.senderId?._id ?? message.senderId) !== String(userId)) {
      throw new ForbiddenError("Solo puedes editar tus propios mensajes.");
    }

    const conversation = await this.directConversationRepository.findById(message.conversationId);

    if (!conversation) {
      throw new NotFoundError("Conversación directa no encontrada.");
    }

    const conversationEntity = DirectConversation.fromPersistence(conversation);

    if (!conversationEntity.includesUser(userId)) {
      throw new ForbiddenError("No tienes acceso a esta conversación directa.");
    }

    const updatedMessage = await this.directMessageRepository.updateContent(
      messageId,
      content.trim(),
    );

    const sender = updatedMessage.senderId?.username
      ? updatedMessage.senderId
      : await this.userRepository.findById(userId);

    return toDirectMessageSocketDto({
      savedMessage: updatedMessage,
      conversationId: message.conversationId,
      sender,
      recipientId: conversationEntity.getPeerId(userId),
    });
  }
}

export class DeleteDirectMessageUseCase {
  constructor(directConversationRepository, directMessageRepository, userRepository) {
    this.directConversationRepository = directConversationRepository;
    this.directMessageRepository = directMessageRepository;
    this.userRepository = userRepository;
  }

  async execute({ userId, messageId, mode = "me" }) {
    EntityId.create(userId);
    EntityId.create(messageId);

    if (!["me", "everyone"].includes(mode)) {
      throw new ValidationError("Modo de eliminación no válido.");
    }

    const message = await this.directMessageRepository.findById(messageId);

    if (!message) {
      throw new NotFoundError("Mensaje no encontrado.");
    }

    const conversation = await this.directConversationRepository.findById(message.conversationId);

    if (!conversation) {
      throw new NotFoundError("Conversación directa no encontrada.");
    }

    const conversationEntity = DirectConversation.fromPersistence(conversation);

    if (!conversationEntity.includesUser(userId)) {
      throw new ForbiddenError("No tienes acceso a esta conversación directa.");
    }

    const senderId = String(message.senderId?._id ?? message.senderId);

    if (mode === "everyone" && senderId !== String(userId)) {
      throw new ForbiddenError("Solo puedes eliminar para todos tus propios mensajes.");
    }

    const updatedMessage =
      mode === "everyone"
        ? await this.directMessageRepository.deleteForEveryone(messageId)
        : await this.directMessageRepository.deleteForUser(messageId, userId);

    const sender = updatedMessage.senderId?.username
      ? updatedMessage.senderId
      : await this.userRepository.findById(senderId);

    return {
      mode,
      message: toDirectMessageSocketDto({
        savedMessage: updatedMessage,
        conversationId: message.conversationId,
        sender,
        recipientId: conversationEntity.getPeerId(senderId),
        deletedForMe: mode === "me",
      }),
      peerId: conversationEntity.getPeerId(userId),
    };
  }
}
