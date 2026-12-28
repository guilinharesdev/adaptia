import { HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular' | 'card' | 'avatar' | 'button' | 'input'
  width?: string | number
  height?: string | number
  animation?: 'pulse' | 'wave' | 'none'
}

export function Skeleton({
  className,
  variant = 'text',
  width,
  height,
  animation = 'pulse',
  ...props
}: SkeletonProps) {
  const baseStyles = 'bg-bg-soft border-border rounded-radius-md overflow-hidden'

  const animations = {
    pulse: 'animate-pulse',
    wave: 'animate-shimmer',
    none: '',
  }

  const variants = {
    text: 'h-4 rounded-radius-sm',
    circular: 'rounded-full',
    rectangular: 'rounded-radius-md',
    card: 'rounded-radius-lg',
    avatar: 'rounded-full',
    button: 'rounded-radius-full h-10',
    input: 'rounded-radius-md h-10',
  }

  const getStyles = () => {
    switch (variant) {
      case 'text':
        return { width: width || '100%', height: height || '1rem' }
      case 'circular':
        return { width: width || '40px', height: height || '40px' }
      case 'avatar':
        return { width: width || '40px', height: height || '40px' }
      case 'button':
        return { width: width || '120px', height: height || '40px' }
      case 'input':
        return { width: width || '100%', height: height || '40px' }
      case 'card':
      case 'rectangular':
      default:
        return { width: width || '100%', height: height || '120px' }
    }
  }

  const styles = getStyles()

  return (
    <div
      className={cn(baseStyles, variants[variant], animations[animation], className)}
      style={{ width: styles.width, height: styles.height, minWidth: styles.width, minHeight: styles.height }}
      {...props}
      aria-hidden="true"
    />
  )
}

export function SkeletonText({ lines = 3, className, ...props }: { lines?: number; className?: string } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('space-y-3', className)} {...props}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} variant="text" width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </div>
  )
}

export function SkeletonCard({ className, ...props }: { className?: string } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('space-y-4 p-6 bg-bg-card border border-border rounded-radius-lg', className)} {...props}>
      <div className="flex items-center gap-4">
        <Skeleton variant="avatar" width={48} height={48} />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" width="40%" />
          <Skeleton variant="text" width="60%" />
        </div>
      </div>
      <Skeleton variant="rectangular" height="120px" />
      <div className="flex items-center gap-3 pt-4 border-t border-border">
        <Skeleton variant="button" width="100px" />
        <Skeleton variant="button" width="120px" />
      </div>
    </div>
  )
}

export function SkeletonTable({ rows = 5, columns = 4, className, ...props }: { rows?: number; columns?: number; className?: string } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('overflow-x-auto', className)} {...props}>
      <table className="w-full border-collapse">
        <thead>
          <tr className="border-b border-border">
            {Array.from({ length: columns }).map((_, i) => (
              <th key={i} className="px-4 py-3 text-left">
                <Skeleton variant="text" width="80px" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, row) => (
            <tr key={row} className="border-b border-border/50">
              {Array.from({ length: columns }).map((_, col) => (
                <td key={col} className="px-4 py-3">
                  <Skeleton variant="text" width={col === 0 ? '120px' : '80px'} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function SkeletonList({ items = 5, className, ...props }: { items?: number; className?: string } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('space-y-4', className)} {...props}>
      {Array.from({ length: items }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton variant="avatar" />
          <div className="flex-1 space-y-2">
            <Skeleton variant="text" width="40%" />
            <Skeleton variant="text" width="60%" />
          </div>
          <Skeleton variant="text" width="80px" />
        </div>
      ))}
    </div>
  )
}