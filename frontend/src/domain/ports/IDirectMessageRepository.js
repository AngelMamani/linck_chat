export class IDirectMessageRepository {
  async listConversations() {
    throw new Error("IDirectMessageRepository.listConversations no implementado.");
  }

  async openConversation({ targetUserId }) {
    throw new Error("IDirectMessageRepository.openConversation no implementado.");
  }

  async getMessages({ conversationId }) {
    throw new Error("IDirectMessageRepository.getMessages no implementado.");
  }
}
