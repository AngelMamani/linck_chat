class VoiceChannel {
  const VoiceChannel({
    required this.id,
    required this.name,
    required this.serverId,
  });

  final String id;
  final String name;
  final String serverId;

  factory VoiceChannel.fromMap(String id, Map<String, dynamic> data) {
    return VoiceChannel(
      id: id,
      name: (data["name"] ?? "Voz").toString(),
      serverId: (data["serverId"] ?? "").toString(),
    );
  }
}

class VoiceParticipant {
  const VoiceParticipant({
    required this.userId,
    required this.username,
    this.name,
    this.avatarUrl,
    this.isMuted = false,
    this.isDeafened = false,
    this.isLocal = false,
  });

  final String userId;
  final String username;
  final String? name;
  final String? avatarUrl;
  final bool isMuted;
  final bool isDeafened;
  final bool isLocal;

  factory VoiceParticipant.fromMap(Map<String, dynamic> data, {bool isLocal = false}) {
    return VoiceParticipant(
      userId: (data["userId"] ?? data["id"] ?? "").toString(),
      username: (data["username"] ?? "usuario").toString(),
      name: data["name"]?.toString(),
      avatarUrl: data["avatarUrl"]?.toString(),
      isMuted: data["isMuted"] == true,
      isDeafened: data["isDeafened"] == true,
      isLocal: isLocal,
    );
  }
}

class ChimeSessionCredentials {
  const ChimeSessionCredentials({
    required this.meeting,
    required this.attendee,
  });

  final Map<String, dynamic> meeting;
  final Map<String, dynamic> attendee;
}
