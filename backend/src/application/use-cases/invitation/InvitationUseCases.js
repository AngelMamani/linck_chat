import {
  EntityId,
  Invitation,
  InvitationCode,
  NotFoundError,
  ValidationError,
  ForbiddenError,
  ServerPermissionService,
} from "../../../domain/index.js";

async function requireServerManager({
  serverRepository,
  memberRepository,
  serverId,
  userId,
}) {
  if (!userId) {
    throw new ValidationError("Debes iniciar sesión.");
  }

  EntityId.create(serverId);

  const server = await serverRepository.findById(serverId);

  if (!server) {
    throw new NotFoundError("Servidor no encontrado.");
  }

  const membership = await memberRepository.findByUserAndServer(userId, serverId);

  if (
    !ServerPermissionService.canManageServer({
      server,
      membership,
      userId,
    })
  ) {
    throw new ForbiddenError(
      "Solo el dueño o un administrador puede gestionar invitaciones.",
    );
  }

  return { server, membership };
}

export class CreateInvitationUseCase {
  constructor(
    serverRepository,
    invitationRepository,
    invitationCodeGenerator,
    memberRepository,
  ) {
    this.serverRepository = serverRepository;
    this.invitationRepository = invitationRepository;
    this.invitationCodeGenerator = invitationCodeGenerator;
    this.memberRepository = memberRepository;
  }

  async execute({ serverId, code, clientUrl, userId }) {
    if (!serverId) {
      throw new ValidationError("serverId es obligatorio.");
    }

    await requireServerManager({
      serverRepository: this.serverRepository,
      memberRepository: this.memberRepository,
      serverId,
      userId,
    });

    const invitationCode = code?.trim()
      ? InvitationCode.create(code)
      : InvitationCode.create(this.invitationCodeGenerator.generate());

    const invitationEntity = new Invitation({
      code: invitationCode,
      serverId,
      active: true,
    });

    const invitation = await this.invitationRepository.create(
      invitationEntity.toPersistence(),
    );
    const baseUrl = (clientUrl || "http://localhost:5173").replace(/\/$/, "");

    return {
      message: "Invitación creada correctamente",
      invitation,
      inviteUrl: `${baseUrl}/invite/${invitation.code}`,
    };
  }
}

export class GetInvitationsUseCase {
  constructor(serverRepository, invitationRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.invitationRepository = invitationRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ serverId, userId }) {
    if (!serverId) {
      throw new ValidationError("serverId es obligatorio.");
    }

    await requireServerManager({
      serverRepository: this.serverRepository,
      memberRepository: this.memberRepository,
      serverId,
      userId,
    });

    const invitations = await this.invitationRepository.findByServerId(serverId);

    return {
      total: invitations.length,
      invitations,
    };
  }
}

export class GetInvitationByCodeUseCase {
  constructor(invitationRepository) {
    this.invitationRepository = invitationRepository;
  }

  async execute({ code }) {
    const invitation = await this.invitationRepository.findByCode(
      InvitationCode.create(code).value,
    );

    if (!invitation) {
      throw new NotFoundError("Invitación no encontrada.");
    }

    return invitation;
  }
}

export class JoinByInvitationUseCase {
  constructor(invitationRepository, memberRepository) {
    this.invitationRepository = invitationRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ code, user }) {
    const invitation = await this.invitationRepository.findActiveByCode(
      InvitationCode.create(code).value,
    );

    if (!invitation) {
      throw new NotFoundError("Invitación no encontrada o inactiva.");
    }

    const member = await this.memberRepository.upsertActiveMembership({
      userId: user._id,
      serverId: invitation.serverId._id ?? invitation.serverId,
      role: "member",
      nickname: user.username,
    });

    return {
      message: "Usuario unido al servidor correctamente",
      user,
      server: invitation.serverId,
      member,
    };
  }
}

export class DisableInvitationUseCase {
  constructor(serverRepository, invitationRepository, memberRepository) {
    this.serverRepository = serverRepository;
    this.invitationRepository = invitationRepository;
    this.memberRepository = memberRepository;
  }

  async execute({ code, userId }) {
    if (!userId) {
      throw new ValidationError("Debes iniciar sesión.");
    }

    const invitation = await this.invitationRepository.findByCode(code);

    if (!invitation) {
      throw new NotFoundError("Invitación no encontrada.");
    }

    const serverId = String(invitation.serverId?._id ?? invitation.serverId);

    await requireServerManager({
      serverRepository: this.serverRepository,
      memberRepository: this.memberRepository,
      serverId,
      userId,
    });

    const disabled = await this.invitationRepository.deactivateByCode(code);

    return {
      message: "Invitación desactivada correctamente",
      invitation: disabled,
    };
  }
}
