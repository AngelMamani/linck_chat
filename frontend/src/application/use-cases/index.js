import { toUserDto, toServerDto } from "../dto/mappers.js";
import { VoiceMeetingId } from "../../domain/value-objects/VoiceMeetingId.js";

export class RegisterUserUseCase {
  constructor(authRepository) {
    this.authRepository = authRepository;
  }

  execute(input) {
    return this.authRepository.register(input);
  }
}

export class LoginUserUseCase {
  constructor(authRepository) {
    this.authRepository = authRepository;
  }

  async execute({ email, password }) {
    const data = await this.authRepository.login({ email, password });
    return {
      ...data,
      user: toUserDto(data.user),
    };
  }
}

export class VerifyEmailUseCase {
  constructor(authRepository) {
    this.authRepository = authRepository;
  }

  async execute({ email, code }) {
    const data = await this.authRepository.verifyEmail({ email, code });
    return {
      ...data,
      user: data.user ? toUserDto(data.user) : null,
    };
  }
}

export class ResendVerificationCodeUseCase {
  constructor(authRepository) {
    this.authRepository = authRepository;
  }

  execute({ email }) {
    return this.authRepository.resendVerification({ email });
  }
}

export class ForgotPasswordUseCase {
  constructor(authRepository) {
    this.authRepository = authRepository;
  }

  execute({ email }) {
    return this.authRepository.forgotPassword({ email });
  }
}

export class VerifyPasswordResetCodeUseCase {
  constructor(authRepository) {
    this.authRepository = authRepository;
  }

  execute({ email, code }) {
    return this.authRepository.verifyPasswordResetCode({ email, code });
  }
}

export class ResetPasswordUseCase {
  constructor(authRepository) {
    this.authRepository = authRepository;
  }

  execute({ email, code, password, resetToken }) {
    return this.authRepository.resetPassword({
      email,
      code,
      password,
      resetToken,
    });
  }
}

export class SaveAuthSessionUseCase {
  constructor(tokenStorage, userStorage) {
    this.tokenStorage = tokenStorage;
    this.userStorage = userStorage;
  }

  execute({ user, token = null }) {
    const normalizedUser = toUserDto(user);

    if (token) {
      this.tokenStorage.saveToken(token);
    }

    this.userStorage.saveUser(normalizedUser);
    return normalizedUser;
  }
}

export class ClearAuthSessionUseCase {
  constructor(tokenStorage, userStorage) {
    this.tokenStorage = tokenStorage;
    this.userStorage = userStorage;
  }

  execute() {
    this.tokenStorage.clearToken();
    this.userStorage.clearUser();
  }
}

export class GetStoredSessionUseCase {
  constructor(userStorage) {
    this.userStorage = userStorage;
  }

  execute() {
    return this.userStorage.getUser();
  }
}

/** Valida token local contra GET /api/auth/me. Si falla, limpia sesión. */
export class ValidateStoredSessionUseCase {
  constructor(tokenStorage, userStorage, authRepository) {
    this.tokenStorage = tokenStorage;
    this.userStorage = userStorage;
    this.authRepository = authRepository;
  }

  async execute() {
    const token = this.tokenStorage.getToken();
    if (!token) {
      this.userStorage.clearUser();
      return null;
    }

    try {
      const data = await this.authRepository.getCurrentUser();
      const user = toUserDto(data.user);
      this.userStorage.saveUser(user);
      return user;
    } catch {
      this.tokenStorage.clearToken();
      this.userStorage.clearUser();
      return null;
    }
  }
}

export class UpdateProfileUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute(input) {
    const user = await this.userRepository.updateProfile(input);
    return toUserDto(user);
  }
}

export class StartGuestUserUseCase {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  async execute({ username }) {
    const user = await this.userRepository.startGuest(username);
    return toUserDto(user);
  }
}

export class GetServersUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  execute() {
    return this.serverRepository.getAll();
  }
}

export class CreateServerUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  execute({ name, description, visibility }) {
    return this.serverRepository.create({ name, description, visibility });
  }
}

export class AssertServerOwnerUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  execute({ serverId }) {
    return this.serverRepository.assertOwner(serverId);
  }
}

export class UpdateServerVisibilityUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  execute({ serverId, visibility }) {
    return this.serverRepository.updateVisibility(serverId, visibility);
  }
}

export class DeleteServerUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  execute({ serverId }) {
    return this.serverRepository.deleteServer(serverId);
  }
}

export class GetServerByIdUseCase {
  constructor(serverRepository) {
    this.serverRepository = serverRepository;
  }

  execute({ serverId }) {
    return this.serverRepository.getById(serverId);
  }
}

export class GetMyServersUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  execute() {
    return this.memberRepository.getMyServers();
  }
}

export class JoinServerUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  execute({ serverId }) {
    return this.memberRepository.joinServer(serverId);
  }
}

export class LeaveServerUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  execute({ serverId }) {
    return this.memberRepository.leaveServer(serverId);
  }
}

export class GetServerMembersUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  execute({ serverId }) {
    return this.memberRepository.getServerMembers(serverId);
  }
}

export class UpdateMemberRoleUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  execute({ serverId, userId, role }) {
    return this.memberRepository.updateMemberRole(serverId, userId, role);
  }
}

export class RemoveServerMemberUseCase {
  constructor(memberRepository) {
    this.memberRepository = memberRepository;
  }

  execute({ serverId, userId }) {
    return this.memberRepository.removeMember(serverId, userId);
  }
}

export class GetInvitationByCodeUseCase {
  constructor(invitationRepository) {
    this.invitationRepository = invitationRepository;
  }

  execute({ code }) {
    return this.invitationRepository.getByCode(code);
  }
}

export class CreateInvitationUseCase {
  constructor(invitationRepository) {
    this.invitationRepository = invitationRepository;
  }

  execute({ serverId }) {
    return this.invitationRepository.create(serverId);
  }
}

export class ListServerInvitationsUseCase {
  constructor(invitationRepository) {
    this.invitationRepository = invitationRepository;
  }

  execute({ serverId }) {
    return this.invitationRepository.listByServer(serverId);
  }
}

export class DisableInvitationUseCase {
  constructor(invitationRepository) {
    this.invitationRepository = invitationRepository;
  }

  execute({ code }) {
    return this.invitationRepository.disable(code);
  }
}

export class JoinInvitationUseCase {
  constructor(invitationRepository) {
    this.invitationRepository = invitationRepository;
  }

  execute({ code }) {
    const normalizedCode = String(code ?? "")
      .trim()
      .replace(/^.*\/invite\//i, "")
      .replace(/\/$/, "")
      .toLowerCase();

    return this.invitationRepository.joinByCode(normalizedCode);
  }
}

export class ResolveInvitationUseCase {
  constructor(invitationRepository, serverRepository) {
    this.invitationRepository = invitationRepository;
    this.serverRepository = serverRepository;
  }

  async execute({ code }) {
    const normalizedCode = String(code ?? "")
      .trim()
      .replace(/^.*\/invite\//i, "")
      .replace(/\/$/, "")
      .toLowerCase();

    const data = await this.invitationRepository.getByCode(normalizedCode);
    const invitation = data.invitation ?? data;
    const inviteServer = invitation.serverId ?? invitation.server;

    if (!inviteServer) {
      throw new Error("La invitación no tiene un servidor asociado.");
    }

    const server =
      typeof inviteServer === "object"
        ? toServerDto(inviteServer)
        : await this.serverRepository.getById(inviteServer);

    return {
      code: invitation.code ?? normalizedCode,
      invitation,
      server,
    };
  }
}

export class GetServerChannelsUseCase {
  constructor(channelRepository) {
    this.channelRepository = channelRepository;
  }

  execute({ serverId }) {
    return this.channelRepository.getByServerId(serverId);
  }
}

export class CreateTextChannelUseCase {
  constructor(channelRepository) {
    this.channelRepository = channelRepository;
  }

  execute({ serverId, name }) {
    return this.channelRepository.create({ serverId, name });
  }
}

export class DeleteTextChannelUseCase {
  constructor(channelRepository) {
    this.channelRepository = channelRepository;
  }

  execute({ channelId }) {
    return this.channelRepository.delete(channelId);
  }
}

export class GetChannelMessagesUseCase {
  constructor(messageRepository) {
    this.messageRepository = messageRepository;
  }

  execute({ channelId }) {
    return this.messageRepository.getByChannelId(channelId);
  }
}

export class CreateVoiceChannelUseCase {
  constructor(voicePresenceRepository, serverRepository) {
    this.voicePresenceRepository = voicePresenceRepository;
    this.serverRepository = serverRepository;
  }

  async execute({ serverId, name, user }) {
    await this.serverRepository.assertOwner(serverId);
    return this.voicePresenceRepository.createChannel({ serverId, name, user });
  }
}

export class DeleteVoiceChannelUseCase {
  constructor(voicePresenceRepository, serverRepository) {
    this.voicePresenceRepository = voicePresenceRepository;
    this.serverRepository = serverRepository;
  }

  async execute({ serverId, channelId }) {
    await this.serverRepository.assertOwner(serverId);
    return this.voicePresenceRepository.deleteChannel({ serverId, channelId });
  }
}

export class BuildVoiceMeetingIdUseCase {
  execute({ serverId, channelId }) {
    return VoiceMeetingId.build(serverId, channelId);
  }
}

export class ListDirectConversationsUseCase {
  constructor(directMessageRepository) {
    this.directMessageRepository = directMessageRepository;
  }

  execute() {
    return this.directMessageRepository.listConversations();
  }
}

export class OpenDirectConversationUseCase {
  constructor(directMessageRepository) {
    this.directMessageRepository = directMessageRepository;
  }

  execute({ targetUserId }) {
    return this.directMessageRepository.openConversation({ targetUserId });
  }
}

export class GetDirectMessagesUseCase {
  constructor(directMessageRepository) {
    this.directMessageRepository = directMessageRepository;
  }

  execute({ conversationId }) {
    return this.directMessageRepository.getMessages({ conversationId });
  }
}
