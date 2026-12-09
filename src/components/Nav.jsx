import { useEffect, useRef } from 'react'
import LiquidGlass from './LiquidGlass'

export default function Nav() {
  const barRef = useRef(null)

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return undefined

    let raf = 0
    const sync = () => {
      raf = 0
      const h = document.documentElement
      const max = h.scrollHeight - h.clientHeight
      const p = max > 0 ? h.scrollTop / max : 0
      bar.style.transform = `scaleX(${p})`
    }

    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(sync)
    }

    sync()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      if (raf) cancelAnimationFrame(raf)



    }
  }, [])

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="h-[2px] bg-[var(--color-line)]">
        <div
          ref={barRef}
          className="h-full origin-left bg-gradient-to-r from-[var(--color-amber)] to-[var(--color-teal)] will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>
      <LiquidGlass
        as="nav"
        radius={999}
        bezel={20}
        elastic={false}
        tint="rgba(14, 16, 20, 0.42)"
        className="mx-3 md:mx-auto mt-3 max-w-5xl flex items-center justify-between px-5 md:px-8 py-3"
      >
        <a href="/" className="flex items-center gap-2 font-semibold text-lg tracking-tight">
          <img src="/logo-64.webp" alt="" width="28" height="28" className="size-7 shrink-0" />
          Jakub<span className="text-[var(--color-amber)]"></span>Jakubiak
        </a>
        <div className="hidden sm:flex items-center gap-5 md:gap-8 font-mono text-xs text-[var(--color-muted)]">
          <a href="#focus" className="hover:text-[var(--color-text)] transition-colors cursor-pointer">focus</a>
          <a href="#ems" className="hover:text-[var(--color-text)] transition-colors cursor-pointer">case</a>
          <a href="#projects" className="hover:text-[var(--color-text)] transition-colors cursor-pointer">projects</a>
          <a href="#stack" className="hover:text-[var(--color-text)] transition-colors cursor-pointer">stack</a>
          <a href="#contact" className="hover:text-[var(--color-text)] transition-colors cursor-pointer">contact</a>
        </div>
      </LiquidGlass>
    </header>
  )
}
