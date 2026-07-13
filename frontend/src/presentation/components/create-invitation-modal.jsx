import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Check,
  Copy,
  Link2,
  LoaderCircle,
  Plus,
  X,
} from 'lucide-react'
import { createInvitationUseCase } from '../composition/container.js'

function CreateInvitationModal({ open, serverId, onClose, onCreated }) {
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [invitation, setInvitation] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!open) {
      setError('')
      setInvitation(null)
      setCopied(false)
      setIsSubmitting(false)
    }
  }, [open])

  if (!open) return null

  async function handleGenerate(event) {
    event.preventDefault()

    try {
      setIsSubmitting(true)
      setError('')
      setCopied(false)

      const result = await createInvitationUseCase.execute({ serverId })
      const nextInvitation = result.invitation

      setInvitation(nextInvitation)
      onCreated?.(nextInvitation)

      try {
        await navigator.clipboard.writeText(nextInvitation.code)
        setCopied(true)
      } catch {
        // El código igual se muestra en pantalla.
      }
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCopy() {
    if (!invitation?.code) return

    try {
      await navigator.clipboard.writeText(invitation.code)
      setCopied(true)
    } catch {
      setError('No se pudo copiar. Copia el código manualmente.')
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
        aria-labelledby="create-invite-title"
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
          <Link2 size={22} />
        </span>
        <h2 id="create-invite-title" className="mt-5 pr-10 text-2xl font-black text-white">
          Código de invitación
        </h2>
        <p className="mt-2 leading-7 text-slate-400">
          Comparte solo este código. Quien lo tenga puede unirse desde “Unirme con código”.
        </p>

        {error ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-900 bg-red-950/40 p-3 text-sm text-red-300">
            <AlertCircle className="mt-0.5 shrink-0" size={18} />
            <span>{error}</span>
          </div>
        ) : null}

        {invitation ? (
          <div className="mt-6 grid gap-4">
            <div className="rounded-2xl border border-teal-500/30 bg-teal-500/10 p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wide text-teal-300/80">
                Tu código
              </p>
              <p className="mt-2 font-mono text-3xl font-black tracking-widest text-teal-200">
                {invitation.code}
              </p>
              {copied ? (
                <p className="mt-2 text-xs font-semibold text-teal-300">Copiado al portapapeles</p>
              ) : null}
            </div>

            <button
              type="button"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-950 px-4 font-bold text-white transition hover:border-teal-500/40"
              onClick={handleCopy}
            >
              {copied ? <Check size={18} /> : <Copy size={18} />}
              {copied ? 'Código copiado' : 'Copiar código'}
            </button>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-slate-950 px-4 font-bold text-white transition hover:border-white/20"
                onClick={handleGenerate}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <LoaderCircle className="animate-spin" size={18} />
                ) : (
                  <Plus size={18} />
                )}
                Otro código
              </button>
              <button
                type="button"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-teal-600 px-4 font-bold text-white transition hover:bg-teal-500"
                onClick={onClose}
              >
                Listo
              </button>
            </div>
          </div>
        ) : (
          <form className="mt-6" onSubmit={handleGenerate}>
            <button
              type="submit"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 font-bold text-white transition hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-slate-700"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <LoaderCircle className="animate-spin" size={18} />
              ) : (
                <Plus size={18} />
              )}
              {isSubmitting ? 'Generando…' : 'Generar código'}
            </button>
          </form>
        )}
      </section>
    </div>
  )
}

export default CreateInvitationModal
