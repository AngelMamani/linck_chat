import {
  ConsoleLogger,
  DefaultDeviceController,
  DefaultMeetingSession,
  LogLevel,
  MeetingSessionConfiguration,
  MeetingSessionStatusCode,
} from "amazon-chime-sdk-js";

export class ChimeMeetingManager {
  constructor({
    serverId,
    channelId,
    externalMeetingId,
    currentUser,
    onParticipantsChange,
    onLocalStateChange,
    onError,
    onSessionEnded,
    voiceMeetingRepository,
    voicePresenceRepository,
  }) {
    if (!voiceMeetingRepository || !voicePresenceRepository) {
      throw new Error(
        "ChimeMeetingManager requiere voiceMeetingRepository y voicePresenceRepository."
      );
    }

    this.voiceMeetingRepository = voiceMeetingRepository;
    this.voicePresenceRepository = voicePresenceRepository;

    this.serverId = serverId
    this.channelId = channelId
    this.externalMeetingId = externalMeetingId
    this.currentUser = currentUser
    this.onParticipantsChange = onParticipantsChange
    this.onLocalStateChange = onLocalStateChange
    this.onError = onError
    this.onSessionEnded = onSessionEnded

    this.logger = new ConsoleLogger('LinkChatChime', LogLevel.WARN)
    this.deviceController = new DefaultDeviceController(this.logger)
    this.meetingSession = null
    this.audioVideo = null
    this.audioElement = null
    this.participants = new Map()
    this.isMuted = false
    this.isDeafened = false
    this.isVideoEnabled = false
    this.isScreenSharing = false
    this.isActive = false
    this.isConnected = false
    this.observer = null
    this.videoElements = new Map()
    this.contentVideoElements = new Map()
    this.leavingPromise = null
    this.firestoreUnsubscriber = null
    this.firestoreParticipantsByAttendeeId = new Map()
    this.firestoreParticipantsByUserId = new Map()
    this.speakingTimeouts = new Map()
    this.presenceHeartbeatId = null
  }

  getLocalAttendeeId() {
    return this.meetingSession?.configuration?.credentials?.attendeeId ?? null
  }

  normalizeAttendeeId(attendeeId) {
    return attendeeId == null ? null : String(attendeeId)
  }

  getBaseAttendeeId(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId) return null

    return normalizedAttendeeId.split("#")[0]
  }

  isContentAttendeeId(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    return Boolean(normalizedAttendeeId?.includes("#content"))
  }

  resolveVideoState(patch = {}, firestoreProfile = null) {
    const hasLiveTile = patch.tileId != null
    const firestoreOn = Boolean(firestoreProfile?.isVideoEnabled)

    if (hasLiveTile) {
      return {
        isVideoEnabled: true,
        tileId: patch.tileId,
      }
    }

    if (patch.chimeVideoOff) {
      return {
        isVideoEnabled: false,
        tileId: null,
      }
    }

    if (firestoreOn || patch.isVideoEnabled === true) {
      return {
        isVideoEnabled: true,
        tileId: patch.tileId ?? null,
      }
    }

    return {
      isVideoEnabled: false,
      tileId: null,
    }
  }

  enrichParticipantProfile(attendeeId, patch = {}) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)
    const firestoreProfile = this.resolveFirestoreProfile(normalizedAttendeeId, patch)

    const videoState = this.resolveVideoState(patch, firestoreProfile)
    const avatarUrl =
      firestoreProfile?.avatarUrl ||
      patch.avatarUrl ||
      null

    return {
      attendeeId: normalizedAttendeeId,
      userId: firestoreProfile?.userId ?? patch.userId ?? normalizedAttendeeId,
      username: (() => {
        const value = String(
          firestoreProfile?.username ||
            patch.username ||
            firestoreProfile?.name ||
            patch.name ||
            "",
        ).trim()
        return value || "Participante"
      })(),
      name: (() => {
        const value = String(
          firestoreProfile?.username ||
            patch.username ||
            firestoreProfile?.name ||
            patch.name ||
            "",
        ).trim()
        return value || "Participante"
      })(),
      avatarUrl,
      isMuted: patch.isMuted ?? firestoreProfile?.isMuted ?? false,
      isDeafened: patch.isDeafened ?? firestoreProfile?.isDeafened ?? false,
      isSpeaking: Boolean(patch.isSpeaking),
      isVideoEnabled: videoState.isVideoEnabled,
      tileId: videoState.tileId,
      chimeVideoOff: Boolean(patch.chimeVideoOff),
      isLocal:
        patch.isLocal ??
        String(normalizedAttendeeId) === String(this.getLocalAttendeeId()),
      isScreenSharing:
        patch.isScreenSharing ?? firestoreProfile?.isScreenSharing ?? false,
      contentTileId: patch.contentTileId ?? null,
    }
  }

  resolveFirestoreProfile(attendeeId, patch = {}) {
    const byAttendee = this.firestoreParticipantsByAttendeeId.get(
      this.normalizeAttendeeId(attendeeId),
    )
    if (byAttendee) return byAttendee

    const userId = patch.userId != null ? String(patch.userId) : ''
    if (userId) {
      const byUserId = this.firestoreParticipantsByUserId.get(userId)
      if (byUserId) return byUserId
    }

    const username = String(patch.username || patch.name || '')
      .trim()
      .replace(/^@/, '')
      .toLowerCase()

    if (!username) return null

    for (const profile of this.firestoreParticipantsByUserId.values()) {
      const profileUsername = String(profile.username || profile.name || '')
        .trim()
        .replace(/^@/, '')
        .toLowerCase()
      if (profileUsername && profileUsername === username) {
        return profile
      }
    }

    return null
  }

  mergeParticipantsWithFirestore() {
    this.participants.forEach((participant, attendeeId) => {
      const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)
      const firestoreProfile = this.resolveFirestoreProfile(normalizedAttendeeId, participant)

      const patch = { ...participant }

      if (participant.tileId != null || firestoreProfile?.isVideoEnabled) {
        patch.chimeVideoOff = false
      }

      this.participants.set(
        normalizedAttendeeId,
        this.enrichParticipantProfile(normalizedAttendeeId, patch),
      )
    })

    this.participants.forEach((participant, attendeeId) => {
      if (participant.isVideoEnabled && participant.tileId == null && !participant.isLocal) {
        this.syncVideoTilesForAttendee(attendeeId)
        this.queueRemoteVideoSync(attendeeId)
      }
    })

    this.emitParticipants()
  }

  subscribeFirestoreRoster() {
    this.firestoreUnsubscriber?.()
    this.firestoreParticipantsByAttendeeId.clear()
    this.firestoreParticipantsByUserId.clear()

    this.firestoreUnsubscriber = this.voicePresenceRepository.subscribeVoiceParticipants(
      { serverId: this.serverId, channelId: this.channelId },
      (participants) => {
        this.firestoreParticipantsByAttendeeId.clear()
        this.firestoreParticipantsByUserId.clear()

        participants.forEach((participant) => {
          this.firestoreParticipantsByUserId.set(String(participant.userId), participant)

          if (participant.chimeAttendeeId) {
            this.firestoreParticipantsByAttendeeId.set(
              String(participant.chimeAttendeeId),
              participant,
            )
          }
        })

        this.mergeParticipantsWithFirestore()
      },
      () => {},
    )
  }

  startPresenceHeartbeat() {
    this.stopPresenceHeartbeat()

    const beat = () => {
      if (!this.isActive || !this.currentUser?.id) return

      this.voicePresenceRepository
        .heartbeatParticipant({
          serverId: this.serverId,
          channelId: this.channelId,
          userId: this.currentUser.id,
        })
        .catch(() => {})
    }

    beat()
    this.presenceHeartbeatId = window.setInterval(beat, 15_000)
  }

  stopPresenceHeartbeat() {
    if (this.presenceHeartbeatId != null) {
      window.clearInterval(this.presenceHeartbeatId)
      this.presenceHeartbeatId = null
    }
  }

  ensureConnected() {
    if (!this.audioVideo || !this.isActive || !this.isConnected) {
      throw new Error('La sesión de voz se desconectó. Sal y vuelve a entrar al canal.')
    }
  }

  handleSessionStopped(sessionStatus) {
    this.isConnected = false
    this.isActive = false

    const statusCode = sessionStatus.statusCode()

    if (statusCode === MeetingSessionStatusCode.AudioJoinedFromAnotherDevice) {
      this.onError?.(
        'Detectamos otra conexión de voz con tu usuario. Sal del canal y vuelve a entrar.',
      )
    } else if (statusCode === MeetingSessionStatusCode.MeetingEnded) {
      this.onError?.('La reunión de voz terminó.')
    }

    this.onSessionEnded?.(sessionStatus)
  }

  getAttendeeLabel(attendeeId) {
    const participant = this.participants.get(attendeeId)

    if (participant?.username) return participant.username
    if (participant?.name) return participant.name

    return "Participante"
  }

  /** Formato compartido web/móvil: username|u{userId}|timestamp */
  parseExternalUserId(externalUserId) {
    const raw = String(externalUserId || "").trim()
    if (!raw) return { username: "", userId: "" }

    const pipe = raw.match(/^([^|]+)\|u([^|]+)\|/)
    if (pipe) {
      return {
        username: String(pipe[1] || "").trim(),
        userId: String(pipe[2] || "").trim(),
      }
    }

    const legacy = raw.match(/linkchat-u([^-|#]+)/i)
    if (legacy) {
      return { username: "", userId: String(legacy[1] || "").trim() }
    }

    return { username: "", userId: "" }
  }

  resolveAccountUsername(user = this.currentUser) {
    const username = String(user?.username ?? "").trim()
    if (username) return username
    const name = String(user?.name ?? "").trim()
    if (name) return name
    return `user-${user?.id ?? "anon"}`
  }

  emitParticipants() {
    const nextParticipants = [...this.participants.values()].sort((left, right) =>
      String(left.username ?? left.name ?? left.attendeeId).localeCompare(
        String(right.username ?? right.name ?? right.attendeeId),
      ),
    )

    this.onParticipantsChange?.(nextParticipants)
  }

  upsertParticipant(attendeeId, patch = {}) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId) return

    const currentParticipant = this.participants.get(normalizedAttendeeId) ?? {}

    this.participants.set(
      normalizedAttendeeId,
      this.enrichParticipantProfile(normalizedAttendeeId, {
        ...currentParticipant,
        ...patch,
      }),
    )

    this.emitParticipants()
  }

  removeParticipant(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId || !this.participants.has(normalizedAttendeeId)) return

    this.participants.delete(normalizedAttendeeId)
    this.emitParticipants()
  }

  syncLocalParticipantToFirestore() {
    this.voicePresenceRepository
      .updateParticipant({
        serverId: this.serverId,
        channelId: this.channelId,
        userId: this.currentUser.id,
        data: {
          chimeAttendeeId: this.getLocalAttendeeId(),
          isMuted: this.isMuted,
          isDeafened: this.isDeafened,
          isVideoEnabled: this.isVideoEnabled,
          isScreenSharing: this.isScreenSharing,
        },
      })
      .catch((error) => {
        console.warn(
          "[voice] No se pudo actualizar presencia local:",
          error?.message ?? error,
        )
      })
  }

  emitLocalStateChange() {
    this.onLocalStateChange?.({
      isMuted: this.isMuted,
      isDeafened: this.isDeafened,
      isVideoEnabled: this.isVideoEnabled,
      isScreenSharing: this.isScreenSharing,
    })
  }

  handleVideoTileState(tileState) {
    const boundAttendeeId = this.normalizeAttendeeId(tileState.boundAttendeeId)

    if (!boundAttendeeId || tileState.tileId == null) {
      return
    }

    if (tileState.isContent) {
      const baseAttendeeId = this.getBaseAttendeeId(boundAttendeeId)

      if (!baseAttendeeId) return

      this.upsertParticipant(baseAttendeeId, {
        contentTileId: tileState.tileId,
        isScreenSharing: true,
        isLocal: String(baseAttendeeId) === String(this.getLocalAttendeeId()),
      })

      this.scheduleContentVideoBind(baseAttendeeId, tileState.tileId)
      return
    }

    this.upsertParticipant(boundAttendeeId, {
      tileId: tileState.tileId,
      isVideoEnabled: true,
      isLocal: tileState.localTile,
      chimeVideoOff: false,
    })

    this.scheduleVideoBind(boundAttendeeId, tileState.tileId)
  }

  syncAllVideoTiles() {
    if (!this.audioVideo) return

    try {
      const remoteTiles = this.audioVideo.getAllRemoteVideoTiles?.() ?? []

      remoteTiles.forEach((tile) => {
        this.handleVideoTileState(tile.state())
      })

      const localTile = this.audioVideo.getLocalVideoTile?.()

      if (localTile) {
        this.handleVideoTileState(localTile.state())
      }
    } catch {
      // Ignorar si la sesión aún no expone tiles.
    }
  }

  syncVideoTilesForAttendee(attendeeId) {
    if (!this.audioVideo) return

    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId) return

    try {
      const remoteTiles = this.audioVideo.getAllRemoteVideoTiles?.() ?? []

      remoteTiles.forEach((tile) => {
        const tileState = tile.state()
        const tileAttendeeId = this.normalizeAttendeeId(tileState.boundAttendeeId)
        const baseAttendeeId = this.getBaseAttendeeId(tileAttendeeId)

        if (
          tileAttendeeId === normalizedAttendeeId ||
          baseAttendeeId === normalizedAttendeeId
        ) {
          this.handleVideoTileState(tileState)
        }
      })
    } catch {
      // Ignorar errores de sincronización puntual.
    }
  }

  queueRemoteVideoSync(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId) return

    ;[250, 750, 1500, 3000, 5000].forEach((delayMs) => {
      window.setTimeout(() => {
        if (!this.isActive) return

        this.syncVideoTilesForAttendee(normalizedAttendeeId)
      }, delayMs)
    })
  }

  bindAudioElement(audioElement) {
    this.audioElement = audioElement
    this.audioVideo?.bindAudioElement(audioElement)
  }

  async configureAudioDevices() {
    const audioInputs = await this.audioVideo.listAudioInputDevices()
    const audioOutputs = await this.audioVideo.listAudioOutputDevices()

    if (audioInputs[0]?.deviceId) {
      await this.audioVideo.startAudioInput(audioInputs[0].deviceId)
      this.selectedAudioInputId = audioInputs[0].deviceId
    }

    if (audioOutputs[0]?.deviceId) {
      await this.audioVideo.chooseAudioOutput(audioOutputs[0].deviceId)
      this.selectedAudioOutputId = audioOutputs[0].deviceId
    }
  }

  async listMediaDevices() {
    if (!this.audioVideo) {
      return { audioInputs: [], audioOutputs: [], videoInputs: [] }
    }

    const [audioInputs, audioOutputs, videoInputs] = await Promise.all([
      this.audioVideo.listAudioInputDevices(),
      this.audioVideo.listAudioOutputDevices(),
      this.audioVideo.listVideoInputDevices(),
    ])

    return {
      audioInputs: audioInputs ?? [],
      audioOutputs: audioOutputs ?? [],
      videoInputs: videoInputs ?? [],
      selectedAudioInputId: this.selectedAudioInputId ?? audioInputs[0]?.deviceId ?? '',
      selectedAudioOutputId: this.selectedAudioOutputId ?? audioOutputs[0]?.deviceId ?? '',
      selectedVideoInputId: this.selectedVideoInputId ?? videoInputs[0]?.deviceId ?? '',
    }
  }

  async switchAudioInput(deviceId) {
    this.ensureConnected()
    if (!deviceId) return
    await this.audioVideo.startAudioInput(deviceId)
    this.selectedAudioInputId = deviceId
  }

  async switchAudioOutput(deviceId) {
    this.ensureConnected()
    if (!deviceId) return
    await this.audioVideo.chooseAudioOutput(deviceId)
    this.selectedAudioOutputId = deviceId
  }

  async switchVideoInput(deviceId) {
    this.ensureConnected()
    if (!deviceId) return

    this.selectedVideoInputId = deviceId

    if (!this.isVideoEnabled) {
      return
    }

    const localAttendeeId = this.getLocalAttendeeId()
    const { width, height } = await this.resolveCameraQuality(deviceId)

    if (typeof this.audioVideo.chooseVideoInputQuality === 'function') {
      this.audioVideo.chooseVideoInputQuality(width, height, 15)
    }

    await this.audioVideo.stopVideoInput().catch(() => {})
    await this.audioVideo.startVideoInput(deviceId)
    const tileId = this.audioVideo.startLocalVideoTile()

    if (localAttendeeId) {
      this.upsertParticipant(localAttendeeId, {
        isVideoEnabled: true,
        tileId,
        isLocal: true,
        chimeVideoOff: false,
      })
      this.scheduleVideoBind(localAttendeeId, tileId)
    }
  }

  createObserver() {
    return {
      audioVideoDidStart: () => {
        this.isConnected = true
        this.syncAllVideoTiles()
      },
      audioVideoDidStop: (sessionStatus) => {
        this.handleSessionStopped(sessionStatus)
      },
      videoTileDidUpdate: (tileState) => {
        this.handleVideoTileState(tileState)
        this.onVideoTileUpdated?.(tileState)
      },
      videoTileWasRemoved: (tileId) => {
        this.participants.forEach((participant, attendeeId) => {
          const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

          if (participant.contentTileId === tileId) {
            const contentVideoElement = this.contentVideoElements.get(normalizedAttendeeId)

            if (contentVideoElement) {
              contentVideoElement.srcObject = null
            }

            this.upsertParticipant(attendeeId, {
              contentTileId: null,
              isScreenSharing: false,
            })

            if (String(attendeeId) === String(this.getLocalAttendeeId())) {
              this.isScreenSharing = false
              this.emitLocalStateChange()
              this.syncLocalParticipantToFirestore()
            }
          }

          if (participant.tileId === tileId) {
            const videoElement = this.videoElements.get(normalizedAttendeeId)

            if (videoElement) {
              videoElement.srcObject = null
            }

            this.upsertParticipant(attendeeId, {
              tileId: null,
              isVideoEnabled: false,
              chimeVideoOff: true,
            })
          }
        })

        this.onVideoTileRemoved?.(tileId)
      },
      contentShareDidStart: () => {
        this.isScreenSharing = true
        this.emitLocalStateChange()
        this.syncLocalParticipantToFirestore()
      },
      contentShareDidStop: () => {
        const localAttendeeId = this.getLocalAttendeeId()

        this.isScreenSharing = false

        if (localAttendeeId) {
          const contentVideoElement = this.contentVideoElements.get(
            this.normalizeAttendeeId(localAttendeeId),
          )

          if (contentVideoElement) {
            contentVideoElement.srcObject = null
          }

          this.upsertParticipant(localAttendeeId, {
            contentTileId: null,
            isScreenSharing: false,
          })
        }

        this.emitLocalStateChange()
        this.syncLocalParticipantToFirestore()
      },
    }
  }

  clearSpeakingTimeout(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)
    if (!normalizedAttendeeId) return

    const timeoutId = this.speakingTimeouts.get(normalizedAttendeeId)
    if (timeoutId) {
      window.clearTimeout(timeoutId)
      this.speakingTimeouts.delete(normalizedAttendeeId)
    }
  }

  scheduleSpeakingTimeout(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)
    if (!normalizedAttendeeId) return

    this.clearSpeakingTimeout(normalizedAttendeeId)

    const timeoutId = window.setTimeout(() => {
      this.speakingTimeouts.delete(normalizedAttendeeId)
      const current = this.participants.get(normalizedAttendeeId)
      if (!current?.isSpeaking) return
      this.upsertParticipant(normalizedAttendeeId, { isSpeaking: false })
    }, 700)

    this.speakingTimeouts.set(normalizedAttendeeId, timeoutId)
  }

  applyVolumeIndicator(attendeeId, volume, muted) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)
    if (!normalizedAttendeeId || this.isContentAttendeeId(normalizedAttendeeId)) {
      return
    }

    const isLocal = String(normalizedAttendeeId) === String(this.getLocalAttendeeId())
    const isHardMuted = isLocal
      ? this.isMuted || this.isDeafened
      : muted == null
        ? Boolean(this.participants.get(normalizedAttendeeId)?.isMuted)
        : Boolean(muted)

    const isSpeaking =
      !isHardMuted && typeof volume === 'number' && volume >= 0.05

    // Asegura que el participante local exista antes de aplicar speaking.
    if (!this.participants.has(normalizedAttendeeId) && isLocal) {
      this.upsertParticipant(normalizedAttendeeId, {
        userId: String(this.currentUser.id),
        username: this.resolveAccountUsername(),
        name: this.resolveAccountUsername(),
        isLocal: true,
        isMuted: this.isMuted,
        isDeafened: this.isDeafened,
      })
    }

    const patch = { isSpeaking }

    if (!isLocal && muted != null) {
      patch.isMuted = Boolean(muted)
    }

    const current = this.participants.get(normalizedAttendeeId)
    if (
      current &&
      current.isSpeaking === isSpeaking &&
      (patch.isMuted === undefined || current.isMuted === patch.isMuted)
    ) {
      if (isSpeaking) this.scheduleSpeakingTimeout(normalizedAttendeeId)
      return
    }

    this.upsertParticipant(normalizedAttendeeId, patch)

    if (isSpeaking) {
      this.scheduleSpeakingTimeout(normalizedAttendeeId)
    } else {
      this.clearSpeakingTimeout(normalizedAttendeeId)
    }
  }

  subscribeToPresence() {
    const localAttendeeId = this.getLocalAttendeeId()

    this.audioVideo.realtimeSubscribeToAttendeeIdPresence(
      (attendeeId, present, externalUserId) => {
      if (this.isContentAttendeeId(attendeeId)) {
        return
      }

      if (present) {
        const parsed = this.parseExternalUserId(externalUserId)
        const firestoreByUser = parsed.userId
          ? this.firestoreParticipantsByUserId.get(String(parsed.userId))
          : null
        const username = String(
          firestoreByUser?.username || parsed.username || "",
        ).trim()

        if (String(attendeeId) !== String(localAttendeeId)) {
          this.upsertParticipant(attendeeId, {
            isLocal: false,
            userId: parsed.userId || firestoreByUser?.userId || undefined,
            username: username || undefined,
            name: username || firestoreByUser?.name || undefined,
            avatarUrl: firestoreByUser?.avatarUrl || undefined,
            isSpeaking: false,
          })
        }

        this.audioVideo.realtimeSubscribeToVolumeIndicator(
          attendeeId,
          (updatedAttendeeId, volume, muted) => {
            this.applyVolumeIndicator(updatedAttendeeId, volume, muted)
          },
        )

        return
      }

      this.clearSpeakingTimeout(attendeeId)

      if (String(attendeeId) !== String(localAttendeeId)) {
        this.removeParticipant(attendeeId)
      }
    })
  }

  async join(audioElement) {
    if (this.leavingPromise) {
      await this.leavingPromise
    }

    if (this.isActive) {
      await this.leave()
    }

    this.isActive = true
    this.isConnected = false

    const attendeeName = this.resolveAccountUsername()
    const attendeeExternalId = `${attendeeName}|u${this.currentUser.id}|${Date.now()}`

    const { meeting, attendee } = await this.voiceMeetingRepository.joinMeeting({
      externalMeetingId: this.externalMeetingId,
      attendeeName,
      attendeeExternalId,
    })

    const meetingSessionConfiguration = new MeetingSessionConfiguration(meeting, attendee)

    this.meetingSession = new DefaultMeetingSession(
      meetingSessionConfiguration,
      this.logger,
      this.deviceController,
    )

    this.audioVideo = this.meetingSession.audioVideo
    this.observer = this.createObserver()
    this.audioVideo.addObserver(this.observer)

    await this.voicePresenceRepository
      .joinParticipant({
        serverId: this.serverId,
        channelId: this.channelId,
        user: this.currentUser,
      })
      .catch((error) => {
        console.warn(
          "[voice] No se pudo registrar presencia en Firestore:",
          error?.message ?? error,
        )
        this.onError?.(
          "Entraste a la llamada, pero la lista de conectados puede no actualizarse.",
        )
      })

    this.subscribeFirestoreRoster()
    this.startPresenceHeartbeat()

    await this.configureAudioDevices()

    if (audioElement) {
      this.bindAudioElement(audioElement)
    }

    this.subscribeToPresence()

    const localAttendeeId = this.getLocalAttendeeId()

    this.upsertParticipant(localAttendeeId, {
      userId: String(this.currentUser.id),
      username: attendeeName,
      name: attendeeName,
      avatarUrl: this.currentUser.avatarUrl ?? null,
      isLocal: true,
      isMuted: this.isMuted,
      isDeafened: this.isDeafened,
      isVideoEnabled: this.isVideoEnabled,
      isScreenSharing: this.isScreenSharing,
    })

    await this.voicePresenceRepository
      .updateParticipant({
        serverId: this.serverId,
        channelId: this.channelId,
        userId: this.currentUser.id,
        data: {
          username: attendeeName,
          name: this.currentUser.name ?? attendeeName,
          avatarUrl: this.currentUser.avatarUrl ?? null,
          chimeAttendeeId: localAttendeeId,
          isMuted: this.isMuted,
          isDeafened: this.isDeafened,
          isVideoEnabled: this.isVideoEnabled,
          isScreenSharing: this.isScreenSharing,
        },
      })
      .catch((error) => {
        console.warn(
          "[voice] No se pudo sincronizar attendee en Firestore:",
          error?.message ?? error,
        )
      })

    this.audioVideo.start()

    const localIdAfterStart = this.getLocalAttendeeId()
    if (localIdAfterStart && this.audioVideo.realtimeSubscribeToVolumeIndicator) {
      this.audioVideo.realtimeSubscribeToVolumeIndicator(
        localIdAfterStart,
        (updatedAttendeeId, volume, muted) => {
          this.applyVolumeIndicator(updatedAttendeeId, volume, muted)
        },
      )
    }

    window.setTimeout(() => {
      this.syncAllVideoTiles()
    }, 500)
  }

  async leave() {
    if (this.leavingPromise) {
      return this.leavingPromise
    }

    this.leavingPromise = this.performLeave()

    try {
      await this.leavingPromise
    } finally {
      this.leavingPromise = null
    }
  }

  async performLeave() {
    this.isActive = false
    this.isConnected = false
    this.stopPresenceHeartbeat()

    if (this.audioVideo) {
      try {
        await this.stopLocalScreenShare().catch(() => {})
        await this.stopLocalCamera()

        await this.audioVideo.stopAudioInput().catch(() => {})

        if (this.observer) {
          this.audioVideo.removeObserver(this.observer)
        }

        this.audioVideo.stop()
      } catch {
        // Ignorar errores al cerrar una sesión ya caída.
      }
    }

    this.meetingSession = null
    this.audioVideo = null
    this.observer = null
    this.isVideoEnabled = false
    this.isScreenSharing = false
    this.isMuted = false
    this.isDeafened = false
    this.firestoreUnsubscriber?.()
    this.firestoreUnsubscriber = null
    this.firestoreParticipantsByAttendeeId.clear()
    this.firestoreParticipantsByUserId.clear()
    this.speakingTimeouts.forEach((timeoutId) => window.clearTimeout(timeoutId))
    this.speakingTimeouts.clear()
    this.videoElements.clear()
    this.contentVideoElements.clear()
    this.participants.clear()
    this.emitParticipants()

    await this.voicePresenceRepository
      .leaveParticipant({
        serverId: this.serverId,
        channelId: this.channelId,
        userId: this.currentUser.id,
      })
      .catch(() => {})
  }

  async stopLocalCamera(localAttendeeId = this.getLocalAttendeeId()) {
    if (!this.audioVideo) return

    const participant = localAttendeeId ? this.participants.get(localAttendeeId) : null
    const tileId = participant?.tileId

    try {
      this.audioVideo.stopLocalVideoTile()
    } catch {
      // La sesión pudo cerrar el tile antes.
    }

    if (tileId != null) {
      try {
        this.audioVideo.unbindVideoElement(tileId)
      } catch {
        // Ignorar si el tile ya no existe.
      }
    }

    if (localAttendeeId) {
      const normalizedAttendeeId = this.normalizeAttendeeId(localAttendeeId)
      const videoElement = this.videoElements.get(normalizedAttendeeId)

      if (videoElement) {
        videoElement.srcObject = null
      }
    }

    try {
      await this.audioVideo.stopVideoInput()
    } catch {
      // Ignorar si la cámara ya estaba liberada.
    }

    this.isVideoEnabled = false

    if (localAttendeeId) {
      this.upsertParticipant(localAttendeeId, {
        isVideoEnabled: false,
        tileId: null,
        chimeVideoOff: true,
      })
    }
  }

  async startLocalCamera(localAttendeeId = this.getLocalAttendeeId()) {
    if (!this.audioVideo) {
      throw new Error('La sesión de voz no está activa.')
    }

    await this.stopLocalCamera(localAttendeeId)

    const videoInputs = await this.audioVideo.listVideoInputDevices()

    if (!videoInputs[0]?.deviceId) {
      throw new Error('No se detectó ninguna cámara.')
    }

    const preferredDeviceId = this.selectedVideoInputId
    const preferredExists = videoInputs.some((device) => device.deviceId === preferredDeviceId)
    const deviceId = preferredExists ? preferredDeviceId : videoInputs[0].deviceId
    this.selectedVideoInputId = deviceId
    const { width, height } = await this.resolveCameraQuality(deviceId)

    if (typeof this.audioVideo.chooseVideoInputQuality === 'function') {
      this.audioVideo.chooseVideoInputQuality(width, height, 15)
    }

    await this.audioVideo.startVideoInput(deviceId)
    const tileId = this.audioVideo.startLocalVideoTile()
    this.isVideoEnabled = true

    if (localAttendeeId) {
      this.upsertParticipant(localAttendeeId, {
        isVideoEnabled: true,
        tileId,
        isLocal: true,
        chimeVideoOff: false,
      })

      this.scheduleVideoBind(localAttendeeId, tileId)
    }

    window.setTimeout(() => {
      this.syncAllVideoTiles()
    }, 300)

    return tileId
  }

  async resolveCameraQuality(deviceId) {
    const fallback = { width: 1280, height: 720 }

    if (!navigator?.mediaDevices?.getUserMedia) {
      return fallback
    }

    let probeStream = null

    try {
      probeStream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          deviceId: { exact: deviceId },
          width: { ideal: 1920 },
          height: { ideal: 1920 },
        },
      })

      const track = probeStream.getVideoTracks()[0]
      const settings = track?.getSettings?.() ?? {}
      const rawWidth = Number(settings.width) || fallback.width
      const rawHeight = Number(settings.height) || fallback.height
      const maxLongEdge = 1280
      const longEdge = Math.max(rawWidth, rawHeight)
      const scale = longEdge > maxLongEdge ? maxLongEdge / longEdge : 1

      return {
        width: Math.max(2, Math.round((rawWidth * scale) / 2) * 2),
        height: Math.max(2, Math.round((rawHeight * scale) / 2) * 2),
      }
    } catch {
      return fallback
    } finally {
      if (probeStream) {
        probeStream.getTracks().forEach((track) => track.stop())
      }
    }
  }

  async toggleMute() {
    this.ensureConnected()

    this.isMuted = !this.isMuted

    if (this.isMuted) {
      this.audioVideo.realtimeMuteLocalAudio()
    } else {
      this.audioVideo.realtimeUnmuteLocalAudio()
      if (this.isDeafened) {
        this.isDeafened = false
        if (this.audioElement) {
          this.audioElement.muted = false
        }
      }
    }

    const localAttendeeId = this.meetingSession?.configuration?.credentials?.attendeeId

    if (localAttendeeId) {
      this.upsertParticipant(localAttendeeId, {
        isMuted: this.isMuted,
        isDeafened: this.isDeafened,
        ...(this.isMuted || this.isDeafened ? { isSpeaking: false } : {}),
      })
    }

    this.emitLocalStateChange()
    this.syncLocalParticipantToFirestore()
  }

  async toggleDeafen() {
    this.ensureConnected()

    this.isDeafened = !this.isDeafened

    if (this.isDeafened) {
      this.isMuted = true
      this.audioVideo.realtimeMuteLocalAudio()

      if (this.audioElement) {
        this.audioElement.muted = true
      }
    } else if (this.audioElement) {
      this.audioElement.muted = false
    }

    const deafenAttendeeId = this.meetingSession?.configuration?.credentials?.attendeeId

    if (deafenAttendeeId) {
      this.upsertParticipant(deafenAttendeeId, {
        isMuted: this.isMuted,
        isDeafened: this.isDeafened,
        ...(this.isMuted || this.isDeafened ? { isSpeaking: false } : {}),
      })
    }

    this.emitLocalStateChange()
    this.syncLocalParticipantToFirestore()
  }

  async toggleVideo() {
    this.ensureConnected()

    const localAttendeeId = this.getLocalAttendeeId()

    try {
      if (this.isVideoEnabled) {
        await this.stopLocalCamera(localAttendeeId)
      } else {
        await this.startLocalCamera(localAttendeeId)
      }

      this.emitLocalStateChange()
      this.syncLocalParticipantToFirestore()
    } catch (videoError) {
      await this.stopLocalCamera(localAttendeeId).catch(() => {})

      this.emitLocalStateChange()

      const errorMessage =
        videoError.name === 'NotReadableError' || /device in use/i.test(videoError.message ?? '')
          ? 'La cámara está en uso por otra pestaña o aplicación. Ciérrala e inténtalo de nuevo.'
          : videoError.message ||
            'No se pudo activar la cámara. Revisa los permisos del navegador.'

      this.onError?.(errorMessage)
    }
  }

  async stopLocalScreenShare(localAttendeeId = this.getLocalAttendeeId()) {
    if (!this.audioVideo) return

    const participant = localAttendeeId ? this.participants.get(localAttendeeId) : null
    const contentTileId = participant?.contentTileId

    try {
      await this.audioVideo.stopContentShare()
    } catch {
      // La sesión pudo cerrar el content share antes.
    }

    if (contentTileId != null) {
      try {
        this.audioVideo.unbindVideoElement(contentTileId)
      } catch {
        // Ignorar si el tile ya no existe.
      }
    }

    if (localAttendeeId) {
      const normalizedAttendeeId = this.normalizeAttendeeId(localAttendeeId)
      const contentVideoElement = this.contentVideoElements.get(normalizedAttendeeId)

      if (contentVideoElement) {
        contentVideoElement.srcObject = null
      }

      this.upsertParticipant(localAttendeeId, {
        contentTileId: null,
        isScreenSharing: false,
      })
    }

    this.isScreenSharing = false
  }

  async startLocalScreenShare(localAttendeeId = this.getLocalAttendeeId()) {
    if (!this.audioVideo) {
      throw new Error('La sesión de voz no está activa.')
    }

    await this.audioVideo.startContentShareFromScreenCapture()
    this.isScreenSharing = true

    if (localAttendeeId) {
      this.upsertParticipant(localAttendeeId, {
        isScreenSharing: true,
        isLocal: true,
      })
    }

    window.setTimeout(() => {
      this.syncAllVideoTiles()
    }, 300)
  }

  async toggleScreenShare() {
    this.ensureConnected()

    const localAttendeeId = this.getLocalAttendeeId()

    try {
      if (this.isScreenSharing) {
        await this.stopLocalScreenShare(localAttendeeId)
      } else {
        await this.startLocalScreenShare(localAttendeeId)
      }

      this.emitLocalStateChange()
      this.syncLocalParticipantToFirestore()
    } catch (screenShareError) {
      await this.stopLocalScreenShare(localAttendeeId).catch(() => {})
      this.emitLocalStateChange()

      const errorName = screenShareError.name ?? ""
      const errorMessageText = screenShareError.message ?? ""

      if (errorName === "NotAllowedError" || /Permission denied|NotAllowedError/i.test(errorMessageText)) {
        // El usuario canceló el picker del navegador: no es un error de app.
        return
      }

      const errorMessage =
        errorName === "NotReadableError" || /device in use/i.test(errorMessageText)
          ? "La pantalla no se pudo capturar porque el dispositivo está en uso."
          : errorMessageText ||
            "No se pudo compartir la pantalla. Revisa los permisos del navegador."

      this.onError?.(errorMessage)
    }
  }

  scheduleVideoBind(attendeeId, tileId, attempt = 0) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)
    const registeredElement = this.videoElements.get(normalizedAttendeeId)

    if (registeredElement) {
      this.bindVideoElement(tileId, registeredElement)
      return
    }

    if (attempt >= 20) return

    window.requestAnimationFrame(() => {
      this.scheduleVideoBind(normalizedAttendeeId, tileId, attempt + 1)
    })
  }

  scheduleContentVideoBind(attendeeId, tileId, attempt = 0) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)
    const registeredElement = this.contentVideoElements.get(normalizedAttendeeId)

    if (registeredElement) {
      this.bindVideoElement(tileId, registeredElement)
      return
    }

    if (attempt >= 20) return

    window.requestAnimationFrame(() => {
      this.scheduleContentVideoBind(normalizedAttendeeId, tileId, attempt + 1)
    })
  }

  bindVideoElement(tileId, videoElement) {
    if (!this.audioVideo || !videoElement || tileId == null) return

    try {
      this.audioVideo.bindVideoElement(tileId, videoElement)
    } catch (error) {
      this.onError?.(error.message)
    }
  }

  registerVideoElement(attendeeId, videoElement) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId || !videoElement) return

    this.videoElements.set(normalizedAttendeeId, videoElement)

    const participant = this.participants.get(normalizedAttendeeId)

    if (participant?.tileId != null) {
      this.bindVideoElement(participant.tileId, videoElement)
    } else if (!participant?.isLocal) {
      this.syncVideoTilesForAttendee(normalizedAttendeeId)
    }
  }

  unregisterVideoElement(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId) return

    this.videoElements.delete(normalizedAttendeeId)
  }

  registerContentVideoElement(attendeeId, videoElement) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId || !videoElement) return

    this.contentVideoElements.set(normalizedAttendeeId, videoElement)

    const participant = this.participants.get(normalizedAttendeeId)

    if (participant?.contentTileId != null) {
      this.bindVideoElement(participant.contentTileId, videoElement)
    } else if (!participant?.isLocal) {
      this.syncVideoTilesForAttendee(normalizedAttendeeId)
    }
  }

  unregisterContentVideoElement(attendeeId) {
    const normalizedAttendeeId = this.normalizeAttendeeId(attendeeId)

    if (!normalizedAttendeeId) return

    this.contentVideoElements.delete(normalizedAttendeeId)
  }
}
