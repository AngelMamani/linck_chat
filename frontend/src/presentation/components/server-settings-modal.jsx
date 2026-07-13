import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Globe2,
  LoaderCircle,
  LockKeyhole,
  Settings,
  Trash2,
  X,
} from 'lucide-react'
import {
  deleteServerUseCase,
  updateServerVisibilityUseCase,
} from '../composition/container.js'

function ServerSettingsModal({
  open,
  server,
  canDelete = false,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [visibility, setVisibility] = useState(server?.visibility ?? 'public')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)

  useEffect(() => {
    if (open) {
      setVisibility(server?.visibility === 'private' ? 'private' : 'public')
      setError('')
      setIsSubmitting(false)
      setIsDeleting(false)
      setConfirmDelete(false)
    }
  }, [open, server?.visibility])

  if (!open) return null

  async function handleSubmit(event) {
    event.preventDefault()

    try {
      setIsSubmitting(true)
      setError('')
      const result = await updateServerVisibilityUseCase.execute({
        serverId: server.id,
        visibility,
      })
      onUpdated?.({
        ...server,
        visibility: result.server.visibility,
      })
      onClose?.()
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDeleteServer() {
    if (!canDelete) return

    try {
      setIsDeleting(true)
      setError('')
      await deleteServerUseCase.execute({ serverId: server.id })
      onDeleted?.(server.id)
      onClose?.()
    } catch (currentError) {
      setError(currentError.message)
      setIsDeleting(false)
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
        aria-labelledby="server-settings-title"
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
          <Settings size={22} />
        </span>
        <h2 id="server-settings-title" className="mt-5 pr-10 text-2xl font-black text-white">
          Configuración
        </h2>
        <p className="mt-2 leading-7 text-slate-400">
          Define si tu servidor aparece en el listado público.
        </p>

        {error ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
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
            disabled={isSubmitting || isDeleting}
          >
            {isSubmitting ? <LoaderCircle className="animate-spin" size={18} /> : <Settings size={18} />}
            {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </form>

        {canDelete ? (
          <div className="mt-6 border-t border-white/10 pt-5">
            <p className="text-sm font-semibold text-red-300">Zona peligrosa</p>
            <p className="mt-1 text-sm leading-6 text-slate-400">
              Eliminar el servidor borra canales, miembros e invitaciones.
            </p>

            {!confirmDelete ? (
              <button
                type="button"
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 font-bold text-red-300 transition hover:bg-red-500/20"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 size={18} />
                Eliminar servidor
              </button>
            ) : (
              <div className="mt-4 grid gap-2">
                <p className="text-sm text-red-200">
                  ¿Seguro? Esta acción no se puede deshacer.
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/10 bg-slate-950 px-4 font-bold text-white transition hover:border-white/20"
                    onClick={() => setConfirmDelete(false)}
                    disabled={isDeleting}
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 font-bold text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:bg-slate-700"
                    onClick={handleDeleteServer}
                    disabled={isDeleting}
                  >
                    {isDeleting ? (
                      <LoaderCircle className="animate-spin" size={18} />
                    ) : (
                      <Trash2 size={18} />
                    )}
                    {isDeleting ? 'Eliminando…' : 'Sí, eliminar'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  )
}

export default ServerSettingsModal
