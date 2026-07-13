import { useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  AtSign,
  CheckCircle2,
  ImagePlus,
  KeyRound,
  LoaderCircle,
  Lock,
  Mail,
  UserRound,
} from 'lucide-react'
import AppLogo from '../components/app-logo'
import {
  loginUserUseCase,
  registerUserUseCase,
  verifyEmailUseCase,
  resendVerificationCodeUseCase,
  forgotPasswordUseCase,
  verifyPasswordResetCodeUseCase,
  resetPasswordUseCase,
} from "../composition/container.js";

const inputClassName =
  'min-h-12 w-full rounded-xl border border-slate-200 bg-white pl-12 pr-4 text-base font-normal outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-100 dark:border-white/10 dark:bg-slate-800 dark:text-white dark:focus:ring-teal-900'

const codeInputClassName =
  'min-h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-center text-2xl font-bold tracking-[0.35em] outline-none transition placeholder:tracking-normal placeholder:text-base placeholder:font-normal focus:border-teal-500 focus:ring-4 focus:ring-teal-100 dark:border-white/10 dark:bg-slate-800 dark:text-white dark:focus:ring-teal-900'

function AuthPage({
  mode = 'login',
  helperText,
  notice,
  onBack,
  onAuthenticated,
  onRegistered,
  onSwitchMode,
}) {
  const [step, setStep] = useState(mode)
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [code, setCode] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [avatar, setAvatar] = useState(null)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isRegister = step === 'register'
  const isLogin = step === 'login'
  const isVerify = step === 'verify'
  const isForgot = step === 'forgot'
  const isResetVerify = step === 'reset-verify'
  const isReset = step === 'reset'

  function goToVerify(nextEmail, message) {
    setEmail(nextEmail)
    setCode('')
    setError('')
    setInfo(message || 'Revisa tu correo e ingresa el código de 6 dígitos.')
    setStep('verify')
  }

  async function handleLoginSubmit() {
    try {
      const data = await loginUserUseCase.execute({ email, password })
      await onAuthenticated(data.user, data.token)
    } catch (currentError) {
      if (currentError.details?.code === 'EMAIL_NOT_VERIFIED') {
        goToVerify(
          currentError.details.email || email,
          'Tu cuenta aún no está verificada. Ingresa el código enviado a tu correo.',
        )
        try {
          await resendVerificationCodeUseCase.execute({
            email: currentError.details.email || email,
          })
          setInfo('Te reenviamos un código de verificación a tu correo.')
        } catch {
          // Si el cooldown falla, igual dejamos ver la pantalla de código.
        }
        return
      }

      throw currentError
    }
  }

  async function handleRegisterSubmit() {
    const data = await registerUserUseCase.execute({
      name,
      username,
      email,
      password,
      avatar,
    })

    if (data.requiresVerification) {
      goToVerify(
        data.email || email,
        data.message || 'Te enviamos un código para verificar tu correo.',
      )
      return
    }

    onRegistered?.(data.message)
  }

  async function handleVerifySubmit() {
    const data = await verifyEmailUseCase.execute({ email, code })
    await onAuthenticated(data.user, data.token)
  }

  async function handleForgotSubmit() {
    const data = await forgotPasswordUseCase.execute({ email })
    setInfo(data.message)
    setCode('')
    setResetToken('')
    setPassword('')
    setConfirmPassword('')

    if (data.requiresCode) {
      setStep('reset-verify')
    }
  }

  async function handleResetVerifySubmit() {
    const data = await verifyPasswordResetCodeUseCase.execute({ email, code })
    setResetToken(data.resetToken)
    setCode('')
    setInfo(data.message || 'Código confirmado. Ahora elige tu nueva contraseña.')
    setPassword('')
    setConfirmPassword('')
    setStep('reset')
  }

  async function handleResetSubmit() {
    if (password !== confirmPassword) {
      throw new Error('Las contraseñas no coinciden.')
    }

    if (!resetToken) {
      throw new Error('Debes confirmar el código antes de cambiar la contraseña.')
    }

    const data = await resetPasswordUseCase.execute({
      password,
      resetToken,
    })
    setPassword('')
    setConfirmPassword('')
    setCode('')
    setResetToken('')
    setInfo('')
    setError('')
    onRegistered?.(data.message || 'Contraseña actualizada. Inicia sesión.')
    setStep('login')
  }

  async function handleResendCode() {
    try {
      setIsSubmitting(true)
      setError('')

      if (isResetVerify) {
        const data = await forgotPasswordUseCase.execute({ email })
        setInfo(data.message || 'Te enviamos un nuevo código a tu correo.')
        return
      }

      const data = await resendVerificationCodeUseCase.execute({ email })
      setInfo(data.message)
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    try {
      setIsSubmitting(true)
      setError('')

      if (isLogin) {
        await handleLoginSubmit()
        return
      }

      if (isRegister) {
        await handleRegisterSubmit()
        return
      }

      if (isVerify) {
        await handleVerifySubmit()
        return
      }

      if (isForgot) {
        await handleForgotSubmit()
        return
      }

      if (isResetVerify) {
        await handleResetVerifySubmit()
        return
      }

      if (isReset) {
        await handleResetSubmit()
      }
    } catch (currentError) {
      setError(currentError.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  const isRecoveryStep = isForgot || isResetVerify || isReset

  const title = isRegister
    ? 'Crear una cuenta'
    : isVerify
      ? 'Verifica tu correo'
      : isForgot
        ? 'Recuperar contraseña'
        : isResetVerify
          ? 'Confirma el código'
          : isReset
            ? 'Nueva contraseña'
            : 'Iniciar sesión'

  const subtitle = isRegister
    ? 'Crea tu identidad'
    : isVerify || isResetVerify
      ? 'Código de verificación'
      : isForgot || isReset
        ? 'Restablecer acceso'
        : 'Te damos la bienvenida'

  const description =
    helperText ??
    (isRegister
      ? 'Completa tus datos. Te enviaremos un código al correo para activar la cuenta.'
      : isVerify
        ? `Enviamos un código de 6 dígitos a ${email || 'tu correo'}.`
        : isForgot
          ? 'Ingresa el correo de tu cuenta y te enviaremos un código.'
          : isResetVerify
            ? `Ingresa el código que enviamos a ${email || 'tu correo'} para continuar.`
            : isReset
              ? 'Código confirmado. Elige tu nueva contraseña.'
              : 'Ingresa con el correo y la contraseña de tu cuenta.')

  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-950">
      <div className="absolute -left-32 top-20 size-96 rounded-full bg-teal-500/20 blur-3xl" />
      <div className="absolute -right-20 bottom-0 size-[30rem] rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative mx-auto grid min-h-screen w-full max-w-6xl items-center gap-12 px-5 py-10 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="hidden text-white lg:block">
          <AppLogo
            showLabel
            className="mb-10"
            imageClassName="size-14"
            labelClassName="text-3xl"
          />
          <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em] text-teal-300">
            Tu comunidad, siempre cerca
          </p>
          <h1 className="max-w-lg text-5xl font-bold leading-[1.08]">
            Conversaciones que encuentran su lugar.
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-300">
            Reúne a tus amigos y equipos en servidores, organiza cada tema en
            canales y conversa en tiempo real.
          </p>
          <div className="mt-10 grid gap-4 text-sm text-slate-200">
            {['Canales organizados', 'Invitaciones privadas', 'Mensajes en tiempo real'].map(
              (feature) => (
                <p key={feature} className="flex items-center gap-3">
                  <CheckCircle2 className="text-teal-300" size={19} />
                  {feature}
                </p>
              ),
            )}
          </div>
        </section>

        <section className="mx-auto w-full max-w-xl rounded-3xl border border-white/70 bg-white p-6 shadow-2xl shadow-black/30 dark:border-white/10 dark:bg-slate-900 dark:text-white sm:p-9">
          <button
            type="button"
            className="mb-7 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
            onClick={() => {
              if (isVerify || isRecoveryStep) {
                setStep('login')
                setError('')
                setInfo('')
                setResetToken('')
                setCode('')
                return
              }
              onBack()
            }}
          >
            <ArrowLeft size={17} />
            {isVerify || isRecoveryStep ? 'Volver al inicio de sesión' : 'Volver al inicio'}
          </button>

          <AppLogo className="mb-5 lg:hidden" imageClassName="size-11" />
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-teal-700">
            {subtitle}
          </p>
          <h2 className="mt-2 text-3xl font-bold sm:text-4xl">{title}</h2>
          <p className="mt-3 leading-7 text-slate-600 dark:text-slate-400">
            {description}
          </p>

          {notice && isLogin ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800">
              <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
              <span>{notice}</span>
            </div>
          ) : null}

          {info ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-800 dark:border-teal-900 dark:bg-teal-950/40 dark:text-teal-200">
              <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
              <span>{info}</span>
            </div>
          ) : null}

          {error ? (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle className="mt-0.5 shrink-0" size={18} />
              <span>{error}</span>
            </div>
          ) : null}

          <form className="mt-7 grid gap-4 [&_label]:dark:text-slate-200" onSubmit={handleSubmit}>
            {isRegister ? (
              <>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Nombre completo
                  <span className="relative">
                    <UserRound className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                    <input
                      className={inputClassName}
                      type="text"
                      placeholder="Ej: Andrea Ramírez"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      autoComplete="name"
                      minLength={3}
                      required
                    />
                  </span>
                </label>

                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Username
                  <span className="relative">
                    <AtSign className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                    <input
                      className={inputClassName}
                      type="text"
                      placeholder="Ej: andrea_dev"
                      value={username}
                      onChange={(event) => setUsername(event.target.value)}
                      autoComplete="username"
                      minLength={3}
                      required
                    />
                  </span>
                </label>
              </>
            ) : null}

            {(isLogin || isRegister || isForgot) ? (
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Correo electrónico
                <span className="relative">
                  <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    className={inputClassName}
                    type="email"
                    placeholder="correo@ejemplo.com"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </span>
              </label>
            ) : null}

            {(isLogin || isRegister) ? (
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Contraseña
                <span className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    className={inputClassName}
                    type="password"
                    placeholder="Mínimo 6 caracteres"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    minLength={6}
                    required
                  />
                </span>
              </label>
            ) : null}

            {isRegister ? (
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Avatar <span className="font-normal text-slate-400">(opcional)</span>
                <span className="relative">
                  <ImagePlus className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    className="min-h-12 w-full rounded-xl border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm font-normal outline-none transition file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:font-semibold focus:border-teal-500 focus:ring-4 focus:ring-teal-100 dark:border-white/10 dark:bg-slate-800 dark:file:bg-slate-700"
                    type="file"
                    accept="image/*"
                    onChange={(event) => setAvatar(event.target.files?.[0] ?? null)}
                  />
                </span>
              </label>
            ) : null}

            {(isVerify || isResetVerify) ? (
              <label className="grid gap-2 text-sm font-semibold text-slate-700">
                Código de 6 dígitos
                <span className="relative">
                  <KeyRound className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                  <input
                    className={`${codeInputClassName} pl-12`}
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    placeholder="000000"
                    value={code}
                    onChange={(event) =>
                      setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    required
                  />
                </span>
              </label>
            ) : null}

            {isReset ? (
              <>
                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Nueva contraseña
                  <span className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                    <input
                      className={inputClassName}
                      type="password"
                      placeholder="Mínimo 6 caracteres"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                  </span>
                </label>

                <label className="grid gap-2 text-sm font-semibold text-slate-700">
                  Confirmar contraseña
                  <span className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                    <input
                      className={inputClassName}
                      type="password"
                      placeholder="Repite la contraseña"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      autoComplete="new-password"
                      minLength={6}
                      required
                    />
                  </span>
                </label>
              </>
            ) : null}

            <button
              type="submit"
              className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 font-bold text-white transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-slate-300"
              disabled={isSubmitting}
            >
              {isSubmitting ? <LoaderCircle className="animate-spin" size={20} /> : null}
              {isRegister
                ? 'Crear cuenta y verificar'
                : isVerify
                  ? 'Verificar y entrar'
                  : isForgot
                    ? 'Enviar código'
                    : isResetVerify
                      ? 'Confirmar código'
                      : isReset
                        ? 'Guardar nueva contraseña'
                        : 'Ingresar a LinkChat'}
            </button>
          </form>

          {(isVerify || isResetVerify) ? (
            <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-400">
              ¿No te llegó el código?{' '}
              <button
                type="button"
                className="font-bold text-teal-700 hover:text-teal-900 hover:underline disabled:opacity-50"
                onClick={handleResendCode}
                disabled={isSubmitting}
              >
                Reenviar código
              </button>
            </p>
          ) : null}

          {isLogin ? (
            <p className="mt-4 text-center text-sm text-slate-600 dark:text-slate-400">
              <button
                type="button"
                className="font-bold text-teal-700 hover:text-teal-900 hover:underline"
                onClick={() => {
                  setStep('forgot')
                  setError('')
                  setInfo('')
                  setPassword('')
                  setResetToken('')
                  setCode('')
                }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </p>
          ) : null}

          {(isLogin || isRegister) ? (
            <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
              {isRegister ? '¿Ya tienes una cuenta?' : '¿Aún no tienes una cuenta?'}{' '}
              <button
                type="button"
                className="font-bold text-teal-700 hover:text-teal-900 hover:underline"
                onClick={() => {
                  setError('')
                  setInfo('')
                  onSwitchMode(isRegister ? 'login' : 'register')
                  setStep(isRegister ? 'login' : 'register')
                }}
              >
                {isRegister ? 'Inicia sesión acá' : 'Regístrate acá'}
              </button>
            </p>
          ) : null}
        </section>
      </div>
    </main>
  )
}

export default AuthPage
