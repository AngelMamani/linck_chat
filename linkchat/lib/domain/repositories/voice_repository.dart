import "../entities/user.dart";
import "../entities/voice.dart";

abstract class VoicePresenceRepository {
  Future<VoiceChannel> createChannel({
    required String serverId,
    required String name,
    required User user,
  });

  Future<void> deleteChannel({
    required String serverId,
    required String channelId,
  });

  Stream<List<VoiceChannel>> watchChannels(String serverId);

  Stream<List<VoiceParticipant>> watchParticipants({
    required String serverId,
    required String channelId,
  });

  Future<void> joinParticipant({
    required String serverId,
    required String channelId,
    required User user,
  });

  Future<void> leaveParticipant({
    required String serverId,
    required String channelId,
    required String userId,
  });

  Future<void> updateParticipant({
    required String serverId,
    required String channelId,
    required String userId,
    required Map<String, dynamic> data,
  });

  Future<void> heartbeatParticipant({
    required String serverId,
    required String channelId,
    required String userId,
  });

  Future<int> pruneStaleParticipants({
    required String serverId,
    required String channelId,
    String? keepUserId,
  });
}

abstract class VoiceMeetingRepository {
  Future<ChimeSessionCredentials> joinMeeting({
    required String externalMeetingId,
    required String attendeeName,
    required String attendeeExternalId,
  });
}

class VoiceMeetingId {
  static String build(String serverId, String channelId) =>
      "linkchat-$serverId-$channelId";
}
