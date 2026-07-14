import "../../domain/entities/server.dart";
import "../../domain/entities/user.dart";
import "../../domain/repositories/server_repository.dart";
import "api_client.dart";

class ServerApiRepository implements ServerRepository {
  ServerApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<List<Server>> listPublicServers() async {
    final data = await _api.request("/api/servers", auth: false);
    final list = data["servers"];
    if (list is! List) return [];
    return list
        .whereType<Map>()
        .map((e) => Server.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }

  @override
  Future<List<Server>> listMyServers() async {
    final data = await _api.request("/api/members/me");
    final memberships = data["memberships"];
    if (memberships is! List) return [];

    return memberships.whereType<Map>().map((raw) {
      final map = Map<String, dynamic>.from(raw);
      final serverRaw = map["serverId"] ?? map["server"];
      final role = map["role"]?.toString();

      if (serverRaw is Map) {
        return Server.fromJson({
          ...Map<String, dynamic>.from(serverRaw),
          "role": role,
        });
      }

      return Server(
        id: serverRaw?.toString() ?? "",
        name: "Servidor",
        role: role,
      );
    }).where((s) => s.id.isNotEmpty).toList();
  }

  @override
  Future<Server> createServer({
    required String name,
    String? description,
    String visibility = "public",
  }) async {
    final data = await _api.request(
      "/api/servers",
      method: "POST",
      body: {
        "name": name.trim(),
        if (description != null && description.trim().isNotEmpty)
          "description": description.trim(),
        "visibility": visibility,
      },
    );
    final serverJson = data["server"];
    if (serverJson is! Map<String, dynamic>) {
      throw StateError("Respuesta create server inválida");
    }
    return Server.fromJson({...serverJson, "role": "owner"});
  }

  @override
  Future<void> joinServer(String serverId) async {
    await _api.request("/api/members/join/$serverId", method: "POST");
  }

  @override
  Future<void> leaveServer(String serverId) async {
    await _api.request("/api/members/leave/$serverId", method: "POST");
  }

  @override
  Future<void> deleteServer(String serverId) async {
    await _api.request("/api/servers/$serverId", method: "DELETE");
  }

  @override
  Future<void> updateVisibility(String serverId, String visibility) async {
    await _api.request(
      "/api/servers/$serverId/visibility",
      method: "PATCH",
      body: {"visibility": visibility},
    );
  }
}

class ChannelApiRepository implements ChannelRepository {
  ChannelApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<List<Channel>> listByServer(String serverId) async {
    final data = await _api.request("/api/channels/server/$serverId");
    final list = data["channels"];
    if (list is! List) return [];
    return list
        .whereType<Map>()
        .map((e) => Channel.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }

  @override
  Future<Channel> create({required String serverId, required String name}) async {
    final data = await _api.request(
      "/api/channels",
      method: "POST",
      body: {"serverId": serverId, "name": name.trim()},
    );
    final channel = data["channel"];
    if (channel is! Map<String, dynamic>) {
      throw StateError("Respuesta create channel inválida");
    }
    return Channel.fromJson(channel);
  }

  @override
  Future<void> delete(String channelId) async {
    await _api.request("/api/channels/$channelId", method: "DELETE");
  }
}

class MemberApiRepository implements MemberRepository {
  MemberApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<List<Member>> listByServer(String serverId) async {
    final data = await _api.request("/api/members/server/$serverId");
    final list = data["members"];
    if (list is! List) return [];
    return list
        .whereType<Map>()
        .map((e) => Member.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }

  @override
  Future<void> updateRole({
    required String serverId,
    required String userId,
    required String role,
  }) async {
    await _api.request(
      "/api/members/server/$serverId/users/$userId/role",
      method: "PATCH",
      body: {"role": role},
    );
  }

  @override
  Future<void> removeMember({
    required String serverId,
    required String userId,
  }) async {
    await _api.request(
      "/api/members/server/$serverId/users/$userId",
      method: "DELETE",
    );
  }
}

class MessageApiRepository implements MessageRepository {
  MessageApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<List<ChatMessage>> listByChannel(String channelId, {int limit = 50}) async {
    final data = await _api.request(
      "/api/messages/channel/$channelId",
      query: {"limit": "$limit"},
    );
    final list = data["messages"];
    if (list is! List) return [];
    return list
        .whereType<Map>()
        .map((e) => ChatMessage.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }
}

class InvitationApiRepository implements InvitationRepository {
  InvitationApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<({String code, String? inviteUrl})> create(String serverId) async {
    final data = await _api.request(
      "/api/invitations",
      method: "POST",
      body: {"serverId": serverId},
    );
    final invitation = data["invitation"];
    final code = invitation is Map
        ? (invitation["code"] ?? "").toString()
        : (data["code"] ?? "").toString();
    return (code: code, inviteUrl: data["inviteUrl"]?.toString());
  }

  @override
  Future<Map<String, dynamic>> getByCode(String code) async {
    return _api.request("/api/invitations/$code", auth: false);
  }

  @override
  Future<Server> joinByCode(String code) async {
    final data = await _api.request("/api/invitations/join/$code", method: "POST");
    final server = data["server"];
    if (server is! Map<String, dynamic>) {
      throw StateError("Join invite inválido");
    }
    return Server.fromJson(server);
  }

  @override
  Future<List<Map<String, dynamic>>> listByServer(String serverId) async {
    final data = await _api.request(
      "/api/invitations",
      query: {"serverId": serverId},
    );
    final list = data["invitations"];
    if (list is! List) return [];
    return list.whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<void> disable(String code) async {
    await _api.request("/api/invitations/$code/disable", method: "PATCH");
  }
}

class UserProfileApiRepository implements UserProfileRepository {
  UserProfileApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<User> updateProfile({
    required String name,
    required String username,
    required String email,
  }) async {
    final data = await _api.request(
      "/api/users/me",
      method: "PATCH",
      body: {
        "name": name.trim(),
        "username": username.trim(),
        "email": email.trim(),
      },
    );
    final user = data["user"];
    if (user is! Map<String, dynamic>) {
      throw StateError("Update profile inválido");
    }
    return User.fromJson(user);
  }
}
