import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Copy,
  Headphones,
  Hash,
  Link2,
  LoaderCircle,
  LogOut,
  MessageCircle,
  MicOff,
  MonitorUp,
  Plus,
  Send,
  Settings,
  Shield,
  Trash2,
  Video,
  Volume2,
  X,
} from 'lucide-react'
import AppShell from '../components/app-shell'
import ConfirmDeleteModal from '../components/confirm-delete-modal'
import CreateChannelModal from '../components/create-channel-modal'
import CreateInvitationModal from '../components/create-invitation-modal'
import ServerSettingsModal from '../components/server-settings-modal'
import UserAvatar from '../components/user-avatar'
import VoiceChannelPanel from '../components/voice-channel-panel'
import VoiceConnectedBar from '../components/voice-connected-bar'
import { useVoiceChannel } from '../hooks/use-voice-channel'
import { useVoiceChannelsPresence } from '../hooks/use-voice-channels-presence'
import { isFirebaseConfigured } from "../../infrastructure/firebase/firebase.client.js";
import {
  createVoiceChannelUseCase,
  createTextChannelUseCase,
  deleteTextChannelUseCase,
  deleteVoiceChannelUseCase,
  disableInvitationUseCase,
  getChannelMessagesUseCase,
  getServerChannelsUseCase,
  getServerMembersUseCase,
  listServerInvitationsUseCase,
  removeServerMemberUseCase,
  leaveServerUseCase,
  updateMemberRoleUseCase,
  voicePresenceRepository,
} from "../composition/container.js";
import { getTypingMessage } from "../utils/typing.js";
import { createAuthenticatedSocket } from "../../infrastructure/socket/appSocket.js";

function formatTime(date) {
  return new Intl.DateTimeFormat('es', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

function shortenText(value = '', maxLength = 30) {
  if (value.length <= maxLength) return value
  return `${value.slice(0, maxLength - 1).trimEnd()}…`
}

function ServerPage({
  currentUser,
  server,
  servers,
  onBack,
  onLogout,
  onProfile,
  onServerJoined,
  onServerSelected,
  onServerUpdated,
  onServerLeft,
  onMessageUser,
  onOpenDirectMessages,
}) {
  const [channels, setChannels] = useState([])
  const [voiceChannels, setVoiceChannels] = useState([])
  const [selectedChannelId, setSelectedChannelId] = useState('')
  const [selectedVoiceChannelId, setSelectedVoiceChannelId] = useState('')
  const [selectedView, setSelectedView] = useState('text')
  const [messages, setMessages] = useState([])
  const [serverMembers, setServerMembers] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const [messageText, setMessageText] = useState('')
  const [error, setError] = useState('')
  const [voiceError, setVoiceError] = useState('')
  const [channelNotice, setChannelNotice] = useState('')
  const [isLoadingChannels, setIsLoadingChannels] = useState(true)
  const [isLoadingVoiceChannels, setIsLoadingVoiceChannels] = useState(true)
  const [isCreatingVoiceChannel, setIsCreatingVoiceChannel] = useState(false)
  const [isCreatingTextChannel, setIsCreatingTextChannel] = useState(false)
  const [isTextChannelModalOpen, setIsTextChannelModalOpen] = useState(false)
  const [isVoiceChannelModalOpen, setIsVoiceChannelModalOpen] = useState(false)
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [channelModalError, setChannelModalError] = useState('')
  const [invitations, setInvitations] = useState([])
  const [isLoadingInvitations, setIsLoadingInvitations] = useState(false)
  const [inviteNotice, setInviteNotice] = useState('')
  const [memberActionId, setMemberActionId] = useState('')
  const [isSocketConnected, setIsSocketConnected] = useState(false)
  const messagesContainerRef = useRef(null)
  const socketRef = useRef(null)
  const noticeTimeoutRef = useRef(null)
  const typingStopTimeoutRef = useRef(null)
  const remoteTypingTimeoutsRef = useRef(new Map())

  const selectedChannel = useMemo(
    () => channels.find((channel) => channel.id === selectedChannelId),
    [channels, selectedChannelId],
  )

  const selectedVoiceChannel = useMemo(
    () => voiceChannels.find((channel) => channel.id === selectedVoiceChannelId),
    [voiceChannels, selectedVoiceChannelId],
  )

  const isVoiceEnabled = isFirebaseConfigured()
  const isServerOwner = server.role === 'owner'
  const isServerAdmin = isServerOwner || server.role === 'admin'

  const voiceChannelIds = useMemo(
    () => voiceChannels.map((channel) => channel.id),
    [voiceChannels],
  )

  const voicePresenceByChannel = useVoiceChannelsPresence(
    server.id,
    voiceChannelIds,
    isVoiceEnabled,
  )

  const voiceSession = useVoiceChannel({
    serverId: server.id,
    channelId: selectedVoiceChannelId,
    currentUser,
  })

  const {
    participants: voiceParticipants,
    error: voiceSessionError,
    isConnecting: isVoiceConnecting,
    isJoined: isVoiceJoined,
    isMuted: isVoiceMuted,
    isDeafened: isVoiceDeafened,
    isVideoEnabled: isVoiceVideoEnabled,
    isScreenSharing: isVoiceScreenSharing,
    audioElementRef,
    join: joinVoiceChannel,
    toggleMute: toggleVoiceMute,
    toggleDeafen: toggleVoiceDeafen,
    toggleVideo: toggleVoiceVideo,
    toggleScreenShare: toggleVoiceScreenShare,
    registerVideoElement,
    unregisterVideoElement,
    registerContentVideoElement,
    unregisterContentVideoElement,
    leave: leaveVoiceChannel,
  } = voiceSession

  const membersByUsername = useMemo(
    () => new Map(
      serverMembers.map((member) => [member.user.username?.toLowerCase(), member.user]),
    ),
    [serverMembers],
  )

  const typingMessage = getTypingMessage(typingUsers)

  useEffect(() => {
    let isActive = true

    Promise.all([
      getServerChannelsUseCase.execute({ serverId: server.id }),
      getServerMembersUseCase.execute({ serverId: server.id }),
    ])
      .then(([loadedChannels, loadedMembers]) => {
        if (!isActive) return

        setChannels(loadedChannels)
        setServerMembers(loadedMembers)
        setSelectedChannelId(loadedChannels[0]?.id ?? '')
        setSelectedView(loadedChannels[0]?.id ? 'text' : 'voice')
        setError('')
      })
      .catch((currentError) => {
        if (isActive) setError(currentError.message)
      })
      .finally(() => {
        if (isActive) setIsLoadingChannels(false)
      })

    return () => {
      isActive = false
    }
  }, [server.id])

  useEffect(() => {
    if (!isServerAdmin) {
      setInvitations([])
      return undefined
    }

    let isActive = true
    setIsLoadingInvitations(true)

    listServerInvitationsUseCase
      .execute({ serverId: server.id })
      .then((loadedInvitations) => {
        if (!isActive) return
        setInvitations(loadedInvitations)
      })
      .catch((currentError) => {
        if (isActive) setError(currentError.message)
      })
      .finally(() => {
        if (isActive) setIsLoadingInvitations(false)
      })

    return () => {
      isActive = false
    }
  }, [server.id, isServerAdmin])

  useEffect(() => {
    if (!isVoiceEnabled) {
      setIsLoadingVoiceChannels(false)
      return undefined
    }

    const unsubscribe = voicePresenceRepository.subscribeVoiceChannels(
      server.id,
      (loadedVoiceChannels) => {
        setVoiceChannels(loadedVoiceChannels)
        setVoiceError('')
        setIsLoadingVoiceChannels(false)
      },
      (currentError) => {
        setVoiceError(currentError.message)
        setIsLoadingVoiceChannels(false)
      },
    )

    return unsubscribe
  }, [server.id, isVoiceEnabled])

  useEffect(() => {
    if (selectedView !== 'text' || !selectedChannelId) return

    let isActive = true

    getChannelMessagesUseCase.execute({ channelId: selectedChannelId })
      .then((loadedMessages) => {
        if (!isActive) return

        setMessages((currentMessages) => {
          const historyMessages = loadedMessages ?? []
          const historyIds = new Set(
            historyMessages.map((message) => message._id ?? message.id),
          )
          const liveMessagesNotInHistory = currentMessages.filter((message) => {
            const messageId = message._id ?? message.id

            return (
              String(message.channelId) === String(selectedChannelId) &&
              !historyIds.has(messageId)
            )
          })

          return [...historyMessages, ...liveMessagesNotInHistory]
        })
      })
      .catch((currentError) => {
        if (isActive) setError(currentError.message)
      })

    return () => {
      isActive = false
    }
  }, [selectedChannelId, selectedView])

  useEffect(() => {
    if (selectedView !== 'text' || !selectedChannelId || !currentUser?.username) return

    const socket = createAuthenticatedSocket()
    const remoteTypingTimeouts = remoteTypingTimeoutsRef.current
    socketRef.current = socket

    socket.on('connect', () => {
      setIsSocketConnected(true)
      socket.emit('join_user', {
        username: currentUser.username,
        avatarUrl: currentUser.avatarUrl,
      })
      socket.emit('join_channel', {
        username: currentUser.username,
        channelId: selectedChannelId,
        avatarUrl: currentUser.avatarUrl,
      })
    })

    socket.on('receive_message', (data) => {
      if (String(data.channelId) !== String(selectedChannelId)) return

      const newMessage = {
        _id: data.id ?? data._id ?? `${Date.now()}`,
        username: data.username ?? data.usuario,
        content: data.content ?? data.mensaje,
        avatarUrl: data.avatarUrl ?? null,
        channelId: data.channelId,
        createdAt: data.createdAt ?? new Date().toISOString(),
        type: data.type ?? 'public',
      }

      setMessages((currentMessages) => {
        const alreadyExists = currentMessages.some(
          (message) => (message._id ?? message.id) === newMessage._id,
        )

        return alreadyExists ? currentMessages : [...currentMessages, newMessage]
      })
    })

    socket.on('system_message', (data) => {
      setChannelNotice(data.mensaje ?? 'Actividad nueva en el canal')

      window.clearTimeout(noticeTimeoutRef.current)
      noticeTimeoutRef.current = window.setTimeout(() => {
        setChannelNotice('')
      }, 4000)
    })

    socket.on('typing_update', ({ username, isTyping }) => {
      if (!username || username === currentUser.username) return

      const activeTimeout = remoteTypingTimeouts.get(username)
      if (activeTimeout) window.clearTimeout(activeTimeout)

      setTypingUsers((currentUsers) => {
        const nextUsers = new Set(currentUsers)

        if (isTyping) nextUsers.add(username)
        else nextUsers.delete(username)

        return [...nextUsers]
      })

      if (isTyping) {
        const timeout = window.setTimeout(() => {
          setTypingUsers((currentUsers) => currentUsers.filter((user) => user !== username))
          remoteTypingTimeouts.delete(username)
        }, 4000)

        remoteTypingTimeouts.set(username, timeout)
      } else {
        remoteTypingTimeouts.delete(username)
      }
    })

    socket.on('error_message', (data) => {
      setError(data.message ?? 'Error en la conexión del socket')
    })

    socket.on('disconnect', () => {
      setIsSocketConnected(false)
      setTypingUsers([])
    })

    return () => {
      socket.disconnect()
      socketRef.current = null
      setIsSocketConnected(false)
      setTypingUsers([])
      window.clearTimeout(noticeTimeoutRef.current)
      window.clearTimeout(typingStopTimeoutRef.current)
      remoteTypingTimeouts.forEach((timeout) => window.clearTimeout(timeout))
      remoteTypingTimeouts.clear()
    }
  }, [selectedChannelId, selectedView, currentUser?.avatarUrl, currentUser?.username])

  async function handleLeaveVoiceChannel() {
    await leaveVoiceChannel()
    setSelectedView('text')
    setSelectedVoiceChannelId('')
    setSelectedChannelId(channels[0]?.id ?? '')
    setVoiceError('')
  }

  function handleSelectTextChannel(channelId) {
    setSelectedView('text')
    setSelectedChannelId(channelId)
    setSelectedVoiceChannelId('')
    setError('')
  }

  async function handleSelectVoiceChannel(channelId) {
    if (
      isVoiceJoined &&
      selectedVoiceChannelId &&
      selectedVoiceChannelId !== channelId
    ) {
      await leaveVoiceChannel()
    }

    setSelectedView('voice')
    setSelectedVoiceChannelId(channelId)
    setSelectedChannelId('')
    setVoiceError('')
  }

  async function handleCreateTextChannel(channelName) {
    if (!isServerAdmin) {
      setChannelModalError('Solo el dueño o un administrador puede crear canales de texto.')
      return
    }

    if (!channelName?.trim()) return

    try {
      setIsCreatingTextChannel(true)
      setChannelModalError('')
      setError('')

      const createdChannel = await createTextChannelUseCase.execute({
        serverId: server.id,
        name: channelName.trim(),
      })

      setChannels((current) => {
        const exists = current.some((channel) => channel.id === createdChannel.id)
        return exists ? current : [...current, createdChannel]
      })
      handleSelectTextChannel(createdChannel.id)
      setIsTextChannelModalOpen(false)
    } catch (currentError) {
      setChannelModalError(currentError.message)
    } finally {
      setIsCreatingTextChannel(false)
    }
  }

  async function handleCreateVoiceChannel(channelName) {
    if (!isServerAdmin) {
      setChannelModalError('Solo el dueño o un administrador puede crear canales de voz.')
      return
    }

    if (!channelName?.trim()) return

    try {
      setIsCreatingVoiceChannel(true)
      setChannelModalError('')
      setVoiceError('')

      const createdChannel = await createVoiceChannelUseCase.execute({
        serverId: server.id,
        name: channelName.trim(),
        user: currentUser,
      })

      handleSelectVoiceChannel(createdChannel.id)
      setIsVoiceChannelModalOpen(false)
    } catch (currentError) {
      setChannelModalError(currentError.message)
    } finally {
      setIsCreatingVoiceChannel(false)
    }
  }

  function handleInvitationCreated(invitation) {
    setInvitations((current) => [
      invitation,
      ...current.filter((item) => item.code !== invitation.code),
    ])
    setInviteNotice(`Código activo: ${invitation.code}`)
  }

  async function handleCopyInvitation(invitation) {
    try {
      await navigator.clipboard.writeText(invitation.code)
      setInviteNotice(`Código copiado: ${invitation.code}`)
    } catch {
      setInviteNotice(`Código: ${invitation.code}`)
    }
  }

  async function handleDisableInvitation(code) {
    if (!isServerAdmin) return

    try {
      setError('')
      await disableInvitationUseCase.execute({ code })
      setInvitations((current) =>
        current.map((item) =>
          item.code === code ? { ...item, active: false } : item,
        ),
      )
      setInviteNotice('Invitación desactivada.')
    } catch (currentError) {
      setError(currentError.message)
    }
  }

  async function handleUpdateMemberRole(member, role) {
    if (!isServerOwner || member.role === 'owner') return

    try {
      setMemberActionId(member.user.id)
      setError('')
      const updated = await updateMemberRoleUseCase.execute({
        serverId: server.id,
        userId: member.user.id,
        role,
      })
      setServerMembers((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      )
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setMemberActionId('')
    }
  }

  function openDeleteTarget(target) {
    setDeleteError('')
    setDeleteTarget(target)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return

    try {
      setIsDeleting(true)
      setDeleteError('')

      if (deleteTarget.type === 'text-channel') {
        await deleteTextChannelUseCase.execute({ channelId: deleteTarget.id })
        setChannels((current) => {
          const next = current.filter((channel) => channel.id !== deleteTarget.id)
          if (selectedChannelId === deleteTarget.id) {
            const nextChannel = next[0]
            if (nextChannel) {
              handleSelectTextChannel(nextChannel.id)
            } else {
              setSelectedChannelId('')
              setMessages([])
            }
          }
          return next
        })
      }

      if (deleteTarget.type === 'voice-channel') {
        if (selectedVoiceChannelId === deleteTarget.id && isVoiceJoined) {
          await leaveVoiceChannel()
        }
        await deleteVoiceChannelUseCase.execute({
          serverId: server.id,
          channelId: deleteTarget.id,
        })
        if (selectedVoiceChannelId === deleteTarget.id) {
          setSelectedVoiceChannelId('')
          setSelectedView('text')
        }
      }

      if (deleteTarget.type === 'member') {
        await removeServerMemberUseCase.execute({
          serverId: server.id,
          userId: deleteTarget.id,
        })
        setServerMembers((current) =>
          current.filter((member) => String(member.user.id) !== String(deleteTarget.id)),
        )
      }

      if (deleteTarget.type === 'leave-server') {
        if (isVoiceJoined) {
          await leaveVoiceChannel()
        }
        await leaveServerUseCase.execute({ serverId: server.id })
        setDeleteTarget(null)
        onServerLeft?.(server.id)
        return
      }

      setDeleteTarget(null)
    } catch (currentError) {
      setDeleteError(currentError.message)
    } finally {
      setIsDeleting(false)
    }
  }

  function canRemoveMember(member) {
    if (!isServerAdmin || member.role === 'owner') return false
    if (String(member.user.id) === String(currentUser.id)) return false
    if (member.role === 'admin' && !isServerOwner) return false
    return true
  }

  function roleLabel(role) {
    if (role === 'owner') return 'Dueño'
    if (role === 'admin') return 'Admin'
    return 'Miembro'
  }

  useLayoutEffect(() => {
    const container = messagesContainerRef.current
    if (!container) return
    container.scrollTop = container.scrollHeight
  }, [messages, selectedChannelId])

  function handleSendMessage(event) {
    event.preventDefault()

    if (!selectedChannel || !messageText.trim()) return

    if (!socketRef.current || !isSocketConnected) {
      setError('No hay conexión activa con el socket')
      return
    }

    socketRef.current.emit('send_message', {
      username: currentUser.username,
      channelId: selectedChannel.id,
      message: messageText.trim(),
      avatarUrl: currentUser.avatarUrl,
    })

    socketRef.current.emit('typing_stop', {
      username: currentUser.username,
      channelId: selectedChannel.id,
    })
    window.clearTimeout(typingStopTimeoutRef.current)
    setMessageText('')
  }

  function handleMessageChange(event) {
    const value = event.target.value
    setMessageText(value)

    if (!socketRef.current || !selectedChannel) return

    window.clearTimeout(typingStopTimeoutRef.current)

    if (!value.trim()) {
      socketRef.current.emit('typing_stop', {
        username: currentUser.username,
        channelId: selectedChannel.id,
      })
      return
    }

    socketRef.current.emit('typing_start', {
      username: currentUser.username,
      channelId: selectedChannel.id,
    })

    typingStopTimeoutRef.current = window.setTimeout(() => {
      socketRef.current?.emit('typing_stop', {
        username: currentUser.username,
        channelId: selectedChannel.id,
      })
    }, 1500)
  }

  const sidebarHeader = (
    <div className="border-b border-slate-200 p-4 dark:border-white/10">
      <button
        type="button"
        className="mb-3 text-sm font-semibold text-slate-500 transition hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300"
        onClick={onBack}
      >
        ← Volver al inicio
      </button>
      <div className="flex items-start justify-between gap-2">
        <h1 className="min-w-0 flex-1 truncate text-lg font-black" title={server.name}>
          {shortenText(server.name)}
        </h1>
        {isServerAdmin ? (
          <button
            type="button"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
            title="Configuración del servidor"
            onClick={() => setIsSettingsModalOpen(true)}
          >
            <Settings size={16} />
          </button>
        ) : null}
      </div>
      <p className="mt-1 text-xs font-bold uppercase tracking-wide text-teal-400">
        {server.visibility === 'private' ? 'Privado' : 'Público'}
        {isServerOwner ? ' · Dueño' : isServerAdmin ? ' · Admin' : ''}
      </p>
      <p className="mt-1 overflow-hidden text-sm leading-5 text-slate-500 dark:text-slate-400 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2]">
        {server.description || 'Servidor de LinkChat'}
      </p>
      {!isServerOwner ? (
        <button
          type="button"
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm font-bold text-red-300 transition hover:bg-red-500/20"
          onClick={() =>
            openDeleteTarget({
              type: 'leave-server',
              id: server.id,
              name: server.name,
            })
          }
        >
          <LogOut size={16} />
          Salir de la comunidad
        </button>
      ) : null}
    </div>
  )

  const sidebarContent = (
    <section className="space-y-5 p-4">
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-normal text-slate-600 dark:text-slate-300">
            <Hash size={16} /> Canales de texto
          </div>
          {isServerAdmin ? (
            <button
              type="button"
              className="inline-flex size-8 items-center justify-center rounded-lg bg-teal-600 text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              title="Crear canal de texto"
              onClick={() => {
                setChannelModalError('')
                setIsTextChannelModalOpen(true)
              }}
              disabled={isCreatingTextChannel}
            >
              {isCreatingTextChannel ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : (
                <Plus size={16} />
              )}
            </button>
          ) : null}
        </div>

        {isLoadingChannels ? (
          <p className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-500 dark:bg-white/10 dark:text-slate-300">
            <LoaderCircle className="animate-spin" size={16} /> Cargando canales…
          </p>
        ) : null}

        {!isLoadingChannels && channels.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-500 dark:bg-white/10 dark:text-slate-300">
            Este servidor no tiene canales de texto.
          </p>
        ) : null}

        <div className="grid gap-2">
          {channels.map((channel) => (
            <div key={channel.id} className="group flex min-w-0 items-center gap-1">
              <button
                type="button"
                className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 text-left transition ${selectedView === 'text' && channel.id === selectedChannelId ? 'bg-teal-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}
                onClick={() => handleSelectTextChannel(channel.id)}
              >
                <Hash className="shrink-0" size={17} />
                <span className="truncate">{channel.name}</span>
              </button>
              {isServerAdmin ? (
                <button
                  type="button"
                  className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 opacity-70 transition hover:bg-red-500/15 hover:text-red-300 group-hover:opacity-100"
                  title={`Eliminar #${channel.name}`}
                  onClick={() =>
                    openDeleteTarget({
                      type: 'text-channel',
                      id: channel.id,
                      name: channel.name,
                    })
                  }
                >
                  <Trash2 size={14} />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-normal text-slate-600 dark:text-slate-300">
            <Volume2 size={16} /> Canales de voz
          </div>
          {isVoiceEnabled && isServerAdmin ? (
            <button
              type="button"
              className="inline-flex size-8 items-center justify-center rounded-lg bg-teal-600 text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              title="Crear canal de voz"
              onClick={() => {
                setChannelModalError('')
                setIsVoiceChannelModalOpen(true)
              }}
              disabled={isCreatingVoiceChannel}
            >
              {isCreatingVoiceChannel ? (
                <LoaderCircle className="animate-spin" size={16} />
              ) : (
                <Plus size={16} />
              )}
            </button>
          ) : null}
        </div>

        {!isVoiceEnabled ? (
          <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
            Configura Firebase en `frontend/.env` para habilitar canales de voz.
          </p>
        ) : null}

        {isVoiceEnabled && isLoadingVoiceChannels ? (
          <p className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-500 dark:bg-white/10 dark:text-slate-300">
            <LoaderCircle className="animate-spin" size={16} /> Cargando voz…
          </p>
        ) : null}

        {isVoiceEnabled && !isLoadingVoiceChannels && voiceChannels.length === 0 ? (
          <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-500 dark:bg-white/10 dark:text-slate-300">
            {isServerAdmin
              ? 'Crea un canal de voz con el botón +.'
              : 'Aún no hay canales de voz en este servidor.'}
          </p>
        ) : null}

        <div className="grid gap-1">
          {voiceChannels.map((channel) => {
            const isActiveVoice =
              selectedView === 'voice' && channel.id === selectedVoiceChannelId
            const channelParticipants =
              selectedView === 'voice' && channel.id === selectedVoiceChannelId && isVoiceJoined
                ? voiceParticipants
                : voicePresenceByChannel[channel.id] ?? []
            const participantCount = channelParticipants.length

            return (
              <div key={channel.id} className="grid gap-1">
                <div className="group flex min-w-0 items-center gap-1">
                  <button
                    type="button"
                    className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg px-3 py-2 text-left transition ${isActiveVoice ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}
                    onClick={() => handleSelectVoiceChannel(channel.id)}
                  >
                    <Volume2
                      className={`shrink-0 ${isActiveVoice ? 'text-emerald-500' : ''}`}
                      size={17}
                    />
                    <span className="truncate">{channel.name}</span>
                    {participantCount > 0 ? (
                      <span className="ml-auto shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300">
                        {participantCount}
                      </span>
                    ) : null}
                  </button>
                  {isServerAdmin ? (
                    <button
                      type="button"
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-slate-400 opacity-70 transition hover:bg-red-500/15 hover:text-red-300 group-hover:opacity-100"
                      title={`Eliminar ${channel.name}`}
                      onClick={() =>
                        openDeleteTarget({
                          type: 'voice-channel',
                          id: channel.id,
                          name: channel.name,
                        })
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  ) : null}
                </div>

                {channelParticipants.length > 0 ? (
                  <div className="ml-2 grid gap-1 border-l border-emerald-500/30 pl-3">
                    {channelParticipants.map((participant) => (
                      <div
                        key={participant.userId}
                        className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-600 dark:text-slate-300"
                      >
                        <UserAvatar
                          user={participant}
                          name={participant.username || participant.name}
                          className="size-6 shrink-0"
                          textClassName="text-[10px]"
                        />
                        <span className="truncate">
                          {participant.username
                            ? `@${String(participant.username).replace(/^@/, "")}`
                            : participant.name
                              ? `@${String(participant.name).replace(/^@/, "")}`
                              : "@Participante"}
                        </span>
                        {participant.isMuted ? (
                          <MicOff size={14} className="shrink-0 text-red-400" />
                        ) : null}
                        {participant.isDeafened ? (
                          <Headphones size={14} className="shrink-0 text-red-400" />
                        ) : null}
                        {participant.isVideoEnabled ? (
                          <Video size={14} className="shrink-0 text-emerald-400" />
                        ) : null}
                        {participant.isScreenSharing ? (
                          <MonitorUp size={14} className="shrink-0 text-emerald-400" />
                        ) : null}
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>

      {isServerAdmin ? (
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-normal text-slate-600 dark:text-slate-300">
              <Link2 size={16} /> Invitaciones
            </div>
            <button
              type="button"
              className="inline-flex size-8 items-center justify-center rounded-lg bg-teal-600 text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              title="Generar código de invitación"
              onClick={() => setIsInviteModalOpen(true)}
              disabled={false}
            >
              <Plus size={16} />
            </button>
          </div>

          {inviteNotice ? (
            <p className="mb-2 rounded-lg bg-teal-500/10 px-3 py-2 text-xs text-teal-300">
              {inviteNotice}
            </p>
          ) : null}

          {isLoadingInvitations ? (
            <p className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-500 dark:bg-white/10 dark:text-slate-300">
              <LoaderCircle className="animate-spin" size={16} /> Cargando…
            </p>
          ) : null}

          {!isLoadingInvitations && invitations.filter((item) => item.active !== false).length === 0 ? (
            <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-500 dark:bg-white/10 dark:text-slate-300">
              Crea un código y compártelo con quien quieras aceptar.
            </p>
          ) : null}

          <div className="grid gap-2">
            {invitations
              .filter((item) => item.active !== false)
              .map((invitation) => (
                <div
                  key={invitation._id ?? invitation.code}
                  className="flex min-w-0 items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 dark:bg-white/10"
                >
                  <code className="min-w-0 flex-1 truncate text-sm font-semibold text-teal-600 dark:text-teal-300">
                    {invitation.code}
                  </code>
                  <button
                    type="button"
                    className="inline-flex size-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white/20 hover:text-white"
                    title="Copiar código"
                    onClick={() => handleCopyInvitation(invitation)}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="inline-flex size-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-red-500/20 hover:text-red-300"
                    title="Desactivar código"
                    onClick={() => handleDisableInvitation(invitation.code)}
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
          </div>
        </div>
      ) : null}

      <div>
        <div className="mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-normal text-slate-600 dark:text-slate-300">
          <MessageCircle size={16} /> Miembros
        </div>

        <div className="grid gap-1">
          {serverMembers.map((member) => {
            const isSelf = String(member.user.id) === String(currentUser.id)
            const canPromote =
              isServerOwner && member.role !== 'owner' && !isSelf

            return (
              <div
                key={member.id}
                className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-slate-600 dark:text-slate-300"
              >
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left transition hover:bg-slate-100 dark:hover:bg-white/10"
                  onClick={() => {
                    if (!isSelf) onMessageUser?.(member.user)
                  }}
                  title={
                    isSelf
                      ? 'Tú'
                      : `Enviar mensaje a ${member.user.username || member.user.name}`
                  }
                  disabled={isSelf}
                >
                  <UserAvatar
                    user={member.user}
                    name={member.user.username || member.user.name}
                    className="size-8 shrink-0"
                    textClassName="text-[10px]"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {member.user.username || member.user.name}
                    {isSelf ? ' (tú)' : ''}
                  </span>
                </button>

                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    member.role === 'owner'
                      ? 'bg-amber-500/15 text-amber-300'
                      : member.role === 'admin'
                        ? 'bg-teal-500/15 text-teal-300'
                        : 'bg-slate-500/15 text-slate-400'
                  }`}
                >
                  {roleLabel(member.role)}
                </span>

                {canPromote ? (
                  <button
                    type="button"
                    className="inline-flex size-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-teal-500/20 hover:text-teal-300 disabled:opacity-50"
                    title={
                      member.role === 'admin'
                        ? 'Quitar administrador'
                        : 'Hacer administrador'
                    }
                    disabled={memberActionId === member.user.id}
                    onClick={() =>
                      handleUpdateMemberRole(
                        member,
                        member.role === 'admin' ? 'member' : 'admin',
                      )
                    }
                  >
                    {memberActionId === member.user.id ? (
                      <LoaderCircle className="animate-spin" size={14} />
                    ) : (
                      <Shield size={14} />
                    )}
                  </button>
                ) : null}

                {canRemoveMember(member) ? (
                  <button
                    type="button"
                    className="inline-flex size-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-red-500/20 hover:text-red-300"
                    title={`Eliminar a ${member.user.username || member.user.name}`}
                    onClick={() =>
                      openDeleteTarget({
                        type: 'member',
                        id: member.user.id,
                        name: member.user.username || member.user.name,
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                ) : null}

                {!isSelf ? (
                  <button
                    type="button"
                    className="inline-flex size-7 items-center justify-center rounded-md text-teal-600 transition hover:bg-teal-500/15 dark:text-teal-400"
                    title={`Enviar mensaje a ${member.user.username || member.user.name}`}
                    onClick={() => onMessageUser?.(member.user)}
                  >
                    <MessageCircle size={15} />
                  </button>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )

  return (
    <>
    <AppShell
      currentUser={currentUser}
      servers={servers}
      selectedServer={server}
      onHome={onBack}
      onLogout={onLogout}
      onProfile={onProfile}
      onServerJoined={onServerJoined}
      onServerSelected={onServerSelected}
      onOpenDirectMessages={onOpenDirectMessages}
      preferSidebarOpen={!selectedChannelId && selectedView !== 'voice'}
      sidebarHeader={sidebarHeader}
      sidebarContent={sidebarContent}
      sidebarFooter={
        selectedView === 'voice' && selectedVoiceChannel && isVoiceJoined ? (
          <VoiceConnectedBar
            channelName={selectedVoiceChannel.name}
            serverName={server.name}
            isMuted={isVoiceMuted}
            isDeafened={isVoiceDeafened}
          />
        ) : null
      }
      mobileTitle={
        selectedView === 'voice'
          ? selectedVoiceChannel?.name ?? 'Canal de voz'
          : selectedChannel
            ? `# ${selectedChannel.name}`
            : server.name
      }
    >
      {selectedView === 'voice' && selectedVoiceChannel ? (
        <>
          <VoiceChannelPanel
            channel={selectedVoiceChannel}
            currentUser={currentUser}
            participants={voiceParticipants}
            audioElementRef={audioElementRef}
            isConnecting={isVoiceConnecting}
            isJoined={isVoiceJoined}
            isMuted={isVoiceMuted}
            isDeafened={isVoiceDeafened}
            isVideoEnabled={isVoiceVideoEnabled}
            isScreenSharing={isVoiceScreenSharing}
            error={voiceSessionError || voiceError}
            onJoin={joinVoiceChannel}
            onToggleMute={toggleVoiceMute}
            onToggleDeafen={toggleVoiceDeafen}
            onToggleVideo={toggleVoiceVideo}
            onToggleScreenShare={toggleVoiceScreenShare}
            onDisconnect={handleLeaveVoiceChannel}
            registerVideoElement={registerVideoElement}
            unregisterVideoElement={unregisterVideoElement}
            registerContentVideoElement={registerContentVideoElement}
            unregisterContentVideoElement={unregisterContentVideoElement}
          />
        </>
      ) : (
        <section className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-slate-50 dark:bg-slate-900">
          <header className="flex min-h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 dark:border-white/10 dark:bg-slate-950 sm:min-h-16 sm:px-5 lg:min-h-20">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase tracking-normal text-teal-600 dark:text-teal-400">Canal</p>
              <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block sm:text-sm">
                {isSocketConnected ? 'Conectado en tiempo real' : 'Sin conexión en tiempo real'}
              </p>
              <h2 className="flex min-w-0 items-center gap-1.5 text-base font-semibold sm:gap-2 sm:text-lg lg:text-xl">
                <Hash className="shrink-0" size={18} />
                <span className="truncate">{selectedChannel?.name ?? 'Selecciona un canal'}</span>
              </h2>
            </div>
          </header>

          {error || voiceError ? (
            <div className="mx-4 mt-4 flex shrink-0 items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 shrink-0" size={18} />
              <span>{error || voiceError}</span>
            </div>
          ) : null}

          {channelNotice ? (
            <div className="pointer-events-none absolute inset-x-3 top-20 z-20 min-w-0 overflow-hidden rounded-lg border border-teal-200 bg-teal-50/95 px-3 py-2.5 text-sm font-semibold text-teal-800 shadow-lg backdrop-blur dark:border-teal-800 dark:bg-teal-950/95 dark:text-teal-200 sm:inset-x-4 sm:top-24 sm:px-4 sm:py-3">
              <p className="truncate">{channelNotice}</p>
            </div>
          ) : null}

          <div
            ref={messagesContainerRef}
            className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 sm:py-4"
          >
            {!selectedChannel ? (
              <div className="grid h-full place-items-center px-4 text-center text-slate-500 dark:text-slate-400">
                <div className="max-w-sm">
                  <Hash className="mx-auto text-teal-500/70" size={28} />
                  <p className="mt-3 text-base font-semibold text-slate-700 dark:text-slate-200">
                    Elige un canal
                  </p>
                  <p className="mt-2 text-sm leading-6">
                    En móvil o tablet, abre el menú ☰ y toca un canal de texto o de voz.
                  </p>
                </div>
              </div>
            ) : messages.length === 0 ? (
              <div className="grid h-full place-items-center text-center text-slate-500 dark:text-slate-400">
                <p>No hay mensajes todavía en #{selectedChannel.name}.</p>
              </div>
            ) : (
              <div className="grid gap-3">
                {messages.map((message) => {
                  const isMine = message.username === currentUser.username
                  const member = membersByUsername.get(message.username?.toLowerCase())
                  const messageUser = isMine
                    ? currentUser
                    : {
                        name: member?.name,
                        username: message.username,
                        avatarUrl: member?.avatarUrl ?? message.avatarUrl,
                      }

                  return (
                    <div
                      key={message._id ?? message.id}
                      className={`flex w-full items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}
                    >
                      <UserAvatar
                        user={messageUser}
                        className="size-8 shrink-0 sm:size-9"
                        textClassName="text-xs"
                      />
                      <article
                        className={`max-w-[85%] rounded-xl px-3 py-2.5 shadow-sm sm:max-w-[min(75%,42rem)] sm:px-4 sm:py-3 ${isMine ? 'bg-teal-700 text-white' : 'bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100'}`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3">
                          <strong className={`text-sm ${isMine ? 'text-teal-50' : 'text-teal-700 dark:text-teal-300'}`}>
                            {message.username}
                          </strong>
                          <time className={`text-xs ${isMine ? 'text-teal-50' : 'text-slate-400'}`}>
                            {formatTime(message.createdAt)}
                          </time>
                        </div>
                        <p className="break-words">{message.content}</p>
                      </article>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="safe-pb shrink-0 border-t border-slate-200 bg-white px-3 pb-3 pt-1.5 dark:border-white/10 dark:bg-slate-950 sm:px-4 sm:pb-4 sm:pt-2">
            <p
              className="h-6 truncate px-1 text-sm font-medium text-slate-500 dark:text-slate-400"
              aria-live="polite"
            >
              {typingMessage}
            </p>
            <form className="flex gap-2 sm:gap-3" onSubmit={handleSendMessage}>
              <input
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-base outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100 dark:border-white/10 dark:bg-slate-800 dark:text-white dark:focus:ring-teal-900 sm:min-h-12 sm:px-4"
                type="text"
                placeholder={selectedChannel ? `Mensaje #${selectedChannel.name}` : 'Selecciona un canal'}
                value={messageText}
                onChange={handleMessageChange}
                disabled={!selectedChannel}
              />
              <button
                type="submit"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700 sm:min-h-12 sm:px-5"
                disabled={!selectedChannel || !messageText.trim()}
              >
                <Send size={18} />
                <span className="max-sm:hidden">Enviar</span>
              </button>
            </form>
          </div>
        </section>
      )}
    </AppShell>

    <CreateChannelModal
      open={isTextChannelModalOpen}
      type="text"
      isSubmitting={isCreatingTextChannel}
      error={channelModalError}
      onClose={() => {
        setIsTextChannelModalOpen(false)
        setChannelModalError('')
      }}
      onSubmit={handleCreateTextChannel}
    />

    <CreateChannelModal
      open={isVoiceChannelModalOpen}
      type="voice"
      isSubmitting={isCreatingVoiceChannel}
      error={channelModalError}
      onClose={() => {
        setIsVoiceChannelModalOpen(false)
        setChannelModalError('')
      }}
      onSubmit={handleCreateVoiceChannel}
    />

    <CreateInvitationModal
      open={isInviteModalOpen}
      serverId={server.id}
      onClose={() => setIsInviteModalOpen(false)}
      onCreated={handleInvitationCreated}
    />

    <ServerSettingsModal
      open={isSettingsModalOpen}
      server={server}
      canDelete={isServerOwner}
      onClose={() => setIsSettingsModalOpen(false)}
      onUpdated={(updatedServer) => onServerUpdated?.(updatedServer)}
      onDeleted={(serverId) => onServerLeft?.(serverId)}
    />

    <ConfirmDeleteModal
      open={Boolean(deleteTarget)}
      title={
        deleteTarget?.type === 'leave-server'
          ? 'Salir de la comunidad'
          : deleteTarget?.type === 'member'
            ? 'Eliminar miembro'
            : deleteTarget?.type === 'voice-channel'
              ? 'Eliminar canal de voz'
              : 'Eliminar canal de texto'
      }
      description={
        deleteTarget?.type === 'leave-server'
          ? `¿Quieres salir de “${deleteTarget?.name}”? Podrás volver a unirte si el servidor es público o con una invitación.`
          : deleteTarget?.type === 'member'
            ? `¿Quieres sacar a ${deleteTarget?.name} de este servidor?`
            : `¿Quieres eliminar “${deleteTarget?.name}”? Esta acción no se puede deshacer.`
      }
      confirmLabel={deleteTarget?.type === 'leave-server' ? 'Salir' : 'Eliminar'}
      isSubmitting={isDeleting}
      error={deleteError}
      onClose={() => {
        if (!isDeleting) {
          setDeleteTarget(null)
          setDeleteError('')
        }
      }}
      onConfirm={handleConfirmDelete}
    />
    </>
  )
}

export default ServerPage
