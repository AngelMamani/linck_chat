import "package:cloud_firestore/cloud_firestore.dart";

import "../../domain/entities/user.dart";
import "../../domain/entities/voice.dart";
import "../../domain/errors/app_exception.dart";
import "../../domain/repositories/voice_repository.dart";

const _staleAfterMs = 45 * 1000;
const _staleWithoutHeartbeatMs = 10 * 60 * 1000;

class FirebaseVoicePresenceRepository implements VoicePresenceRepository {
  FirebaseFirestore get _db => FirebaseFirestore.instance;

  CollectionReference<Map<String, dynamic>> _channels(String serverId) =>
      _db.collection("voiceServers").doc(serverId).collection("channels");

  CollectionReference<Map<String, dynamic>> _participants(
    String serverId,
    String channelId,
  ) =>
      _channels(serverId).doc(channelId).collection("participants");

  int? _toMillis(dynamic value) {
    if (value == null) return null;
    if (value is Timestamp) return value.millisecondsSinceEpoch;
    if (value is DateTime) return value.millisecondsSinceEpoch;
    if (value is num) return value.toInt();
    return DateTime.tryParse(value.toString())?.millisecondsSinceEpoch;
  }

  bool _isFresh(Map<String, dynamic> data, {DateTime? now}) {
    final current = now ?? DateTime.now();
    final lastSeen = _toMillis(data["lastSeenAt"]);
    if (lastSeen != null) {
      return current.millisecondsSinceEpoch - lastSeen < _staleAfterMs;
    }
    final joinedAt = _toMillis(data["joinedAt"]);
    if (joinedAt != null) {
      return current.millisecondsSinceEpoch - joinedAt < _staleWithoutHeartbeatMs;
    }
    return false;
  }

  List<VoiceParticipant> _mapFreshParticipants(
    List<QueryDocumentSnapshot<Map<String, dynamic>>> docs,
  ) {
    final now = DateTime.now();
    return docs
        .where((doc) => _isFresh(doc.data(), now: now))
        .map((doc) => VoiceParticipant.fromMap({...doc.data(), "id": doc.id}))
        .toList();
  }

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
    return _participants(serverId, channelId).snapshots().asyncMap((snap) async {
      final fresh = _mapFreshParticipants(snap.docs);
      if (fresh.length < snap.docs.length) {
        // Limpia fantasmas en background sin bloquear el stream.
        // ignore: unawaited_futures
        pruneStaleParticipants(serverId: serverId, channelId: channelId);
      }
      return fresh;
    });
  }

  @override
  Future<void> joinParticipant({
    required String serverId,
    required String channelId,
    required User user,
  }) async {
    await pruneStaleParticipants(serverId: serverId, channelId: channelId);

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
      "lastSeenAt": FieldValue.serverTimestamp(),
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
    await _participants(serverId, channelId).doc(userId).set(
      {
        ...data,
        "lastSeenAt": FieldValue.serverTimestamp(),
      },
      SetOptions(merge: true),
    );
  }

  @override
  Future<void> heartbeatParticipant({
    required String serverId,
    required String channelId,
    required String userId,
  }) async {
    await _participants(serverId, channelId).doc(userId).set(
      {"lastSeenAt": FieldValue.serverTimestamp()},
      SetOptions(merge: true),
    );
    await pruneStaleParticipants(
      serverId: serverId,
      channelId: channelId,
      keepUserId: userId,
    );
  }

  @override
  Future<int> pruneStaleParticipants({
    required String serverId,
    required String channelId,
    String? keepUserId,
  }) async {
    final snapshot = await _participants(serverId, channelId).get();
    final now = DateTime.now();
    var removed = 0;

    for (final doc in snapshot.docs) {
      if (keepUserId != null && doc.id == keepUserId) continue;
      if (_isFresh(doc.data(), now: now)) continue;
      await doc.reference.delete();
      removed += 1;
    }

    return removed;
  }
}
