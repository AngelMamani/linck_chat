import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Compass,
  LoaderCircle,
  Plus,
  Server,
  TicketPlus,
} from 'lucide-react'
import AppShell from '../components/app-shell'
import AppLogo from '../components/app-logo'
import CreateServerModal from '../components/create-server-modal'
import JoinServerModal from '../components/join-server-modal'
import { getMyServersUseCase, joinServerUseCase } from '../composition/container.js'
import { getServersUseCase } from '../composition/container.js'
import ChatHome from './chat-home'

function getInitials(value = '') {
  return value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function LoadingApp() {
  return (
    <main className="app-gamer grid min-h-screen place-items-center bg-[#030712] px-5 text-white">
      <div className="text-center">
        <AppLogo framed={false} imageClassName="header-logo size-14" />
        <LoaderCircle className="mx-auto mt-6 animate-spin text-[#57f287]" size={28} />
        <p className="mt-3 text-sm text-slate-400">Preparando tu sala…</p>
      </div>
    </main>
  )
}

function WelcomeServers({
  currentUser,
  servers,
  error,
  joiningServerId,
  onJoin,
  onLogout,
  onProfile,
  onServerJoined,
  onOpenDirectMessages,
  onServerCreated,
  onClearError,
}) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [openJoinInvite, setOpenJoinInvite] = useState(false)
  const [serverToJoin, setServerToJoin] = useState(null)

  const sidebarHeader = (
    <div className="border-b border-teal-400/15 p-5">
      <p className="gamer-eyebrow text-[10px] text-teal-300">
        Primeros pasos
      </p>
      <h2 className="gamer-display mt-2 text-lg text-white">Explora o crea</h2>
    </div>
  )

  const sidebarContent = (
    <div className="space-y-3 p-4 text-sm leading-6 text-slate-400">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="gamer-btn flex items-center justify-center gap-1.5 rounded-xl border border-[#57f287]/40 bg-[#57f287]/10 px-2 py-3 text-[10px] text-[#57f287] transition hover:bg-[#57f287]/20 sm:text-[11px]"
          onClick={() => setIsCreateOpen(true)}
        >
          <Plus size={16} className="shrink-0" />
          <span className="truncate">Crear</span>
        </button>
        <button
          type="button"
          className="gamer-btn flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2 py-3 text-[10px] text-white transition hover:border-teal-400/40 hover:bg-teal-400/10 sm:text-[11px]"
          onClick={() => setOpenJoinInvite(true)}
        >
          <TicketPlus size={16} className="shrink-0" />
          <span className="truncate">Código</span>
        </button>
      </div>
      <p>
        Únete a una comunidad pública, crea la tuya, o entra a una privada con
        código de invitación.
      </p>
    </div>
  )

  return (
    <>
      <AppShell
        currentUser={currentUser}
        servers={[]}
        selectedServer={null}
        onHome={() => {}}
        onLogout={onLogout}
        onProfile={onProfile}
        onServerJoined={onServerJoined}
        onServerSelected={() => {}}
        onOpenDirectMessages={onOpenDirectMessages}
        openJoinInvite={openJoinInvite}
        onJoinInviteOpened={() => setOpenJoinInvite(false)}
        sidebarHeader={sidebarHeader}
        sidebarContent={sidebarContent}
      >
        <main className="h-full overflow-y-auto overflow-x-hidden bg-[#030712] text-slate-100">
          <section className="relative overflow-hidden bg-[#030712] px-5 py-20 text-white">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(87,242,135,0.14),transparent_40%),radial-gradient(ellipse_at_85%_50%,rgba(45,212,191,0.1),transparent_35%)]" />
            <div className="relative mx-auto max-w-3xl text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#57f287] text-slate-950">
                <Compass size={28} />
              </span>
              <p className="gamer-eyebrow mt-7 text-[11px] text-teal-300">
                Comunidad
              </p>
              <h1 className="gamer-display mt-3 text-4xl text-white sm:text-6xl">
                Encuentra tu gente.
                <span className="mt-2 block text-[#57f287]">
                  O créala tú.
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-300">
                Explora comunidades públicas o lanza tu propio servidor en segundos.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-2 sm:mt-8 sm:flex sm:flex-row sm:items-center sm:justify-center sm:gap-3">
                <button
                  type="button"
                  className="gamer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#57f287] px-3 text-[10px] text-slate-950 transition hover:bg-[#7af5a0] sm:min-h-12 sm:gap-2 sm:px-5 sm:text-xs"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <Plus size={16} className="shrink-0" />
                  <span className="truncate">Crear servidor</span>
                </button>
                <button
                  type="button"
                  className="gamer-btn inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 text-[10px] text-teal-100 transition hover:bg-teal-400/20 sm:min-h-12 sm:gap-2 sm:px-5 sm:text-xs"
                  onClick={() => setOpenJoinInvite(true)}
                >
                  <TicketPlus size={16} className="shrink-0" />
                  <span className="truncate">Unirme</span>
                </button>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-5 py-14">
            <div className="flex flex-col justify-between gap-4 text-center sm:flex-row sm:items-end sm:text-left">
              <div>
                <p className="gamer-eyebrow text-[10px] text-teal-300">
                  Comunidades públicas
                </p>
                <h2 className="gamer-display mt-2 text-2xl text-white sm:text-3xl">
                  Encuentra tu lugar
                </h2>
              </div>
              <p className="text-sm text-slate-400">
                {servers.length} {servers.length === 1 ? 'comunidad' : 'comunidades'} abiertas
              </p>
            </div>

            {error ? (
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                <AlertCircle className="mt-0.5 shrink-0" size={18} />
                {error}
              </div>
            ) : null}

            {servers.length === 0 ? (
              <div className="gamer-panel mt-8 rounded-2xl bg-[#0a1220] p-10 text-center">
                <Server className="mx-auto text-slate-500" size={34} />
                <h3 className="gamer-display mt-4 text-xl text-white">
                  Todavía no hay comunidades públicas
                </h3>
                <p className="mt-2 text-slate-400">Sé el primero en crear un servidor.</p>
              </div>
            ) : (
              <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                {servers.map((server) => (
                  <article
                    key={server.id}
                    className="gamer-panel flex flex-col items-center rounded-2xl bg-[#0a1220] p-4 text-center transition hover:-translate-y-1 hover:border-[#57f287]/40 sm:p-6"
                  >
                    <span className="grid size-11 place-items-center rounded-xl bg-[#57f287] text-xs font-bold text-slate-950 sm:size-12 sm:text-sm">
                      {getInitials(server.name)}
                    </span>
                    <h3
                      className="mt-3 line-clamp-2 w-full text-sm font-bold leading-5 text-white sm:mt-4 sm:text-base"
                      title={server.name}
                    >
                      {server.name}
                    </h3>
                    <button
                      type="button"
                      className="gamer-btn mt-4 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#57f287] px-3 text-[10px] text-slate-950 transition hover:bg-[#7af5a0] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 sm:mt-5 sm:min-h-11 sm:px-4 sm:text-xs"
                      disabled={Boolean(joiningServerId)}
                      onClick={() => {
                        onClearError?.()
                        setServerToJoin(server)
                      }}
                    >
                      Unirme
                      <ArrowRight size={16} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </AppShell>

      <CreateServerModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={onServerCreated}
      />

      <JoinServerModal
        open={Boolean(serverToJoin)}
        server={serverToJoin}
        isSubmitting={Boolean(joiningServerId)}
        error={error}
        onClose={() => {
          if (!joiningServerId) {
            setServerToJoin(null)
            onClearError?.()
          }
        }}
        onConfirm={async (server) => {
          const joined = await onJoin(server)
          if (joined) setServerToJoin(null)
        }}
      />
    </>
  )
}

function AppHome({
  currentUser,
  onLogout,
  onProfile,
  onServerJoined,
  onServerSelected,
  onServersLoaded,
  onOpenDirectMessages,
}) {
  const [memberships, setMemberships] = useState([])
  const [availableServers, setAvailableServers] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [joiningServerId, setJoiningServerId] = useState('')

  useEffect(() => {
    let isActive = true

    async function loadHome() {
      try {
        const [loadedMemberships, publicServers] = await Promise.all([
          getMyServersUseCase.execute(),
          getServersUseCase.execute(),
        ])
        if (!isActive) return

        setMemberships(loadedMemberships)
        onServersLoaded(loadedMemberships.map((membership) => membership.server))
        setAvailableServers(publicServers)
        setError('')
      } catch (currentError) {
        if (isActive) setError(currentError.message)
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    loadHome()
    return () => {
      isActive = false
    }
  }, [onServersLoaded])

  const joinedServerIds = new Set(
    memberships.map((membership) => membership.server?.id).filter(Boolean),
  )
  const discoverableServers = availableServers.filter(
    (server) => !joinedServerIds.has(server.id),
  )

  async function handleJoin(server) {
    try {
      setJoiningServerId(server.id)
      setError('')
      const membership = await joinServerUseCase.execute({ serverId: server.id })
      setMemberships((current) => {
        const exists = current.some((item) => item.server?.id === membership.server?.id)
        return exists ? current : [...current, membership]
      })
      setAvailableServers((current) =>
        current.filter((item) => item.id !== server.id),
      )
      onServerJoined(membership.server)
      return true
    } catch (currentError) {
      setError(currentError.message)
      return false
    } finally {
      setJoiningServerId('')
    }
  }

  function handleServerCreated(server) {
    const membership = {
      id: server.id,
      role: server.role ?? 'owner',
      active: true,
      server: {
        ...server,
        role: server.role ?? 'owner',
      },
    }

    setMemberships((current) => {
      const exists = current.some((item) => item.server.id === server.id)
      return exists ? current : [membership, ...current]
    })
    setAvailableServers((current) =>
      current.filter((item) => item.id !== server.id),
    )
    onServerJoined(server)
    onServerSelected(server)
  }

  if (isLoading) return <LoadingApp />

  if (memberships.length > 0) {
    return (
      <ChatHome
        currentUser={currentUser}
        servers={memberships.map((membership) => membership.server)}
        publicServers={discoverableServers}
        joinError={error}
        joiningServerId={joiningServerId}
        onJoinPublicServer={handleJoin}
        onClearJoinError={() => setError('')}
        onLogout={onLogout}
        onProfile={onProfile}
        onServerJoined={onServerJoined}
        onServerSelected={onServerSelected}
        onOpenDirectMessages={onOpenDirectMessages}
        onServerCreated={handleServerCreated}
      />
    )
  }

  return (
    <WelcomeServers
      currentUser={currentUser}
      servers={discoverableServers}
      error={error}
      joiningServerId={joiningServerId}
      onJoin={handleJoin}
      onLogout={onLogout}
      onProfile={onProfile}
      onServerJoined={onServerJoined}
      onOpenDirectMessages={onOpenDirectMessages}
      onServerCreated={handleServerCreated}
      onClearError={() => setError('')}
    />
  )
}

export default AppHome
