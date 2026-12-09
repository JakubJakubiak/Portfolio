import { lazy, Suspense } from 'react'
import HeroBackground from './HeroBackground'
import { track } from '../lib/track'
import GlassLink from './GlassLink'

// The original outline button's teal border, drawn by the glass itself (it covers the host's own border).
const TEAL_RIM = { borderColor: '#4dd6c7', borderAlpha: 0.85, borderWidth: 1.2, dark: { borderColor: '#4dd6c7', borderAlpha: 0.85 } }

const AgentPipeline = lazy(() => import('./AgentPipeline'))

export default function Hero() {
  return (
    <section className="relative min-h-[92vh] flex flex-col justify-center px-6 md:px-12 pt-28 pb-16 overflow-x-clip">
      <HeroBackground />

      <div className="relative z-10 max-w-5xl mx-auto w-full">
        <p className="font-mono text-sm text-[var(--color-teal)] mb-6">$ whoami</p>

        <h1 className="text-balance text-[13vw] leading-[0.95] md:text-[6.5rem] font-semibold tracking-tight">
          Jakub
          <br />
          Jakubiak
        </h1>

        <p className="mt-5 font-mono text-sm text-[var(--color-teal)]">
          Senior Full Stack Engineer — IoT, Distributed Systems, Infrastructure & AI
        </p>

        <p className="mt-6 max-w-xl text-lg text-[var(--color-muted)]">
          Software and AI systems for industrial operational performance.
          At Ennovation Technology in Warsaw I lead system architecture, from
          OVH infrastructure to distributed IoT, and build across the stack:
          ingest services in Rust that parse and search device data, Python
          backends and IoT GUIs, time-series data, LLM integrations, and
          agentic tooling.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <GlassLink
            href="#ems"
            material="tinted"
            onClick={() => track('select_content', { content_type: 'case', item_id: 'ems' })}
            className="bg-[var(--color-amber)] text-[#0a0b0e] font-medium!"
          >
            The 71× case
          </GlassLink>
          <GlassLink
            href="#projects"
            onClick={() => track('select_content', { content_type: 'nav', item_id: 'projects' })}
            tint={0.08}
            optics={TEAL_RIM}
            className="border-[var(--color-teal)]/80! text-[var(--color-teal)]! font-medium!"
          >
            View projects
          </GlassLink>
        </div>
      </div>

      <div className="relative z-10 max-w-5xl mx-auto w-full mt-20">
        <p className="font-mono text-xs text-[var(--color-muted)] mb-3">
          // request path: retrieval, inference, tool execution
        </p>
        <Suspense fallback={<div className="h-[108px] sm:h-[160px]" />}>
          <AgentPipeline />
        </Suspense>
      </div>
    </section>
  )
}
