import { useEffect, useRef, useState } from 'react'

const SPOT_EASE = 0.55

/**
 * Spotlight / linterna solo dentro de `scopeRef` (sección hero).
 * Degradado amplio y suave; desktop only.
 */
function CustomCursor({ scopeRef }) {
  const spotRef = useRef(null)
  const mouseRef = useRef({ x: 0, y: 0 })
  const spotPosRef = useRef({ x: 0, y: 0 })
  const activeRef = useRef(false)
  const seededRef = useRef(false)
  const rafRef = useRef(0)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!finePointer || reduceMotion) return undefined

    setEnabled(true)

    function isInsideScope(clientX, clientY) {
      const scope = scopeRef?.current
      if (!scope) return false
      const rect = scope.getBoundingClientRect()
      return (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      )
    }

    function toLocal(clientX, clientY) {
      const scope = scopeRef?.current
      if (!scope) return { x: 0, y: 0 }
      const rect = scope.getBoundingClientRect()
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      }
    }

    function onPointerMove(event) {
      const inside = isInsideScope(event.clientX, event.clientY)
      activeRef.current = inside

      if (!inside) return

      const local = toLocal(event.clientX, event.clientY)
      mouseRef.current = local

      if (!seededRef.current) {
        spotPosRef.current = { ...local }
        seededRef.current = true
      }
    }

    function onPointerLeaveWindow() {
      activeRef.current = false
      seededRef.current = false
    }

    function tick() {
      const spot = spotPosRef.current
      const mouse = mouseRef.current

      if (activeRef.current) {
        spot.x += (mouse.x - spot.x) * SPOT_EASE
        spot.y += (mouse.y - spot.y) * SPOT_EASE
      }

      const spotEl = spotRef.current
      if (spotEl) {
        spotEl.style.opacity = activeRef.current ? '1' : '0'
        spotEl.style.transform = `translate3d(${spot.x}px, ${spot.y}px, 0) translate(-50%, -50%)`
      }

      rafRef.current = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.documentElement.addEventListener('mouseleave', onPointerLeaveWindow)
    rafRef.current = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('pointermove', onPointerMove)
      document.documentElement.removeEventListener('mouseleave', onPointerLeaveWindow)
      setEnabled(false)
    }
  }, [scopeRef])

  if (!enabled) return null

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
      aria-hidden
    >
      <div
        ref={spotRef}
        className="absolute top-0 left-0 opacity-0 transition-opacity duration-500 ease-out"
        style={{
          width: 'min(120vw, 1180px)',
          height: 'min(120vw, 1180px)',
          borderRadius: '50%',
          background: [
            'radial-gradient(circle closest-side,',
            'rgba(255,255,255,0.34) 0%,',
            'rgba(255,255,255,0.22) 10%,',
            'rgba(224,242,254,0.16) 20%,',
            'rgba(165,243,252,0.12) 32%,',
            'rgba(45,212,191,0.09) 46%,',
            'rgba(45,212,191,0.045) 60%,',
            'rgba(15,23,42,0.02) 76%,',
            'transparent 100%)',
          ].join(' '),
          willChange: 'transform, opacity',
          filter: 'blur(3px)',
        }}
      />
    </div>
  )
}

export default CustomCursor
