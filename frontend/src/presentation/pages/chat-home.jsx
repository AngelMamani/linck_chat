import { useState } from 'react'
import { ArrowRight, Compass, Plus, Sparkles, TicketPlus } from 'lucide-react'
import AppShell from '../components/app-shell'
import CreateServerModal from '../components/create-server-modal'
import JoinServerModal from '../components/join-server-modal'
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
  publicServers = [],
  joinError = '',
  joiningServerId = '',
  onJoinPublicServer,
  onClearJoinError,
  onLogout,
  onProfile,
  onServerJoined,
  onServerSelected,
  onOpenDirectMessages,
  onServerCreated,
}) {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [openJoinInvite, setOpenJoinInvite] = useState(false)
  const [serverToJoin, setServerToJoin] = useState(null)

  function handleServerCreated(server) {
    onServerCreated?.(server)
  }

  const sidebarHeader = (
    <div className="border-b border-teal-400/15 p-5">
      <p className="gamer-eyebrow text-[10px] text-teal-300">LinkChat</p>
      <h2 className="gamer-display mt-2 text-lg text-white">Comunidades</h2>
      <p className="mt-2 text-sm leading-6 text-slate-400">
        Entra a la tuya o crea una nueva.
      </p>
    </div>
  )

  const sidebarContent = (
    <section className="min-w-0 max-w-full overflow-hidden p-4">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          className="gamer-btn flex min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#57f287]/40 bg-[#57f287]/10 px-2 py-3 text-[10px] text-[#57f287] transition hover:bg-[#57f287]/20 sm:gap-2 sm:text-[11px]"
          onClick={() => setIsCreateOpen(true)}
        >
          <Plus size={16} className="shrink-0" />
          <span className="truncate">Crear</span>
        </button>

        <button
          type="button"
          className="gamer-btn flex min-w-0 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2 py-3 text-[10px] text-white transition hover:border-teal-400/40 hover:bg-teal-400/10 sm:gap-2 sm:text-[11px]"
          onClick={() => setOpenJoinInvite(true)}
        >
          <TicketPlus size={16} className="shrink-0" />
          <span className="truncate">Código</span>
        </button>
      </div>
      <p className="mt-4 text-sm leading-6 text-slate-400">
        Usa los iconos de la izquierda o elige una comunidad en el lobby.
      </p>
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
        <section className="relative flex h-full min-h-0 min-w-0 items-start overflow-y-auto overflow-x-hidden bg-[#030712] px-3 py-6 sm:px-6 sm:py-10">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(87,242,135,0.12),transparent_45%),radial-gradient(ellipse_at_80%_70%,rgba(45,212,191,0.1),transparent_40%)]" />
          <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(circle,rgba(255,255,255,0.45)_0.5px,transparent_0.7px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />

          <div className="relative mx-auto w-full max-w-4xl pb-8 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#57f287]/15 text-[#57f287] sm:size-14">
              <Sparkles size={24} />
            </span>

            <p className="gamer-eyebrow mt-4 text-[10px] text-teal-300 sm:mt-6 sm:text-[11px]">
              Lobby · comunidad
            </p>

            <h1 className="gamer-display mt-3 text-[1.7rem] leading-[1.1] text-white sm:mt-4 sm:text-5xl sm:leading-[1.05] lg:text-6xl">
              Encuentra tu gente.
              <span className="mt-1 block text-[#57f287] sm:mt-2">
                O créala tú.
              </span>
            </h1>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-400 sm:mt-5 sm:text-lg sm:leading-8">
              Elige una comunidad y entra al momento. Si aún no existe la tuya,
              lánzala ahora y reúne a tu equipo.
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

            {servers.length > 0 ? (
              <div className="mt-8">
                <p className="gamer-eyebrow text-[10px] text-teal-300">Tus comunidades</p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:mt-4 sm:gap-4">
                  {servers.map((server) => (
                    <button
                      type="button"
                      key={server.id}
                      className="gamer-panel group flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl bg-[#0a1220] p-3 transition hover:-translate-y-0.5 hover:border-[#57f287]/50 sm:gap-3 sm:p-5"
                      onClick={() => onServerSelected(server)}
                    >
                      <span className="grid size-11 place-items-center rounded-xl bg-[#57f287] text-xs font-bold text-slate-950 sm:size-12 sm:text-sm">
                        {getInitials(server.name)}
                      </span>
                      <strong className="line-clamp-2 w-full text-sm leading-5 text-white sm:text-base" title={server.name}>
                        {truncateText(server.name)}
                      </strong>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-10 border-t border-teal-400/15 pt-8 text-left sm:mt-12 sm:pt-10">
              <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
                <div>
                  <p className="gamer-eyebrow inline-flex items-center gap-1.5 text-[10px] text-teal-300">
                    <Compass size={12} /> Explorar
                  </p>
                  <h2 className="gamer-display mt-2 text-xl text-white sm:text-2xl">
                    Comunidades públicas
                  </h2>
                </div>
                <p className="text-sm text-slate-400">
                  {publicServers.length}{' '}
                  {publicServers.length === 1 ? 'disponible' : 'disponibles'}
                </p>
              </div>

              {publicServers.length === 0 ? (
                <p className="mt-5 rounded-2xl border border-dashed border-teal-400/20 bg-[#0a1220]/60 p-5 text-center text-sm text-slate-400">
                  No hay más comunidades públicas por ahora.
                </p>
              ) : (
                <div className="mt-5 grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-3">
                  {publicServers.map((server) => (
                    <article
                      key={server.id}
                      className="gamer-panel flex flex-col items-center rounded-2xl bg-[#0a1220] p-3 text-center transition hover:-translate-y-0.5 hover:border-[#57f287]/40 sm:p-4"
                    >
                      <span className="grid size-10 place-items-center rounded-xl bg-[#57f287] text-xs font-bold text-slate-950 sm:size-11">
                        {getInitials(server.name)}
                      </span>
                      <h3
                        className="mt-2 line-clamp-2 w-full text-sm font-bold leading-5 text-white"
                        title={server.name}
                      >
                        {truncateText(server.name)}
                      </h3>
                      <button
                        type="button"
                        className="gamer-btn mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#57f287] px-3 text-[10px] text-slate-950 transition hover:bg-[#7af5a0] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400 sm:min-h-10 sm:text-[11px]"
                        disabled={Boolean(joiningServerId)}
                        onClick={() => {
                          onClearJoinError?.()
                          setServerToJoin(server)
                        }}
                      >
                        Unirme
                        <ArrowRight size={14} />
                      </button>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </AppShell>

      <CreateServerModal
        open={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleServerCreated}
      />

      <JoinServerModal
        open={Boolean(serverToJoin)}
        server={serverToJoin}
        isSubmitting={Boolean(joiningServerId)}
        error={joinError}
        onClose={() => {
          if (!joiningServerId) {
            setServerToJoin(null)
            onClearJoinError?.()
          }
        }}
        onConfirm={async (server) => {
          const joined = await onJoinPublicServer?.(server)
          if (joined) setServerToJoin(null)
        }}
      />
    </>
  )
}

export default ChatHome
