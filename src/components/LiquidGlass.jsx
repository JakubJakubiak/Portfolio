import { useEffect, useId, useRef, useState } from 'react'

// Liquid glass surface: the backdrop is refracted through an SVG displacement
// map (bent rim + per-channel chromatic split), lit by a rim that leans toward
// the pointer, and the body wobbles on damped springs.
//
// SVG filters inside backdrop-filter only work in Chromium. Other engines get
// the same rim, light and springs over a plain blurred backdrop.

const svgBackdrop =
  typeof navigator !== 'undefined' &&
  /Chrome\/\d+/.test(navigator.userAgent) &&
  !/Firefox|FxiOS/.test(navigator.userAgent)

const reduced = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

// Displacement map for a rounded box. Inside the bezel the sample point is
// pulled inward along the edge normal, so the rim magnifies and bends what
// is behind it; the flat centre passes the backdrop through untouched.
function buildMap(w, h, radius, bezel) {
  const k = Math.min(1, 640 / Math.max(w, h))
  const W = Math.max(2, Math.round(w * k))
  const H = Math.max(2, Math.round(h * k))
  const r = Math.min(radius, w / 2, h / 2) * k
  const b = Math.max(1, Math.min(bezel, w / 2, h / 2) * k)
  const cx = W / 2
  const cy = H / 2
  const hx = cx - r
  const hy = cy - r

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(W, H)
  const px = img.data

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x + 0.5 - cx
      const dy = y + 0.5 - cy
      const sx = dx < 0 ? -1 : 1
      const sy = dy < 0 ? -1 : 1
      const qx = Math.abs(dx) - hx
      const qy = Math.abs(dy) - hy

      let d
      let nx
      let ny
      if (qx > 0 && qy > 0) {
        const l = Math.hypot(qx, qy)
        d = l - r
        nx = qx / l
        ny = qy / l
      } else if (qx > qy) {
        d = qx - r
        nx = 1
        ny = 0
      } else {
        d = qy - r
        nx = 0
        ny = 1
      }

      const depth = -d
      let m = 0
      if (depth <= 0) m = 1
      else if (depth < b) {
        const s = 1 - depth / b
        // Steep at the very edge, easing into the flat face: a convex lip.
        m = 1 - Math.sqrt(1 - s * s)
      }

      const i = (y * W + x) * 4
      px[i] = 128 - nx * sx * m * 127
      px[i + 1] = 128 - ny * sy * m * 127
      px[i + 2] = 128
      px[i + 3] = 255
    }
  }

  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL()
}

function rubber(offset, limit) {
  const a = Math.abs(offset)
  return Math.sign(offset) * limit * (1 - 1 / ((a * 0.55) / limit + 1))
}

// Damped springs; X and Y run out of phase so a released drop wobbles.
const SPRING = {
  x: { omega: 17, zeta: 0.42 },
  y: { omega: 12, zeta: 0.34 },
  s: { omega: 16, zeta: 0.6 },
}

function step(sp, cfg, dt) {
  const a = -cfg.omega * cfg.omega * (sp.p - sp.t) - 2 * cfg.zeta * cfg.omega * sp.v
  sp.v += a * dt
  sp.p += sp.v * dt
  return Math.abs(sp.p - sp.t) > 0.0005 || Math.abs(sp.v) > 0.005
}

export default function LiquidGlass({
  as: Tag = 'div',
  radius = 999,
  bezel = 14,
  refraction = 1,
  // false: skip the SVG bend and use a plain blurred backdrop (smooth at any DPR).
  refract = true,
  dispersion = 0.14,
  frost = 0.6,
  tint,
  elastic = true,
  // 'light': white rim lit from the pointer. 'edge': rim tinted by the colours behind it.
  rim = 'light',
  // false: a still pane, no pointer light, wobble or press flash.
  interactive = true,
  className = '',
  style,
  children,
  ref,
  ...rest
}) {
  const hostRef = useRef(null)
  const setRef = (node) => {
    hostRef.current = node
    if (typeof ref === 'function') ref(node)
    else if (ref) ref.current = node
  }
  const id = `lg${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const [map, setMap] = useState(null)

  // Rebuild the displacement map whenever the surface changes size.
  useEffect(() => {
    const host = hostRef.current
    if (!host || !svgBackdrop || !refract) return undefined

    let last = ''
    let timer = 0
    const rebuild = () => {
      const w = Math.round(host.offsetWidth)
      const h = Math.round(host.offsetHeight)
      const key = `${w}x${h}`
      if (!w || !h || key === last) return
      last = key
      setMap({ w, h, url: buildMap(w, h, radius, bezel) })
    }

    rebuild()
    const ro = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(rebuild, 80)
    })
    ro.observe(host)
    return () => {
      ro.disconnect()
      clearTimeout(timer)
    }
  }, [radius, bezel, refract])

  // Pointer light and spring body.
  useEffect(() => {
    const host = hostRef.current
    if (!host || !interactive) return undefined

    const sp = { x: { p: 0, v: 0, t: 0 }, y: { p: 0, v: 0, t: 0 }, s: { p: 1, v: 0, t: 1 } }
    const springy = elastic && !reduced()
    let raf = 0
    let last = 0

    const apply = () => {
      const w = host.offsetWidth || 1
      const h = host.offsetHeight || 1
      const ax = Math.abs(sp.x.p) / w
      const ay = Math.abs(sp.y.p) / h
      const sx = sp.s.p * (1 + ax * 0.9 - ay * 0.35)
      const sy = sp.s.p * (1 + ay * 0.9 - ax * 0.35)
      host.style.transform = `translate(${sp.x.p.toFixed(2)}px, ${sp.y.p.toFixed(2)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`
    }

    const tick = (now) => {
      const dt = Math.min(1 / 30, last ? (now - last) / 1000 : 1 / 60)
      last = now
      const moving =
        step(sp.x, SPRING.x, dt) | step(sp.y, SPRING.y, dt) | step(sp.s, SPRING.s, dt)
      apply()
      if (moving) raf = requestAnimationFrame(tick)
      else {
        raf = 0
        last = 0
      }
    }

    const kick = () => {
      if (springy && !raf) raf = requestAnimationFrame(tick)
    }

    const local = (e) => {
      const r = host.getBoundingClientRect()
      const x = e.clientX - r.left - sp.x.p
      const y = e.clientY - r.top - sp.y.p
      return { x, y, w: host.offsetWidth || 1, h: host.offsetHeight || 1 }
    }

    const onMove = (e) => {
      const { x, y, w, h } = local(e)
      host.style.setProperty('--lx', `${((x / w) * 100).toFixed(1)}%`)
      host.style.setProperty('--ly', `${((y / h) * 100).toFixed(1)}%`)
      if (!springy) return
      const reach = Math.min(10, Math.max(3, Math.min(w, h) * 0.12))
      sp.x.t = rubber((x - w / 2) * 0.18, reach)
      sp.y.t = rubber((y - h / 2) * 0.18, reach)
      kick()
    }

    const onLeave = () => {
      host.style.removeProperty('--lx')
      host.style.removeProperty('--ly')
      delete host.dataset.pressed
      sp.x.t = 0
      sp.y.t = 0
      sp.s.t = 1
      kick()
    }

    const onDown = (e) => {
      const { x, y, w, h } = local(e)
      host.style.setProperty('--px', `${((x / w) * 100).toFixed(1)}%`)
      host.style.setProperty('--py', `${((y / h) * 100).toFixed(1)}%`)
      host.dataset.pressed = ''
      // Small things swell a lot, big panels only a little.
      sp.s.t = 1 + Math.min(0.06, 8 / Math.max(w, h))
      kick()
    }

    const onUp = () => {
      delete host.dataset.pressed
      sp.s.t = 1
      kick()
    }

    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerleave', onLeave)
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointerup', onUp)
    host.addEventListener('pointercancel', onUp)
    return () => {
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointerup', onUp)
      host.removeEventListener('pointercancel', onUp)
      if (raf) cancelAnimationFrame(raf)
      host.style.transform = ''
    }
  }, [elastic, interactive])

  const blur = 2 + frost * 10
  const scale = Math.min(bezel, 40) * 1.7 * refraction
  const bend = svgBackdrop && refract && map
  const backdrop =
    bend
      ? `url(#${id}) saturate(1.7) brightness(1.06)`
      : `blur(${blur}px) saturate(1.7) brightness(1.06)`

  return (
    <Tag
      ref={setRef}
      className={`lg ${className}`}
      style={{ ...style, '--lg-radius': `${radius}px`, ...(tint ? { '--lg-tint': tint } : null) }}
      {...rest}
    >
      <span
        aria-hidden
        className="lg-layer lg-backdrop"
        style={{ backdropFilter: backdrop, WebkitBackdropFilter: backdrop }}
      />
      <span aria-hidden className="lg-layer lg-sheen" />
      {interactive ? <span aria-hidden className="lg-layer lg-flash" /> : null}
      <span aria-hidden className={`lg-layer ${rim === 'edge' ? 'lg-edge' : 'lg-rim'}`} />
      {bend ? (
        <svg aria-hidden width="0" height="0" className="lg-defs">
          <filter
            id={id}
            x="0"
            y="0"
            width={map.w}
            height={map.h}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation={blur / 2} result="frost" />
            <feImage
              href={map.url}
              x="0"
              y="0"
              width={map.w}
              height={map.h}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap in="frost" in2="map" scale={scale} xChannelSelector="R" yChannelSelector="G" result="dr" />
            <feDisplacementMap in="frost" in2="map" scale={scale * (1 - dispersion)} xChannelSelector="R" yChannelSelector="G" result="dg" />
            <feDisplacementMap in="frost" in2="map" scale={scale * (1 - dispersion * 2)} xChannelSelector="R" yChannelSelector="G" result="db" />
            <feColorMatrix in="dr" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
            <feColorMatrix in="dg" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g" />
            <feColorMatrix in="db" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      ) : null}
      {children}
    </Tag>
  )
}
