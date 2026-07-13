import { IInvitationRepository } from "../../../domain/ports/IInvitationRepository.js";

export class InvitationApiRepository extends IInvitationRepository {
  constructor(httpClient) {
    super();
    this.httpClient = httpClient;
  }

  async getByCode(code) {
    return this.httpClient.request(`/api/invitations/${encodeURIComponent(code)}`);
  }

  async joinByCode(code) {
    return this.httpClient.request(`/api/invitations/join/${encodeURIComponent(code)}`, {
      method: "POST",
    });
  }

  async create(serverId) {
    return this.httpClient.request("/api/invitations", {
      method: "POST",
      body: JSON.stringify({ serverId }),
    });
  }

  async listByServer(serverId) {
    const data = await this.httpClient.request(
      `/api/invitations?serverId=${encodeURIComponent(serverId)}`,
    );
    return data.invitations ?? [];
  }

  async disable(code) {
    return this.httpClient.request(
      `/api/invitations/${encodeURIComponent(code)}/disable`,
      {
        method: "PATCH",
      },
    );
  }
}
