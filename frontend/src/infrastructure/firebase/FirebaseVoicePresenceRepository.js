import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { IVoicePresenceRepository } from "../../domain/ports/IVoicePresenceRepository.js";
import { db, isFirebaseConfigured } from "./firebase.client.js";

/** Con heartbeat: si no hay señal en este tiempo → fantasma. */
const STALE_AFTER_MS = 45_000;
/** Sin heartbeat (p. ej. móvil): gracia más larga para no perder avatar/perfil. */
const STALE_WITHOUT_HEARTBEAT_MS = 10 * 60 * 1000;

function ensureFirebase() {
  if (!isFirebaseConfigured() || !db) {
    throw new Error(
      "Firebase no está configurado. Revisa las variables VITE_FIREBASE_* en frontend/.env"
    );
  }
}

function getChannelsCollection(serverId) {
  return collection(db, "voiceServers", serverId, "channels");
}

function getParticipantsCollection(serverId, channelId) {
  return collection(db, "voiceServers", serverId, "channels", channelId, "participants");
}

function getSignalingCollection(serverId, channelId) {
  return collection(db, "voiceServers", serverId, "channels", channelId, "signaling");
}

function toMillis(value) {
  if (!value) return null;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.seconds === "number") {
    return value.seconds * 1000 + Math.floor((value.nanoseconds ?? 0) / 1e6);
  }
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isFreshParticipant(participant, now = Date.now()) {
  const lastSeen = toMillis(participant.lastSeenAt);
  if (lastSeen != null) {
    return now - lastSeen < STALE_AFTER_MS;
  }

  const joinedAt = toMillis(participant.joinedAt);
  if (joinedAt != null) {
    return now - joinedAt < STALE_WITHOUT_HEARTBEAT_MS;
  }

  return false;
}

function filterFreshParticipants(participants = []) {
  const now = Date.now();
  return participants.filter((participant) => isFreshParticipant(participant, now));
}

export class FirebaseVoicePresenceRepository extends IVoicePresenceRepository {
  async createChannel({ serverId, name, user }) {
    ensureFirebase();

    const channelName = name.trim();
    if (channelName.length < 2) {
      throw new Error("El nombre del canal de voz debe tener al menos 2 caracteres");
    }

    const channelRef = await addDoc(getChannelsCollection(serverId), {
      name: channelName,
      serverId,
      createdAt: serverTimestamp(),
      createdBy: {
        userId: user.id,
        username: user.username,
        name: user.name ?? user.username,
      },
    });

    return { id: channelRef.id, name: channelName, serverId };
  }

  async deleteChannel({ serverId, channelId }) {
    ensureFirebase();

    const participantsSnap = await getDocs(getParticipantsCollection(serverId, channelId));
    await Promise.all(participantsSnap.docs.map((participant) => deleteDoc(participant.ref)));

    const signalingSnap = await getDocs(getSignalingCollection(serverId, channelId));
    await Promise.all(signalingSnap.docs.map((signal) => deleteDoc(signal.ref)));

    await deleteDoc(doc(getChannelsCollection(serverId), channelId));
  }

  subscribeVoiceChannels(serverId, onChange, onError) {
    ensureFirebase();

    const channelsQuery = query(getChannelsCollection(serverId), orderBy("createdAt", "asc"));

    return onSnapshot(
      channelsQuery,
      (snapshot) => {
        onChange(
          snapshot.docs.map((channelDoc) => ({
            id: channelDoc.id,
            ...channelDoc.data(),
          }))
        );
      },
      onError
    );
  }

  async joinParticipant({ serverId, channelId, user }) {
    ensureFirebase();

    await this.pruneStaleParticipants({ serverId, channelId }).catch(() => {});

    await setDoc(doc(getParticipantsCollection(serverId, channelId), String(user.id)), {
      userId: String(user.id),
      username: String(user.username || user.name || `user-${user.id}`).trim(),
      name: user.name ?? user.username ?? null,
      avatarUrl: user.avatarUrl ?? null,
      isMuted: false,
      isDeafened: false,
      isVideoEnabled: false,
      isScreenSharing: false,
      joinedAt: serverTimestamp(),
      lastSeenAt: serverTimestamp(),
    });
  }

  async leaveParticipant({ serverId, channelId, userId }) {
    ensureFirebase();
    await deleteDoc(doc(getParticipantsCollection(serverId, channelId), String(userId)));
  }

  async updateParticipant({ serverId, channelId, userId, data }) {
    ensureFirebase();
    await setDoc(
      doc(getParticipantsCollection(serverId, channelId), String(userId)),
      {
        ...data,
        lastSeenAt: serverTimestamp(),
      },
      {
        merge: true,
      },
    );
  }

  async heartbeatParticipant({ serverId, channelId, userId }) {
    ensureFirebase();

    await setDoc(
      doc(getParticipantsCollection(serverId, channelId), String(userId)),
      { lastSeenAt: serverTimestamp() },
      { merge: true },
    );

    await this.pruneStaleParticipants({ serverId, channelId, keepUserId: userId }).catch(
      () => {},
    );
  }

  async pruneStaleParticipants({ serverId, channelId, keepUserId = null }) {
    ensureFirebase();

    const snapshot = await getDocs(getParticipantsCollection(serverId, channelId));
    const now = Date.now();
    const keepId = keepUserId != null ? String(keepUserId) : null;

    const staleDocs = snapshot.docs.filter((participantDoc) => {
      if (keepId && participantDoc.id === keepId) return false;
      return !isFreshParticipant({ id: participantDoc.id, ...participantDoc.data() }, now);
    });

    await Promise.all(staleDocs.map((participantDoc) => deleteDoc(participantDoc.ref)));

    return staleDocs.length;
  }

  subscribeVoiceParticipants({ serverId, channelId }, onChange, onError) {
    ensureFirebase();

    let pruneTimer = null;

    const unsubscribe = onSnapshot(
      getParticipantsCollection(serverId, channelId),
      (snapshot) => {
        const allParticipants = snapshot.docs.map((participantDoc) => ({
          id: participantDoc.id,
          ...participantDoc.data(),
        }));
        const freshParticipants = filterFreshParticipants(allParticipants);

        onChange(freshParticipants);

        // Limpia fantasmas en background (docs viejos sin heartbeat).
        if (freshParticipants.length < allParticipants.length) {
          window.clearTimeout(pruneTimer);
          pruneTimer = window.setTimeout(() => {
            this.pruneStaleParticipants({ serverId, channelId }).catch(() => {});
          }, 1500);
        }
      },
      onError
    );

    return () => {
      window.clearTimeout(pruneTimer);
      unsubscribe?.();
    };
  }

  async sendSignal({ serverId, channelId, signal }) {
    ensureFirebase();
    await addDoc(getSignalingCollection(serverId, channelId), {
      ...signal,
      createdAt: serverTimestamp(),
    });
  }

  subscribeSignals({ serverId, channelId, userId }, onSignal, onError) {
    ensureFirebase();

    const incomingQuery = query(
      getSignalingCollection(serverId, channelId),
      where("toUserId", "==", String(userId))
    );

    return onSnapshot(
      incomingQuery,
      (snapshot) => {
        snapshot.docChanges().forEach((change) => {
          if (change.type === "added") {
            onSignal({ id: change.doc.id, ...change.doc.data() });
          }
        });
      },
      onError
    );
  }

  async deleteSignal({ serverId, channelId, signalId }) {
    ensureFirebase();
    await deleteDoc(doc(getSignalingCollection(serverId, channelId), signalId));
  }
}
