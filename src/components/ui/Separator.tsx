"use client";

import { forwardRef, HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

export interface SeparatorProps extends HTMLAttributes<HTMLDivElement> {
  orientation?: 'horizontal' | 'vertical'
  variant?: 'default' | 'dashed' | 'gradient' | 'strong'
  decorative?: boolean
}

export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(
  ({ className, orientation = 'horizontal', variant = 'default', decorative = true, ...props }, ref) => {
    const variants = {
      default: 'bg-border',
      dashed: 'bg-border border-t-[1px] border-dashed',
      gradient: 'bg-gradient-to-r from-transparent via-accent-blue/40 to-transparent',
      strong: 'bg-border-strong',
    }

    return (
      <div
        ref={ref}
        role={decorative ? 'separator' : undefined}
        aria-orientation={orientation}
        className={cn(
          'shrink-0 transition-colors duration-base',
          orientation === 'horizontal' ? 'w-full h-px' : 'h-full w-px',
          variants[variant],
          className
        )}
        {...props}
      />
    )
  }
)

Separator.displayName = 'Separator'

/**
 * SectionDivider - Decorative divider with optional label
 */
export interface SectionDividerProps extends HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode
  variant?: 'default' | 'gradient' | 'dots'
}

export function SectionDivider({ className, children, variant = 'default', ...props }: SectionDividerProps) {
  return (
    <div className={cn('flex items-center gap-4 my-8', className)} {...props}>
      {variant === 'dots' ? (
        <>
          <div className="flex-1 flex items-center justify-end gap-1" aria-hidden="true">
            {[...Array(8)].map((_, i) => (
              <span key={i} className="w-1.5 h-1.5 rounded-full bg-border/50" style={{ opacity: 1 - i * 0.1 }} />
            ))}
          </div>
          <span className="text-ui-xs text-text-subtle font-medium uppercase tracking-wider whitespace-nowrap px-3">
            {children}
          </span>
          <div className="flex-1 flex items-center justify-start gap-1" aria-hidden="true">
            {[...Array(8)].map((_, i) => (
              <span key={i} className="w-1.5 h-1.5 rounded-full bg-border/50" style={{ opacity: 0.2 + i * 0.1 }} />
            ))}
          </div>
        </>
      ) : (
        <>
          <Separator variant={variant === 'gradient' ? 'gradient' : 'default'} className="flex-1" />
          {children && (
            <span className="text-ui-xs text-text-subtle font-medium uppercase tracking-wider whitespace-nowrap flex-shrink-0 px-3">
              {children}
            </span>
          )}
          <Separator variant={variant === 'gradient' ? 'gradient' : 'default'} className="flex-1" />
        </>
      )}
    </div>
  )
}

/**
 * DividerWithIcon - Divider with centered icon
 */
export interface DividerWithIconProps {
  icon: React.ReactNode
  className?: string
  variant?: 'default' | 'gradient'
}

export function DividerWithIcon({ icon, className = '', variant = 'default' }: DividerWithIconProps) {
  return (
    <div className={cn('flex items-center gap-4 my-8', className)}>
      <Separator variant={variant} className="flex-1" />
      <div className="flex-shrink-0 p-1 text-text-muted" aria-hidden="true">
        {icon}
      </div>
      <Separator variant={variant} className="flex-1" />
    </div>
  )
}