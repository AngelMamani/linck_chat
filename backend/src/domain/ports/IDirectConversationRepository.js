export class IDirectConversationRepository {
  async findByParticipantPair(userIdA, userIdB) {
    throw new Error("IDirectConversationRepository.findByParticipantPair no implementado.");
  }

  async getOrCreateByParticipantPair(userIdA, userIdB) {
    throw new Error("IDirectConversationRepository.getOrCreateByParticipantPair no implementado.");
  }

  async findById(conversationId) {
    throw new Error("IDirectConversationRepository.findById no implementado.");
  }

  async findByUserId(userId) {
    throw new Error("IDirectConversationRepository.findByUserId no implementado.");
  }

  async create(conversationData) {
    throw new Error("IDirectConversationRepository.create no implementado.");
  }

  async updateMetadata(conversationId, metadata) {
    throw new Error("IDirectConversationRepository.updateMetadata no implementado.");
  }

  async incrementUnread(conversationId, userId) {
    throw new Error("IDirectConversationRepository.incrementUnread no implementado.");
  }

  async resetUnread(conversationId, userId) {
    throw new Error("IDirectConversationRepository.resetUnread no implementado.");
  }
}
