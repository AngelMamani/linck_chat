import {
  EntityId,
  Member,
  MemberRole,
  NotFoundError,
  ValidationError,
  ForbiddenError,
  ServerPermissionService,
} from "../../../domain/index.js";

export class GetMembersByServerUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  async execute({ serverId }) {
    EntityId.create(serverId);

    const members = await this.memberRepository.findActiveByServerId(serverId);

    return {
      total: members.length,
      members,
    };
  }
}

export class GetServersByUserUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  async execute({ userId }) {
    EntityId.create(userId);

    const memberships = await this.memberRepository.findActiveByUserId(userId);

    return {
      total: memberships.length,
      memberships,
    };
  }
}

export class GetMyServersUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  async execute({ userId }) {
    const memberships = await this.memberRepository.findActiveByUserId(userId);

    return {
      total: memberships.length,
      memberships,
    };
  }
}

export class JoinServerUseCase {
  constructor(serverRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ serverId, userId, username }) {
    EntityId.create(serverId);

    const server = await this.serverRepository.findById(serverId);

    if (!server) {
      throw new NotFoundError("Servidor no encontrado.");
    }

    let membership = await this.memberRepository.findByUserAndServer(userId, serverId);

    const visibility = server.visibility?.value ?? server.visibility ?? "public";
    const isPrivate = visibility === "private";

    if (isPrivate && !membership) {
      throw new ForbiddenError(
        "Este servidor es privado. Únete con un código de invitación.",
      );
    }

    if (membership) {
      membership.active = true;
      membership.nickname = membership.nickname || username;
      await this.memberRepository.save(membership);
    } else {
      const memberEntity = Member.join({
        userId: userId.toString(),
        serverId,
        nickname: username,
      });
      membership = await this.memberRepository.create(memberEntity.toPersistence());
    }

    await membership.populate("serverId", "name description ownerId visibility");

    return {
      message: "Te uniste al servidor correctamente.",
      membership,
    };
  }
}

export class LeaveServerUseCase {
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

    if (
      ServerPermissionService.isServerCreator({
        server,
        userId,
      })
    ) {
      throw new ForbiddenError(
        "El creador no puede salir del servidor. Transfiere la propiedad o elimina la comunidad.",
      );
    }

    const membership = await this.memberRepository.findByUserAndServer(
      userId,
      serverId,
    );

    if (!membership || membership.active === false) {
      throw new NotFoundError("No eres miembro activo de este servidor.");
    }

    if (membership.role === "owner") {
      throw new ForbiddenError(
        "El dueño no puede salir del servidor.",
      );
    }

    await this.memberRepository.deactivateMembership(userId, serverId);

    return {
      message: "Saliste del servidor correctamente.",
      serverId,
    };
  }
}

export class UpdateMemberRoleUseCase {
  constructor(serverRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ serverId, targetUserId, role, actorUserId }) {
    if (!serverId || !targetUserId || !role || !actorUserId) {
      throw new ValidationError("Servidor, usuario destino y rol son obligatorios.");
    }

    EntityId.create(serverId);
    EntityId.create(targetUserId);

    const nextRole = MemberRole.create(role);

    if (nextRole.isOwner()) {
      throw new ForbiddenError(
        "No se puede asignar el rol de dueño. El creador del servidor es inmutable.",
      );
    }

    if (!nextRole.isAdmin() && nextRole.value !== "member") {
      throw new ValidationError("Solo puedes asignar admin o member.");
    }

    const server = await this.serverRepository.findById(serverId);

    if (!server) {
      throw new NotFoundError("Servidor no encontrado.");
    }

    if (
      !ServerPermissionService.isServerCreator({
        server,
        userId: actorUserId,
      })
    ) {
      throw new ForbiddenError(
        "Solo el creador del servidor puede asignar administradores.",
      );
    }

    if (ServerPermissionService.isServerCreator({ server, userId: targetUserId })) {
      throw new ForbiddenError(
        "No puedes cambiar el rol del creador del servidor.",
      );
    }

    const membership = await this.memberRepository.findByUserAndServer(
      targetUserId,
      serverId,
    );

    if (!membership || membership.active === false) {
      throw new NotFoundError("El usuario no es miembro activo de este servidor.");
    }

    if (membership.role === "owner") {
      throw new ForbiddenError(
        "El rol de dueño no se puede modificar.",
      );
    }

    membership.role = nextRole.value;
    await this.memberRepository.save(membership);
    await membership.populate("userId", "name username avatarUrl status lastSeen");

    return {
      message:
        nextRole.isAdmin()
          ? "Administrador asignado correctamente."
          : "Rol de administrador removido.",
      member: membership,
    };
  }
}

export class RemoveServerMemberUseCase {
  constructor(serverRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ serverId, targetUserId, actorUserId }) {
    if (!serverId || !targetUserId || !actorUserId) {
      throw new ValidationError("Servidor y usuarios son obligatorios.");
    }

    EntityId.create(serverId);
    EntityId.create(targetUserId);

    if (String(targetUserId) === String(actorUserId)) {
      throw new ValidationError("No puedes eliminarte a ti mismo del servidor.");
    }

    const server = await this.serverRepository.findById(serverId);

    if (!server) {
      throw new NotFoundError("Servidor no encontrado.");
    }

    const actorMembership = await this.memberRepository.findByUserAndServer(
      actorUserId,
      serverId,
    );

    if (
      !ServerPermissionService.canManageServer({
        server,
        membership: actorMembership,
        userId: actorUserId,
      })
    ) {
      throw new ForbiddenError(
        "Solo el dueño o un administrador puede eliminar miembros.",
      );
    }

    if (
      ServerPermissionService.isServerCreator({
        server,
        userId: targetUserId,
      })
    ) {
      throw new ForbiddenError(
        "No puedes eliminar al creador del servidor.",
      );
    }

    const targetMembership = await this.memberRepository.findByUserAndServer(
      targetUserId,
      serverId,
    );

    if (!targetMembership || targetMembership.active === false) {
      throw new NotFoundError("El usuario no es miembro activo de este servidor.");
    }

    if (targetMembership.role === "owner") {
      throw new ForbiddenError("No puedes eliminar al dueño del servidor.");
    }

    const actorRole = ServerPermissionService.resolveRole({
      server,
      membership: actorMembership,
      userId: actorUserId,
    });

    if (targetMembership.role === "admin" && actorRole !== "owner") {
      throw new ForbiddenError(
        "Solo el dueño puede eliminar a un administrador.",
      );
    }

    await this.memberRepository.deactivateMembership(targetUserId, serverId);

    return {
      message: "Miembro eliminado del servidor.",
      serverId,
      userId: targetUserId,
    };
  }
}
