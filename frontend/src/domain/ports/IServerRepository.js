export class IServerRepository {
  async getAll() {
    throw new Error("IServerRepository.getAll no implementado.");
  }

  async getById(_serverId) {
    throw new Error("IServerRepository.getById no implementado.");
  }

  async create(_input) {
    throw new Error("IServerRepository.create no implementado.");
  }

  async assertOwner(_serverId) {
    throw new Error("IServerRepository.assertOwner no implementado.");
  }

  async updateVisibility(_serverId, _visibility) {
    throw new Error("IServerRepository.updateVisibility no implementado.");
  }

  async deleteServer(_serverId) {
    throw new Error("IServerRepository.deleteServer no implementado.");
  }
}
