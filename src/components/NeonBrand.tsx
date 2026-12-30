import logo from '../assets/neon-logo.webp'
import symbol from '../assets/neon-symbol.webp'
import { cn } from '../lib/utils'
import './neon-brand.css'

export function NeonBrand({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cn('neon-brand', compact ? 'neon-brand-symbol' : 'neon-brand-logo', className)}>
      <img src={compact ? symbol : logo} alt="NEON" draggable={false} loading={compact ? 'lazy' : undefined}
        width={compact ? 1254 : 2172} height={compact ? 1254 : 724} />
    </span>
  )
}
