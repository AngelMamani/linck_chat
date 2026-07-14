import "../../domain/entities/direct_message.dart";
import "../../domain/repositories/direct_message_repository.dart";
import "api_client.dart";

class DirectMessageApiRepository implements DirectMessageRepository {
  DirectMessageApiRepository(this._api);
  final ApiClient _api;

  @override
  Future<List<DirectConversation>> listConversations() async {
    final data = await _api.request("/api/dms");
    final list = data["conversations"];
    if (list is! List) return [];
    return list
        .whereType<Map>()
        .map((e) => DirectConversation.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }

  @override
  Future<DirectConversation> openConversation(String targetUserId) async {
    final data = await _api.request(
      "/api/dms",
      method: "POST",
      body: {"targetUserId": targetUserId},
    );
    final conversation = data["conversation"];
    if (conversation is! Map<String, dynamic>) {
      throw StateError("Open DM inválido");
    }
    return DirectConversation.fromJson(conversation);
  }

  @override
  Future<List<DirectMessage>> listMessages(
    String conversationId, {
    int limit = 50,
  }) async {
    final data = await _api.request(
      "/api/dms/$conversationId/messages",
      query: {"limit": "$limit"},
    );
    final list = data["messages"];
    if (list is! List) return [];
    return list
        .whereType<Map>()
        .map((e) => DirectMessage.fromJson(Map<String, dynamic>.from(e)))
        .toList();
  }
}
