import { useState } from 'react'
import { AlertCircle, Globe2, LoaderCircle, LockKeyhole, Plus, X } from 'lucide-react'
import { createServerUseCase } from '../composition/container.js'

const inputClassName =
  'min-h-12 w-full rounded-xl border border-white/10 bg-slate-950 px-4 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-teal-500 focus:ring-4 focus:ring-teal-900/40'

function CreateServerModal({ open, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [visibility, setVisibility] = useState('public')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!open) return null

  async function handleSubmit(event) {
    event.preventDefault()

    try {
      setIsSubmitting(true)
      setError('')
      const result = await createServerUseCase.execute({
        name: name.trim(),
        description: description.trim(),
        visibility,
      })
      setName('')
      setDescription('')
      setVisibility('public')
      onCreated?.(result.server)
      onClose?.()
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setIsSubmitting(false)
    }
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
        aria-labelledby="create-server-title"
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
          <Plus size={22} />
        </span>
        <h2 id="create-server-title" className="mt-5 pr-10 text-2xl font-black text-white">
          Crea tu comunidad
        </h2>
        <p className="mt-2 leading-7 text-slate-400">
          Tú serás el dueño. Podrás crear canales, invitaciones y asignar administradores.
        </p>

        {error ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-semibold text-slate-200">
            Nombre del servidor
            <input
              className={inputClassName}
              type="text"
              placeholder="Ej: Dev Latinoamérica"
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={3}
              maxLength={60}
              required
            />
          </label>

          <label className="grid gap-2 text-sm font-semibold text-slate-200">
            Descripción <span className="font-normal text-slate-500">(opcional)</span>
            <textarea
              className={`${inputClassName} min-h-24 resize-none py-3`}
              placeholder="De qué trata tu comunidad"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={200}
            />
          </label>

          <fieldset className="grid gap-2">
            <legend className="text-sm font-semibold text-slate-200">Visibilidad</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                  visibility === 'public'
                    ? 'border-teal-500 bg-teal-500/10 text-teal-200'
                    : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/20'
                }`}
                onClick={() => setVisibility('public')}
              >
                <Globe2 className="mt-0.5 shrink-0" size={18} />
                <span>
                  <strong className="block text-sm">Público</strong>
                  <small className="mt-1 block text-xs opacity-80">
                    Cualquiera puede encontrarlo y unirse.
                  </small>
                </span>
              </button>
              <button
                type="button"
                className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${
                  visibility === 'private'
                    ? 'border-teal-500 bg-teal-500/10 text-teal-200'
                    : 'border-white/10 bg-slate-950 text-slate-300 hover:border-white/20'
                }`}
                onClick={() => setVisibility('private')}
              >
                <LockKeyhole className="mt-0.5 shrink-0" size={18} />
                <span>
                  <strong className="block text-sm">Privado</strong>
                  <small className="mt-1 block text-xs opacity-80">
                    Solo por código de invitación.
                  </small>
                </span>
              </button>
            </div>
          </fieldset>

          <button
            type="submit"
            className="mt-1 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 font-bold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-slate-700"
            disabled={isSubmitting}
          >
            {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <Plus size={18} />}
            {isSubmitting ? 'Creando…' : 'Crear servidor'}
          </button>
        </form>
      </section>
    </div>
  )
}

export default CreateServerModal
