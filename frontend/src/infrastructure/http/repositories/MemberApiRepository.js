import { IMemberRepository } from "../../../domain/ports/IMemberRepository.js";
import { toMembershipDto, toServerMemberDto } from "../mappers.js";

export class MemberApiRepository extends IMemberRepository {
  constructor(httpClient) {
    super();
    this.httpClient = httpClient;
  }

  async getMyServers() {
    const data = await this.httpClient.request("/api/members/me");
    return (data.memberships ?? []).map(toMembershipDto);
  }

  async joinServer(serverId) {
    const data = await this.httpClient.request(`/api/members/join/${serverId}`, {
      method: "POST",
    });
    return toMembershipDto(data.membership);
  }

  async leaveServer(serverId) {
    return this.httpClient.request(`/api/members/leave/${serverId}`, {
      method: "POST",
    });
  }

  async getServerMembers(serverId) {
    const data = await this.httpClient.request(`/api/members/server/${serverId}`);
    return (data.members ?? []).map(toServerMemberDto);
  }

  async updateMemberRole(serverId, userId, role) {
    const data = await this.httpClient.request(
      `/api/members/server/${serverId}/users/${userId}/role`,
      {
        method: "PATCH",
        body: JSON.stringify({ role }),
      },
    );
    return toServerMemberDto(data.member);
  }

  async removeMember(serverId, userId) {
    return this.httpClient.request(`/api/members/server/${serverId}/users/${userId}`, {
      method: "DELETE",
    });
  }
}
