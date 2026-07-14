import "user.dart";

class DirectConversation {
  const DirectConversation({
    required this.id,
    required this.peer,
    this.lastMessagePreview,
    this.lastMessageAt,
    this.unreadCount = 0,
  });

  final String id;
  final User peer;
  final String? lastMessagePreview;
  final DateTime? lastMessageAt;
  final int unreadCount;

  factory DirectConversation.fromJson(Map<String, dynamic> json) {
    final peerJson = json["peer"] is Map<String, dynamic>
        ? json["peer"] as Map<String, dynamic>
        : <String, dynamic>{
            "id": "",
            "name": "Usuario",
            "username": "usuario",
            "email": "",
          };

    final rawDate = json["lastMessageAt"];
    return DirectConversation(
      id: (json["id"] ?? json["_id"] ?? "").toString(),
      peer: User.fromJson(peerJson),
      lastMessagePreview: json["lastMessagePreview"]?.toString(),
      lastMessageAt:
          rawDate == null ? null : DateTime.tryParse(rawDate.toString()),
      unreadCount: (json["unreadCount"] as num?)?.toInt() ?? 0,
    );
  }
}

class DirectMessage {
  const DirectMessage({
    required this.id,
    required this.conversationId,
    required this.senderId,
    required this.content,
    this.senderName,
    this.senderUsername,
    this.senderAvatarUrl,
    this.status = "sent",
    this.createdAt,
    this.deletedForEveryone = false,
  });

  final String id;
  final String conversationId;
  final String senderId;
  final String content;
  final String? senderName;
  final String? senderUsername;
  final String? senderAvatarUrl;
  final String status;
  final DateTime? createdAt;
  final bool deletedForEveryone;

  factory DirectMessage.fromJson(Map<String, dynamic> json) {
    final rawDate = json["createdAt"];
    return DirectMessage(
      id: (json["id"] ?? json["_id"] ?? "").toString(),
      conversationId: (json["conversationId"] ?? "").toString(),
      senderId: (json["senderId"] ?? "").toString(),
      content: (json["content"] ?? "").toString(),
      senderName: json["senderName"]?.toString(),
      senderUsername: json["senderUsername"]?.toString(),
      senderAvatarUrl: json["senderAvatarUrl"]?.toString(),
      status: (json["status"] ?? "sent").toString(),
      createdAt: rawDate == null ? null : DateTime.tryParse(rawDate.toString()),
      deletedForEveryone: json["deletedForEveryone"] == true,
    );
  }

  DirectMessage copyWith({
    String? content,
    String? status,
    bool? deletedForEveryone,
  }) {
    return DirectMessage(
      id: id,
      conversationId: conversationId,
      senderId: senderId,
      content: content ?? this.content,
      senderName: senderName,
      senderUsername: senderUsername,
      senderAvatarUrl: senderAvatarUrl,
      status: status ?? this.status,
      createdAt: createdAt,
      deletedForEveryone: deletedForEveryone ?? this.deletedForEveryone,
    );
  }
}
