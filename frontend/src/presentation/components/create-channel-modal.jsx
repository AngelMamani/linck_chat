import { useEffect, useState } from 'react'
import { AlertCircle, Hash, LoaderCircle, Plus, Volume2, X } from 'lucide-react'

const inputClassName =
  'min-h-12 w-full rounded-xl border border-white/10 bg-slate-950 px-4 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-teal-500 focus:ring-4 focus:ring-teal-900/40'

function CreateChannelModal({
  open,
  type = 'text',
  isSubmitting = false,
  error = '',
  onClose,
  onSubmit,
}) {
  const isVoice = type === 'voice'
  const [name, setName] = useState(isVoice ? 'General voz' : 'general')

  useEffect(() => {
    if (open) {
      setName(isVoice ? 'General voz' : 'general')
    }
  }, [open, isVoice])

  if (!open) return null

  async function handleSubmit(event) {
    event.preventDefault()
    await onSubmit?.(name.trim())
  }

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
        aria-labelledby="create-channel-title"
      >
        <button
          type="button"
          className="absolute right-4 top-4 grid size-9 place-items-center rounded-xl text-slate-400 transition hover:bg-white/10 hover:text-white"
          onClick={onClose}
          aria-label="Cerrar"
        >
          <X size={19} />
        </button>

        <span className="grid size-12 place-items-center rounded-xl bg-teal-500/15 text-teal-300">
          {isVoice ? <Volume2 size={22} /> : <Hash size={22} />}
        </span>
        <h2 id="create-channel-title" className="mt-5 pr-10 text-2xl font-black text-white">
          {isVoice ? 'Nuevo canal de voz' : 'Nuevo canal de texto'}
        </h2>
        <p className="mt-2 leading-7 text-slate-400">
          {isVoice
            ? 'Tus miembros podrán hablar aquí en tiempo real.'
            : 'Un espacio para conversar por mensajes.'}
        </p>

        {error ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-semibold text-slate-200">
            Nombre del canal
            <input
              className={inputClassName}
              type="text"
              placeholder={isVoice ? 'Ej: Sala general' : 'Ej: anuncios'}
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              maxLength={40}
              required
              autoFocus
            />
          </label>

          <button
            type="submit"
            className="mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 font-bold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-slate-700"
            disabled={isSubmitting || !name.trim()}
          >
            {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <Plus size={18} />}
            {isSubmitting ? 'Creando…' : 'Crear canal'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default CreateChannelModal
