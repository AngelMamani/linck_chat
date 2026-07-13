import { HttpClient } from "../../infrastructure/http/HttpClient.js";
import { LocalAuthTokenStorage } from "../../infrastructure/storage/LocalAuthTokenStorage.js";
import { LocalCurrentUserStorage } from "../../infrastructure/storage/LocalCurrentUserStorage.js";
import { AuthApiRepository } from "../../infrastructure/http/repositories/AuthApiRepository.js";
import { UserApiRepository } from "../../infrastructure/http/repositories/UserApiRepository.js";
import { ServerApiRepository } from "../../infrastructure/http/repositories/ServerApiRepository.js";
import { MemberApiRepository } from "../../infrastructure/http/repositories/MemberApiRepository.js";
import { InvitationApiRepository } from "../../infrastructure/http/repositories/InvitationApiRepository.js";
import { ChannelApiRepository } from "../../infrastructure/http/repositories/ChannelApiRepository.js";
import { MessageApiRepository } from "../../infrastructure/http/repositories/MessageApiRepository.js";
import { DirectMessageApiRepository } from "../../infrastructure/http/repositories/DirectMessageApiRepository.js";
import { ChimeMeetingApiRepository } from "../../infrastructure/http/repositories/ChimeMeetingApiRepository.js";
import { FirebaseVoicePresenceRepository } from "../../infrastructure/firebase/FirebaseVoicePresenceRepository.js";
import {
  RegisterUserUseCase,
  LoginUserUseCase,
  VerifyEmailUseCase,
  ResendVerificationCodeUseCase,
  ForgotPasswordUseCase,
  VerifyPasswordResetCodeUseCase,
  ResetPasswordUseCase,
  SaveAuthSessionUseCase,
  ClearAuthSessionUseCase,
  GetStoredSessionUseCase,
  UpdateProfileUseCase,
  StartGuestUserUseCase,
  GetServersUseCase,
  CreateServerUseCase,
  GetServerByIdUseCase,
  GetMyServersUseCase,
  JoinServerUseCase,
  LeaveServerUseCase,
  GetServerMembersUseCase,
  UpdateMemberRoleUseCase,
  RemoveServerMemberUseCase,
  GetInvitationByCodeUseCase,
  CreateInvitationUseCase,
  ListServerInvitationsUseCase,
  DisableInvitationUseCase,
  JoinInvitationUseCase,
  ResolveInvitationUseCase,
  GetServerChannelsUseCase,
  CreateTextChannelUseCase,
  DeleteTextChannelUseCase,
  GetChannelMessagesUseCase,
  CreateVoiceChannelUseCase,
  DeleteVoiceChannelUseCase,
  BuildVoiceMeetingIdUseCase,
  ListDirectConversationsUseCase,
  OpenDirectConversationUseCase,
  GetDirectMessagesUseCase,
  AssertServerOwnerUseCase,
  UpdateServerVisibilityUseCase,
  DeleteServerUseCase,
} from "../../application/use-cases/index.js";

const tokenStorage = new LocalAuthTokenStorage();
const userStorage = new LocalCurrentUserStorage();
const httpClient = new HttpClient(tokenStorage);

const authRepository = new AuthApiRepository(httpClient);
const userRepository = new UserApiRepository(httpClient);
const serverRepository = new ServerApiRepository(httpClient);
const memberRepository = new MemberApiRepository(httpClient);
const invitationRepository = new InvitationApiRepository(httpClient);
const channelRepository = new ChannelApiRepository(httpClient);
const messageRepository = new MessageApiRepository(httpClient);
const directMessageRepository = new DirectMessageApiRepository(httpClient);
const voiceMeetingRepository = new ChimeMeetingApiRepository(httpClient);
const voicePresenceRepository = new FirebaseVoicePresenceRepository();

export const registerUserUseCase = new RegisterUserUseCase(authRepository);
export const loginUserUseCase = new LoginUserUseCase(authRepository);
export const verifyEmailUseCase = new VerifyEmailUseCase(authRepository);
export const resendVerificationCodeUseCase = new ResendVerificationCodeUseCase(
  authRepository,
);
export const forgotPasswordUseCase = new ForgotPasswordUseCase(authRepository);
export const verifyPasswordResetCodeUseCase = new VerifyPasswordResetCodeUseCase(
  authRepository,
);
export const resetPasswordUseCase = new ResetPasswordUseCase(authRepository);
export const saveAuthSessionUseCase = new SaveAuthSessionUseCase(tokenStorage, userStorage);
export const clearAuthSessionUseCase = new ClearAuthSessionUseCase(tokenStorage, userStorage);
export const getStoredSessionUseCase = new GetStoredSessionUseCase(userStorage);
export const updateProfileUseCase = new UpdateProfileUseCase(userRepository);
export const startGuestUserUseCase = new StartGuestUserUseCase(userRepository);
export const getServersUseCase = new GetServersUseCase(serverRepository);
export const createServerUseCase = new CreateServerUseCase(serverRepository);
export const assertServerOwnerUseCase = new AssertServerOwnerUseCase(serverRepository);
export const updateServerVisibilityUseCase = new UpdateServerVisibilityUseCase(
  serverRepository,
);
export const deleteServerUseCase = new DeleteServerUseCase(serverRepository);
export const getServerByIdUseCase = new GetServerByIdUseCase(serverRepository);
export const getMyServersUseCase = new GetMyServersUseCase(memberRepository);
export const joinServerUseCase = new JoinServerUseCase(memberRepository);
export const leaveServerUseCase = new LeaveServerUseCase(memberRepository);
export const getServerMembersUseCase = new GetServerMembersUseCase(memberRepository);
export const updateMemberRoleUseCase = new UpdateMemberRoleUseCase(memberRepository);
export const removeServerMemberUseCase = new RemoveServerMemberUseCase(memberRepository);
export const getInvitationByCodeUseCase = new GetInvitationByCodeUseCase(invitationRepository);
export const createInvitationUseCase = new CreateInvitationUseCase(invitationRepository);
export const listServerInvitationsUseCase = new ListServerInvitationsUseCase(
  invitationRepository,
);
export const disableInvitationUseCase = new DisableInvitationUseCase(invitationRepository);
export const joinInvitationUseCase = new JoinInvitationUseCase(invitationRepository);
export const resolveInvitationUseCase = new ResolveInvitationUseCase(
  invitationRepository,
  serverRepository
);
export const getServerChannelsUseCase = new GetServerChannelsUseCase(channelRepository);
export const createTextChannelUseCase = new CreateTextChannelUseCase(channelRepository);
export const deleteTextChannelUseCase = new DeleteTextChannelUseCase(channelRepository);
export const getChannelMessagesUseCase = new GetChannelMessagesUseCase(messageRepository);
export const createVoiceChannelUseCase = new CreateVoiceChannelUseCase(
  voicePresenceRepository,
  serverRepository,
);
export const deleteVoiceChannelUseCase = new DeleteVoiceChannelUseCase(
  voicePresenceRepository,
  serverRepository,
);
export const buildVoiceMeetingIdUseCase = new BuildVoiceMeetingIdUseCase();
export const listDirectConversationsUseCase = new ListDirectConversationsUseCase(
  directMessageRepository,
);
export const openDirectConversationUseCase = new OpenDirectConversationUseCase(
  directMessageRepository,
);
export const getDirectMessagesUseCase = new GetDirectMessagesUseCase(directMessageRepository);

export { voiceMeetingRepository, voicePresenceRepository, tokenStorage, userStorage };
