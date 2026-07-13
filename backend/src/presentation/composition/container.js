import {
  MongooseUserRepository,
  MongooseServerRepository,
  MongooseChannelRepository,
  MongooseMemberRepository,
  MongooseMessageRepository,
  MongooseDirectConversationRepository,
  MongooseDirectMessageRepository,
  MongooseInvitationRepository,
  MongooseChimeMeetingRepository,
  MongooseEmailVerificationRepository,
  MongoObjectIdGenerator,
  JwtTokenService,
  BcryptPasswordHasher,
  CryptoInvitationCodeGenerator,
  VerificationCodeService,
  NodemailerEmailService,
  S3AvatarStorageService,
  ChimeVoiceService,
  LambdaVoiceAdapter,
} from "../../infrastructure/index.js";
import { RegisterUserUseCase } from "../../application/use-cases/auth/RegisterUserUseCase.js";
import { LoginUserUseCase } from "../../application/use-cases/auth/LoginUserUseCase.js";
import { ValidateSessionUseCase } from "../../application/use-cases/auth/ValidateSessionUseCase.js";
import {
  VerifyEmailUseCase,
  ResendVerificationCodeUseCase,
  ForgotPasswordUseCase,
  VerifyPasswordResetCodeUseCase,
  ResetPasswordUseCase,
} from "../../application/use-cases/auth/EmailVerificationUseCases.js";
import { JoinChimeMeetingUseCase } from "../../application/use-cases/voice/JoinChimeMeetingUseCase.js";
import {
  CreateServerUseCase,
  GetServerByIdUseCase,
  GetServersUseCase,
  AssertServerOwnerUseCase,
  UpdateServerVisibilityUseCase,
  DeleteServerUseCase,
} from "../../application/use-cases/server/ServerUseCases.js";
import {
  CreateChannelUseCase,
  GetChannelByIdUseCase,
  GetChannelsByServerUseCase,
  DeleteChannelUseCase,
} from "../../application/use-cases/channel/ChannelUseCases.js";
import {
  GetMembersByServerUseCase,
  GetMyServersUseCase,
  GetServersByUserUseCase,
  JoinServerUseCase,
  LeaveServerUseCase,
  UpdateMemberRoleUseCase,
  RemoveServerMemberUseCase,
} from "../../application/use-cases/member/MemberUseCases.js";
import {
  GetMessagesByChannelUseCase,
  SendMessageUseCase,
} from "../../application/use-cases/message/MessageUseCases.js";
import {
  GetDirectMessagesUseCase,
  GetOrCreateDirectConversationUseCase,
  ListDirectConversationsUseCase,
  SendDirectMessageUseCase,
  AdvanceDirectMessageStatusUseCase,
  EditDirectMessageUseCase,
  DeleteDirectMessageUseCase,
} from "../../application/use-cases/direct-message/DirectMessageUseCases.js";
import {
  GetUsersUseCase,
  StartGuestUserUseCase,
  UpdateProfileUseCase,
} from "../../application/use-cases/user/UserUseCases.js";
import {
  CreateInvitationUseCase,
  DisableInvitationUseCase,
  GetInvitationByCodeUseCase,
  GetInvitationsUseCase,
  JoinByInvitationUseCase,
} from "../../application/use-cases/invitation/InvitationUseCases.js";

const userRepository = new MongooseUserRepository();
const serverRepository = new MongooseServerRepository();
const channelRepository = new MongooseChannelRepository();
const memberRepository = new MongooseMemberRepository();
const messageRepository = new MongooseMessageRepository();
const directConversationRepository = new MongooseDirectConversationRepository();
const directMessageRepository = new MongooseDirectMessageRepository();
const invitationRepository = new MongooseInvitationRepository();
const chimeMeetingRepository = new MongooseChimeMeetingRepository();
const emailVerificationRepository = new MongooseEmailVerificationRepository();
const tokenService = new JwtTokenService();
const avatarStorage = new S3AvatarStorageService();
const lambdaVoiceAdapter = new LambdaVoiceAdapter();
const voiceService = new ChimeVoiceService(lambdaVoiceAdapter, chimeMeetingRepository);
const passwordHasher = new BcryptPasswordHasher();
const idGenerator = new MongoObjectIdGenerator();
const invitationCodeGenerator = new CryptoInvitationCodeGenerator();
const verificationCodeService = new VerificationCodeService();
const emailService = new NodemailerEmailService();

export const registerUserUseCase = new RegisterUserUseCase({
  userRepository,
  avatarStorage,
  passwordHasher,
  idGenerator,
  emailVerificationRepository,
  verificationCodeService,
  emailService,
});
export const loginUserUseCase = new LoginUserUseCase(
  userRepository,
  tokenService,
  passwordHasher,
);
export const validateSessionUseCase = new ValidateSessionUseCase(
  userRepository,
  tokenService,
);
export const verifyEmailUseCase = new VerifyEmailUseCase({
  userRepository,
  emailVerificationRepository,
  verificationCodeService,
  tokenService,
});
export const resendVerificationCodeUseCase = new ResendVerificationCodeUseCase({
  userRepository,
  emailVerificationRepository,
  verificationCodeService,
  emailService,
});
export const forgotPasswordUseCase = new ForgotPasswordUseCase({
  userRepository,
  emailVerificationRepository,
  verificationCodeService,
  emailService,
});
export const verifyPasswordResetCodeUseCase = new VerifyPasswordResetCodeUseCase({
  userRepository,
  emailVerificationRepository,
  verificationCodeService,
  tokenService,
});
export const resetPasswordUseCase = new ResetPasswordUseCase({
  userRepository,
  emailVerificationRepository,
  verificationCodeService,
  passwordHasher,
  tokenService,
});
export const joinChimeMeetingUseCase = new JoinChimeMeetingUseCase(voiceService);

export const createServerUseCase = new CreateServerUseCase(
  userRepository,
  serverRepository,
  memberRepository,
  channelRepository,
  idGenerator
);
export const getServersUseCase = new GetServersUseCase(serverRepository);
export const getServerByIdUseCase = new GetServerByIdUseCase(serverRepository);
export const assertServerOwnerUseCase = new AssertServerOwnerUseCase(
  serverRepository,
  memberRepository,
);
export const updateServerVisibilityUseCase = new UpdateServerVisibilityUseCase(
  serverRepository,
  memberRepository,
);
export const deleteServerUseCase = new DeleteServerUseCase(
  serverRepository,
  memberRepository,
  channelRepository,
  invitationRepository,
);

export const createChannelUseCase = new CreateChannelUseCase(
  serverRepository,
  channelRepository,
  memberRepository,
);
export const getChannelsByServerUseCase = new GetChannelsByServerUseCase(channelRepository);
export const getChannelByIdUseCase = new GetChannelByIdUseCase(channelRepository);
export const deleteChannelUseCase = new DeleteChannelUseCase(
  serverRepository,
  channelRepository,
  memberRepository,
);

export const getMembersByServerUseCase = new GetMembersByServerUseCase(memberRepository);
export const getServersByUserUseCase = new GetServersByUserUseCase(memberRepository);
export const getMyServersUseCase = new GetMyServersUseCase(memberRepository);
export const joinServerUseCase = new JoinServerUseCase(serverRepository, memberRepository);
export const leaveServerUseCase = new LeaveServerUseCase(serverRepository, memberRepository);
export const updateMemberRoleUseCase = new UpdateMemberRoleUseCase(
  serverRepository,
  memberRepository,
);
export const removeServerMemberUseCase = new RemoveServerMemberUseCase(
  serverRepository,
  memberRepository,
);

export const getMessagesByChannelUseCase = new GetMessagesByChannelUseCase(messageRepository);
export const sendMessageUseCase = new SendMessageUseCase(messageRepository);

export const listDirectConversationsUseCase = new ListDirectConversationsUseCase(
  directConversationRepository,
  userRepository,
);
export const getOrCreateDirectConversationUseCase = new GetOrCreateDirectConversationUseCase(
  directConversationRepository,
  userRepository,
);
export const getDirectMessagesUseCase = new GetDirectMessagesUseCase(
  directConversationRepository,
  directMessageRepository,
  userRepository,
);
export const sendDirectMessageUseCase = new SendDirectMessageUseCase(
  directConversationRepository,
  directMessageRepository,
  userRepository,
);
export const advanceDirectMessageStatusUseCase = new AdvanceDirectMessageStatusUseCase(
  directConversationRepository,
  directMessageRepository,
);
export const editDirectMessageUseCase = new EditDirectMessageUseCase(
  directConversationRepository,
  directMessageRepository,
  userRepository,
);
export const deleteDirectMessageUseCase = new DeleteDirectMessageUseCase(
  directConversationRepository,
  directMessageRepository,
  userRepository,
);

export const startGuestUserUseCase = new StartGuestUserUseCase(userRepository);
export const getUsersUseCase = new GetUsersUseCase(userRepository);
export const updateProfileUseCase = new UpdateProfileUseCase(
  userRepository,
  avatarStorage,
);

export const createInvitationUseCase = new CreateInvitationUseCase(
  serverRepository,
  invitationRepository,
  invitationCodeGenerator,
  memberRepository,
);
export const getInvitationsUseCase = new GetInvitationsUseCase(
  serverRepository,
  invitationRepository,
  memberRepository,
);
export const getInvitationByCodeUseCase = new GetInvitationByCodeUseCase(invitationRepository);
export const joinByInvitationUseCase = new JoinByInvitationUseCase(
  invitationRepository,
  memberRepository
);
export const disableInvitationUseCase = new DisableInvitationUseCase(
  serverRepository,
  invitationRepository,
  memberRepository,
);

export { userRepository, directConversationRepository };
