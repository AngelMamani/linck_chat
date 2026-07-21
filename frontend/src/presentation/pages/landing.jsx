import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  Download,
  Hash,
  Mic,
  Radio,
  Sparkles,
  UsersRound,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react'
import AppLogo from '../components/app-logo'
import CustomCursor from '../components/custom-cursor'
import heroArt from '../assets/preview-14.png'
import logoImage from '../assets/logo.png'
import imgChill from '../assets/preview-13.png'
import imgStarAstronaut from '../assets/preview-8.png'
import imgThumbs from '../assets/preview-5.png'
import imgPlanet from '../assets/preview-48.png'
import imgAlienStar from '../assets/preview-20.png'
import imgRover from '../assets/preview-40.png'
import imgFishing from '../assets/preview-22.png'
import imgBot from '../assets/bot.png'
import imgMoon from '../assets/preview-35.png'
import imgAlienFloat from '../assets/preview-25.png'
import imgDecoSide from '../assets/preview-9.png'
import imgDecoCrystal from '../assets/preview-17.png'
import imgDecoBuddy from '../assets/preview-21.png'
import imgDecoShip from '../assets/preview-26.png'
import imgDecoOrb from '../assets/preview-32.png'
import imgDecoRocket from '../assets/preview-39.png'
import imgDecoCta from '../assets/preview-47.png'
import imgDecoGlow from '../assets/preview-19.png'
import imgDecoAstro from '../assets/preview-7.png'
import imgDecoWave from '../assets/preview-18.png'
import imgDecoBean from '../assets/preview-23.png'
import imgDecoCube from '../assets/preview-24.png'
import imgDecoRing from '../assets/preview-36.png'
import imgDecoFox from '../assets/preview-38.png'
import imgDecoStar from '../assets/preview-49.png'
import imgDecoMini from '../assets/preview-45_1.png'
import imgDecoDrift from '../assets/preview-28_1.png'
import imgDecoPulse from '../assets/preview-30_1.png'
import imgBotAlt from '../assets/bot2.png'
import landingMusic from '../audio/Beneath the Mask -instrumental version-.mp3'

const APP_DOWNLOAD_URL = '/downloads/LinkChat.apk'

function DecorFloat({ src, className = '', floatClass = 'art-float' }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden
      className={`pointer-events-none select-none object-contain drop-shadow-[0_16px_32px_rgba(0,0,0,0.5)] ${floatClass} ${className}`}
      draggable={false}
    />
  )
}

const showcases = [
  {
    id: 'canales',
    eyebrow: 'Sala · canales',
    title: 'Cada tema, su propio canal',
    description:
      'Separa partidas, charla casual y el caos del equipo. Canales claros, cero ruido: todo queda donde debe estar.',
    image: imgChill,
    imageAlt: 'Astronauta relajado en el espacio',
    shell: 'bg-[#7dd3c0]',
    glow: 'rgba(45,212,191,0.35)',
    floatClass: 'art-float',
    mock: 'canales',
    deco: imgDecoAstro,
  },
  {
    id: 'vivo',
    eyebrow: 'En vivo · voz',
    title: 'Entra cuando quieras, sin necesidad de llamar',
    description:
      'Pasa al chat de voz, prende el video y quédate. La sala siempre está abierta para tu equipo.',
    image: imgStarAstronaut,
    imageAlt: 'Astronauta con una estrella',
    shell: 'bg-[#6ec8e0]',
    glow: 'rgba(56,189,248,0.35)',
    floatClass: 'art-float-alt',
    reverse: true,
    mock: 'voz',
    deco: imgDecoWave,
  },
  {
    id: 'comunidades',
    eyebrow: 'Equipo · servidor',
    title: 'De un dúo a toda una comunidad',
    description:
      'Crea tu servidor, comparte invitaciones y arma la comunidad. Amigos, equipos o fans: tu universo, tus reglas.',
    image: imgThumbs,
    imageAlt: 'Astronauta con pulgar arriba',
    shell: 'bg-[#8bb8f0]',
    glow: 'rgba(96,165,250,0.35)',
    floatClass: 'art-float-slow',
    mock: 'servidor',
    deco: imgDecoBean,
  },
]

const vibeCards = [
  {
    title: 'Explora',
    text: 'Nuevos mundos, nuevas salas.',
    image: imgPlanet,
    alt: 'Planeta con anillos',
  },
  {
    title: 'Únete',
    text: 'Tu equipo, siempre conectado.',
    image: imgAlienStar,
    alt: 'Alien con estrella',
  },
  {
    title: 'Misión',
    text: 'Listo para la siguiente ronda.',
    image: imgRover,
    alt: 'Rover espacial',
  },
  {
    title: 'Botín',
    text: 'Siempre hay algo épico.',
    image: imgFishing,
    alt: 'Alien pescando una estrella',
  },
]

function HeroTiltArt() {
  const frameRef = useRef(null)
  const rafRef = useRef(0)
  const startTimeRef = useRef(0)

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return undefined

    startTimeRef.current = performance.now()

    function tick(now) {
      const elapsed = (now - startTimeRef.current) / 1000
      const floatY = Math.sin(elapsed * ((Math.PI * 2) / 3.2)) * 14
      const floatX = Math.sin(elapsed * ((Math.PI * 2) / 4.8)) * 3

      const frame = frameRef.current
      if (frame) {
        frame.style.transform = `translate3d(${floatX}px, ${floatY}px, 0)`
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <div className="relative flex w-full items-center justify-center">
      <div
        ref={frameRef}
        className="relative inline-block aspect-square w-[65vw] max-w-[600px] will-change-transform"
        style={{ transform: 'translate3d(0px, 0px, 0px)' }}
      >
        <img
          src={heroArt}
          alt="Personajes de LinkChat en el espacio"
          className="pointer-events-none block h-full w-full select-none object-contain"
          draggable={false}
        />
      </div>
    </div>
  )
}

const marqueeWords = [
  'chat de voz',
  'sala',
  'canales',
  'en vivo',
  'videollamada',
  'servidor',
  'invitación',
  'chat directo',
]

function WordLogoMarquee() {
  const items = marqueeWords.flatMap((word) => [word, 'logo'])

  function renderItem(item, key) {
    if (item === 'logo') {
      return (
        <span
          key={key}
          className="inline-flex h-12 w-14 shrink-0 items-center justify-center sm:h-14 sm:w-16"
          aria-hidden
        >
          <img
            src={logoImage}
            alt=""
            className="marquee-logo h-9 w-auto max-w-full object-contain sm:h-11"
            draggable={false}
          />
        </span>
      )
    }

    return (
      <span
        key={key}
        className="gamer-marquee shrink-0 whitespace-nowrap text-3xl leading-none text-white sm:text-4xl lg:text-5xl"
      >
        {item}
      </span>
    )
  }

  return (
    <section
      className="relative z-[5] flex h-[5.5rem] items-center overflow-hidden border-y border-teal-400/20 bg-[#030712] sm:h-[6.5625rem]"
      aria-label="LinkChat en movimiento"
    >
      <DecorFloat
        src={imgDecoCube}
        floatClass="art-float-slow"
        className="absolute left-2 top-1/2 z-20 hidden w-12 -translate-y-1/2 opacity-70 sm:block sm:w-14"
      />
      <DecorFloat
        src={imgDecoPulse}
        floatClass="art-float-alt"
        className="absolute right-2 top-1/2 z-20 hidden w-12 -translate-y-1/2 opacity-70 sm:block sm:w-14"
      />
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          backgroundImage:
            'linear-gradient(90deg, transparent, rgba(87,242,135,0.1), rgba(0,176,244,0.12), transparent)',
        }}
      />
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-[#030712] to-transparent sm:w-24" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-[#030712] to-transparent sm:w-24" />

      {/* Sin gap en el track: -50% queda exacto y no se solapan las copias */}
      <div className="marquee-track flex items-center">
        {[0, 1].map((copy) => (
          <div
            key={copy}
            className="flex shrink-0 items-center gap-10 pr-10 sm:gap-14 sm:pr-14 lg:gap-16 lg:pr-16"
          >
            {items.map((item, index) => renderItem(item, `${copy}-${index}`))}
          </div>
        ))}
      </div>
    </section>
  )
}

function ShowcaseMock({ type }) {
  if (type === 'voz') {
    return (
      <div className="flex h-full min-h-[280px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl shadow-black/40 sm:min-h-[320px]">
        <div className="flex items-center justify-between border-b border-white/5 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="gamer-chip text-[10px] text-teal-300">El equipo</span>
            <ChevronDown size={14} className="text-slate-400" />
          </div>
          <span className="size-2 rounded-full bg-[#57f287] shadow-[0_0_8px_rgba(87,242,135,0.8)]" />
        </div>
        <div className="flex flex-1 gap-0">
          <div className="w-[42%] border-r border-white/5 bg-[#0b1220] p-3 sm:w-[38%]">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Canales de texto
            </p>
            <div className="space-y-1">
              {['# juegos', '# general'].map((channel) => (
                <div
                  key={channel}
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-slate-400"
                >
                  <Hash size={12} className="opacity-60" />
                  {channel.replace('# ', '')}
                </div>
              ))}
            </div>
            <p className="mb-2 mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
              Voz
            </p>
            <div className="rounded-lg bg-teal-400/10 px-2 py-2">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-teal-200">
                <Volume2 size={13} />
                voz-general
              </div>
              {[
                ['Rod', 'bg-rose-400'],
                ['Luna', 'bg-violet-400'],
                ['Kira', 'bg-amber-400'],
              ].map(([name, color]) => (
                <div key={name} className="mb-1.5 flex items-center gap-2 pl-1 last:mb-0">
                  <span className={`size-5 rounded-full ${color}`} />
                  <span className="text-[11px] text-slate-300">{name}</span>
                  <Mic size={10} className="ml-auto text-[#57f287]" />
                </div>
              ))}
            </div>
          </div>
          <div className="relative flex flex-1 flex-col bg-[#0f172a] p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Volume2 size={16} className="text-teal-300" />
              voz-general
            </div>
            <div className="grid flex-1 grid-cols-2 gap-2 content-start">
              {['Rod', 'Luna', 'Kira', 'tú'].map((name, i) => (
                <div
                  key={name}
                  className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#1e293b]/80"
                >
                  <span
                    className={`grid size-10 place-items-center rounded-full text-xs font-bold text-slate-950 ${
                      ['bg-rose-400', 'bg-violet-400', 'bg-amber-400', 'bg-teal-400'][i]
                    }`}
                  >
                    {name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="text-[11px] text-slate-300">{name}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex justify-center gap-2">
              <span className="grid size-9 place-items-center rounded-full bg-white/10 text-white">
                <Mic size={14} />
              </span>
              <span className="grid size-9 place-items-center rounded-full bg-white/10 text-white">
                <Video size={14} />
              </span>
              <span className="grid size-9 place-items-center rounded-full bg-rose-500 text-white">
                <Radio size={14} />
              </span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (type === 'servidor') {
    return (
      <div className="flex h-full min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl shadow-black/40 sm:min-h-[320px]">
        <div className="flex w-14 flex-col items-center gap-3 bg-[#070b14] py-4 sm:w-16">
          {['LC', 'EQ', 'NX', '+'].map((label, i) => (
            <span
              key={label}
              className={`grid size-10 place-items-center rounded-2xl text-xs font-bold transition ${
                i === 0
                  ? 'rounded-xl bg-teal-400 text-slate-950'
                  : i === 3
                    ? 'border border-dashed border-white/20 bg-transparent text-slate-400'
                    : 'bg-[#1e293b] text-slate-200'
              }`}
            >
              {label}
            </span>
          ))}
        </div>
        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <p className="gamer-chip text-[10px] text-teal-300">Servidor</p>
              <h4 className="mt-1 text-lg font-bold text-white">Central LinkChat</h4>
            </div>
            <UsersRound size={18} className="text-slate-400" />
          </div>
          <div className="space-y-2">
            {[
              ['24 en línea', 'Equipo activo ahora'],
              ['Invitación lista', 'Código listo para compartir'],
              ['Roles y permisos', 'Tu sala, tus reglas'],
            ].map(([title, text]) => (
              <div
                key={title}
                className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5"
              >
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="text-xs text-slate-400">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // canales (default)
  return (
    <div className="flex h-full min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#111827] shadow-2xl shadow-black/40 sm:min-h-[320px]">
      <div className="w-[46%] border-r border-white/5 bg-[#0b1220] p-3 sm:w-[40%] sm:p-4">
        <div className="mb-4 flex items-center gap-2">
          <span className="gamer-chip text-[10px] text-teal-300">Ops nocturnas</span>
          <ChevronDown size={14} className="text-slate-400" />
        </div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
          Canales de texto
        </p>
        <div className="space-y-1">
          {[
            ['general', true],
            ['competitivo', false],
            ['clips', false],
            ['random', false],
          ].map(([name, active]) => (
            <div
              key={name}
              className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-xs ${
                active
                  ? 'bg-white/10 font-semibold text-white'
                  : 'text-slate-400 hover:bg-white/5'
              }`}
            >
              <Hash size={12} className="opacity-60" />
              {name}
            </div>
          ))}
        </div>
        <p className="mb-2 mt-4 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
          Voz
        </p>
        <div className="flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-slate-400">
          <Volume2 size={12} className="opacity-60" />
          sala
        </div>
      </div>
      <div className="flex flex-1 flex-col bg-[#0f172a] p-4 sm:p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-white/5 pb-3 text-sm font-semibold text-white">
          <Hash size={16} className="text-slate-400" />
          general
        </div>
        <div className="space-y-3">
          {[
            ['Nova', '¿Quién entra a competitivo?', 'bg-sky-400'],
            ['Ace', 'Yo voy. Voz lista.', 'bg-teal-400'],
            ['Riven', 'Pasa la invitación a la sala', 'bg-fuchsia-400'],
          ].map(([user, msg, color]) => (
            <div key={user} className="flex gap-2.5">
              <span className={`mt-0.5 size-8 shrink-0 rounded-full ${color}`} />
              <div>
                <p className="text-xs font-bold text-white">{user}</p>
                <p className="text-sm leading-5 text-slate-300">{msg}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ShowcaseSection({
  eyebrow,
  title,
  description,
  image,
  imageAlt,
  shell,
  glow,
  floatClass,
  reverse = false,
  mock = 'canales',
  deco,
}) {
  return (
    <section className="relative bg-[#030712] px-[4vw] py-10 text-white sm:py-14 lg:py-16">
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background: `radial-gradient(ellipse at ${reverse ? '80%' : '20%'} 40%, ${glow}, transparent 55%)`,
        }}
      />
      <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(circle,rgba(255,255,255,0.5)_0.6px,transparent_0.8px)] [background-size:18px_18px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />

      <div className={`relative z-10 mx-auto w-full max-w-6xl ${shell} rounded-[1.75rem] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.45)] sm:rounded-[2rem] sm:p-3 lg:rounded-[2.25rem]`}>
        <div className="relative overflow-hidden rounded-[1.35rem] bg-[#0a1220] sm:rounded-[1.6rem] lg:rounded-[1.85rem]">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(45,212,191,0.08),transparent_45%)]" />

          <div className="relative z-10 grid items-center gap-8 p-5 sm:gap-10 sm:p-8 lg:grid-cols-2 lg:gap-12 lg:p-10 xl:p-12">
            <div className={`relative order-2 ${reverse ? 'lg:order-2' : 'lg:order-1'}`}>
              <ShowcaseMock type={mock} />
            </div>

            <div
              className={`order-1 max-w-xl ${
                reverse ? 'lg:order-1 lg:pr-4' : 'lg:order-2 lg:pl-2'
              }`}
            >
              <p className="gamer-eyebrow text-[11px] text-teal-300 sm:text-xs">{eyebrow}</p>
              <h2 className="gamer-display mt-4 text-3xl leading-[1.1] text-white sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
                {title}
              </h2>
              <p className="mt-5 text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
                {description}
              </p>
              <p className="sr-only">{imageAlt}</p>
            </div>
          </div>
        </div>

        {/* Arte 3D al lado del mock, sin tapar títulos */}
        <div
          className={`pointer-events-none absolute z-50 w-24 sm:w-32 lg:w-40 ${
            reverse
              ? '-right-1 bottom-2 sm:-right-3 sm:bottom-4'
              : '-left-1 bottom-2 sm:-left-3 sm:bottom-4'
          }`}
        >
          <img
            src={image}
            alt={imageAlt}
            className={`${floatClass} w-full select-none object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)]`}
            draggable={false}
          />
        </div>

        {deco ? (
          <DecorFloat
            src={deco}
            floatClass={floatClass === 'art-float' ? 'art-float-alt' : 'art-float'}
            className={`absolute z-40 w-16 opacity-80 sm:w-20 lg:w-28 ${
              reverse
                ? '-left-2 top-4 sm:-left-4 sm:top-6'
                : '-right-2 top-4 sm:-right-4 sm:top-6'
            }`}
          />
        ) : null}
      </div>
    </section>
  )
}

function VibeGallery() {
  const [active, setActive] = useState(0)
  const shells = ['bg-[#7dd3c0]', 'bg-[#6ec8e0]', 'bg-[#8bb8f0]', 'bg-[#7dcea0]']

  return (
    <section className="relative bg-[#030712] px-[4vw] py-10 text-white sm:py-14 lg:py-16">
      <div className="pointer-events-none absolute inset-0 opacity-35 [background-image:radial-gradient(circle,rgba(255,255,255,0.45)_0.55px,transparent_0.75px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[50vmin] w-[70vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-teal-400/10 blur-3xl" />

      <div className="relative z-10 mx-auto w-full max-w-6xl">
        <div className="relative mx-auto mb-10 max-w-2xl text-center sm:mb-12">
          <DecorFloat
            src={imgDecoCrystal}
            floatClass="art-float-alt"
            className="absolute -left-8 top-0 hidden w-14 opacity-60 sm:-left-16 sm:block sm:w-20 lg:-left-24 lg:w-24"
          />
          <DecorFloat
            src={imgDecoBuddy}
            floatClass="art-float"
            className="absolute -right-8 top-2 hidden w-14 opacity-60 sm:-right-16 sm:block sm:w-20 lg:-right-24 lg:w-24"
          />
          <p className="gamer-eyebrow inline-flex items-center gap-2 text-[11px] text-teal-300 sm:text-xs">
            <Sparkles size={14} /> Universo · vibra
          </p>
          <h2 className="gamer-display mt-4 text-3xl sm:text-4xl lg:text-5xl">
            Dinámico. Visual. Épico.
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-400 sm:text-lg">
            Elige tu modo, arma el equipo y siente cómo prende la sala.
          </p>
        </div>

        <div className={`relative ${shells[active]} rounded-[1.75rem] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.45)] sm:rounded-[2rem] sm:p-3`}>
          <div className="relative overflow-hidden rounded-[1.35rem] bg-[#0a1220] sm:rounded-[1.6rem]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(45,212,191,0.1),transparent_50%)]" />

            <div className="relative z-10 grid gap-6 p-5 sm:gap-8 sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:p-10">
              <div className="grid grid-cols-2 gap-3">
                {vibeCards.map((card, index) => {
                  const isActive = active === index
                  return (
                    <button
                      key={card.title}
                      type="button"
                      onMouseEnter={() => setActive(index)}
                      onFocus={() => setActive(index)}
                      onClick={() => setActive(index)}
                      className={`group rounded-2xl border p-3 text-center transition duration-300 sm:p-4 ${
                        isActive
                          ? 'border-teal-300/50 bg-teal-400/10 shadow-[0_0_30px_rgba(87,242,135,0.12)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-cyan-400/30 hover:bg-white/[0.06]'
                      }`}
                    >
                      <div
                        className={`mb-3 flex h-20 items-center justify-center transition duration-500 sm:h-24 ${
                          isActive ? 'scale-110' : 'scale-95 opacity-80 group-hover:scale-100 group-hover:opacity-100'
                        }`}
                      >
                        <img
                          src={card.image}
                          alt={card.alt}
                          className="max-h-16 w-auto object-contain drop-shadow-xl sm:max-h-20"
                          draggable={false}
                        />
                      </div>
                      <h3 className="gamer-display text-center text-xs text-white sm:text-base">
                        {card.title}
                      </h3>
                    </button>
                  )
                })}
              </div>

              <div className="relative flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#111827]/80 p-6 sm:min-h-[300px]">
                <DecorFloat
                  src={imgMoon}
                  floatClass="art-float-slow"
                  className="absolute left-3 top-3 w-11 opacity-40 sm:left-4 sm:top-4 sm:w-14"
                />
                <DecorFloat
                  src={imgDecoOrb}
                  floatClass="art-float-alt"
                  className="absolute bottom-3 right-3 w-12 opacity-40 sm:bottom-4 sm:right-4 sm:w-16"
                />
                <img
                  src={vibeCards[active].image}
                  alt={vibeCards[active].alt}
                  className="art-float relative z-10 h-36 w-auto object-contain drop-shadow-[0_25px_50px_rgba(0,0,0,0.55)] sm:h-48"
                  draggable={false}
                />
                <div className="relative z-10 mt-5 text-center">
                  <h3 className="gamer-display text-base text-white sm:text-lg">
                    {vibeCards[active].title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 sm:text-base">
                    {vibeCards[active].text}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <DecorFloat
          src={imgDecoFox}
          floatClass="art-float"
          className="absolute -bottom-5 left-1/2 z-50 hidden w-16 -translate-x-1/2 opacity-80 sm:block sm:w-20"
        />
      </div>
    </section>
  )
}

const INVITE_CODE_EXAMPLES = ['a1b2c3d4', 'sala-2026', 'link-chat', 'nocturna']

function useTypingPlaceholder(examples, enabled) {
  const [text, setText] = useState('')
  const indexRef = useRef(0)
  const charRef = useRef(0)
  const deletingRef = useRef(false)

  useEffect(() => {
    if (!enabled) {
      setText('')
      return undefined
    }

    indexRef.current = 0
    charRef.current = 0
    deletingRef.current = false

    let timeoutId = 0

    function tick() {
      const full = examples[indexRef.current % examples.length]

      if (!deletingRef.current) {
        charRef.current += 1
        setText(full.slice(0, charRef.current))

        if (charRef.current >= full.length) {
          deletingRef.current = true
          timeoutId = window.setTimeout(tick, 1400)
          return
        }

        timeoutId = window.setTimeout(tick, 90)
        return
      }

      charRef.current -= 1
      setText(full.slice(0, Math.max(0, charRef.current)))

      if (charRef.current <= 0) {
        deletingRef.current = false
        indexRef.current += 1
        timeoutId = window.setTimeout(tick, 400)
        return
      }

      timeoutId = window.setTimeout(tick, 45)
    }

    timeoutId = window.setTimeout(tick, 500)

    return () => window.clearTimeout(timeoutId)
  }, [enabled, examples])

  return text
}

function LandingPage({ currentUser, onJoinInvite, onLogin, onRegister, onEnterApp }) {
  const [inviteCode, setInviteCode] = useState('')
  const [inviteFocused, setInviteFocused] = useState(false)
  const [musicOn, setMusicOn] = useState(true)
  const heroRef = useRef(null)
  const audioRef = useRef(null)
  const typingPlaceholder = useTypingPlaceholder(
    INVITE_CODE_EXAMPLES,
    !inviteCode && !inviteFocused,
  )

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return undefined

    audio.loop = true
    audio.volume = 0.4

    async function tryPlay() {
      if (!musicOn || !audioRef.current) return
      try {
        await audioRef.current.play()
      } catch {
        // Autoplay bloqueado hasta la primera interacción
      }
    }

    function unlockOnGesture() {
      if (!musicOn) return
      tryPlay()
    }

    if (musicOn) {
      tryPlay()
    } else {
      audio.pause()
    }

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true })
    window.addEventListener('keydown', unlockOnGesture)

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture)
      window.removeEventListener('keydown', unlockOnGesture)
      audio.pause()
    }
  }, [musicOn])

  function handleJoinInvite(event) {
    event.preventDefault()

    const cleanCode = inviteCode.trim()
    if (!cleanCode) return

    onJoinInvite(cleanCode)
  }

  function toggleMusic() {
    setMusicOn((prev) => !prev)
  }

  return (
    <main className="landing-gamer relative overflow-hidden bg-[#030712] text-white">
      <audio
        ref={audioRef}
        src={landingMusic}
        loop
        preload="auto"
        playsInline
      />

      <section ref={heroRef} className="relative min-h-screen overflow-hidden bg-[#030712]">
        {/* Profundidad espacial */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(14,165,233,0.14),transparent_45%),radial-gradient(ellipse_at_80%_40%,rgba(20,184,166,0.1),transparent_40%),radial-gradient(ellipse_at_15%_55%,rgba(37,99,235,0.12),transparent_42%),radial-gradient(ellipse_at_50%_100%,rgba(2,6,23,0.95),transparent_55%)]" />

        <div
          className="galaxy-drift pointer-events-none absolute left-1/2 top-[32%] h-[42vh] w-[140vw] -translate-x-1/2 opacity-60"
          style={{
            background:
              'radial-gradient(ellipse 70% 45% at 50% 50%, rgba(255,255,255,0.14) 0%, rgba(186,230,253,0.08) 22%, rgba(45,212,191,0.05) 40%, transparent 70%)',
            filter: 'blur(18px)',
          }}
        />

        <div className="nebula-breathe pointer-events-none absolute -left-[10%] top-[18%] h-[48vmin] w-[48vmin] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.18),transparent_68%)] blur-3xl" />
        <div className="nebula-breathe pointer-events-none absolute -right-[8%] top-[40%] h-[42vmin] w-[42vmin] rounded-full bg-[radial-gradient(circle,rgba(45,212,191,0.14),transparent_70%)] blur-3xl [animation-delay:2.5s]" />
        <div className="pointer-events-none absolute left-[35%] top-[8%] h-[28vmin] w-[28vmin] rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.1),transparent_72%)] blur-2xl" />

        <div className="pointer-events-none absolute inset-0 opacity-[0.55] [background-image:radial-gradient(circle,rgba(255,255,255,0.7)_0.55px,transparent_0.75px)] [background-size:4px_4px] [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_78%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.28] [background-image:radial-gradient(circle,rgba(186,230,253,0.8)_0.7px,transparent_1px)] [background-size:18px_18px] [background-position:6px_10px] [mask-image:radial-gradient(ellipse_at_60%_40%,black,transparent_75%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-[0.18] [background-image:radial-gradient(circle,rgba(255,255,255,0.9)_1px,transparent_1.4px)] [background-size:46px_46px] [background-position:12px_22px] [mask-image:radial-gradient(ellipse_at_40%_30%,black,transparent_70%)]" />

        <div className="pointer-events-none absolute left-1/2 top-[18%] h-[52vmax] w-[52vmax] -translate-x-1/2 rounded-full border border-white/[0.05]" />
        <div className="pointer-events-none absolute left-1/2 top-[22%] h-[38vmax] w-[38vmax] -translate-x-1/2 rounded-full border border-teal-300/[0.09]" />
        <div className="pointer-events-none absolute left-1/2 top-[26%] h-[24vmax] w-[24vmax] -translate-x-1/2 rounded-full border border-sky-200/[0.05]" />

        <CustomCursor scopeRef={heroRef} />

        {/* Decoraciones en esquinas — sin tapar el centro */}
        <DecorFloat
          src={imgDecoSide}
          floatClass="art-float-slow"
          className="absolute bottom-[12%] left-[2vw] z-[5] hidden w-20 opacity-70 sm:block sm:w-28 lg:w-36"
        />
        <DecorFloat
          src={imgAlienFloat}
          floatClass="art-float-alt"
          className="absolute right-[3vw] top-[28%] z-[5] hidden w-16 opacity-65 sm:block sm:w-24 lg:w-28"
        />
        <DecorFloat
          src={imgDecoGlow}
          floatClass="art-float"
          className="absolute bottom-[18%] right-[6vw] z-[5] hidden w-14 opacity-50 lg:block lg:w-20"
        />
        <DecorFloat
          src={imgDecoRing}
          floatClass="art-float-slow"
          className="absolute left-[8vw] top-[22%] z-[5] hidden w-12 opacity-45 lg:block lg:w-16"
        />

        <div className="galaxy-twinkle pointer-events-none absolute left-[10%] top-[20%] size-1.5 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.85)]" />
        <div className="galaxy-twinkle-slow pointer-events-none absolute right-[16%] top-[26%] size-1 rounded-full bg-teal-100 shadow-[0_0_10px_rgba(45,212,191,0.9)] [animation-delay:0.8s]" />
        <div className="galaxy-twinkle pointer-events-none absolute left-[18%] top-[48%] size-1 rounded-full bg-white/80 [animation-delay:1.4s]" />
        <div className="galaxy-twinkle-slow pointer-events-none absolute right-[12%] top-[56%] size-1.5 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.75)] [animation-delay:0.4s]" />
        <div className="galaxy-twinkle pointer-events-none absolute left-[8%] top-[72%] size-1 rounded-full bg-sky-100/80 [animation-delay:2s]" />
        <div className="galaxy-twinkle-slow pointer-events-none absolute right-[22%] top-[18%] size-1 rounded-full bg-white/70 [animation-delay:1.1s]" />
        <div className="galaxy-twinkle pointer-events-none absolute left-[42%] top-[16%] size-1 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.7)] [animation-delay:0.6s]" />
        <div className="galaxy-twinkle-slow pointer-events-none absolute right-[38%] top-[68%] size-1 rounded-full bg-teal-50/70 [animation-delay:1.8s]" />
        <div className="galaxy-twinkle pointer-events-none absolute left-[70%] top-[42%] size-1 rounded-full bg-white/65 [animation-delay:2.4s]" />
        <div className="galaxy-twinkle-slow pointer-events-none absolute left-[28%] top-[34%] size-[3px] rounded-full bg-white shadow-[0_0_14px_rgba(255,255,255,0.9)] [animation-delay:0.2s]" />

        <div className="pointer-events-none absolute right-[28%] top-[22%] size-3 opacity-50">
          <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-white to-transparent" />
          <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-white to-transparent" />
        </div>
        <div className="pointer-events-none absolute left-[24%] top-[62%] size-2.5 opacity-35">
          <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-teal-100 to-transparent" />
          <span className="absolute top-1/2 left-0 h-px w-full -translate-y-1/2 bg-gradient-to-r from-transparent via-teal-100 to-transparent" />
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[40%] bg-gradient-to-t from-[#030712] via-[#030712]/70 to-transparent" />
        <div className="pointer-events-none absolute left-[4vw] top-[28%] hidden h-28 w-px bg-gradient-to-b from-transparent via-white/20 to-transparent lg:block" />
        <div className="pointer-events-none absolute right-[4vw] top-[34%] hidden h-36 w-px bg-gradient-to-b from-transparent via-teal-300/25 to-transparent lg:block" />
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-teal-400/15 to-transparent" />

        <header className="absolute inset-x-0 top-0 z-20 flex h-[72px] w-full items-center justify-between gap-3 px-[4vw] sm:h-[88px] lg:h-[100px]">
          <a
            href="/"
            className="inline-flex min-w-0 shrink items-center"
            aria-label="LinkChat inicio"
          >
            <AppLogo
              showLabel
              framed={false}
              className="min-w-0"
              imageClassName="header-logo size-10 sm:size-11 lg:size-12"
              labelClassName="gamer-display truncate text-base text-white sm:text-lg lg:text-[1.35rem]"
            />
          </a>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              className="gamer-btn inline-flex size-9 items-center justify-center rounded-full border border-teal-400/30 bg-teal-400/10 text-teal-100 transition hover:bg-teal-400/20 sm:size-10"
              onClick={toggleMusic}
              aria-label={musicOn ? 'Silenciar música' : 'Activar música'}
              title={musicOn ? 'Silenciar' : 'Música'}
            >
              {musicOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>

            <a
              href={APP_DOWNLOAD_URL}
              download="LinkChat.apk"
              className="gamer-btn inline-flex items-center gap-1.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-2.5 py-2 text-[10px] text-teal-100 transition hover:bg-teal-400/20 sm:gap-2 sm:px-4 sm:py-2.5 sm:text-xs"
            >
              <Download className="size-3.5 shrink-0 sm:size-4" aria-hidden />
              <span>Descargar</span>
            </a>

            {currentUser ? (
              <button
                type="button"
                className="gamer-btn rounded-full bg-[#57f287] px-3 py-2 text-[10px] text-slate-950 transition hover:bg-[#7af5a0] sm:px-5 sm:py-2.5 sm:text-xs"
                onClick={onEnterApp}
              >
                <span className="sm:hidden">Jugar</span>
                <span className="hidden sm:inline">Abrir sala</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="gamer-btn rounded-full px-2.5 py-2 text-[10px] text-white transition hover:bg-white/10 sm:px-4 sm:py-2.5 sm:text-xs"
                  onClick={onLogin}
                >
                  <span className="sm:hidden">Entrar</span>
                  <span className="hidden sm:inline">Iniciar sesión</span>
                </button>
                <button
                  type="button"
                  className="gamer-btn rounded-full bg-white px-3 py-2 text-[10px] text-slate-950 transition hover:bg-teal-50 sm:px-5 sm:py-2.5 sm:text-xs"
                  onClick={onRegister}
                >
                  <span className="sm:hidden">Unirme</span>
                  <span className="hidden sm:inline">Crear cuenta</span>
                </button>
              </>
            )}
          </div>
        </header>

        <div className="relative z-10 flex min-h-screen w-full justify-center px-[4vw] pb-16 pt-[120px] sm:pt-[140px] lg:pt-[160px]">
          <div className="relative flex w-full max-w-5xl flex-col items-center">
            <div className="relative z-20 inline-flex items-center gap-3">
              <span className="h-px w-6 bg-gradient-to-r from-transparent to-[#57f287]/60 sm:w-10" />
              <p className="gamer-eyebrow text-[10px] text-teal-200 sm:text-[11px]">
                En línea · equipo listo
              </p>
              <span className="h-px w-6 bg-gradient-to-l from-transparent to-[#00b0f4]/60 sm:w-10" />
            </div>

            <h1 className="gamer-display pointer-events-none relative z-10 mt-8 text-center text-[clamp(3.2rem,13vw,7.2rem)] leading-none text-white sm:mt-10">
              Link
              <span className="relative inline-block">
                C
                <span
                  aria-hidden
                  className="absolute left-1/2 top-[14%] size-2.5 -translate-x-1/2 rotate-45 bg-[#57f287] shadow-[0_0_16px_rgba(87,242,135,0.95)] sm:size-3"
                />
              </span>
              hat
            </h1>

            <div className="relative z-10 -mt-6 translate-y-8 sm:-mt-10 sm:translate-y-12 lg:-mt-12 lg:translate-y-16">
              <div className="pointer-events-none absolute left-1/2 top-[72%] h-28 w-[75%] -translate-x-1/2 rounded-full bg-blue-500/30 blur-3xl sm:h-36" />
              <div className="pointer-events-none absolute left-1/2 top-[78%] h-20 w-[55%] -translate-x-1/2 rounded-full bg-teal-400/20 blur-2xl" />
              <div className="pointer-events-none absolute left-1/2 top-[88%] h-px w-[55%] -translate-x-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
              <HeroTiltArt />
            </div>
          </div>
        </div>
      </section>

      <WordLogoMarquee />

      {/* Bloques estilo Discord */}
      {showcases.map((item) => (
        <ShowcaseSection key={item.id} {...item} />
      ))}

      <VibeGallery />

      {/* Invitación */}
      <section
        id="como-funciona"
        className="relative bg-[#030712] px-[4vw] py-10 text-white sm:py-14 lg:py-16"
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_70%_30%,rgba(45,212,191,0.14),transparent_50%),radial-gradient(ellipse_at_20%_80%,rgba(56,189,248,0.1),transparent_45%)]" />
        <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(circle,rgba(255,255,255,0.5)_0.55px,transparent_0.75px)] [background-size:16px_16px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />

        <div className="relative z-10 mx-auto w-full max-w-6xl rounded-[1.75rem] bg-[#7dd3c0] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.45)] sm:rounded-[2rem] sm:p-3">
          <div className="relative overflow-hidden rounded-[1.35rem] bg-[#0a1220] sm:rounded-[1.6rem]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(45,212,191,0.1),transparent_45%)]" />

            <div className="relative z-10 grid items-center gap-8 p-5 sm:gap-10 sm:p-8 lg:grid-cols-2 lg:p-10 xl:p-12">
              <div className="order-2 lg:order-1">
                <p className="gamer-eyebrow text-[11px] text-teal-300 sm:text-xs">
                  Código de invitación · entra ya
                </p>
                <h2 className="gamer-display mt-4 text-3xl leading-[1.1] sm:text-4xl lg:text-[2.75rem]">
                  ¿Tienes una invitación?
                </h2>
                <p className="mt-5 text-base leading-7 text-slate-300 sm:text-lg sm:leading-8">
                  Pega el código, entra a la sala y únete al equipo. Teletransporte
                  directo a tu servidor.
                </p>

                <div className="mt-8 grid gap-3">
                  {[
                    ['01', 'Ingresa tu código de invitación', Hash],
                    ['02', 'Inicia sesión o crea tu cuenta', UsersRound],
                    ['03', 'Entra al servidor y empieza', Radio],
                  ].map(([number, text, Icon]) => (
                    <div
                      key={number}
                      className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 transition hover:border-teal-300/40 hover:bg-teal-400/5"
                    >
                      <span className="gamer-chip grid size-10 shrink-0 place-items-center rounded-lg bg-[#57f287] text-xs font-bold text-slate-950">
                        {number}
                      </span>
                      <p className="flex-1 text-sm font-semibold tracking-wide text-slate-200 sm:text-base">
                        {text}
                      </p>
                      <Icon className="size-5 text-teal-300/80" aria-hidden />
                    </div>
                  ))}
                </div>
              </div>

              <form
                className="order-1 relative rounded-2xl border border-white/10 bg-[#111827] p-6 shadow-2xl shadow-black/40 sm:p-8 lg:order-2"
                onSubmit={handleJoinInvite}
              >
                <div className="relative z-10">
                  <span className="grid size-12 place-items-center rounded-2xl bg-[#57f287] text-slate-950">
                    <Video size={22} />
                  </span>
                  <h3 className="gamer-display mt-5 text-xl sm:text-2xl">Únete a la sala</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-300 sm:text-base">
                    Usa el código que te pasaron y ábrete paso a tu nueva comunidad.
                  </p>
                  {currentUser ? (
                    <p className="mt-5 rounded-xl border border-teal-300/20 bg-teal-300/10 p-3 text-sm text-teal-100">
                      Sesión activa: entrarás como <strong>@{currentUser.username}</strong>.
                    </p>
                  ) : null}
                  <label className="mt-6 grid gap-2 text-sm font-semibold text-slate-200 sm:mt-7">
                    Código de invitación
                    <span className="relative block">
                      <input
                        className="invite-code-input min-h-12 w-full rounded-xl border border-white/15 bg-white/10 px-4 font-mono text-base tracking-wider text-white outline-none transition focus:border-teal-400 focus:ring-4 focus:ring-teal-400/10"
                        type="text"
                        value={inviteCode}
                        onChange={(event) => setInviteCode(event.target.value)}
                        onFocus={() => setInviteFocused(true)}
                        onBlur={() => setInviteFocused(false)}
                        aria-label="Código de invitación"
                        required
                      />
                      {!inviteCode && !inviteFocused ? (
                        <span
                          className="pointer-events-none absolute inset-y-0 left-4 flex items-center font-mono text-base tracking-wider text-slate-500"
                          aria-hidden
                        >
                          {typingPlaceholder}
                          <span className="invite-caret ml-0.5 inline-block h-5 w-[2px] bg-teal-300" />
                        </span>
                      ) : null}
                    </span>
                  </label>
                  <button
                    type="submit"
                    className="gamer-btn mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#57f287] px-5 text-xs text-slate-950 transition hover:bg-[#7af5a0] disabled:cursor-not-allowed disabled:bg-slate-600 sm:text-sm"
                    disabled={!inviteCode.trim()}
                  >
                    Continuar
                    <ArrowRight size={19} />
                  </button>
                </div>
              </form>
            </div>
          </div>

          <img
            src={imgBot}
            alt="Bot de LinkChat"
            className="art-float pointer-events-none absolute -bottom-3 -left-2 z-50 w-24 select-none drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] sm:-bottom-4 sm:-left-3 sm:w-32 lg:w-36"
            draggable={false}
          />
          <DecorFloat
            src={imgDecoShip}
            floatClass="art-float-alt"
            className="absolute -bottom-2 -right-2 z-50 w-20 sm:-bottom-3 sm:-right-3 sm:w-28 lg:w-32"
          />
          <DecorFloat
            src={imgDecoRocket}
            floatClass="art-float-slow"
            className="absolute -top-6 right-[18%] z-50 hidden w-16 opacity-80 sm:block sm:w-20 lg:w-24"
          />
          <DecorFloat
            src={imgBotAlt}
            floatClass="art-float-alt"
            className="absolute -top-5 left-[22%] z-50 hidden w-14 opacity-75 sm:block sm:w-16 lg:w-20"
          />
        </div>
      </section>

      {/* CTA final */}
      <section className="relative bg-[#030712] px-[4vw] py-10 sm:py-14 lg:py-16">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(87,242,135,0.12),transparent_55%)]" />

        <div className="relative z-10 mx-auto w-full max-w-6xl rounded-[1.75rem] bg-[#6ec8e0] p-2 shadow-[0_30px_80px_rgba(0,0,0,0.45)] sm:rounded-[2rem] sm:p-3">
          <div className="relative overflow-hidden rounded-[1.35rem] bg-[#0a1220] sm:rounded-[1.6rem]">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_right,rgba(56,189,248,0.12),transparent_50%)]" />

            <div className="relative z-10 flex flex-col items-center gap-8 px-6 py-10 text-center sm:px-10 sm:py-12 lg:flex-row lg:justify-between lg:px-14 lg:py-14 lg:pr-28 lg:text-left">
              <div className="max-w-xl">
                <p className="gamer-eyebrow text-[11px] text-teal-300 sm:text-xs">
                  Última llamada · entra
                </p>
                <h2 className="gamer-display mt-4 text-2xl sm:text-3xl lg:text-4xl">
                  ¿Listo para la siguiente ronda?
                </h2>
                <p className="mt-3 text-base text-slate-400 sm:text-lg">
                  Crea tu cuenta, descarga la app y reúne a tu equipo.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 lg:justify-end">
                <button
                  type="button"
                  className="gamer-btn inline-flex min-h-12 items-center gap-2 rounded-full bg-[#57f287] px-6 text-xs text-slate-950 transition hover:bg-[#7af5a0] sm:text-sm"
                  onClick={currentUser ? onEnterApp : onRegister}
                >
                  {currentUser ? 'Abrir sala' : 'Crear cuenta'}
                  <ArrowRight size={18} />
                </button>
                <a
                  href={APP_DOWNLOAD_URL}
                  download="LinkChat.apk"
                  className="gamer-btn inline-flex min-h-12 items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-6 text-xs text-teal-100 transition hover:bg-teal-400/20 sm:text-sm"
                >
                  <Download size={18} />
                  Descargar
                </a>
              </div>
            </div>
          </div>

          <DecorFloat
            src={imgDecoCta}
            floatClass="art-float"
            className="absolute -bottom-3 -right-2 z-50 w-20 sm:-bottom-4 sm:-right-3 sm:w-28"
          />
          <DecorFloat
            src={imgDecoDrift}
            floatClass="art-float-alt"
            className="absolute -bottom-2 -left-2 z-50 hidden w-16 sm:block sm:w-20 lg:w-24"
          />
        </div>
      </section>

      <footer className="relative overflow-visible border-t border-white/5 bg-[#030712] px-[4vw] py-10">
        <DecorFloat
          src={imgDecoStar}
          floatClass="art-float-slow"
          className="absolute bottom-2 left-[4vw] hidden w-12 opacity-50 sm:block sm:w-16"
        />
        <DecorFloat
          src={imgDecoMini}
          floatClass="art-float"
          className="absolute bottom-2 right-[4vw] hidden w-12 opacity-50 sm:block sm:w-16"
        />
        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
          <AppLogo
            showLabel
            framed={false}
            imageClassName="header-logo size-10"
            labelClassName="gamer-display text-base text-white"
          />
          <div className="flex flex-col items-center gap-2 sm:items-end">
            <p className="gamer-chip text-center text-[11px] text-slate-500 sm:text-right">
              Equipo · canales · acción en tiempo real
            </p>
            <p className="text-center text-xs text-slate-600 sm:text-right">
              © {new Date().getFullYear()} LinkChat
            </p>
          </div>
        </div>
      </footer>
    </main>
  )
}

export default LandingPage
