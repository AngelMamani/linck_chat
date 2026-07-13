import { AlertCircle, LoaderCircle, Trash2, X } from 'lucide-react'

function ConfirmDeleteModal({
  open,
  title,
  description,
  confirmLabel = 'Eliminar',
  isSubmitting = false,
  error = '',
  onClose,
  onConfirm,
}) {
  if (!open) return null

  return (
    <div
      className="safe-px fixed inset-0 z-50 grid place-items-end bg-slate-950/80 py-0 backdrop-blur-sm sm:place-items-center sm:py-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.()
      }}
    >
      <section
        className="modal-sheet safe-pb relative w-full max-w-md rounded-t-3xl border border-white/10 bg-slate-900 p-6 shadow-2xl sm:rounded-3xl sm:p-8"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-delete-title"
      >
        <button
          type="button"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <X size={19} />
        </button>

        <span className="grid size-12 place-items-center rounded-xl bg-red-500/15 text-red-300">
          <Trash2 size={22} />
        </span>
        <h2 id="confirm-delete-title" className="mt-5 pr-10 text-2xl font-black text-white">
          {title}
        </h2>
        <p className="mt-2 leading-7 text-slate-400">{description}</p>

        {error ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/10 bg-slate-950 px-4 font-bold text-white transition hover:border-white/20"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancelar
          </button>
          <button
            type="button"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-slate-700"
            onClick={onConfirm}
            disabled={isSubmitting}
          >
            {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <Trash2 size={18} />}
            {isSubmitting ? 'Eliminando…' : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  )
}

export default ConfirmDeleteModal
