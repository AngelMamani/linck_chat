import { useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Compass,
  LoaderCircle,
  Plus,
  Server,
  TicketPlus,
  UsersRound,
} from 'lucide-react'
import AppShell from '../components/app-shell'
import AppLogo from '../components/app-logo'
import CreateServerModal from '../components/create-server-modal'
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
    <main className="grid min-h-screen place-items-center bg-slate-950 px-5 text-white">
      <div className="text-center">
        <AppLogo imageClassName="size-14" />
        <LoaderCircle className="mx-auto mt-6 animate-spin text-teal-300" size={28} />
        <p className="mt-3 text-sm text-slate-400">Preparando tu espacio…</p>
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
}) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [openJoinInvite, setOpenJoinInvite] = useState(false)

  const sidebarHeader = (
    <div className="border-b border-white/10 p-5">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-400">
        Primeros pasos
      </p>
      <h2 className="mt-2 text-xl font-black text-white">Explora o crea</h2>
    </div>
  )

  const sidebarContent = (
    <div className="space-y-3 p-4 text-sm leading-6 text-slate-400">
      <button
        type="button"
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3 py-3 text-sm font-bold text-teal-300 transition hover:bg-teal-500/20"
        onClick={() => setIsCreateOpen(true)}
      >
        <Plus size={18} />
        Crear servidor
      </button>
      <button
        type="button"
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-3 text-sm font-bold text-white transition hover:border-teal-500/40 hover:bg-teal-950/40"
        onClick={() => setOpenJoinInvite(true)}
      >
        <TicketPlus size={18} />
        Unirme con código
      </button>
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
        <main className="h-full overflow-y-auto overflow-x-hidden bg-slate-950 text-slate-100">
          <section className="relative overflow-hidden bg-slate-950 px-5 py-20 text-white">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(20,184,166,0.22),transparent_30%),radial-gradient(circle_at_85%_50%,rgba(34,211,238,0.12),transparent_30%)]" />
            <div className="relative mx-auto max-w-3xl text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-400 text-slate-950">
                <Compass size={28} />
              </span>
              <p className="mt-7 text-sm font-bold uppercase tracking-[0.16em] text-teal-300">
                Comunidad
              </p>
              <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">
                Encuentra tu gente.
                <span className="block bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">
                  O créala tú.
                </span>
              </h1>
              <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-300">
                Explora comunidades públicas o lanza tu propio servidor en segundos.
              </p>
              <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:justify-center">
                <button
                  type="button"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-500 px-5 font-bold text-slate-950 transition hover:bg-teal-400"
                  onClick={() => setIsCreateOpen(true)}
                >
                  <Plus size={18} />
                  Crear mi servidor
                </button>
                <button
                  type="button"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 font-bold text-white transition hover:border-teal-400/50 hover:bg-teal-500/10"
                  onClick={() => setOpenJoinInvite(true)}
                >
                  <TicketPlus size={18} />
                  Unirme con código
                </button>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-5 py-14">
            <div className="flex flex-col justify-between gap-4 text-center sm:flex-row sm:items-end sm:text-left">
              <div>
                <p className="text-sm font-bold uppercase tracking-[0.14em] text-teal-400">
                  Comunidades públicas
                </p>
                <h2 className="mt-2 text-3xl font-black tracking-tight text-white">
                  Encuentra tu lugar
                </h2>
              </div>
              <p className="text-sm text-slate-400">
                {servers.length} {servers.length === 1 ? 'comunidad' : 'comunidades'} abiertas
              </p>
            </div>

            {error ? (
              <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">
                <AlertCircle className="mt-0.5 shrink-0" size={18} />
                {error}
              </div>
            ) : null}

            {servers.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-dashed border-white/15 bg-slate-900 p-10 text-center">
                <Server className="mx-auto text-slate-500" size={34} />
                <h3 className="mt-4 text-xl font-bold text-white">
                  Todavía no hay comunidades públicas
                </h3>
                <p className="mt-2 text-slate-400">Sé el primero en crear un servidor.</p>
              </div>
            ) : (
              <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {servers.map((server) => {
                  const isJoining = joiningServerId === server.id

                  return (
                    <article
                      key={server.id}
                      className="flex min-h-64 flex-col rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-sm transition hover:-translate-y-1 hover:border-teal-500/40 hover:shadow-xl"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <span className="grid size-12 place-items-center rounded-xl bg-teal-400 text-sm font-bold text-slate-950">
                          {getInitials(server.name)}
                        </span>
                        <span className="flex items-center gap-1.5 rounded-full bg-teal-500/10 px-3 py-1 text-xs font-bold text-teal-300">
                          <UsersRound size={14} /> Pública
                        </span>
                      </div>
                      <h3 className="mt-6 text-xl font-bold text-white">{server.name}</h3>
                      <p className="mt-2 flex-1 leading-7 text-slate-400">
                        {server.description || 'Una comunidad abierta para conversar y compartir.'}
                      </p>
                      <button
                        type="button"
                        className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 font-bold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-slate-700"
                        disabled={Boolean(joiningServerId)}
                        onClick={() => onJoin(server)}
                      >
                        {isJoining ? <LoaderCircle className="animate-spin" size={18} /> : null}
                        {isJoining ? 'Uniéndote…' : 'Unirme'}
                        {!isJoining ? <ArrowRight size={18} /> : null}
                      </button>
                    </article>
                  )
                })}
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
        const loadedMemberships = await getMyServersUseCase.execute()
        if (!isActive) return

        setMemberships(loadedMemberships)
        onServersLoaded(loadedMemberships.map((membership) => membership.server))

        if (loadedMemberships.length === 0) {
          const servers = await getServersUseCase.execute()
          if (!isActive) return
          setAvailableServers(servers)
        }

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

  async function handleJoin(server) {
    try {
      setJoiningServerId(server.id)
      setError('')
      const membership = await joinServerUseCase.execute({ serverId: server.id })
      setMemberships([membership])
      onServerJoined(membership.server)
    } catch (currentError) {
      setError(currentError.message)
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
    onServerJoined(server)
    onServerSelected(server)
  }

  if (isLoading) return <LoadingApp />

  if (memberships.length > 0) {
    return (
      <ChatHome
        currentUser={currentUser}
        servers={memberships.map((membership) => membership.server)}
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
      servers={availableServers}
      error={error}
      joiningServerId={joiningServerId}
      onJoin={handleJoin}
      onLogout={onLogout}
      onProfile={onProfile}
      onServerJoined={onServerJoined}
      onOpenDirectMessages={onOpenDirectMessages}
      onServerCreated={handleServerCreated}
    />
  )
}

export default AppHome
