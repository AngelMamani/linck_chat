import { IDirectMessageRepository } from "../../../domain/ports/IDirectMessageRepository.js";

export class DirectMessageApiRepository extends IDirectMessageRepository {
  constructor(httpClient) {
    super();
    this.httpClient = httpClient;
  }

  async listConversations() {
    const data = await this.httpClient.request("/api/dms");
    return data.conversations ?? [];
  }

  async openConversation({ targetUserId }) {
    const data = await this.httpClient.request("/api/dms", {
      method: "POST",
      body: JSON.stringify({ targetUserId }),
    });
    return data.conversation;
  }

  async getMessages({ conversationId }) {
    const data = await this.httpClient.request(`/api/dms/${conversationId}/messages`);
    return {
      conversation: data.conversation,
      messages: data.messages ?? [],
    };
  }
}
