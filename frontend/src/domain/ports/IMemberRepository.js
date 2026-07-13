export class IMemberRepository {
  async getMyServers() {
    throw new Error("IMemberRepository.getMyServers no implementado.");
  }

  async joinServer(_serverId) {
    throw new Error("IMemberRepository.joinServer no implementado.");
  }

  async leaveServer(_serverId) {
    throw new Error("IMemberRepository.leaveServer no implementado.");
  }

  async getServerMembers(_serverId) {
    throw new Error("IMemberRepository.getServerMembers no implementado.");
  }

  async updateMemberRole(_serverId, _userId, _role) {
    throw new Error("IMemberRepository.updateMemberRole no implementado.");
  }

  async removeMember(_serverId, _userId) {
    throw new Error("IMemberRepository.removeMember no implementado.");
  }
}
