import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Expand,
  ExternalLink,
  Gamepad2,
  Headphones,
  LoaderCircle,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  MoreHorizontal,
  PhoneOff,
  Sparkles,
  UserPlus,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react'
import UserAvatar from './user-avatar'

const CARD_COLORS = [
  'bg-[#5865f2]',
  'bg-[#ed4245]',
  'bg-[#3ba55d]',
  'bg-[#faa61a]',
  'bg-[#eb459e]',
  'bg-[#57f287]',
]

function getCardColor(seed = '') {
  const hash = [...seed].reduce((total, char) => total + char.charCodeAt(0), 0)
  return CARD_COLORS[hash % CARD_COLORS.length]
}

function getStageLayout(tileCount) {
  if (tileCount <= 1) return { columns: 1, rows: 1 }
  if (tileCount === 2) return { columns: 2, rows: 1 }
  if (tileCount <= 4) return { columns: 2, rows: 2 }
  if (tileCount <= 6) return { columns: 3, rows: 2 }
  if (tileCount <= 9) return { columns: 3, rows: 3 }

  const columns = 4
  return { columns, rows: Math.ceil(tileCount / columns) }
}

function getParticipantKey(participant) {
  return String(participant.attendeeId ?? participant.userId)
}

function VoiceParticipantTile({
  participant,
  currentUserId,
  compact,
  layout = 'grid',
  showScreenContent = true,
  bindCamera = true,
  isVideoEnabledOverride = false,
  isScreenSharingOverride = null,
  isFocused = false,
  onSelect,
  registerVideoElement,
  unregisterVideoElement,
  registerContentVideoElement,
  unregisterContentVideoElement,
}) {
  const videoRef = useRef(null)
  const contentVideoRef = useRef(null)
  const isCurrentUser = String(participant.userId) === String(currentUserId)
  const displayName = (() => {
    const username = String(participant.username || "").trim()
    if (username) return username.startsWith("@") ? username : `@${username}`
    const name = String(participant.name || "").trim()
    if (name) return name.startsWith("@") ? name : `@${name}`
    return "@Participante"
  })()
  const avatarSize =
    layout === 'strip'
      ? 'size-12'
      : compact
        ? 'size-20 sm:size-24'
        : 'size-28 sm:size-36 md:size-40'
  const isCameraOn = isCurrentUser
    ? Boolean(isVideoEnabledOverride)
    : Boolean(participant.isVideoEnabled)
  const isScreenSharing =
    isScreenSharingOverride == null
      ? Boolean(participant.isScreenSharing)
      : Boolean(isScreenSharingOverride)
  const shouldShowScreen = isScreenSharing && showScreenContent
  const shouldBindCamera = bindCamera && isCameraOn
  const hasLiveVideo = shouldBindCamera && participant.tileId != null
  const hasLiveScreen = shouldShowScreen && participant.contentTileId != null
  const isMediaLoading =
    (shouldBindCamera && participant.tileId == null && !shouldShowScreen) ||
    (shouldShowScreen && participant.contentTileId == null)
  const attendeeKey = getParticipantKey(participant)
  const isStrip = layout === 'strip'
  const isStage = layout === 'stage'
  const interactive = typeof onSelect === 'function'

  useEffect(() => {
    if (!bindCamera || !videoRef.current || !attendeeKey) return undefined

    registerVideoElement?.(attendeeKey, videoRef.current)

    return () => {
      unregisterVideoElement?.(attendeeKey)
    }
  }, [attendeeKey, bindCamera, registerVideoElement, unregisterVideoElement])

  useEffect(() => {
    if (!shouldShowScreen || !contentVideoRef.current || !attendeeKey) return undefined

    registerContentVideoElement?.(attendeeKey, contentVideoRef.current)

    return () => {
      unregisterContentVideoElement?.(attendeeKey)
    }
  }, [
    attendeeKey,
    shouldShowScreen,
    registerContentVideoElement,
    unregisterContentVideoElement,
  ])

  useEffect(() => {
    if (shouldBindCamera || !videoRef.current) return

    videoRef.current.srcObject = null
  }, [shouldBindCamera])

  useEffect(() => {
    if (shouldShowScreen || !contentVideoRef.current) return

    contentVideoRef.current.srcObject = null
  }, [shouldShowScreen])

  const articleClassName = [
    'relative flex min-h-0 overflow-hidden border border-white/10',
    isStage ? 'h-full w-full rounded-2xl' : isStrip ? 'h-full w-[9.5rem] shrink-0 rounded-xl' : 'h-full rounded-xl',
    hasLiveVideo || shouldShowScreen || (isScreenSharing && !showScreenContent)
      ? 'bg-black'
      : getCardColor(participant.username),
    interactive ? 'cursor-pointer transition hover:ring-2 hover:ring-emerald-400/50' : '',
    isFocused ? 'ring-2 ring-emerald-400' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const showAvatarFallback =
    !hasLiveVideo && !shouldShowScreen

  const content = (
    <>
      {shouldShowScreen ? (
        <video
          ref={contentVideoRef}
          autoPlay
          muted={isCurrentUser}
          playsInline
          className={`absolute inset-0 z-10 h-full w-full bg-black object-contain ${hasLiveScreen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        />
      ) : null}

      {bindCamera ? (
        <video
          ref={videoRef}
          autoPlay
          muted={isCurrentUser}
          playsInline
          className={
            shouldShowScreen && isStage
              ? `absolute bottom-14 right-3 z-20 h-24 w-36 rounded-lg border border-white/20 object-cover shadow-xl sm:h-28 sm:w-44 ${hasLiveVideo ? 'opacity-100' : 'pointer-events-none opacity-0'}`
              : `absolute inset-0 z-10 h-full w-full object-cover ${hasLiveVideo ? 'opacity-100' : 'pointer-events-none opacity-0'}`
          }
        />
      ) : null}

      {showAvatarFallback ? (
        <div className="absolute inset-0 flex items-center justify-center">
          {isScreenSharing && !showScreenContent ? (
            <div className="flex flex-col items-center gap-2 text-emerald-400">
              <MonitorUp size={isStrip ? 22 : 36} />
              <span className="px-2 text-center text-[11px] font-semibold text-white/90">
                En escenario
              </span>
            </div>
          ) : (
            <UserAvatar
              user={participant}
              name={displayName}
              className={`${avatarSize} rounded-full border-4 border-white/15 shadow-2xl`}
              textClassName={isStrip ? 'text-sm' : compact ? 'text-2xl' : 'text-4xl'}
            />
          )}
        </div>
      ) : null}

      {isMediaLoading ? (
        <div className="absolute inset-0 z-20 grid place-items-center bg-black/50">
          <LoaderCircle className="animate-spin text-white/70" size={isStrip ? 18 : 28} />
        </div>
      ) : null}

      <div className={`absolute inset-x-0 bottom-0 z-30 ${isStrip ? 'p-1.5' : 'p-3'}`}>
        <div className="inline-flex max-w-full items-center gap-1.5 rounded-md bg-black/80 px-2 py-1 backdrop-blur-sm">
          {participant.isMuted ? (
            <MicOff size={isStrip ? 11 : 14} className="shrink-0 text-red-400" />
          ) : (
            <Mic size={isStrip ? 11 : 14} className="shrink-0 text-emerald-400" />
          )}
          {isScreenSharing ? (
            <MonitorUp size={isStrip ? 11 : 14} className="shrink-0 text-emerald-400" />
          ) : null}
          {isCameraOn && !isStrip ? (
            <Video size={14} className="shrink-0 text-emerald-400" />
          ) : null}
          <span className={`truncate font-semibold text-white ${isStrip ? 'text-[11px]' : 'text-sm'}`}>
            {displayName}
            {isCurrentUser ? ' (Tú)' : ''}
            {isStage && isScreenSharing ? ' · Pantalla' : ''}
          </span>
        </div>
      </div>
    </>
  )

  if (interactive) {
    return (
      <button
        type="button"
        className={articleClassName}
        onClick={onSelect}
        title={isScreenSharing ? `Ver pantalla de ${displayName}` : displayName}
      >
        {content}
      </button>
    )
  }

  return <article className={articleClassName}>{content}</article>
}

function ScreenSharePicker({ screenSharers, focusedKey, currentUserId, onSelect }) {
  if (screenSharers.length <= 1) return null

  return (
    <div className="flex shrink-0 items-center gap-2 overflow-x-auto pb-1">
      <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Pantallas
      </span>
      {screenSharers.map((participant) => {
        const key = getParticipantKey(participant)
        const isActive = key === focusedKey
        const displayName = (() => {
          const username = String(participant.username || "").trim()
          if (username) return `@${username.replace(/^@/, "")}`
          const name = String(participant.name || "").trim()
          if (name) return `@${name.replace(/^@/, "")}`
          return "@Participante"
        })()
        const isCurrentUser = String(participant.userId) === String(currentUserId)

        return (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              isActive
                ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
                : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
          >
            <MonitorUp size={14} className={isActive ? 'text-emerald-400' : 'text-slate-400'} />
            {displayName}
            {isCurrentUser ? ' (Tú)' : ''}
          </button>
        )
      })}
    </div>
  )
}

function VoiceInviteTile({ compact }) {
  return (
    <article className="relative flex h-full min-h-0 flex-col items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-black p-4 text-center">
      <div
        className={`mb-4 grid place-items-center rounded-2xl border border-white/10 bg-[#111111] text-slate-300 ${compact ? 'size-16' : 'size-24'}`}
      >
        <Gamepad2 size={compact ? 28 : 40} />
      </div>

      <button
        type="button"
        className="mb-2 inline-flex min-h-10 w-full max-w-[220px] items-center justify-center gap-2 rounded-lg bg-[#248046] px-3 text-sm font-semibold text-white transition hover:bg-[#1a6334]"
        disabled
      >
        <UserPlus size={16} />
        Invitar al chat de voz
      </button>

      <button
        type="button"
        className="inline-flex min-h-9 w-full max-w-[220px] items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#111111] px-3 text-sm font-semibold text-slate-100 transition hover:bg-[#1a1a1a]"
        disabled
      >
        Elegir actividad
      </button>
    </article>
  )
}

function VoiceJoinPrompt({ channelName, isConnecting, onJoin }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
      <div className="grid size-24 place-items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
        <Volume2 size={42} />
      </div>
      <div className="max-w-md space-y-2 px-4">
        <h3 className="text-2xl font-bold text-white">{channelName}</h3>
        <p className="text-sm text-slate-400">
          Conéctate con Amazon Chime para hablar en tiempo real con los demás miembros del canal.
        </p>
      </div>
      <button
        type="button"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-700"
        onClick={onJoin}
        disabled={isConnecting}
      >
        {isConnecting ? (
          <>
            <LoaderCircle className="animate-spin" size={18} />
            Conectando…
          </>
        ) : (
          <>
            <Volume2 size={18} />
            Unirse a Voz
          </>
        )}
      </button>
    </div>
  )
}

function VoiceFloatingControls({
  isMuted,
  isDeafened,
  isVideoEnabled,
  isScreenSharing,
  onToggleMute,
  onToggleDeafen,
  onToggleVideo,
  onToggleScreenShare,
  onDisconnect,
  embedded = false,
}) {
  const isMicActive = !isMuted && !isDeafened
  const mediaButtonBase =
    'relative z-[101] grid size-11 place-items-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30'
  const mediaButtonActive =
    'bg-[#111111] text-emerald-400 ring-2 ring-emerald-500/40 hover:bg-[#1a1a1a] hover:ring-emerald-500/60'
  const mediaButtonDisabled =
    'bg-[#ed4245] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-[#c03537]'

  return (
    <div
      className={
        embedded
          ? 'flex flex-col items-center gap-2 px-4'
          : 'pointer-events-none absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[100] flex flex-col items-center gap-2 px-4'
      }
    >
      {isMicActive ? (
        <p className="pointer-events-none rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
          Micrófono activo
        </p>
      ) : null}

      {isVideoEnabled ? (
        <p className="pointer-events-none rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
          Cámara activa
        </p>
      ) : null}

      {isScreenSharing ? (
        <p className="pointer-events-none rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400 ring-1 ring-emerald-500/30">
          Compartiendo pantalla
        </p>
      ) : null}

      <div className="pointer-events-auto relative z-[101] flex items-center gap-1 rounded-xl border border-white/10 bg-black p-1.5 shadow-2xl">
        <button
          type="button"
          className={`${mediaButtonBase} ${isMuted || isDeafened ? mediaButtonDisabled : mediaButtonActive}`}
          onClick={() => onToggleMute?.()}
          title={isMuted || isDeafened ? 'Activar micrófono' : 'Silenciar micrófono'}
          aria-pressed={!(isMuted || isDeafened)}
        >
          {isMuted || isDeafened ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        <button
          type="button"
          className={`${mediaButtonBase} ${isVideoEnabled ? mediaButtonActive : mediaButtonDisabled}`}
          onClick={() => onToggleVideo?.()}
          title={isVideoEnabled ? 'Apagar cámara' : 'Activar cámara'}
          aria-pressed={isVideoEnabled}
        >
          {isVideoEnabled ? <Video size={20} /> : <VideoOff size={20} />}
        </button>

        <button
          type="button"
          className={`${mediaButtonBase} ${isScreenSharing ? mediaButtonActive : 'bg-[#111111] text-slate-200 hover:bg-[#1a1a1a]'}`}
          onClick={() => onToggleScreenShare?.()}
          title={isScreenSharing ? 'Dejar de compartir' : 'Compartir pantalla'}
          aria-pressed={isScreenSharing}
        >
          <MonitorUp size={20} />
        </button>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-lg bg-[#111111] text-slate-400"
          title="Actividades"
          disabled
        >
          <Gamepad2 size={20} />
        </button>

        <button
          type="button"
          className={`relative z-[101] grid size-11 place-items-center rounded-lg transition ${isDeafened ? 'bg-[#ed4245] text-white' : 'bg-[#111111] text-slate-200 hover:bg-[#1a1a1a]'}`}
          onClick={() => onToggleDeafen?.()}
          title={isDeafened ? 'Activar audio' : 'Ensordecer'}
        >
          <Headphones size={20} />
        </button>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-lg bg-[#111111] text-slate-200 hover:bg-[#1a1a1a]"
          title="Efectos"
          disabled
        >
          <Sparkles size={20} />
        </button>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-lg bg-[#111111] text-slate-200 hover:bg-[#1a1a1a]"
          title="Más opciones"
          disabled
        >
          <MoreHorizontal size={20} />
        </button>

        <button
          type="button"
          className="grid size-11 place-items-center rounded-lg bg-[#ed4245] text-white transition hover:bg-[#c03537]"
          onClick={onDisconnect}
          title="Salir del canal"
        >
          <PhoneOff size={20} />
        </button>
      </div>
    </div>
  )
}

function VoiceChannelPanel({
  channel,
  currentUser,
  participants,
  audioElementRef,
  isConnecting,
  isJoined,
  isMuted,
  isDeafened,
  isVideoEnabled,
  isScreenSharing,
  error,
  onJoin,
  onToggleMute,
  onToggleDeafen,
  onToggleVideo,
  onToggleScreenShare,
  onDisconnect,
  registerVideoElement,
  unregisterVideoElement,
  registerContentVideoElement,
  unregisterContentVideoElement,
}) {
  const [focusedScreenKey, setFocusedScreenKey] = useState(null)
  const [isStageFullscreen, setIsStageFullscreen] = useState(false)
  const stageFullscreenRef = useRef(null)
  const showInviteTile = isJoined && participants.length < 12

  const displayParticipants = useMemo(
    () =>
      participants.map((participant) => {
        if (String(participant.userId) !== String(currentUser.id)) {
          return participant
        }

        return {
          ...participant,
          isVideoEnabled,
          isScreenSharing,
          tileId: isVideoEnabled ? participant.tileId : null,
          contentTileId: isScreenSharing ? participant.contentTileId : null,
        }
      }),
    [participants, currentUser.id, isVideoEnabled, isScreenSharing],
  )

  const screenSharers = useMemo(
    () => displayParticipants.filter((participant) => Boolean(participant.isScreenSharing)),
    [displayParticipants],
  )

  const screenSharerKeys = useMemo(
    () => screenSharers.map((participant) => getParticipantKey(participant)),
    [screenSharers],
  )

  useEffect(() => {
    if (screenSharerKeys.length === 0) {
      setFocusedScreenKey(null)
      return
    }

    setFocusedScreenKey((currentKey) => {
      if (currentKey && screenSharerKeys.includes(currentKey)) {
        return currentKey
      }

      return screenSharerKeys[0]
    })
  }, [screenSharerKeys])

  useEffect(() => {
    function handleFullscreenChange() {
      const activeElement = document.fullscreenElement
      setIsStageFullscreen(Boolean(activeElement && activeElement === stageFullscreenRef.current))
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  useEffect(() => {
    if (screenSharerKeys.length > 0) return
    if (!document.fullscreenElement) return

    document.exitFullscreen?.().catch(() => {})
  }, [screenSharerKeys.length])

  const focusedScreenParticipant = useMemo(
    () =>
      screenSharers.find(
        (participant) => getParticipantKey(participant) === focusedScreenKey,
      ) ?? screenSharers[0] ?? null,
    [screenSharers, focusedScreenKey],
  )

  const hasScreenStage = Boolean(focusedScreenParticipant)
  const resolvedFocusKey = focusedScreenParticipant
    ? getParticipantKey(focusedScreenParticipant)
    : null

  const gridTiles = isJoined
    ? [
        ...displayParticipants.map((participant) => ({
          type: 'participant',
          key: getParticipantKey(participant),
          participant,
        })),
        ...(showInviteTile ? [{ type: 'invite', key: 'invite' }] : []),
      ]
    : []

  const tileCount = Math.max(gridTiles.length, 1)
  const { columns, rows } = getStageLayout(tileCount)
  const compactTiles = tileCount > 4

  async function toggleStageFullscreen() {
    const stageElement = stageFullscreenRef.current

    if (!stageElement) return

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
        return
      }

      if (stageElement.requestFullscreen) {
        await stageElement.requestFullscreen()
      } else if (stageElement.webkitRequestFullscreen) {
        await stageElement.webkitRequestFullscreen()
      }
    } catch {
      // El navegador puede bloquear fullscreen sin gesto de usuario.
    }
  }

  function renderParticipantTile(participant, { layout, showScreenContent, bindCamera = true, isFocused, onSelect }) {
    return (
      <VoiceParticipantTile
        participant={participant}
        currentUserId={currentUser.id}
        compact={compactTiles}
        layout={layout}
        showScreenContent={showScreenContent}
        bindCamera={bindCamera}
        isFocused={isFocused}
        onSelect={onSelect}
        isVideoEnabledOverride={
          String(participant.userId) === String(currentUser.id) ? isVideoEnabled : false
        }
        isScreenSharingOverride={
          String(participant.userId) === String(currentUser.id) ? isScreenSharing : null
        }
        registerVideoElement={registerVideoElement}
        unregisterVideoElement={unregisterVideoElement}
        registerContentVideoElement={registerContentVideoElement}
        unregisterContentVideoElement={unregisterContentVideoElement}
      />
    )
  }

  return (
    <section className="relative flex h-full min-h-0 flex-col overflow-hidden bg-black text-white">
      <audio ref={audioElementRef} className="hidden" aria-hidden="true" />

      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-black px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Volume2 size={18} className="shrink-0 text-slate-300" />
          <h2 className="truncate text-base font-semibold">{channel.name}</h2>
          {hasScreenStage ? (
            <span className="hidden items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30 sm:inline-flex">
              <MonitorUp size={12} />
              Pantalla en vivo
            </span>
          ) : null}
        </div>

        <button
          type="button"
          className="grid size-9 place-items-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
          title="Abrir chat"
          disabled
        >
          <MessageCircle size={20} />
        </button>
      </header>

      {error ? (
        <div className="mx-4 mt-4 flex shrink-0 items-start gap-3 rounded-lg border border-red-900/60 bg-red-950/40 p-3 text-sm text-red-300">
          <AlertCircle className="mt-0.5 shrink-0" size={18} />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1 bg-black p-3 sm:p-4">
        {!isJoined ? (
          <VoiceJoinPrompt
            channelName={channel.name}
            isConnecting={isConnecting}
            onJoin={onJoin}
          />
        ) : isConnecting ? (
          <div className="flex h-full items-center justify-center text-slate-300">
            <LoaderCircle className="mr-2 animate-spin" size={22} />
            Conectando al canal de voz…
          </div>
        ) : hasScreenStage ? (
          <div className="flex h-full min-h-0 flex-col gap-3 pb-32 sm:pb-28">
            {!isStageFullscreen ? (
              <ScreenSharePicker
                screenSharers={screenSharers}
                focusedKey={resolvedFocusKey}
                currentUserId={currentUser.id}
                onSelect={setFocusedScreenKey}
              />
            ) : null}

            <div
              ref={stageFullscreenRef}
              className={`relative min-h-0 flex-1 overflow-hidden rounded-2xl bg-black ${isStageFullscreen ? 'flex h-dvh w-screen flex-col p-3' : ''}`}
            >
              {isStageFullscreen && screenSharers.length > 1 ? (
                <div className="mb-3 shrink-0">
                  <ScreenSharePicker
                    screenSharers={screenSharers}
                    focusedKey={resolvedFocusKey}
                    currentUserId={currentUser.id}
                    onSelect={setFocusedScreenKey}
                  />
                </div>
              ) : null}

              <div className={`relative min-h-0 ${isStageFullscreen ? 'flex-1' : 'h-full'}`}>
                {renderParticipantTile(focusedScreenParticipant, {
                  layout: 'stage',
                  showScreenContent: true,
                  isFocused: true,
                })}

                <button
                  type="button"
                  onClick={toggleStageFullscreen}
                  className="absolute bottom-3 right-3 z-40 grid size-11 place-items-center rounded-full bg-black/75 text-white shadow-lg ring-1 ring-white/15 transition hover:bg-black/90 hover:ring-white/30"
                  title={isStageFullscreen ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa'}
                  aria-pressed={isStageFullscreen}
                >
                  {isStageFullscreen ? <Minimize2 size={20} /> : <Expand size={20} />}
                </button>
              </div>

              {isStageFullscreen ? (
                <div className="relative z-40 mt-3 shrink-0 pb-2">
                  <VoiceFloatingControls
                    isMuted={isMuted}
                    isDeafened={isDeafened}
                    isVideoEnabled={isVideoEnabled}
                    isScreenSharing={isScreenSharing}
                    onToggleMute={onToggleMute}
                    onToggleDeafen={onToggleDeafen}
                    onToggleVideo={onToggleVideo}
                    onToggleScreenShare={onToggleScreenShare}
                    onDisconnect={onDisconnect}
                    embedded
                  />
                </div>
              ) : null}
            </div>

            {!isStageFullscreen ? (
              <div className="flex h-[7.5rem] shrink-0 gap-2 overflow-x-auto pb-1">
                {displayParticipants.map((participant) => {
                  const key = getParticipantKey(participant)
                  const isFocusedShare = key === resolvedFocusKey

                  return (
                    <div key={key} className="h-full shrink-0">
                      {renderParticipantTile(participant, {
                        layout: 'strip',
                        showScreenContent: Boolean(participant.isScreenSharing) && !isFocusedShare,
                        bindCamera: !isFocusedShare,
                        isFocused: isFocusedShare,
                        onSelect: participant.isScreenSharing
                          ? () => setFocusedScreenKey(key)
                          : undefined,
                      })}
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>
        ) : (
          <div
            className="grid h-full gap-3 pb-28"
            style={{
              gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`,
            }}
          >
            {gridTiles.map((tile) =>
              tile.type === 'participant' ? (
                <div key={tile.key} className="min-h-0">
                  {renderParticipantTile(tile.participant, {
                    layout: 'grid',
                    showScreenContent: true,
                  })}
                </div>
              ) : (
                <VoiceInviteTile key={tile.key} compact={compactTiles} />
              ),
            )}
          </div>
        )}

        {isJoined && !isStageFullscreen ? (
          <>
            <button
              type="button"
              className="absolute bottom-3 left-3 z-10 grid size-10 place-items-center rounded-full border border-white/10 bg-black/90 text-slate-200 shadow-lg transition hover:bg-[#111111]"
              title="Invitar"
              disabled
            >
              <UserPlus size={18} />
            </button>

            <div className="absolute bottom-3 right-3 z-10 flex gap-2">
              <button
                type="button"
                className="grid size-10 place-items-center rounded-full border border-white/10 bg-black/90 text-slate-200 shadow-lg transition hover:bg-[#111111]"
                title="Abrir en ventana"
                disabled
              >
                <ExternalLink size={18} />
              </button>
              <button
                type="button"
                className={`grid size-10 place-items-center rounded-full border border-white/10 bg-black/90 text-slate-200 shadow-lg transition hover:bg-[#111111] ${hasScreenStage ? '' : 'opacity-40'}`}
                title={hasScreenStage ? 'Pantalla completa' : 'Comparte o mira una pantalla para usar fullscreen'}
                onClick={hasScreenStage ? toggleStageFullscreen : undefined}
                disabled={!hasScreenStage}
              >
                <Expand size={18} />
              </button>
            </div>

            <VoiceFloatingControls
              isMuted={isMuted}
              isDeafened={isDeafened}
              isVideoEnabled={isVideoEnabled}
              isScreenSharing={isScreenSharing}
              onToggleMute={onToggleMute}
              onToggleDeafen={onToggleDeafen}
              onToggleVideo={onToggleVideo}
              onToggleScreenShare={onToggleScreenShare}
              onDisconnect={onDisconnect}
            />
          </>
        ) : null}
      </div>
    </section>
  )
}

export default VoiceChannelPanel
