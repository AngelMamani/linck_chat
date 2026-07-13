import { useState } from 'react'
import { ArrowRight, Plus, Server, Sparkles, TicketPlus } from 'lucide-react'
import AppShell from '../components/app-shell'
import CreateServerModal from '../components/create-server-modal'
import { truncateText } from '../utils/text.js'

function getInitials(value = '') {
  return value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function ChatHome({
  currentUser,
  servers,
  onLogout,
  onProfile,
  onServerJoined,
  onServerSelected,
  onOpenDirectMessages,
  onServerCreated,
}) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [openJoinInvite, setOpenJoinInvite] = useState(false)

  function handleServerCreated(server) {
    onServerCreated?.(server)
  }

  const sidebarHeader = (
    <div className="border-b border-white/10 p-5">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-400">
        LinkChat
      </p>
      <h2 className="mt-2 text-xl font-black text-white">Comunidades</h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        Entra a la tuya o crea una nueva.
      </p>
    </div>
  )

  const sidebarContent = (
    <section className="min-w-0 max-w-full overflow-hidden p-4">
      <button
        type="button"
        className="mb-3 flex w-full min-w-0 items-center justify-center gap-2 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3 py-3 text-sm font-bold text-teal-300 transition hover:bg-teal-500/20"
        onClick={() => setIsCreateOpen(true)}
      >
        <Plus size={18} />
        Crear servidor
      </button>

      <button
        type="button"
        className="mb-3 flex w-full min-w-0 items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-3 py-3 text-sm font-bold text-white transition hover:border-teal-500/40 hover:bg-teal-950/40"
        onClick={() => setOpenJoinInvite(true)}
      >
        <TicketPlus size={18} />
        Unirme con código
      </button>

      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-200">
        <Server size={18} /> Tus servidores
      </div>
      <div className="grid min-w-0 max-w-full gap-2 overflow-hidden">
        {servers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-slate-400">
            Aún no tienes comunidades. Crea una o únete con un código.
          </p>
        ) : (
          servers.map((server) => (
            <button
              type="button"
              key={server.id}
              className="min-w-0 max-w-full overflow-hidden rounded-xl border border-white/10 bg-slate-900 p-3 text-left transition hover:border-teal-500/40 hover:bg-teal-950/40"
              onClick={() => onServerSelected(server)}
            >
              <p
                className="block w-full min-w-0 max-w-full overflow-hidden text-ellipsis whitespace-nowrap font-semibold text-white"
                title={server.name}
              >
                {truncateText(server.name)}
              </p>
              <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                {server.visibility === 'private' ? 'Privado' : 'Público'}
                {server.role === 'owner'
                  ? ' · Dueño'
                  : server.role === 'admin'
                    ? ' · Admin'
                    : ''}
              </p>
            </button>
          ))
        )}
      </div>
    </section>
  )

  return (
    <>
      <AppShell
        currentUser={currentUser}
        servers={servers}
        selectedServer={null}
        onHome={() => {}}
        onLogout={onLogout}
        onProfile={onProfile}
        onServerJoined={onServerJoined}
        onServerSelected={onServerSelected}
        onOpenDirectMessages={onOpenDirectMessages}
        openJoinInvite={openJoinInvite}
        onJoinInviteOpened={() => setOpenJoinInvite(false)}
        sidebarHeader={sidebarHeader}
        sidebarContent={sidebarContent}
        mobileTitle="Comunidades"
      >
        <section className="relative flex h-full min-h-0 min-w-0 items-center overflow-y-auto overflow-x-hidden bg-slate-950 px-4 py-8 sm:px-6 sm:py-12">
          <div className="absolute -left-24 top-10 size-80 rounded-full bg-teal-500/15 blur-3xl" />
          <div className="absolute -right-24 bottom-0 size-96 rounded-full bg-cyan-500/10 blur-3xl" />

          <div className="relative mx-auto w-full max-w-3xl text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-teal-500/15 text-teal-300">
              <Sparkles size={26} />
            </span>

            <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-teal-400 sm:text-sm">
              Comunidad
            </p>

            <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl sm:leading-[1.05] lg:text-6xl">
              Encuentra tu gente.
              <span className="block bg-gradient-to-r from-teal-300 to-cyan-300 bg-clip-text text-transparent">
                O créala tú.
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-400 sm:text-lg sm:leading-8">
              Elige una comunidad y entra al momento. Si aún no existe la tuya,
              lánzala ahora y reúne a tu equipo.
            </p>

            <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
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

            {servers.length > 0 ? (
              <div className="mt-10 grid gap-3 text-left sm:grid-cols-2 sm:gap-4">
                {servers.map((server) => (
                  <button
                    type="button"
                    key={server.id}
                    className="group flex min-w-0 items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/80 p-4 text-left transition hover:-translate-y-0.5 hover:border-teal-400/50 hover:bg-slate-900 sm:gap-4 sm:p-5"
                    onClick={() => onServerSelected(server)}
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-teal-400 text-sm font-bold text-slate-950">
                      {getInitials(server.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block truncate text-lg text-white" title={server.name}>
                        {truncateText(server.name)}
                      </strong>
                      <small className="mt-1 block truncate text-slate-400">
                        {server.description || 'Entra y sigue la conversación'}
                      </small>
                    </span>
                    <ArrowRight
                      className="shrink-0 text-slate-600 transition group-hover:translate-x-1 group-hover:text-teal-400"
                      size={20}
                    />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </section>
      </AppShell>

      <CreateServerModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleServerCreated}
      />
    </>
  )
}

export default ChatHome
