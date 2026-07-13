export class IInvitationRepository {
  async getByCode(_code) {
    throw new Error("IInvitationRepository.getByCode no implementado.");
  }

  async joinByCode(_code) {
    throw new Error("IInvitationRepository.joinByCode no implementado.");
  }

  async create(_serverId) {
    throw new Error("IInvitationRepository.create no implementado.");
  }

  async listByServer(_serverId) {
    throw new Error("IInvitationRepository.listByServer no implementado.");
  }

  async disable(_code) {
    throw new Error("IInvitationRepository.disable no implementado.");
  }
}
