import "package:cloud_firestore/cloud_firestore.dart";

import "../../domain/entities/user.dart";
import "../../domain/entities/voice.dart";
import "../../domain/errors/app_exception.dart";
import "../../domain/repositories/voice_repository.dart";

class FirebaseVoicePresenceRepository implements VoicePresenceRepository {
  FirebaseFirestore get _db => FirebaseFirestore.instance;

  CollectionReference<Map<String, dynamic>> _channels(String serverId) =>
      _db.collection("voiceServers").doc(serverId).collection("channels");

  CollectionReference<Map<String, dynamic>> _participants(
    String serverId,
    String channelId,
  ) =>
      _channels(serverId).doc(channelId).collection("participants");

  @override
  Future<VoiceChannel> createChannel({
    required String serverId,
    required String name,
    required User user,
  }) async {
    final channelName = name.trim();
    if (channelName.length < 2) {
      throw AppException("El nombre del canal de voz debe tener al menos 2 caracteres.");
    }

    final ref = await _channels(serverId).add({
      "name": channelName,
      "serverId": serverId,
      "createdAt": FieldValue.serverTimestamp(),
      "createdBy": {
        "userId": user.id,
        "username": user.username,
        "name": user.name,
      },
    });

    return VoiceChannel(id: ref.id, name: channelName, serverId: serverId);
  }

  @override
  Future<void> deleteChannel({
    required String serverId,
    required String channelId,
  }) async {
    final participants = await _participants(serverId, channelId).get();
    for (final doc in participants.docs) {
      await doc.reference.delete();
    }
    await _channels(serverId).doc(channelId).delete();
  }

  @override
  Stream<List<VoiceChannel>> watchChannels(String serverId) {
    return _channels(serverId)
        .orderBy("createdAt")
        .snapshots()
        .map(
          (snap) => snap.docs
              .map((doc) => VoiceChannel.fromMap(doc.id, doc.data()))
              .toList(),
        );
  }

  @override
  Stream<List<VoiceParticipant>> watchParticipants({
    required String serverId,
    required String channelId,
  }) {
    return _participants(serverId, channelId).snapshots().map(
          (snap) => snap.docs
              .map((doc) => VoiceParticipant.fromMap({...doc.data(), "id": doc.id}))
              .toList(),
        );
  }

  @override
  Future<void> joinParticipant({
    required String serverId,
    required String channelId,
    required User user,
  }) async {
    await _participants(serverId, channelId).doc(user.id).set({
      "userId": user.id,
      "username": user.username.trim().isNotEmpty
          ? user.username.trim()
          : (user.name.trim().isNotEmpty ? user.name.trim() : "usuario"),
      "name": user.name.trim().isNotEmpty ? user.name.trim() : user.username,
      "avatarUrl": user.avatarUrl,
      "isMuted": false,
      "isDeafened": false,
      "isVideoEnabled": false,
      "isScreenSharing": false,
      "joinedAt": FieldValue.serverTimestamp(),
    });
  }

  @override
  Future<void> leaveParticipant({
    required String serverId,
    required String channelId,
    required String userId,
  }) async {
    await _participants(serverId, channelId).doc(userId).delete();
  }

  @override
  Future<void> updateParticipant({
    required String serverId,
    required String channelId,
    required String userId,
    required Map<String, dynamic> data,
  }) async {
    await _participants(serverId, channelId).doc(userId).set(data, SetOptions(merge: true));
  }
}
