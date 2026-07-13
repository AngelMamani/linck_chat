import {
  ValidationError,
  EntityId,
  NotFoundError,
  ForbiddenError,
  ServerBootstrapService,
  ServerPermissionService,
  ServerVisibility,
} from "../../../domain/index.js";

export class CreateServerUseCase {
  constructor(userRepository, serverRepository, memberRepository, channelRepository, idGenerator) {
    this.userRepository = userRepository;
    this.serverRepository = serverRepository;
    this.memberRepository = memberRepository;
    this.channelRepository = channelRepository;
    this.idGenerator = idGenerator;
  }

  async execute({ name, description, ownerId, visibility = "public" }) {
    if (!name?.trim()) {
      throw new ValidationError("El nombre del servidor es obligatorio.");
    }

    if (!ownerId) {
      throw new ValidationError("Debes iniciar sesión para crear un servidor.");
    }

    const normalizedVisibility = ServerVisibility.create(visibility);

    const owner = await this.userRepository.findById(ownerId);

    if (!owner) {
      throw new NotFoundError("Usuario no encontrado.");
    }

    const serverId = this.idGenerator.generate();

    const { server, member, channel } = ServerBootstrapService.createInitialSetup({
      serverId: serverId.value,
      name,
      description,
      ownerId: String(owner._id),
      ownerUsername: owner.username,
      visibility: normalizedVisibility.value,
    });

    const savedServer = await this.serverRepository.create(server.toPersistence());
    const savedMember = await this.memberRepository.create(member.toPersistence());
    const savedChannel = await this.channelRepository.create(channel.toPersistence());

    return {
      message: "Servidor creado correctamente",
      server: savedServer,
      owner: {
        id: owner._id,
        username: owner.username,
        name: owner.name,
      },
      member: savedMember,
      defaultChannel: savedChannel,
    };
  }
}

export class GetServersUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  async execute() {
    const servers = await this.serverRepository.findPublic();

    return {
      total: servers.length,
      servers,
    };
  }
}

export class GetServerByIdUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  async execute({ id }) {
    EntityId.create(id);

    const server = await this.serverRepository.findById(id);

    if (!server) {
      throw new NotFoundError("Servidor no encontrado.");
    }

    return server;
  }
}

export class AssertServerOwnerUseCase {
  constructor(serverRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ serverId, userId }) {
    if (!serverId || !userId) {
      throw new ValidationError("Servidor y usuario son obligatorios.");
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
        "Solo el dueño o un administrador puede gestionar este servidor.",
      );
    }

    const role = ServerPermissionService.resolveRole({
      server,
      membership,
      userId,
    });

    return {
      allowed: true,
      serverId,
      role,
    };
  }
}

export class UpdateServerVisibilityUseCase {
  constructor(serverRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ serverId, visibility, userId }) {
    if (!serverId || !userId) {
      throw new ValidationError("Servidor y usuario son obligatorios.");
    }

    EntityId.create(serverId);

    const normalizedVisibility = ServerVisibility.create(visibility);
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
        "Solo el dueño o un administrador puede cambiar la visibilidad.",
      );
    }

    server.visibility = normalizedVisibility.value;
    const saved = await this.serverRepository.save(server);

    return {
      message: "Visibilidad actualizada correctamente.",
      server: saved,
    };
  }
}

export class DeleteServerUseCase {
  constructor(
    serverRepository,
    memberRepository,
    channelRepository,
    invitationRepository,
  ) {
    this.serverRepository = serverRepository;
    this.memberRepository = memberRepository;
    this.channelRepository = channelRepository;
    this.invitationRepository = invitationRepository;
  }

  async execute({ serverId, userId }) {
    if (!serverId || !userId) {
      throw new ValidationError("Servidor y usuario son obligatorios.");
    }

    EntityId.create(serverId);

    const server = await this.serverRepository.findById(serverId);

    if (!server) {
      throw new NotFoundError("Servidor no encontrado.");
    }

    if (
      !ServerPermissionService.isServerCreator({
        server,
        userId,
      })
    ) {
      throw new ForbiddenError(
        "Solo el creador del servidor puede eliminarlo.",
      );
    }

    await this.invitationRepository.deleteByServerId(serverId);
    await this.channelRepository.deleteByServerId(serverId);
    await this.memberRepository.deleteByServerId(serverId);
    await this.serverRepository.deleteById(serverId);

    return {
      message: "Servidor eliminado correctamente.",
      serverId,
    };
  }
}
