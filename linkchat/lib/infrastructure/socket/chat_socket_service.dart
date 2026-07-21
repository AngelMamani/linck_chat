import "package:socket_io_client/socket_io_client.dart" as io;

import "../config/app_config.dart";
import "../http/api_client.dart";
import "../../domain/entities/direct_message.dart";
import "../../domain/entities/server.dart";

typedef JsonMap = Map<String, dynamic>;

class ChatSocketService {
  ChatSocketService(this._tokenStorage);

  final TokenStorage _tokenStorage;
  io.Socket? _socket;

  bool get isConnected => _socket?.connected == true;

  Future<void> connect() async {
    if (_socket != null) return;

    final token = await _tokenStorage.getToken();
    final builder = io.OptionBuilder()
        .setTransports(["websocket"])
        .enableAutoConnect()
        .enableReconnection();

    if (token != null && token.isNotEmpty) {
      builder.setAuth({"token": token});
    }

    _socket = io.io(AppConfig.socketUrl, builder.build());
  }

  void disconnect() {
    _socket?.dispose();
    _socket = null;
  }

  void joinUser({
    required String userId,
    required String username,
    String? avatarUrl,
  }) {
    _socket?.emit("join_user", {
      "userId": userId,
      "username": username,
      "avatarUrl": avatarUrl,
    });
  }

  void joinChannel({
    required String channelId,
    required String username,
    String? userId,
    String? avatarUrl,
  }) {
    _socket?.emit("join_channel", {
      "channelId": channelId,
      "username": username,
      "userId": userId,
      "avatarUrl": avatarUrl,
    });
  }

  void sendChannelMessage({
    required String channelId,
    required String username,
    required String message,
  }) {
    _socket?.emit("send_message", {
      "channelId": channelId,
      "username": username,
      "message": message,
    });
  }

  void typingStart({required String channelId, required String username}) {
    _socket?.emit("typing_start", {
      "channelId": channelId,
      "username": username,
    });
  }

  void typingStop({required String channelId, required String username}) {
    _socket?.emit("typing_stop", {
      "channelId": channelId,
      "username": username,
    });
  }

  void onReceiveMessage(void Function(ChatMessage message) handler) {
    _socket?.on("receive_message", (data) {
      if (data is Map) {
        handler(ChatMessage.fromJson(Map<String, dynamic>.from(data)));
      }
    });
  }

  void onTypingUpdate(void Function(String username, bool isTyping) handler) {
    _socket?.on("typing_update", (data) {
      if (data is Map) {
        handler(
          (data["username"] ?? "").toString(),
          data["isTyping"] == true,
        );
      }
    });
  }

  void joinDm(String conversationId) {
    _socket?.emit("join_dm", {"conversationId": conversationId});
  }

  void leaveDm(String conversationId) {
    _socket?.emit("leave_dm", {"conversationId": conversationId});
  }

  void sendDm({required String conversationId, required String content}) {
    _socket?.emit("send_dm", {
      "conversationId": conversationId,
      "content": content,
    });
  }

  void onReceiveDm(void Function(DirectMessage message) handler) {
    _socket?.on("receive_dm", (data) {
      if (data is Map) {
        handler(DirectMessage.fromJson(Map<String, dynamic>.from(data)));
      }
    });
  }

  void onDmUnread(void Function(String conversationId, int unread) handler) {
    _socket?.on("dm_unread_update", (data) {
      if (data is Map) {
        handler(
          (data["conversationId"] ?? "").toString(),
          (data["unreadCount"] as num?)?.toInt() ?? 0,
        );
      }
    });
  }

  void onDmStatusUpdate(void Function(Map<String, dynamic> update) handler) {
    _socket?.on("dm_status_update", (data) {
      if (data is Map) {
        handler(Map<String, dynamic>.from(data));
      }
    });
  }

  void offAll() {
    final socket = _socket;
    if (socket == null) return;
    socket.off("receive_message");
    socket.off("typing_update");
    socket.off("receive_dm");
    socket.off("dm_unread_update");
    socket.off("dm_status_update");
  }
}
