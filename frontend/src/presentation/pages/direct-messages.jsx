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
    }), {});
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
      className: 'font-medium text-teal-600 dark:text-teal-400',
      dotClassName: 'bg-teal-500',
    }
  }

  if (peer?.status === 'online') {
    return {
      text: 'en línea',
      className: 'text-emerald-600 dark:text-emerald-400',
      dotClassName: 'bg-emerald-500',
    }
  }

  return {
    text: formatLastSeen(peer?.lastSeen),
    className: 'text-slate-500 dark:text-slate-400',
    dotClassName: 'bg-slate-400',
  }
}

function MessageStatusTicks({ status, isMine }) {
  if (!isMine) return null

  if (status === 'seen') {
    return (
      <span
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
        title="Visto"
        aria-label="Visto"
      >
        <CheckCheck size={14} className="text-sky-300" strokeWidth={2.6} />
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
        <CheckCheck size={14} className="text-teal-100/90" strokeWidth={2.4} />
      </span>
    )
  }

  return (
    <span
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
      title="Enviado"
      aria-label="Enviado"
    >
      <Check size={14} className="text-teal-100/80" strokeWidth={2.4} />
    </span>
  )
}

function UnreadBadge({ count, isActive = false }) {
  if (!count || count <= 0) return null

  const label = count > 99 ? '99+' : String(count)

  return (
    <span
      className={`inline-flex min-h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-[11px] font-bold leading-none ${
        isActive ? 'bg-white text-teal-700' : 'bg-teal-600 text-white'
      }`}
      aria-label={`${label} mensajes sin leer`}
    >
      {label}
    </span>
  )
}

function TypingDots({ name }) {
  return (
    <div className="flex items-end gap-2">
      <div className="rounded-2xl rounded-bl-md bg-white px-3.5 py-2.5 shadow-sm dark:bg-slate-800">
        <div className="flex items-center gap-1.5" aria-label={`${name} está escribiendo`}>
          <span className="size-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-slate-400" />
        </div>
      </div>
      <p className="pb-1 text-xs text-slate-500 dark:text-slate-400">
        escribiendo…
      </p>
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
    <div className="border-b border-slate-200 p-4 dark:border-white/10">
      <button
        type="button"
        className="mb-3 text-sm font-semibold text-slate-500 transition hover:text-teal-700 dark:text-slate-400 dark:hover:text-teal-300"
        onClick={onBack}
      >
        ← Volver al inicio
      </button>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <MessageCircle size={18} className="text-teal-600 dark:text-teal-400" />
          <h1 className="text-lg font-black">Mensajes directos</h1>
        </div>
        <UnreadBadge count={totalUnreadCount} />
      </div>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        Chats internos 1 a 1 entre usuarios.
      </p>
    </div>
  )

  const sidebarContent = (
    <section className="p-3">
      {isLoadingConversations ? (
        <p className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-sm text-slate-500 dark:bg-white/10 dark:text-slate-300">
          <LoaderCircle className="animate-spin" size={16} />
          Cargando conversaciones…
        </p>
      ) : null}

      {!isLoadingConversations && conversations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-500 dark:border-white/10 dark:bg-slate-900 dark:text-slate-400">
          Aún no tienes mensajes directos. Abre un chat desde los miembros de un servidor.
        </div>
      ) : null}

      <div className="grid gap-2">
        {conversations.map((conversation) => {
          const isActive = String(conversation.id) === String(selectedConversationId)
          const peer = resolveConversationPeer(conversation, selectedTargetUser)
          const peerLabel = getDisplayName(peer)
          const hasUnread = (conversation.unreadCount ?? 0) > 0

          return (
            <button
              key={conversation.id}
              type="button"
              className={`flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                isActive
                  ? 'bg-teal-600 text-white'
                  : hasUnread
                    ? 'bg-teal-50 text-slate-800 hover:bg-teal-100 dark:bg-teal-950/30 dark:text-slate-100 dark:hover:bg-teal-950/50'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-white/10'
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
                  className={`absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-white dark:border-slate-900 ${
                    peer?.status === 'online' ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
              </div>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <strong className={`truncate text-sm ${hasUnread && !isActive ? 'font-black' : ''}`}>
                    {peerLabel || 'Cargando…'}
                  </strong>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <time className={`text-[11px] ${isActive ? 'text-teal-100' : 'text-slate-400'}`}>
                      {formatPreviewDate(conversation.lastMessageAt ?? conversation.updatedAt)}
                    </time>
                    <UnreadBadge count={conversation.unreadCount} isActive={isActive} />
                  </span>
                </span>
                <span
                  className={`mt-0.5 block truncate text-xs ${
                    isActive
                      ? 'text-teal-100'
                      : hasUnread
                        ? 'font-semibold text-slate-700 dark:text-slate-200'
                        : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {conversation.lastMessagePreview || 'Sin mensajes todavía'}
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
      <section className="relative flex h-full min-h-0 min-w-0 flex-col overflow-hidden bg-slate-50 dark:bg-slate-900">
        <header className="flex min-h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 dark:border-white/10 dark:bg-slate-950 sm:min-h-16 sm:px-5 lg:min-h-20">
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
                    className={`absolute bottom-0 right-0 size-3 rounded-full border-2 border-white dark:border-slate-950 ${peerPresence.dotClassName}`}
                  />
                </div>
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold sm:text-xl">
                    {peerName || 'Contacto'}
                  </h2>
                  <p className={`truncate text-xs sm:text-sm ${peerPresence.className}`}>
                    {peerPresence.text}
                  </p>
                </div>
              </>
            ) : (
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-normal text-teal-600 dark:text-teal-400">
                  Mensajes directos
                </p>
                <h2 className="text-lg font-semibold sm:text-xl">Selecciona una conversación</h2>
              </div>
            )}
          </div>
        </header>

        {error ? (
          <div className="mx-4 mt-4 flex shrink-0 items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <div
          ref={messagesContainerRef}
          className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-3 py-3 sm:px-5 sm:py-4"
        >
          {!activePeer ? (
            <div className="grid h-full place-items-center text-center text-slate-500 dark:text-slate-400">
              <div className="max-w-md space-y-3 px-4">
                <MessageCircle className="mx-auto text-teal-500" size={42} />
                <p className="text-lg font-semibold text-slate-700 dark:text-slate-200">
                  Tus mensajes directos viven aquí
                </p>
                <p className="text-sm leading-6">
                  En móvil o tablet, abre el menú ☰ y elige una conversación.
                </p>
                <p className="text-sm leading-6">
                  Elige una conversación en la barra lateral o abre un chat desde los miembros de un servidor.
                </p>
              </div>
            </div>
          ) : isLoadingMessages && messages.length === 0 ? (
            <div className="grid h-full place-items-center text-slate-500 dark:text-slate-400">
              <LoaderCircle className="animate-spin" size={24} />
            </div>
          ) : messages.length === 0 && !peerTyping ? (
            <div className="grid h-full place-items-center text-center text-slate-500 dark:text-slate-400">
              <p>
                Este es el comienzo de tu conversación con{' '}
                <strong>{peerName}</strong>.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {messages.map((message) => {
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
                  <div
                    key={message.id}
                    className={`group flex w-full min-w-0 items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}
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
                        className={`absolute top-1 z-10 grid size-7 place-items-center rounded-full bg-slate-900/70 text-white opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100 ${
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
                            ? 'rounded-br-md bg-teal-700 text-white'
                            : 'rounded-bl-md bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <p
                          className={`mb-1 text-xs font-bold ${
                            isMine ? 'text-teal-100' : 'text-teal-700 dark:text-teal-300'
                          }`}
                        >
                          {isMine ? 'Tú' : senderLabel}
                        </p>
                        {isDeleted ? (
                          <p className={`italic text-[15px] leading-6 ${isMine ? 'text-teal-100' : 'text-slate-500'}`}>
                            Este mensaje fue eliminado
                          </p>
                        ) : (
                          <p
                            className={`max-w-full whitespace-pre-wrap break-all text-[15px] leading-6 [overflow-wrap:anywhere] ${
                              isMine ? 'text-white' : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {message.content}
                          </p>
                        )}
                        <div
                          className={`mt-2 flex items-center justify-end gap-2 ${
                            isMine ? 'text-teal-50/90' : 'text-slate-400'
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
                )
              })}

              {peerTyping ? <TypingDots name={peerName} /> : null}
            </div>
          )}
        </div>

        <div className="safe-pb shrink-0 border-t border-slate-200 bg-white px-3 pb-3 pt-2 dark:border-white/10 dark:bg-slate-950 sm:px-4 sm:pb-4">
          {editingMessage ? (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800 dark:bg-teal-950/40 dark:text-teal-200">
              <span className="inline-flex items-center gap-2 font-semibold">
                <Pencil size={14} /> Editando mensaje
              </span>
              <button type="button" className="font-semibold" onClick={handleCancelEdit}>
                Cancelar
              </button>
            </div>
          ) : null}
          <form className="flex gap-2 sm:gap-3" onSubmit={handleSendMessage}>
            <input
              className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-base outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-100 dark:border-white/10 dark:bg-slate-800 dark:text-white dark:focus:ring-teal-900 sm:min-h-12 sm:px-4"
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
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 font-bold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700 sm:min-h-12 sm:px-5"
              disabled={!activePeer || !activeConversation?.id || !messageText.trim()}
            >
              {editingMessage ? <Pencil size={18} /> : <Send size={18} />}
              <span className="max-sm:hidden">{editingMessage ? 'Guardar' : 'Enviar'}</span>
            </button>
          </form>
        </div>
      </section>

      {menuMessage ? (
        <div
          className="fixed inset-0 z-50 grid place-items-end bg-slate-950/50 p-4 sm:place-items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeMessageMenu()
          }}
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl dark:border-white/10 dark:bg-slate-900">
            <div className="flex items-center justify-between px-3 py-2">
              <p className="text-sm font-bold">Mensaje</p>
              <button type="button" onClick={closeMessageMenu} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
              onClick={() => handleShowInfo(menuMessage)}
            >
              <Info size={16} /> Información
            </button>
            {String(menuMessage.senderId) === String(currentUser.id) && !menuMessage.deletedForEveryone ? (
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/10"
                onClick={() => handleStartEdit(menuMessage)}
              >
                <Pencil size={16} /> Editar
              </button>
            ) : null}
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
              onClick={() => handleDelete('me')}
            >
              <Trash2 size={16} /> Eliminar para mí
            </button>
            {String(menuMessage.senderId) === String(currentUser.id) && !menuMessage.deletedForEveryone ? (
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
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
          className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setInfoMessage(null)
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-white/10 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">Información del mensaje</h3>
              <button type="button" onClick={() => setInfoMessage(null)} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm">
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
                {infoMessage.deletedForEveryone
                  ? 'Eliminado'
                  : infoMessage.status === 'seen'
                    ? 'Visto'
                    : infoMessage.status === 'delivered'
                      ? 'Recibido'
                      : 'Enviado'}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  )
}

export default DirectMessagesPage
