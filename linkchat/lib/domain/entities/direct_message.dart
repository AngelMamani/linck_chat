import "user.dart";

class DirectConversation {
  const DirectConversation({
    required this.id,
    required this.peer,
    this.lastMessagePreview,
    this.lastMessageAt,
    this.lastSenderId,
    this.lastMessageStatus,
    this.unreadCount = 0,
  });

  final String id;
  final User peer;
  final String? lastMessagePreview;
  final DateTime? lastMessageAt;
  final String? lastSenderId;
  final String? lastMessageStatus;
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
      lastSenderId: json["lastSenderId"]?.toString(),
      lastMessageStatus: json["lastMessageStatus"]?.toString(),
      unreadCount: (json["unreadCount"] as num?)?.toInt() ?? 0,
    );
  }

  DirectConversation copyWith({
    User? peer,
    String? lastMessagePreview,
    DateTime? lastMessageAt,
    String? lastSenderId,
    String? lastMessageStatus,
    int? unreadCount,
  }) {
    return DirectConversation(
      id: id,
      peer: peer ?? this.peer,
      lastMessagePreview: lastMessagePreview ?? this.lastMessagePreview,
      lastMessageAt: lastMessageAt ?? this.lastMessageAt,
      lastSenderId: lastSenderId ?? this.lastSenderId,
      lastMessageStatus: lastMessageStatus ?? this.lastMessageStatus,
      unreadCount: unreadCount ?? this.unreadCount,
    );
  }
}

const statusRank = {
  "sent": 1,
  "delivered": 2,
  "seen": 3,
};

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
    this.deliveredAt,
    this.seenAt,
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
  final DateTime? deliveredAt;
  final DateTime? seenAt;
  final DateTime? createdAt;
  final bool deletedForEveryone;

  factory DirectMessage.fromJson(Map<String, dynamic> json) {
    final rawDate = json["createdAt"];
    final rawDelivered = json["deliveredAt"];
    final rawSeen = json["seenAt"];
    return DirectMessage(
      id: (json["id"] ?? json["_id"] ?? "").toString(),
      conversationId: (json["conversationId"] ?? "").toString(),
      senderId: (json["senderId"] ?? "").toString(),
      content: (json["content"] ?? "").toString(),
      senderName: json["senderName"]?.toString(),
      senderUsername: json["senderUsername"]?.toString(),
      senderAvatarUrl: json["senderAvatarUrl"]?.toString(),
      status: (json["status"] ?? "sent").toString(),
      deliveredAt:
          rawDelivered == null ? null : DateTime.tryParse(rawDelivered.toString()),
      seenAt: rawSeen == null ? null : DateTime.tryParse(rawSeen.toString()),
      createdAt: rawDate == null ? null : DateTime.tryParse(rawDate.toString()),
      deletedForEveryone: json["deletedForEveryone"] == true,
    );
  }

  DirectMessage copyWith({
    String? content,
    String? status,
    DateTime? deliveredAt,
    DateTime? seenAt,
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
      deliveredAt: deliveredAt ?? this.deliveredAt,
      seenAt: seenAt ?? this.seenAt,
      createdAt: createdAt,
      deletedForEveryone: deletedForEveryone ?? this.deletedForEveryone,
    );
  }

  DirectMessage applyStatusUpdate(Map<String, dynamic> update) {
    final nextStatus = (update["status"] ?? status).toString();
    final current = statusRank[status] ?? 0;
    final next = statusRank[nextStatus] ?? 0;
    if (next <= current) return this;

    final rawDelivered = update["deliveredAt"];
    final rawSeen = update["seenAt"];

    return copyWith(
      status: nextStatus,
      deliveredAt: rawDelivered == null
          ? deliveredAt
          : DateTime.tryParse(rawDelivered.toString()) ?? deliveredAt,
      seenAt: rawSeen == null
          ? seenAt
          : DateTime.tryParse(rawSeen.toString()) ?? seenAt,
    );
  }
}
