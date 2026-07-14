import "user.dart";

class Server {
  const Server({
    required this.id,
    required this.name,
    this.description,
    this.ownerId,
    this.visibility = "public",
    this.role,
  });

  final String id;
  final String name;
  final String? description;
  final String? ownerId;
  final String visibility;
  final String? role;

  bool get isAdmin => role == "owner" || role == "admin";
  bool get isOwner => role == "owner";

  factory Server.fromJson(Map<String, dynamic> json) {
    return Server(
      id: (json["id"] ?? json["_id"] ?? "").toString(),
      name: (json["name"] ?? "").toString(),
      description: json["description"]?.toString(),
      ownerId: (json["ownerId"] ?? json["owner"]?["id"] ?? json["owner"]?["_id"])
          ?.toString(),
      visibility: (json["visibility"] ?? "public").toString(),
      role: json["role"]?.toString(),
    );
  }
}

class Channel {
  const Channel({
    required this.id,
    required this.name,
    required this.serverId,
  });

  final String id;
  final String name;
  final String serverId;

  factory Channel.fromJson(Map<String, dynamic> json) {
    return Channel(
      id: (json["id"] ?? json["_id"] ?? "").toString(),
      name: (json["name"] ?? "").toString(),
      serverId: (json["serverId"] ?? json["server"] ?? "").toString(),
    );
  }
}

class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.content,
    required this.username,
    this.channelId,
    this.userId,
    this.avatarUrl,
    this.createdAt,
  });

  final String id;
  final String content;
  final String username;
  final String? channelId;
  final String? userId;
  final String? avatarUrl;
  final DateTime? createdAt;

  factory ChatMessage.fromJson(Map<String, dynamic> json) {
    final rawDate = json["createdAt"] ?? json["hora"];
    return ChatMessage(
      id: (json["id"] ?? json["_id"] ?? DateTime.now().millisecondsSinceEpoch)
          .toString(),
      content: (json["content"] ?? json["mensaje"] ?? json["message"] ?? "")
          .toString(),
      username:
          (json["username"] ?? json["usuario"] ?? json["userName"] ?? "usuario")
              .toString(),
      channelId: json["channelId"]?.toString(),
      userId: (json["userId"] ?? json["senderId"])?.toString(),
      avatarUrl: json["avatarUrl"]?.toString(),
      createdAt: rawDate == null ? null : DateTime.tryParse(rawDate.toString()),
    );
  }
}

class Member {
  const Member({
    required this.id,
    required this.role,
    required this.user,
    this.active = true,
  });

  final String id;
  final String role;
  final User user;
  final bool active;

  factory Member.fromJson(Map<String, dynamic> json) {
    final userJson = json["user"] is Map<String, dynamic>
        ? json["user"] as Map<String, dynamic>
        : json["userId"] is Map<String, dynamic>
            ? json["userId"] as Map<String, dynamic>
            : <String, dynamic>{
                "id": json["userId"],
                "name": json["name"],
                "username": json["username"],
                "avatarUrl": json["avatarUrl"],
                "status": json["status"],
                "email": "",
              };

    return Member(
      id: (json["id"] ?? json["_id"] ?? "").toString(),
      role: (json["role"] ?? "member").toString(),
      active: json["active"] != false,
      user: User.fromJson(userJson),
    );
  }
}
