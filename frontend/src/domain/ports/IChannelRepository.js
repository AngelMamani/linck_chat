export class IChannelRepository {
  async getByServerId(_serverId) {
    throw new Error("IChannelRepository.getByServerId no implementado.");
  }

  async create(_input) {
    throw new Error("IChannelRepository.create no implementado.");
  }

  async delete(_channelId) {
    throw new Error("IChannelRepository.delete no implementado.");
  }
}
