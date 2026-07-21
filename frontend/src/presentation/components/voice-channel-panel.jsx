import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Expand,
  Headphones,
  LoaderCircle,
  MessageCircle,
  Mic,
  MicOff,
  Minimize2,
  MonitorUp,
  PhoneOff,
  Settings2,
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
  localVideoClassName = '',
  onSelect,
  registerVideoElement,
  unregisterVideoElement,
  registerContentVideoElement,
  unregisterContentVideoElement,
}) {
  const videoRef = useRef(null)
  const contentVideoRef = useRef(null)
  const [cameraAspectRatio, setCameraAspectRatio] = useState(null)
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
  const resolvedCameraAspect =
    cameraAspectRatio && Number.isFinite(cameraAspectRatio) && cameraAspectRatio > 0
      ? cameraAspectRatio
      : null
  const isPortraitCamera = Boolean(resolvedCameraAspect && resolvedCameraAspect < 1)
  const pipCameraClassName = isPortraitCamera
    ? 'h-28 w-[4.5rem] sm:h-32 sm:w-[5.25rem]'
    : 'h-24 w-36 sm:h-28 sm:w-44'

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
    setCameraAspectRatio(null)
  }, [shouldBindCamera])

  useEffect(() => {
    if (shouldShowScreen || !contentVideoRef.current) return

    contentVideoRef.current.srcObject = null
  }, [shouldShowScreen])

  useEffect(() => {
    if (!shouldBindCamera || !hasLiveVideo) return

    const videoElement = videoRef.current
    if (!videoElement) return

    let intervalId = null

    function syncAspectFromElement() {
      const { videoWidth, videoHeight } = videoElement
      if (!videoWidth || !videoHeight) return
      setCameraAspectRatio(videoWidth / videoHeight)
      if (intervalId != null) {
        window.clearInterval(intervalId)
        intervalId = null
      }
    }

    syncAspectFromElement()
    videoElement.addEventListener('loadedmetadata', syncAspectFromElement)
    videoElement.addEventListener('resize', syncAspectFromElement)
    intervalId = window.setInterval(syncAspectFromElement, 400)

    return () => {
      videoElement.removeEventListener('loadedmetadata', syncAspectFromElement)
      videoElement.removeEventListener('resize', syncAspectFromElement)
      if (intervalId != null) window.clearInterval(intervalId)
    }
  }, [shouldBindCamera, hasLiveVideo, participant.tileId])

  const isSpeaking = Boolean(participant.isSpeaking) && !participant.isMuted
  const articleClassName = [
    'relative flex min-h-0 items-center justify-center overflow-hidden border bg-black transition-[box-shadow,border-color]',
    isStage ? 'h-full w-full rounded-2xl' : isStrip ? 'h-full w-[9.5rem] shrink-0 rounded-xl' : 'h-full rounded-xl',
    isSpeaking
      ? 'border-[#57f287] shadow-[0_0_0_2px_rgba(87,242,135,0.55),0_0_22px_rgba(87,242,135,0.35)]'
      : isFocused
        ? 'border-[#57f287] ring-2 ring-[#57f287]'
        : 'border-teal-400/15',
    !(hasLiveVideo || shouldShowScreen || (isScreenSharing && !showScreenContent))
      ? getCardColor(participant.username)
      : '',
    interactive && !isSpeaking ? 'cursor-pointer hover:ring-2 hover:ring-[#57f287]/50' : '',
    interactive ? 'cursor-pointer' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const showAvatarFallback =
    !hasLiveVideo && !shouldShowScreen

  const content = (
    <>
      {isSpeaking ? (
        <>
          <div className="pointer-events-none absolute inset-0 z-40 rounded-[inherit] ring-[3px] ring-[#57f287] ring-inset animate-pulse" />
          <span className="gamer-chip absolute left-2 top-2 z-40 inline-flex items-center gap-1 rounded-full bg-[#57f287] px-2 py-1 text-[9px] font-bold text-slate-950 shadow-lg sm:left-3 sm:top-3 sm:text-[10px]">
            <span className="size-1.5 animate-ping rounded-full bg-slate-950/80" />
            Hablando
          </span>
        </>
      ) : null}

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
              ? `absolute bottom-14 right-3 z-20 rounded-lg border border-white/20 bg-black object-contain shadow-xl ${pipCameraClassName} ${hasLiveVideo ? 'opacity-100' : 'pointer-events-none opacity-0'} ${isCurrentUser ? localVideoClassName : ''}`
              : `absolute inset-0 z-10 h-full w-full bg-black object-contain ${hasLiveVideo ? 'opacity-100' : 'pointer-events-none opacity-0'} ${isCurrentUser ? localVideoClassName : ''}`
          }
        />
      ) : null}

      {showAvatarFallback ? (
        <div className="absolute inset-0 flex items-center justify-center">
          {isScreenSharing && !showScreenContent ? (
            <div className="flex flex-col items-center gap-2 text-[#57f287]">
              <MonitorUp size={isStrip ? 22 : 36} />
              <span className="px-2 text-center text-[11px] font-semibold text-white/90">
                En escenario
              </span>
            </div>
          ) : (
            <UserAvatar
              user={participant}
              name={displayName}
              className={`${avatarSize} rounded-full border-4 shadow-2xl ${
                isSpeaking
                  ? 'border-[#57f287] shadow-[0_0_18px_rgba(87,242,135,0.55)]'
                  : 'border-white/15'
              }`}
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
        <div
          className={`inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 backdrop-blur-sm ${
            isSpeaking
              ? 'bg-[#57f287]/20 ring-1 ring-[#57f287]/50'
              : 'bg-black/80'
          }`}
        >
          {participant.isMuted ? (
            <MicOff size={isStrip ? 11 : 14} className="shrink-0 text-red-400" />
          ) : (
            <Mic
              size={isStrip ? 11 : 14}
              className={`shrink-0 ${isSpeaking ? 'text-[#57f287]' : 'text-[#57f287]/80'}`}
            />
          )}
          {isScreenSharing ? (
            <MonitorUp size={isStrip ? 11 : 14} className="shrink-0 text-[#57f287]" />
          ) : null}
          {isCameraOn && !isStrip ? (
            <Video size={14} className="shrink-0 text-[#57f287]" />
          ) : null}
          <span className={`truncate font-semibold text-white ${isStrip ? 'text-[11px]' : 'text-sm'}`}>
            {displayName}
            {isCurrentUser ? ' (Tú)' : ''}
            {isSpeaking ? ' · hablando' : ''}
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

function VoiceJoinPrompt({ channelName, isConnecting, onJoin }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
      <div className="grid size-24 place-items-center rounded-2xl border border-[#57f287]/30 bg-[#57f287]/10 text-[#57f287]">
        <Volume2 size={42} />
      </div>
      <div className="max-w-md space-y-2 px-4">
        <p className="gamer-eyebrow text-[10px] text-teal-300">Canal de voz</p>
        <h3 className="gamer-display text-2xl text-white sm:text-3xl">{channelName}</h3>
        <p className="text-sm leading-6 text-slate-400">
          Conéctate para hablar en tiempo real. La cámara respeta el formato de tu
          dispositivo (móvil o laptop).
        </p>
      </div>
      <button
        type="button"
        className="gamer-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#57f287] px-6 text-sm font-bold text-slate-950 transition hover:bg-[#7af5a0] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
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

const VIDEO_FILTERS = [
  { id: 'none', label: 'Normal', className: '' },
  { id: 'warm', label: 'Cálido', className: 'brightness-110 contrast-105 saturate-125' },
  { id: 'cool', label: 'Frío', className: 'brightness-105 saturate-90 hue-rotate-15' },
  { id: 'vivid', label: 'Vivo', className: 'contrast-125 saturate-150' },
]

function ControlMenu({ open, onClose, title, children, align = 'center' }) {
  if (!open) return null

  return (
    <>
      <button
        type="button"
        className="pointer-events-auto fixed inset-0 z-[110] cursor-default bg-transparent"
        aria-label="Cerrar menú"
        onClick={onClose}
      />
      <div
        className={`pointer-events-auto absolute bottom-full z-[120] mb-2 max-h-72 min-w-[240px] overflow-y-auto rounded-xl border border-teal-400/20 bg-[#0a1220] p-2 shadow-2xl ${
          align === 'left' ? 'left-0' : align === 'right' ? 'right-0' : 'left-1/2 -translate-x-1/2'
        }`}
        role="menu"
      >
        {title ? (
          <p className="gamer-eyebrow px-2 pb-2 pt-1 text-[9px] text-teal-300">{title}</p>
        ) : null}
        {children}
      </div>
    </>
  )
}

function DeviceOption({ label, selected, onClick }) {
  return (
    <button
      type="button"
      className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition hover:bg-white/10 ${
        selected ? 'text-[#57f287]' : 'text-white'
      }`}
      onClick={onClick}
    >
      <span className="truncate">{label}</span>
      {selected ? <span className="shrink-0 text-[10px] uppercase">Activo</span> : null}
    </button>
  )
}

function VoiceFloatingControls({
  isMuted,
  isDeafened,
  isVideoEnabled,
  isScreenSharing,
  isMirrored,
  videoFilter,
  mediaDevices,
  onToggleMute,
  onToggleDeafen,
  onToggleVideo,
  onToggleScreenShare,
  onToggleMirror,
  onChangeVideoFilter,
  onOpenDevices,
  onSelectAudioInput,
  onSelectAudioOutput,
  onSelectVideoInput,
  onDisconnect,
  embedded = false,
}) {
  const [openMenu, setOpenMenu] = useState(null)
  const isMicActive = !isMuted && !isDeafened
  const mediaButtonBase =
    'relative z-[101] grid size-11 place-items-center rounded-lg transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30'
  const mediaButtonActive =
    'bg-[#111111] text-[#57f287] ring-2 ring-[#57f287]/40 hover:bg-[#1a1a1a] hover:ring-[#57f287]/60'
  const mediaButtonOff =
    'bg-[#ed4245] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-[#c03537]'

  function closeMenus() {
    setOpenMenu(null)
  }

  async function toggleMenu(menuId) {
    if (menuId === 'devices' && openMenu !== 'devices') {
      await onOpenDevices?.()
    }
    setOpenMenu((current) => (current === menuId ? null : menuId))
  }

  return (
    <div
      className={
        embedded
          ? 'relative flex flex-col items-center gap-2 px-4'
          : 'pointer-events-none absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[100] flex flex-col items-center gap-2 px-4'
      }
    >
      {isMicActive ? (
        <p className="pointer-events-none rounded-full bg-[#57f287]/15 px-3 py-1 text-xs font-semibold text-[#57f287] ring-1 ring-[#57f287]/30">
          Micrófono activo
        </p>
      ) : null}

      {isVideoEnabled ? (
        <p className="pointer-events-none rounded-full bg-[#57f287]/15 px-3 py-1 text-xs font-semibold text-[#57f287] ring-1 ring-[#57f287]/30">
          Cámara activa
        </p>
      ) : null}

      {isScreenSharing ? (
        <p className="pointer-events-none rounded-full bg-[#57f287]/15 px-3 py-1 text-xs font-semibold text-[#57f287] ring-1 ring-[#57f287]/30">
          Compartiendo pantalla
        </p>
      ) : null}

      <div className="pointer-events-auto relative z-[101] flex items-center gap-1 rounded-xl border border-white/10 bg-black p-1.5 shadow-2xl">
        <button
          type="button"
          className={`${mediaButtonBase} ${isMuted || isDeafened ? mediaButtonOff : mediaButtonActive}`}
          onClick={() => onToggleMute?.()}
          title={isMuted || isDeafened ? 'Activar micrófono' : 'Silenciar micrófono'}
          aria-pressed={!(isMuted || isDeafened)}
        >
          {isMuted || isDeafened ? <MicOff size={20} /> : <Mic size={20} />}
        </button>

        <button
          type="button"
          className={`${mediaButtonBase} ${isVideoEnabled ? mediaButtonActive : mediaButtonOff}`}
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
          className={`relative z-[101] grid size-11 place-items-center rounded-lg transition ${isDeafened ? 'bg-[#ed4245] text-white' : 'bg-[#111111] text-slate-200 hover:bg-[#1a1a1a]'}`}
          onClick={() => onToggleDeafen?.()}
          title={isDeafened ? 'Activar audio' : 'Ensordecer'}
        >
          <Headphones size={20} />
        </button>

        <div className="relative">
          <button
            type="button"
            className={`grid size-11 place-items-center rounded-lg transition ${
              openMenu === 'effects' || isMirrored || videoFilter !== 'none'
                ? 'bg-[#57f287]/20 text-[#57f287]'
                : 'bg-[#111111] text-slate-200 hover:bg-[#1a1a1a]'
            }`}
            title="Efectos de cámara"
            aria-expanded={openMenu === 'effects'}
            onClick={() => toggleMenu('effects')}
          >
            <Sparkles size={20} />
          </button>
          <ControlMenu open={openMenu === 'effects'} onClose={closeMenus} title="Efectos de cámara">
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm text-white transition hover:bg-white/10"
              onClick={() => onToggleMirror?.()}
            >
              <span>Espejo (selfie)</span>
              <span className={`text-xs ${isMirrored ? 'text-[#57f287]' : 'text-slate-500'}`}>
                {isMirrored ? 'ON' : 'OFF'}
              </span>
            </button>
            <div className="my-1 h-px bg-white/10" />
            {VIDEO_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition hover:bg-white/10 ${
                  videoFilter === filter.id ? 'text-[#57f287]' : 'text-white'
                }`}
                onClick={() => onChangeVideoFilter?.(filter.id)}
              >
                {filter.label}
                {videoFilter === filter.id ? (
                  <span className="text-[10px] uppercase tracking-wide">Activo</span>
                ) : null}
              </button>
            ))}
          </ControlMenu>
        </div>

        <div className="relative">
          <button
            type="button"
            className={`grid size-11 place-items-center rounded-lg transition ${
              openMenu === 'devices'
                ? 'bg-[#57f287]/20 text-[#57f287]'
                : 'bg-[#111111] text-slate-200 hover:bg-[#1a1a1a]'
            }`}
            title="Dispositivos"
            aria-expanded={openMenu === 'devices'}
            onClick={() => toggleMenu('devices')}
          >
            <Settings2 size={20} />
          </button>
          <ControlMenu open={openMenu === 'devices'} onClose={closeMenus} title="Dispositivos" align="right">
            <p className="px-2 pb-1 text-[11px] font-semibold text-slate-400">Micrófono</p>
            {(mediaDevices?.audioInputs ?? []).length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">Sin micrófonos</p>
            ) : (
              mediaDevices.audioInputs.map((device) => (
                <DeviceOption
                  key={device.deviceId || device.label}
                  label={device.label || 'Micrófono'}
                  selected={device.deviceId === mediaDevices.selectedAudioInputId}
                  onClick={() => onSelectAudioInput?.(device.deviceId)}
                />
              ))
            )}
            <div className="my-1 h-px bg-white/10" />
            <p className="px-2 pb-1 text-[11px] font-semibold text-slate-400">Altavoz</p>
            {(mediaDevices?.audioOutputs ?? []).length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">Sin altavoces</p>
            ) : (
              mediaDevices.audioOutputs.map((device) => (
                <DeviceOption
                  key={device.deviceId || device.label}
                  label={device.label || 'Altavoz'}
                  selected={device.deviceId === mediaDevices.selectedAudioOutputId}
                  onClick={() => onSelectAudioOutput?.(device.deviceId)}
                />
              ))
            )}
            <div className="my-1 h-px bg-white/10" />
            <p className="px-2 pb-1 text-[11px] font-semibold text-slate-400">Cámara</p>
            {(mediaDevices?.videoInputs ?? []).length === 0 ? (
              <p className="px-3 py-2 text-xs text-slate-500">Sin cámaras</p>
            ) : (
              mediaDevices.videoInputs.map((device) => (
                <DeviceOption
                  key={device.deviceId || device.label}
                  label={device.label || 'Cámara'}
                  selected={device.deviceId === mediaDevices.selectedVideoInputId}
                  onClick={() => onSelectVideoInput?.(device.deviceId)}
                />
              ))
            )}
          </ControlMenu>
        </div>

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
  onInvite,
  onOpenTextChat,
  onListMediaDevices,
  onSwitchAudioInput,
  onSwitchAudioOutput,
  onSwitchVideoInput,
  registerVideoElement,
  unregisterVideoElement,
  registerContentVideoElement,
  unregisterContentVideoElement,
}) {
  const [focusedScreenKey, setFocusedScreenKey] = useState(null)
  const [isStageFullscreen, setIsStageFullscreen] = useState(false)
  const [isMirrored, setIsMirrored] = useState(true)
  const [videoFilter, setVideoFilter] = useState('none')
  const [mediaDevices, setMediaDevices] = useState({
    audioInputs: [],
    audioOutputs: [],
    videoInputs: [],
    selectedAudioInputId: '',
    selectedAudioOutputId: '',
    selectedVideoInputId: '',
  })
  const stageFullscreenRef = useRef(null)
  const panelRef = useRef(null)
  const localVideoClassName = [
    isMirrored ? 'scale-x-[-1]' : '',
    VIDEO_FILTERS.find((filter) => filter.id === videoFilter)?.className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  const displayParticipants = useMemo(
    () =>
      participants.map((participant) => {
        if (String(participant.userId) !== String(currentUser.id)) {
          return participant
        }

        const localMuted = Boolean(isMuted || isDeafened)

        return {
          ...participant,
          isMuted: localMuted,
          isDeafened: Boolean(isDeafened),
          isSpeaking: localMuted ? false : Boolean(participant.isSpeaking),
          isVideoEnabled,
          isScreenSharing,
          tileId: isVideoEnabled ? participant.tileId : null,
          contentTileId: isScreenSharing ? participant.contentTileId : null,
        }
      }),
    [participants, currentUser.id, isVideoEnabled, isScreenSharing, isMuted, isDeafened],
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
      setIsStageFullscreen(
        Boolean(
          activeElement &&
            (activeElement === stageFullscreenRef.current ||
              activeElement === panelRef.current),
        ),
      )
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  useEffect(() => {
    if (screenSharerKeys.length > 0) return
    if (!document.fullscreenElement) return
    if (document.fullscreenElement === panelRef.current) return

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
    ? displayParticipants.map((participant) => ({
        type: 'participant',
        key: getParticipantKey(participant),
        participant,
      }))
    : []

  const tileCount = Math.max(gridTiles.length, 1)
  const { columns, rows } = getStageLayout(tileCount)
  const compactTiles = tileCount > 4

  async function handleFullscreen() {
    const target = hasScreenStage
      ? stageFullscreenRef.current || panelRef.current
      : panelRef.current

    if (!target) return

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
        return
      }

      if (target.requestFullscreen) {
        await target.requestFullscreen()
      } else if (target.webkitRequestFullscreen) {
        await target.webkitRequestFullscreen()
      }
    } catch {
      // El navegador puede bloquear fullscreen sin gesto de usuario.
    }
  }

  async function refreshMediaDevices() {
    const devices = await onListMediaDevices?.()
    if (devices) setMediaDevices(devices)
  }

  async function handleSelectAudioInput(deviceId) {
    await onSwitchAudioInput?.(deviceId)
    await refreshMediaDevices()
  }

  async function handleSelectAudioOutput(deviceId) {
    await onSwitchAudioOutput?.(deviceId)
    await refreshMediaDevices()
  }

  async function handleSelectVideoInput(deviceId) {
    await onSwitchVideoInput?.(deviceId)
    await refreshMediaDevices()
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
        localVideoClassName={localVideoClassName}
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

  const floatingControlsProps = {
    isMuted,
    isDeafened,
    isVideoEnabled,
    isScreenSharing,
    isMirrored,
    videoFilter,
    mediaDevices,
    onToggleMute,
    onToggleDeafen,
    onToggleVideo,
    onToggleScreenShare,
    onToggleMirror: () => setIsMirrored((current) => !current),
    onChangeVideoFilter: setVideoFilter,
    onOpenDevices: refreshMediaDevices,
    onSelectAudioInput: handleSelectAudioInput,
    onSelectAudioOutput: handleSelectAudioOutput,
    onSelectVideoInput: handleSelectVideoInput,
    onDisconnect,
  }

  return (
    <section
      ref={panelRef}
      className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[#030712] text-white"
    >
      <header className="flex shrink-0 items-center justify-between border-b border-teal-400/15 bg-[#0a1220] px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#57f287]/15 text-[#57f287]">
            <Volume2 size={16} />
          </span>
          <div className="min-w-0">
            <p className="gamer-eyebrow text-[9px] text-teal-300">Voz</p>
            <h2 className="gamer-display truncate text-sm text-white sm:text-base">{channel.name}</h2>
          </div>
          {hasScreenStage ? (
            <span className="gamer-chip ml-1 hidden items-center gap-1 rounded-full bg-[#57f287]/10 px-2 py-0.5 text-[9px] text-[#57f287] sm:inline-flex">
              <MonitorUp size={12} />
              Pantalla
            </span>
          ) : null}
        </div>

        <button
          type="button"
          className="grid size-9 place-items-center rounded-lg text-slate-300 transition hover:bg-white/10 hover:text-white"
          title="Abrir chat"
          onClick={onOpenTextChat}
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

      <div className="relative min-h-0 flex-1 bg-[#030712] p-3 sm:p-4">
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
                  onClick={handleFullscreen}
                  className="absolute bottom-3 right-3 z-40 grid size-11 place-items-center rounded-full bg-black/75 text-white shadow-lg ring-1 ring-white/15 transition hover:bg-black/90 hover:ring-white/30"
                  title={isStageFullscreen ? 'Salir de pantalla completa (Esc)' : 'Pantalla completa'}
                  aria-pressed={isStageFullscreen}
                >
                  {isStageFullscreen ? <Minimize2 size={20} /> : <Expand size={20} />}
                </button>
              </div>

              {isStageFullscreen ? (
                <div className="relative z-40 mt-3 shrink-0 pb-2">
                  <VoiceFloatingControls {...floatingControlsProps} embedded />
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
            {gridTiles.map((tile) => (
              <div key={tile.key} className="min-h-0">
                {renderParticipantTile(tile.participant, {
                  layout: 'grid',
                  showScreenContent: true,
                })}
              </div>
            ))}
          </div>
        )}

        {isJoined && !isStageFullscreen ? (
          <>
            <button
              type="button"
              className="absolute bottom-3 left-3 z-10 grid size-10 place-items-center rounded-full border border-white/10 bg-black/90 text-slate-200 shadow-lg transition hover:bg-[#111111]"
              title="Invitar"
              onClick={onInvite}
            >
              <UserPlus size={18} />
            </button>

            <button
              type="button"
              className="absolute bottom-3 right-3 z-10 grid size-10 place-items-center rounded-full border border-white/10 bg-black/90 text-slate-200 shadow-lg transition hover:bg-[#111111]"
              title="Pantalla completa"
              onClick={handleFullscreen}
            >
              <Expand size={18} />
            </button>

            <VoiceFloatingControls {...floatingControlsProps} />
          </>
        ) : null}
      </div>
    </section>
  )
}

export default VoiceChannelPanel
