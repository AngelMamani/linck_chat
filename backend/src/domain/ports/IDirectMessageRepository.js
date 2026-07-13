export class IDirectMessageRepository {
  async findByConversationId(conversationId, limit = 50, viewerUserId = null) {
    throw new Error("IDirectMessageRepository.findByConversationId no implementado.");
  }

  async findById(messageId) {
    throw new Error("IDirectMessageRepository.findById no implementado.");
  }

  async create(messageData) {
    throw new Error("IDirectMessageRepository.create no implementado.");
  }

  async updateContent(messageId, content) {
    throw new Error("IDirectMessageRepository.updateContent no implementado.");
  }

  async deleteForEveryone(messageId) {
    throw new Error("IDirectMessageRepository.deleteForEveryone no implementado.");
  }

  async deleteForUser(messageId, userId) {
    throw new Error("IDirectMessageRepository.deleteForUser no implementado.");
  }

  async advanceStatus({ messageId, status, at }) {
    throw new Error("IDirectMessageRepository.advanceStatus no implementado.");
  }

  async advanceConversationStatus({ conversationId, viewerUserId, status, at }) {
    throw new Error("IDirectMessageRepository.advanceConversationStatus no implementado.");
  }
}
