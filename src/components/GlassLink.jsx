import { GlassLayer, GlassSwap } from './liquid-glass/glass-layer'

// A link made of liquid glass: the kit's GlassButton in its `asChild` form (glass on an <a>),
// without the UI SDK <Button> that only its <button> form needs.
// `material="clear"` bends the page behind it; `material="tinted"` takes the link's own
// CSS background colour (give it a bg-* class).

const fallback = {
  clear:
    'border border-white/15 bg-white/10 text-white backdrop-blur-md data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900',
  tinted: '',
}

const sizes = {
  md: 'h-10 gap-2 px-5 text-sm [&_svg]:size-4',
  lg: 'h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]',
}

export default function GlassLink({
  material = 'clear',
  size = 'lg',
  tint,
  pull = true,
  optics,
  icon,
  className = '',
  children,
  ...rest
}) {
  return (
    <a
      data-glass-host=""
      className={`inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-amber)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--color-bg)] [&_svg]:shrink-0 ${sizes[size]} ${fallback[material]} ${className}`}
      {...rest}
    >
      {/* The glass layer must be the host's first child. */}
      <GlassLayer material={material} tint={tint} pull={pull} optics={optics} />
      {icon ? <GlassSwap>{icon}</GlassSwap> : null}
      <GlassSwap>{children}</GlassSwap>
    </a>
  )
}
