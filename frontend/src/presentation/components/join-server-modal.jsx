import { AlertCircle, LoaderCircle, UsersRound, X } from 'lucide-react'

function getInitials(value = '') {
  return value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function JoinServerModal({
  open,
  server,
  isSubmitting = false,
  error = '',
  onClose,
  onConfirm,
}) {
  if (!open || !server) return null

  const description =
    server.description?.trim() ||
    'Una comunidad abierta para conversar y compartir.'

  return (
    <div
      className="safe-px fixed inset-0 z-50 grid place-items-end bg-slate-950/80 py-0 backdrop-blur-sm sm:place-items-center sm:py-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onClose?.()
      }}
    >
      <section
        className="modal-sheet safe-pb relative w-full max-w-md rounded-t-3xl border border-[#57f287]/20 bg-[#0a1220] p-6 shadow-2xl sm:rounded-3xl sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-server-title"
      >
        <button
          type="button"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
          onClick={onClose}
          aria-label="Cerrar"
          disabled={isSubmitting}
        >
          <X size={19} />
        </button>

        <div className="flex flex-col items-center text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-[#57f287] text-lg font-bold text-slate-950">
            {getInitials(server.name)}
          </span>
          <p className="gamer-eyebrow mt-5 text-[10px] text-teal-300">Unirse a servidor</p>
          <h2
            id="join-server-title"
            className="gamer-display mt-2 max-w-full px-2 text-2xl text-white"
          >
            {server.name}
          </h2>
          <span className="gamer-chip mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#57f287]/10 px-3 py-1 text-[10px] text-[#57f287]">
            <UsersRound size={12} /> Pública
          </span>
          <p className="mt-4 max-h-40 overflow-y-auto text-sm leading-7 text-slate-400">
            {description}
          </p>
        </div>

        {error ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="gamer-btn inline-flex min-h-12 items-center justify-center rounded-xl border border-white/10 bg-white/5 px-4 font-bold text-white transition hover:border-teal-400/40 hover:bg-teal-400/10"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="gamer-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#57f287] px-4 font-bold text-slate-950 transition hover:bg-[#7af5a0] disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            onClick={() => onConfirm?.(server)}
            disabled={isSubmitting}
          >
            {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : null}
            {isSubmitting ? 'Uniéndote…' : 'Confirmar'}
          </button>
        </div>
      </section>
    </div>
  )
}

export default JoinServerModal
