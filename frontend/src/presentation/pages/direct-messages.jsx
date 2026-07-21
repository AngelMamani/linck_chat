import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCheck,
  Info,
  LoaderCircle,
  MessageCircle,
  MoreVertical,
  Pencil,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import AppShell from '../components/app-shell'
import UserAvatar from '../components/user-avatar'
import { useDirectMessages } from '../hooks/use-direct-messages'

function formatTime(date) {
  if (!date) return ''

  return new Intl.DateTimeFormat('es', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

function formatDateTime(date) {
  if (!date) return '—'

  return new Intl.DateTimeFormat('es', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(date))
}

function formatPreviewDate(date) {
  if (!date) return ''

  const value = new Date(date)
  const now = new Date()
  const isToday = value.toDateString() === now.toDateString()

  if (isToday) {
    return formatTime(value)
  }

  return new Intl.DateTimeFormat('es', {
    day: '2-digit',
    month: 'short',
  }).format(value)
}

function formatLastSeen(date) {
  if (!date) return 'Desconectado'

  const value = new Date(date)
  const now = new Date()
  const diffMs = now.getTime() - value.getTime()
  const diffMinutes = Math.floor(diffMs / 60000)

  if (diffMinutes < 1) return 'Últ. vez hace un momento'
  if (diffMinutes < 60) return `Últ. vez hace ${diffMinutes} min`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24 && value.toDateString() === now.toDateString()) {
    return `Últ. vez hoy a las ${formatTime(value)}`
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)

  if (value.toDateString() === yesterday.toDateString()) {
    return `Últ. vez ayer a las ${formatTime(value)}`
  }

  return `Últ. vez ${new Intl.DateTimeFormat('es', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(value)}`
}

function isSameCalendarDay(left, right) {
  const a = new Date(left)
  const b = new Date(right)
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  )
}

function formatDayLabel(date) {
  const value = new Date(date)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  if (isSameCalendarDay(value, today)) return 'Hoy'
  if (isSameCalendarDay(value, yesterday)) return 'Ayer'

  return new Intl.DateTimeFormat('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(value)
}

function mergeUserProfiles(...users) {
  return users
    .filter(Boolean)
    .reduce((merged, user) => ({
      ...merged,
      ...user,
      id: user.id ?? merged.id,
      username: user.username ?? merged.username,
      name: user.name ?? merged.name,
      avatarUrl: user.avatarUrl ?? merged.avatarUrl ?? null,
      status: user.status ?? merged.status,
      lastSeen: user.lastSeen ?? merged.lastSeen,
    }), {})
}

function getDisplayName(user, fallbackLabel = '') {
  if (user?.username) return user.username
  if (user?.name) return user.name
  if (user?.senderUsername) return user.senderUsername
  if (user?.senderName) return user.senderName
  return fallbackLabel
}

function resolveMessageSenderLabel(message, currentUser, activePeer) {
  const isMine = String(message.senderId) === String(currentUser.id)

  if (isMine) {
    return getDisplayName(currentUser, 'Tú')
  }

  const senderFromMessage = getDisplayName({
    username: message.senderUsername,
    name: message.senderName,
  })

  if (senderFromMessage) {
    return senderFromMessage
  }

  if (activePeer && String(activePeer.id) === String(message.senderId)) {
    return getDisplayName(activePeer)
  }

  return getDisplayName(message, `ID ${String(message.senderId).slice(-4)}`)
}

function resolveActivePeer(activeConversation, selectedTargetUser) {
  const conversationPeer = activeConversation?.peer
  const targetUser = selectedTargetUser

  if (!conversationPeer && !targetUser) {
    return null
  }

  if (
    conversationPeer &&
    targetUser &&
    String(conversationPeer.id) === String(targetUser.id)
  ) {
    return mergeUserProfiles(targetUser, conversationPeer)
  }

  if (conversationPeer?.username || conversationPeer?.name) {
    return conversationPeer
  }

  if (targetUser) {
    return targetUser
  }

  return conversationPeer
}

function resolveConversationPeer(conversation, selectedTargetUser) {
  const peer = conversation?.peer

  if (
    peer &&
    selectedTargetUser &&
    String(peer.id) === String(selectedTargetUser.id)
  ) {
    return mergeUserProfiles(selectedTargetUser, peer)
  }

  if (peer?.username || peer?.name) {
    return peer
  }

  return peer ?? selectedTargetUser ?? null
}

function getPeerPresence(peer, peerTyping) {
  if (peerTyping) {
    return {
      text: 'escribiendo…',
      className: 'font-medium text-[#57f287]',
      dotClassName: 'bg-[#57f287] shadow-[0_0_8px_#57f287]',
    }
  }

  if (peer?.status === 'online') {
    return {
      text: 'en línea',
      className: 'text-[#57f287]',
      dotClassName: 'bg-[#57f287]',
    }
  }

  return {
    text: formatLastSeen(peer?.lastSeen),
    className: 'text-slate-500',
    dotClassName: 'bg-slate-500',
  }
}

function MessageStatusTicks({ status, isMine, tone = 'bubble' }) {
  if (!isMine) return null

  const muted = tone === 'sidebar' ? 'text-slate-500' : 'text-white/55'
  const delivered = tone === 'sidebar' ? 'text-slate-400' : 'text-white/80'

  if (status === 'seen') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
        title="Visto"
        aria-label="Visto"
      >
        <CheckCheck size={14} className="text-[#57f287]" strokeWidth={2.6} />
      </span>
    )
  }

  if (status === 'delivered') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
        title="Recibido"
        aria-label="Recibido"
      >
        <CheckCheck size={14} className={delivered} strokeWidth={2.4} />
      </span>
    )
  }

  return (
    <span
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
      title="Enviado"
      aria-label="Enviado"
    >
      <Check size={14} className={muted} strokeWidth={2.4} />
    </span>
  )
}

function UnreadBadge({ count, isActive = false }) {
  if (!count || count <= 0) return null

  const label = count > 99 ? '99+' : String(count)

  return (
    <span
      className={`inline-flex min-h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none ${
        isActive
          ? 'bg-[#57f287] text-slate-950'
          : 'bg-[#57f287]/20 text-[#57f287] ring-1 ring-[#57f287]/40'
      }`}
      aria-label={`${label} mensajes sin leer`}
    >
      {label}
    </span>
  )
}

function TypingDots({ name }) {
  return (
    <div className="mt-1 flex w-full min-w-0 items-end gap-2">
      <div className="size-8 shrink-0 sm:size-9" aria-hidden />
      <div
        className="rounded-2xl rounded-bl-md border border-white/10 bg-[#111827] px-3.5 py-2.5"
        aria-label={`${name} está escribiendo`}
      >
        <div className="flex items-center gap-1.5">
          <span className="size-1.5 animate-bounce rounded-full bg-[#57f287] [animation-delay:-0.2s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-[#57f287] [animation-delay:-0.1s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-[#57f287]" />
        </div>
      </div>
    </div>
  )
}

function DirectMessagesPage({
  currentUser,
  servers,
  initialTargetUser = null,
  initialConversationId = null,
  onBack,
  onLogout,
  onProfile,
  onServerJoined,
  onServerSelected,
}) {
  const [selectedConversationId, setSelectedConversationId] = useState(initialConversationId)
  const [selectedTargetUser, setSelectedTargetUser] = useState(initialTargetUser)
  const [messageText, setMessageText] = useState('')
  const [menuMessage, setMenuMessage] = useState(null)
  const [infoMessage, setInfoMessage] = useState(null)
  const [editingMessage, setEditingMessage] = useState(null)
  const messagesContainerRef = useRef(null)

  const {
    conversations,
    messages,
    activeConversation,
    error,
    isLoadingConversations,
    isLoadingMessages,
    peerTyping,
    totalUnreadCount,
    sendMessage,
    editMessage,
    deleteMessage,
    notifyTyping,
  } = useDirectMessages({
    currentUser,
    activeConversationId: selectedConversationId,
    activeTargetUser: selectedTargetUser,
  })

  const activePeer = useMemo(
    () => resolveActivePeer(activeConversation, selectedTargetUser),
    [activeConversation, selectedTargetUser],
  )

  const peerName = getDisplayName(activePeer)
  const peerPresence = getPeerPresence(activePeer, peerTyping)

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConversationId(initialConversationId)
      setSelectedTargetUser(null)
    }
  }, [initialConversationId])

  useEffect(() => {
    if (initialTargetUser) {
      setSelectedTargetUser(initialTargetUser)
      setSelectedConversationId(null)
    }
  }, [initialTargetUser])

  useEffect(() => {
    if (activeConversation?.id) {
      setSelectedConversationId(activeConversation.id)

      if (activeConversation.peer?.username || activeConversation.peer?.name) {
        setSelectedTargetUser(null)
      }
    }
  }, [
    activeConversation?.id,
    activeConversation?.peer?.name,
    activeConversation?.peer?.username,
  ])

  useLayoutEffect(() => {
    const container = messagesContainerRef.current
    if (!container) return
    container.scrollTop = container.scrollHeight
  }, [messages, peerTyping, selectedConversationId, selectedTargetUser?.id])

  function handleSelectConversation(conversation) {
    setSelectedConversationId(conversation.id)
    setSelectedTargetUser(null)
    setMessageText('')
    notifyTyping(false)
  }

  async function handleSendMessage(event) {
    event.preventDefault()

    if (!messageText.trim() || !activeConversation?.id) return

    if (editingMessage) {
      editMessage(editingMessage.id, messageText)
      setEditingMessage(null)
      setMessageText('')
      notifyTyping(false)
      return
    }

    const content = messageText
    setMessageText('')
    notifyTyping(false)
    await sendMessage(content)
  }

  function handleMessageChange(event) {
    const value = event.target.value
    setMessageText(value)

    if (!activeConversation?.id || editingMessage) return
    notifyTyping(value.trim().length > 0)
  }

  function openMessageMenu(message) {
    setMenuMessage(message)
  }

  function closeMessageMenu() {
    setMenuMessage(null)
  }

  function handleStartEdit(message) {
    setEditingMessage(message)
    setMessageText(message.content)
    setMenuMessage(null)
  }

  function handleCancelEdit() {
    setEditingMessage(null)
    setMessageText('')
  }

  function handleShowInfo(message) {
    setInfoMessage(message)
    setMenuMessage(null)
  }

  function handleDelete(mode) {
    if (!menuMessage) return
    deleteMessage(menuMessage.id, mode)
    setMenuMessage(null)
  }

  const sidebarHeader = (
    <div className="border-b border-teal-400/15 p-5">
      <button
        type="button"
        className="mb-3 text-sm font-semibold text-slate-400 transition hover:text-[#57f287]"
        onClick={onBack}
      >
        ← Volver al inicio
      </button>
      <p className="gamer-eyebrow text-[10px] text-teal-300">LinkChat · MD</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <h1 className="gamer-display text-lg text-white">Mensajes directos</h1>
        <UnreadBadge count={totalUnreadCount} />
      </div>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        Chats 1 a 1 con tu gente.
      </p>
    </div>
  )

  const sidebarContent = (
    <section className="p-3">
      {isLoadingConversations ? (
        <p className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111827] p-3 text-sm text-slate-400">
          <LoaderCircle className="animate-spin text-[#57f287]" size={16} />
          Cargando conversaciones…
        </p>
      ) : null}

      {!isLoadingConversations && conversations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-teal-400/20 bg-[#0a1220]/60 p-4 text-sm text-slate-400">
          Aún no tienes mensajes directos. Abre un chat desde los miembros de un servidor.
        </div>
      ) : null}

      <div className="grid gap-2">
        {conversations.map((conversation) => {
          const isActive = String(conversation.id) === String(selectedConversationId)
          const peer = resolveConversationPeer(conversation, selectedTargetUser)
          const peerLabel = getDisplayName(peer)
          const hasUnread = (conversation.unreadCount ?? 0) > 0
          const lastIsMine =
            conversation.lastSenderId &&
            String(conversation.lastSenderId) === String(currentUser.id)
          const lastStatus =
            lastIsMine && isActive && messages.length > 0
              ? messages[messages.length - 1]?.status
              : conversation.lastMessageStatus

          return (
            <button
              key={conversation.id}
              type="button"
              className={`flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                isActive
                  ? 'app-channel-active'
                  : hasUnread
                    ? 'border border-[#57f287]/25 bg-[#57f287]/10 text-white hover:bg-[#57f287]/15'
                    : 'border border-white/10 bg-[#111827] text-slate-200 hover:border-[#57f287]/30 hover:bg-[#57f287]/5'
              }`}
              onClick={() => handleSelectConversation(conversation)}
            >
              <div className="relative shrink-0">
                <UserAvatar
                  user={peer}
                  name={peerLabel}
                  className="size-10"
                  textClassName="text-xs"
                />
                <span
                  className={`absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-[#0a1220] ${
                    peer?.status === 'online' ? 'bg-[#57f287]' : 'bg-slate-500'
                  }`}
                />
              </div>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <strong className={`truncate text-sm ${hasUnread && !isActive ? 'font-black text-white' : 'text-white'}`}>
                    {peerLabel || 'Cargando…'}
                  </strong>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <time className="text-[11px] text-slate-500">
                      {formatPreviewDate(conversation.lastMessageAt ?? conversation.updatedAt)}
                    </time>
                    <UnreadBadge count={conversation.unreadCount} isActive={isActive} />
                  </span>
                </span>
                <span
                  className={`mt-0.5 flex min-w-0 items-center gap-1.5 text-xs ${
                    hasUnread ? 'font-semibold text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {lastIsMine ? (
                    <MessageStatusTicks
                      status={lastStatus || 'sent'}
                      isMine
                      tone="sidebar"
                    />
                  ) : null}
                  <span className="truncate">
                    {conversation.lastMessagePreview || 'Sin mensajes todavía'}
                  </span>
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )

  return (
    <AppShell
      currentUser={currentUser}
      servers={servers}
      selectedServer={null}
      onHome={onBack}
      onLogout={onLogout}
      onProfile={onProfile}
      onServerJoined={onServerJoined}
      onServerSelected={onServerSelected}
      onOpenDirectMessages={onBack}
      isDirectMessagesActive
      enableUnreadSocket={false}
      preferSidebarOpen={!activePeer}
      directMessagesUnreadCount={totalUnreadCount}
      sidebarHeader={sidebarHeader}
      sidebarContent={sidebarContent}
      mobileTitle={peerName || 'Mensajes directos'}
    >
      <section className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-[#030712]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_0%,rgba(87,242,135,0.08),transparent_42%),radial-gradient(ellipse_at_90%_100%,rgba(45,212,191,0.06),transparent_40%)]" />

        <header className="relative z-10 flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-teal-400/15 bg-[#0a1220]/90 px-3 backdrop-blur-sm sm:min-h-16 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            {activePeer ? (
              <>
                <div className="relative shrink-0">
                  <UserAvatar
                    user={activePeer}
                    name={peerName}
                    className="size-10 sm:size-11"
                    textClassName="text-xs"
                  />
                  <span
                    className={`absolute bottom-0 right-0 size-3 rounded-full border-2 border-[#0a1220] ${peerPresence.dotClassName}`}
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="gamer-display truncate text-sm text-white sm:text-base">
                    {peerName || 'Contacto'}
                  </h2>
                  <p className={`truncate text-[11px] sm:text-xs ${peerPresence.className}`}>
                    {peerPresence.text}
                  </p>
                </div>
              </>
            ) : (
              <div className="min-w-0">
                <p className="gamer-eyebrow text-[10px] text-teal-300">Mensajes directos</p>
                <h2 className="gamer-display mt-1 text-sm text-white sm:text-base">
                  Selecciona una conversación
                </h2>
              </div>
            )}
          </div>
        </header>

        {error ? (
          <div className="relative z-10 mx-3 mt-3 flex shrink-0 items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200 sm:mx-4">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <div
          ref={messagesContainerRef}
          className="relative z-10 min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-2 py-3 sm:px-3 sm:py-4"
        >
          {!activePeer ? (
            <div className="grid h-full place-items-center px-4 text-center">
              <div className="gamer-panel max-w-sm rounded-2xl bg-[#0a1220]/80 p-8">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#57f287]/15 text-[#57f287]">
                  <MessageCircle size={28} />
                </span>
                <p className="gamer-display mt-4 text-lg text-white">
                  Tus mensajes viven aquí
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  En móvil abre el menú y elige una conversación, o inicia un chat desde los miembros de un servidor.
                </p>
              </div>
            </div>
          ) : isLoadingMessages && messages.length === 0 ? (
            <div className="grid h-full place-items-center text-slate-400">
              <LoaderCircle className="animate-spin text-[#57f287]" size={28} />
            </div>
          ) : messages.length === 0 && !peerTyping ? (
            <div className="grid h-full place-items-center px-4 text-center">
              <div className="max-w-md">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#57f287] text-slate-950">
                  <MessageCircle size={28} />
                </span>
                <h3 className="gamer-display mt-5 text-xl text-white">
                  @{peerName || 'contacto'}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-400">
                  Este es el comienzo de tu conversación. Envía el primer mensaje.
                </p>
              </div>
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 pb-2 sm:gap-2.5">
              {messages.map((message, index) => {
                const previous = messages[index - 1]
                const showDayDivider =
                  !previous || !isSameCalendarDay(previous.createdAt, message.createdAt)
                const isMine = String(message.senderId) === String(currentUser.id)
                const senderLabel = resolveMessageSenderLabel(message, currentUser, activePeer)
                const messageUser = isMine
                  ? currentUser
                  : mergeUserProfiles(activePeer, {
                      id: message.senderId,
                      name: message.senderName,
                      username: message.senderUsername,
                      avatarUrl: message.senderAvatarUrl,
                    })
                const isDeleted = Boolean(message.deletedForEveryone)

                return (
                  <div key={message.id}>
                    {showDayDivider ? (
                      <div className="my-3 flex items-center gap-3 px-1 sm:my-4">
                        <div className="h-px flex-1 bg-teal-400/15" />
                        <span className="gamer-chip shrink-0 text-[9px] text-slate-500">
                          {formatDayLabel(message.createdAt)}
                        </span>
                        <div className="h-px flex-1 bg-teal-400/15" />
                      </div>
                    ) : null}

                    <div
                      className={`group flex w-full min-w-0 items-end gap-2 ${
                        isMine ? 'flex-row-reverse' : ''
                      }`}
                    >
                      <UserAvatar
                        user={messageUser}
                        className="size-8 shrink-0 sm:size-9"
                        textClassName="text-xs"
                      />
                      <div
                        className={`relative min-w-0 max-w-[min(85%,28rem)] sm:max-w-[min(75%,42rem)] ${
                          isMine ? 'ml-auto' : 'mr-auto'
                        }`}
                      >
                        <button
                          type="button"
                          className={`absolute top-1 z-10 grid size-7 place-items-center rounded-full bg-[#030712]/85 text-slate-200 opacity-100 ring-1 ring-white/10 transition hover:text-[#57f287] sm:opacity-0 sm:group-hover:opacity-100 ${
                            isMine ? '-left-9' : '-right-9'
                          }`}
                          onClick={() => openMessageMenu(message)}
                          aria-label="Opciones del mensaje"
                        >
                          <MoreVertical size={14} />
                        </button>
                        <article
                          className={`max-w-full overflow-hidden rounded-2xl px-3 py-2.5 shadow-sm sm:px-3.5 ${
                            isMine
                              ? 'rounded-br-md bg-[#0f3d2e] text-white ring-1 ring-[#57f287]/25'
                              : 'rounded-bl-md bg-[#111827] text-slate-100 ring-1 ring-white/10'
                          }`}
                        >
                          <p
                            className={`mb-1 text-xs font-bold ${
                              isMine ? 'text-[#57f287]' : 'text-teal-300'
                            }`}
                          >
                            {isMine ? 'Tú' : senderLabel}
                          </p>
                          {isDeleted ? (
                            <p
                              className={`text-[15px] italic leading-6 ${
                                isMine ? 'text-white/70' : 'text-slate-500'
                              }`}
                            >
                              Este mensaje fue eliminado
                            </p>
                          ) : (
                            <p className="max-w-full whitespace-pre-wrap break-words text-[15px] leading-6 text-white [overflow-wrap:anywhere]">
                              {message.content}
                            </p>
                          )}
                          <div
                            className={`mt-1.5 flex items-center justify-end gap-1.5 ${
                              isMine ? 'text-white/70' : 'text-slate-500'
                            }`}
                          >
                            {message.editedAt && !isDeleted ? (
                              <span className="text-[10px] italic">editado</span>
                            ) : null}
                            <time className="shrink-0 text-[11px] tabular-nums leading-none">
                              {formatTime(message.createdAt)}
                            </time>
                            <MessageStatusTicks status={message.status} isMine={isMine} />
                          </div>
                        </article>
                      </div>
                    </div>
                  </div>
                )
              })}

              {peerTyping ? <TypingDots name={peerName} /> : null}
            </div>
          )}
        </div>

        <div className="safe-pb relative z-10 shrink-0 border-t border-teal-400/15 bg-[#0a1220]/95 px-3 pb-3 pt-2 backdrop-blur-sm sm:px-4 sm:pb-4">
          {editingMessage ? (
            <div className="mb-2 flex items-center justify-between rounded-xl border border-[#57f287]/25 bg-[#57f287]/10 px-3 py-2 text-sm text-[#57f287]">
              <span className="inline-flex items-center gap-2 font-semibold">
                <Pencil size={14} /> Editando mensaje
              </span>
              <button
                type="button"
                className="font-semibold text-slate-300 transition hover:text-white"
                onClick={handleCancelEdit}
              >
                Cancelar
              </button>
            </div>
          ) : null}

          <form
            className="flex items-end gap-2 rounded-2xl border border-white/10 bg-[#111827] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition focus-within:border-[#57f287]/40 focus-within:ring-4 focus-within:ring-[#57f287]/10 sm:gap-3 sm:p-2.5"
            onSubmit={handleSendMessage}
          >
            <span className="mb-2.5 hidden size-8 shrink-0 place-items-center rounded-lg bg-white/5 text-slate-500 sm:grid">
              <MessageCircle size={16} />
            </span>
            <input
              className="min-h-10 min-w-0 flex-1 bg-transparent px-1 text-base text-white outline-none placeholder:text-slate-500 sm:min-h-11 sm:px-2"
              type="text"
              placeholder={
                editingMessage
                  ? 'Edita tu mensaje…'
                  : activePeer
                    ? `Mensaje para ${peerName}`
                    : 'Selecciona una conversación'
              }
              value={messageText}
              onChange={handleMessageChange}
              disabled={!activePeer || !activeConversation?.id}
            />
            <button
              type="submit"
              className="gamer-btn inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#57f287] text-slate-950 transition hover:bg-[#7af5a0] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 sm:size-11"
              disabled={!activePeer || !activeConversation?.id || !messageText.trim()}
              aria-label={editingMessage ? 'Guardar mensaje' : 'Enviar mensaje'}
              title={editingMessage ? 'Guardar' : 'Enviar'}
            >
              {editingMessage ? <Pencil size={18} /> : <Send size={18} />}
            </button>
          </form>
        </div>
      </section>

      {menuMessage ? (
        <div
          className="safe-px fixed inset-0 z-50 grid place-items-end bg-slate-950/80 py-0 backdrop-blur-sm sm:place-items-center sm:py-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeMessageMenu()
          }}
        >
          <div className="modal-sheet safe-pb w-full max-w-sm rounded-t-3xl border border-[#57f287]/20 bg-[#0a1220] p-2 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between px-3 py-3">
              <p className="gamer-eyebrow text-[10px] text-teal-300">Mensaje</p>
              <button
                type="button"
                className="grid size-8 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
                onClick={closeMessageMenu}
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-white transition hover:bg-white/10"
              onClick={() => handleShowInfo(menuMessage)}
            >
              <Info size={16} className="text-[#57f287]" /> Información
            </button>
            {String(menuMessage.senderId) === String(currentUser.id) && !menuMessage.deletedForEveryone ? (
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-white transition hover:bg-white/10"
                onClick={() => handleStartEdit(menuMessage)}
              >
                <Pencil size={16} className="text-[#57f287]" /> Editar
              </button>
            ) : null}
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-rose-300 transition hover:bg-rose-500/10"
              onClick={() => handleDelete('me')}
            >
              <Trash2 size={16} /> Eliminar para mí
            </button>
            {String(menuMessage.senderId) === String(currentUser.id) && !menuMessage.deletedForEveryone ? (
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-rose-300 transition hover:bg-rose-500/10"
                onClick={() => handleDelete('everyone')}
              >
                <Trash2 size={16} /> Eliminar para todos
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {infoMessage ? (
        <div
          className="safe-px fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setInfoMessage(null)
          }}
        >
          <div className="w-full max-w-md rounded-3xl border border-[#57f287]/20 bg-[#0a1220] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="gamer-eyebrow text-[10px] text-teal-300">Detalle</p>
                <h3 className="gamer-display mt-1 text-xl text-white">Información</h3>
              </div>
              <button
                type="button"
                className="grid size-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
                onClick={() => setInfoMessage(null)}
                aria-label="Cerrar"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-5 space-y-3 text-sm text-slate-300">
              <p>
                <span className="font-semibold text-slate-500">Enviado:</span>{' '}
                {formatDateTime(infoMessage.createdAt)}
              </p>
              <p>
                <span className="font-semibold text-slate-500">Entregado:</span>{' '}
                {formatDateTime(infoMessage.deliveredAt)}
              </p>
              <p>
                <span className="font-semibold text-slate-500">Visto:</span>{' '}
                {formatDateTime(infoMessage.seenAt)}
              </p>
              <p>
                <span className="font-semibold text-slate-500">Editado:</span>{' '}
                {formatDateTime(infoMessage.editedAt)}
              </p>
              <p>
                <span className="font-semibold text-slate-500">Estado:</span>{' '}
                <span className="text-[#57f287]">
                  {infoMessage.deletedForEveryone
                    ? 'Eliminado'
                    : infoMessage.status === 'seen'
                      ? 'Visto'
                      : infoMessage.status === 'delivered'
                        ? 'Recibido'
                        : 'Enviado'}
                </span>
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  )
}

export default DirectMessagesPage
