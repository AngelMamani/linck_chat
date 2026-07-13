import {
  Channel,
  EntityId,
  NotFoundError,
  ValidationError,
  ForbiddenError,
  ServerPermissionService,
} from "../../../domain/index.js";

export class CreateChannelUseCase {
  constructor(serverRepository, channelRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.channelRepository = channelRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ name, serverId, userId }) {
    if (!name?.trim() || !serverId) {
      throw new ValidationError("El nombre del canal y serverId son obligatorios.");
    }

    if (!userId) {
      throw new ValidationError("Debes iniciar sesión para crear un canal.");
    }

    EntityId.create(serverId);

    const server = await this.serverRepository.findById(serverId);

    if (!server) {
      throw new NotFoundError("Servidor no encontrado.");
    }

    const membership = await this.memberRepository.findByUserAndServer(
      userId,
      serverId,
    );

    if (
      !ServerPermissionService.canManageServer({
        server,
        membership,
        userId,
      })
    ) {
      throw new ForbiddenError(
        "Solo el dueño o un administrador puede crear canales de texto.",
      );
    }

    const channelEntity = new Channel({ name, serverId });
    const channel = await this.channelRepository.create(channelEntity.toPersistence());

    return {
      message: "Canal creado correctamente",
      channel,
    };
  }
}

export class GetChannelsByServerUseCase {
  constructor(channelRepository) {
    this.channelRepository = channelRepository;
  }

  async execute({ serverId }) {
    EntityId.create(serverId);

    const channels = await this.channelRepository.findByServerId(serverId);

    return {
      total: channels.length,
      channels,
    };
  }
}

export class GetChannelByIdUseCase {
  constructor(channelRepository) {
    this.channelRepository = channelRepository;
  }

  async execute({ id }) {
    EntityId.create(id);

    const channel = await this.channelRepository.findById(id);

    if (!channel) {
      throw new NotFoundError("Canal no encontrado.");
    }

    return channel;
  }
}

export class DeleteChannelUseCase {
  constructor(serverRepository, channelRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.channelRepository = channelRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ channelId, userId }) {
    if (!channelId || !userId) {
      throw new ValidationError("Canal y usuario son obligatorios.");
    }

    EntityId.create(channelId);

    const channel = await this.channelRepository.findById(channelId);

    if (!channel) {
      throw new NotFoundError("Canal no encontrado.");
    }

    const serverId = String(channel.serverId?._id ?? channel.serverId);
    const server = await this.serverRepository.findById(serverId);

    if (!server) {
      throw new NotFoundError("Servidor no encontrado.");
    }

    const membership = await this.memberRepository.findByUserAndServer(
      userId,
      serverId,
    );

    if (
      !ServerPermissionService.canManageServer({
        server,
        membership,
        userId,
      })
    ) {
      throw new ForbiddenError(
        "Solo el dueño o un administrador puede eliminar canales.",
      );
    }

    await this.channelRepository.deleteById(channelId);

    return {
      message: "Canal eliminado correctamente.",
      channelId,
      serverId,
    };
  }
}
