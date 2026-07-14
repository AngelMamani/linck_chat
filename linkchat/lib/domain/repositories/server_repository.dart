import "../entities/server.dart";
import "../entities/user.dart";

abstract class ServerRepository {
  Future<List<Server>> listPublicServers();
  Future<List<Server>> listMyServers();
  Future<Server> createServer({
    required String name,
    String? description,
    String visibility,
  });
  Future<void> joinServer(String serverId);
  Future<void> leaveServer(String serverId);
  Future<void> deleteServer(String serverId);
  Future<void> updateVisibility(String serverId, String visibility);
}

abstract class ChannelRepository {
  Future<List<Channel>> listByServer(String serverId);
  Future<Channel> create({required String serverId, required String name});
  Future<void> delete(String channelId);
}

abstract class MemberRepository {
  Future<List<Member>> listByServer(String serverId);
  Future<void> updateRole({
    required String serverId,
    required String userId,
    required String role,
  });
  Future<void> removeMember({
    required String serverId,
    required String userId,
  });
}

abstract class MessageRepository {
  Future<List<ChatMessage>> listByChannel(String channelId, {int limit = 50});
}

abstract class InvitationRepository {
  Future<({String code, String? inviteUrl})> create(String serverId);
  Future<Map<String, dynamic>> getByCode(String code);
  Future<Server> joinByCode(String code);
  Future<List<Map<String, dynamic>>> listByServer(String serverId);
  Future<void> disable(String code);
}

abstract class UserProfileRepository {
  Future<User> updateProfile({
    required String name,
    required String username,
    required String email,
  });
}
