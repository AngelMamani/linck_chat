import "../entities/direct_message.dart";

abstract class DirectMessageRepository {
  Future<List<DirectConversation>> listConversations();
  Future<DirectConversation> openConversation(String targetUserId);
  Future<List<DirectMessage>> listMessages(String conversationId, {int limit = 50});
}
