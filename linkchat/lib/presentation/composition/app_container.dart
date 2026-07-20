import "../../domain/entities/user.dart";
import "../../domain/errors/app_exception.dart";
import "../../domain/repositories/auth_repository.dart";
import "../../domain/repositories/direct_message_repository.dart";
import "../../domain/repositories/server_repository.dart";
import "../../domain/repositories/voice_repository.dart";
import "../../infrastructure/firebase/firebase_voice_presence_repository.dart";
import "../../infrastructure/http/api_client.dart";
import "../../infrastructure/http/auth_api_repository.dart";
import "../../infrastructure/http/chime_meeting_api_repository.dart";
import "../../infrastructure/http/direct_message_api_repository.dart";
import "../../infrastructure/http/server_api_repository.dart";
import "../../infrastructure/socket/chat_socket_service.dart";
import "../state/voice_session_controller.dart";

/// Contenedor de composición (espejo del container.js del web).
class AppContainer {
  AppContainer._();

  static final AppContainer instance = AppContainer._();

  late final TokenStorage tokenStorage = TokenStorage();
  late final SessionStorage sessionStorage = SessionStorage();
  late final ApiClient apiClient = ApiClient(tokenStorage);
  late final AuthRepository authRepository = AuthApiRepository(apiClient);
  late final ServerRepository serverRepository = ServerApiRepository(apiClient);
  late final ChannelRepository channelRepository = ChannelApiRepository(apiClient);
  late final MemberRepository memberRepository = MemberApiRepository(apiClient);
  late final MessageRepository messageRepository = MessageApiRepository(apiClient);
  late final InvitationRepository invitationRepository =
      InvitationApiRepository(apiClient);
  late final UserProfileRepository userProfileRepository =
      UserProfileApiRepository(apiClient);
  late final DirectMessageRepository directMessageRepository =
      DirectMessageApiRepository(apiClient);
  late final VoicePresenceRepository voicePresenceRepository =
      FirebaseVoicePresenceRepository();
  late final VoiceMeetingRepository voiceMeetingRepository =
      ChimeMeetingApiRepository(apiClient);
  late final ChatSocketService chatSocket = ChatSocketService(tokenStorage);
  late final VoiceSessionController voiceSession = VoiceSessionController(
    presenceRepository: voicePresenceRepository,
    meetingRepository: voiceMeetingRepository,
  );

  Future<void> saveSession({required User user, required String token}) async {
    await tokenStorage.saveToken(token);
    await sessionStorage.saveUser(user);
  }

  Future<void> clearSession() async {
    await voiceSession.leave();
    chatSocket.disconnect();
    await tokenStorage.clearToken();
    await sessionStorage.clearUser();
  }

  Future<User?> restoreSession() async {
    final token = await tokenStorage.getToken();
    if (token == null || token.isEmpty) return null;

    try {
      final user = await authRepository.getMe();
      await sessionStorage.saveUser(user);
      return user;
    } on AppException {
      await clearSession();
      return null;
    }
  }
}
