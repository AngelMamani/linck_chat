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
  Radio,
  UserRound,
  UsersRound,
  Video,
} from 'lucide-react'
import AppLogo from '../components/app-logo'
import {
  loginUserUseCase,
  registerUserUseCase,
  verifyEmailUseCase,
  forgotPasswordUseCase,
  verifyPasswordResetCodeUseCase,
  resetPasswordUseCase,
} from "../composition/container.js";
import imgDecoBuddy from '../assets/preview-21.png'
import imgDecoOrb from '../assets/preview-32.png'
import imgDecoAstro from '../assets/preview-7.png'

const inputClassName =
  'min-h-12 w-full rounded-xl border border-white/15 bg-white/10 pl-12 pr-4 text-base font-normal text-white outline-none transition placeholder:text-slate-500 focus:border-teal-400 focus:ring-4 focus:ring-teal-400/10'

const codeInputClassName =
  'min-h-12 w-full rounded-xl border border-white/15 bg-white/10 px-4 text-center text-2xl font-bold tracking-[0.35em] text-white outline-none transition placeholder:tracking-normal placeholder:text-base placeholder:font-normal placeholder:text-slate-500 focus:border-teal-400 focus:ring-4 focus:ring-teal-400/10'

const labelClassName = 'grid gap-2 text-sm font-semibold text-slate-200'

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

  async function handleLoginSubmit() {
    const data = await loginUserUseCase.execute({ email, password })
    await onAuthenticated(data.user, data.token)
  }

  async function handleRegisterSubmit() {
    const data = await registerUserUseCase.execute({
      name,
      username,
      email,
      password,
      avatar,
    })

    if (data.token && data.user) {
      await onAuthenticated(data.user, data.token)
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

      // Solo aplica al restablecimiento de contraseña (el registro ya no pide código).
      const data = await forgotPasswordUseCase.execute({ email })
      setInfo(data.message || 'Te enviamos un nuevo código a tu correo.')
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
    ? 'Crear cuenta'
    : isVerify
      ? 'Verifica tu correo'
      : isForgot
        ? 'Recuperar acceso'
        : isResetVerify
          ? 'Confirma el código'
          : isReset
            ? 'Nueva contraseña'
            : 'Entrar a la sala'

  const subtitle = isRegister
    ? 'Nuevo jugador'
    : isVerify || isResetVerify
      ? 'Código de verificación'
      : isForgot || isReset
        ? 'Recuperación'
        : 'En línea · equipo listo'

  const description =
    helperText ??
    (isRegister
      ? 'Arma tu perfil y únete al lobby de LinkChat.'
      : isVerify
        ? `Enviamos un código de 6 dígitos a ${email || 'tu correo'}.`
        : isForgot
          ? 'Ingresa el correo de tu cuenta y te enviamos un código.'
          : isResetVerify
            ? `Ingresa el código que enviamos a ${email || 'tu correo'} para continuar.`
            : isReset
              ? 'Código confirmado. Elige tu nueva contraseña.'
              : 'Ingresa con tu correo y contraseña para abrir tu sala.')

  const submitLabel = isRegister
    ? 'Crear cuenta'
    : isVerify
      ? 'Verificar y entrar'
      : isForgot
        ? 'Enviar código'
        : isResetVerify
          ? 'Confirmar código'
          : isReset
            ? 'Guardar nueva contraseña'
            : 'Abrir sala'

  return (
    <main className="landing-gamer relative min-h-screen overflow-hidden bg-[#030712] text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_20%,rgba(45,212,191,0.16),transparent_45%),radial-gradient(ellipse_at_80%_10%,rgba(56,189,248,0.12),transparent_40%),radial-gradient(ellipse_at_70%_80%,rgba(87,242,135,0.08),transparent_45%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(circle,rgba(255,255,255,0.55)_0.55px,transparent_0.75px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />

      <img
        src={imgDecoAstro}
        alt=""
        aria-hidden
        className="art-float-slow pointer-events-none absolute bottom-[8%] left-[3vw] hidden w-24 opacity-60 lg:block lg:w-32"
      />
      <img
        src={imgDecoBuddy}
        alt=""
        aria-hidden
        className="art-float pointer-events-none absolute right-[4vw] top-[18%] hidden w-20 opacity-55 lg:block lg:w-28"
      />
      <img
        src={imgDecoOrb}
        alt=""
        aria-hidden
        className="art-float-alt pointer-events-none absolute bottom-[14%] right-[8vw] hidden w-16 opacity-45 xl:block xl:w-20"
      />

      <div className="relative z-10 mx-auto grid min-h-screen w-full max-w-6xl items-center gap-10 px-[4vw] py-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
        <section className="hidden lg:block">
          <AppLogo
            showLabel
            framed={false}
            className="mb-10"
            imageClassName="header-logo size-14"
            labelClassName="gamer-display text-2xl text-white"
          />
          <p className="gamer-eyebrow text-[11px] text-teal-300">
            LinkChat · lobby
          </p>
          <h1 className="gamer-display mt-4 max-w-lg text-4xl leading-[1.08] lg:text-5xl">
            Tu equipo, siempre en línea.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-8 text-slate-300 lg:text-lg">
            Canales, chat de voz y videollamadas en un solo servidor. Entra y
            reúne a tu gente.
          </p>
          <div className="mt-10 grid gap-3 text-sm text-slate-200">
            {[
              ['Canales claros', Radio],
              ['Voz y video al instante', Video],
              ['Invitaciones al squad', UsersRound],
            ].map(([feature, Icon]) => (
              <p
                key={feature}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
              >
                <span className="grid size-9 place-items-center rounded-lg bg-[#57f287]/15 text-[#57f287]">
                  <Icon size={17} />
                </span>
                <span className="font-semibold tracking-wide">{feature}</span>
              </p>
            ))}
          </div>
        </section>

        <section className="relative mx-auto w-full max-w-xl rounded-[1.75rem] bg-[#7dd3c0] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.45)] sm:rounded-[2rem] sm:p-3">
          <div className="relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-[#0a1220] p-6 sm:rounded-[1.6rem] sm:p-8">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,212,191,0.1),transparent_45%)]" />

            <div className="relative z-10">
              <button
                type="button"
                className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-400 transition hover:text-teal-200"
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

              <AppLogo
                showLabel
                framed={false}
                className="mb-5 lg:hidden"
                imageClassName="header-logo size-11"
                labelClassName="gamer-display text-lg text-white"
              />

              <p className="gamer-eyebrow text-[11px] text-teal-300">{subtitle}</p>
              <h2 className="gamer-display mt-3 text-3xl sm:text-4xl">{title}</h2>
              <p className="mt-3 leading-7 text-slate-400">{description}</p>

              {notice && isLogin ? (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-teal-300/25 bg-teal-400/10 p-3 text-sm text-teal-100">
                  <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
                  <span>{notice}</span>
                </div>
              ) : null}

              {info ? (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-teal-300/25 bg-teal-400/10 p-3 text-sm text-teal-100">
                  <CheckCircle2 className="mt-0.5 shrink-0" size={18} />
                  <span>{info}</span>
                </div>
              ) : null}

              {error ? (
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-sm text-rose-200">
                  <AlertCircle className="mt-0.5 shrink-0" size={18} />
                  <span>{error}</span>
                </div>
              ) : null}

              <form className="mt-7 grid gap-4" onSubmit={handleSubmit}>
                {isRegister ? (
                  <>
                    <label className={labelClassName}>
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

                    <label className={labelClassName}>
                      Usuario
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
                  <label className={labelClassName}>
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
                  <label className={labelClassName}>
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
                  <label className={labelClassName}>
                    Avatar <span className="font-normal text-slate-500">(opcional)</span>
                    <span className="relative">
                      <ImagePlus className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={19} />
                      <input
                        className="min-h-12 w-full rounded-xl border border-white/15 bg-white/10 py-3 pl-12 pr-4 text-sm font-normal text-white outline-none transition file:mr-3 file:rounded-lg file:border-0 file:bg-teal-400/20 file:px-3 file:py-1 file:font-semibold file:text-teal-100 focus:border-teal-400 focus:ring-4 focus:ring-teal-400/10"
                        type="file"
                        accept="image/*"
                        onChange={(event) => setAvatar(event.target.files?.[0] ?? null)}
                      />
                    </span>
                  </label>
                ) : null}

                {(isVerify || isResetVerify) ? (
                  <label className={labelClassName}>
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
                    <label className={labelClassName}>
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

                    <label className={labelClassName}>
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
                  className="gamer-btn mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#57f287] px-4 text-xs text-slate-950 transition hover:bg-[#7af5a0] focus:outline-none focus:ring-4 focus:ring-[#57f287]/20 disabled:cursor-not-allowed disabled:bg-slate-600 disabled:text-slate-300 sm:text-sm"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <LoaderCircle className="animate-spin" size={20} /> : null}
                  {submitLabel}
                </button>
              </form>

              {isResetVerify ? (
                <p className="mt-4 text-center text-sm text-slate-400">
                  ¿No te llegó el código?{' '}
                  <button
                    type="button"
                    className="font-bold text-teal-300 hover:text-teal-200 hover:underline disabled:opacity-50"
                    onClick={handleResendCode}
                    disabled={isSubmitting}
                  >
                    Reenviar código
                  </button>
                </p>
              ) : null}

              {isLogin ? (
                <p className="mt-4 text-center text-sm text-slate-400">
                  <button
                    type="button"
                    className="font-bold text-teal-300 hover:text-teal-200 hover:underline"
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
                <p className="mt-6 text-center text-sm text-slate-400">
                  {isRegister ? '¿Ya tienes una cuenta?' : '¿Aún no tienes una cuenta?'}{' '}
                  <button
                    type="button"
                    className="font-bold text-teal-300 hover:text-teal-200 hover:underline"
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
            </div>
          </div>
        </section>
      </div>
    </main>
  )
}

export default AuthPage
