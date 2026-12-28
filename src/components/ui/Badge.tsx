"use client";

import React, { forwardRef, HTMLAttributes, useState, useEffect } from 'react'
import { cn } from '../../lib/utils'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'new' | 'outline' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  dot?: boolean
  /** Microinteraction: pulse animation for attention */
  pulse?: boolean
  /** Microinteraction: dismissible badge */
  dismissible?: boolean
  onDismiss?: () => void
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  (
    {
      className,
      variant = 'default',
      size = 'md',
      dot = false,
      pulse = false,
      dismissible = false,
      onDismiss,
      children,
      ...props
    },
    ref
  ) => {
    const [isVisible, setIsVisible] = useState(true)
    const [isHovered, setIsHovered] = useState(false)

    // Pulse animation loop
    useEffect(() => {
      if (!pulse) return
      const interval = setInterval(() => {
        // Pulse is handled by CSS animation
      }, 2000)
      return () => clearInterval(interval)
    }, [pulse])

    if (!isVisible) return null

    const baseStyles = cn(
      'inline-flex items-center gap-1.5 font-medium rounded-radius-full border transition-all duration-fast ease-out-expo',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2',
      dismissible && 'pr-2',
      pulse && 'animate-pulse-glow'
    )

    const variants = {
      default: cn(
        'bg-bg-soft text-text-muted border-border',
        'hover:bg-bg-soft/80'
      ),
      primary: cn(
        'bg-accent-blue-light text-accent-blue border-accent-blue/20',
        'hover:bg-accent-blue/10 hover:border-accent-blue/30'
      ),
      success: cn(
        'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-green-200 dark:border-green-800',
        'hover:bg-green-100 dark:hover:bg-green-900/50'
      ),
      warning: cn(
        'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200 dark:border-amber-800',
        'hover:bg-amber-100 dark:hover:bg-amber-900/50'
      ),
      danger: cn(
        'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400 border-red-200 dark:border-red-800',
        'hover:bg-red-100 dark:hover:bg-red-900/50'
      ),
      info: cn(
        'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200 dark:border-blue-800',
        'hover:bg-blue-100 dark:hover:bg-blue-900/50'
      ),
      new: cn(
        'bg-accent-blue text-white border-transparent animate-pulse-glow',
        'hover:bg-accent-blue-hover'
      ),
      outline: cn(
        'bg-transparent text-text-muted border-border',
        'hover:bg-bg-soft hover:text-text hover:border-accent-blue/50'
      ),
      ghost: cn(
        'bg-transparent text-text-muted border-transparent',
        'hover:bg-bg-soft hover:text-text'
      ),
    }

    const sizes = {
      sm: 'px-2.5 py-0.5 text-ui-xs gap-1 min-h-[20px]',
      md: 'px-3 py-1 text-ui-xs gap-1.5 min-h-[24px]',
      lg: 'px-4 py-1.5 text-ui-sm gap-2 min-h-[28px]',
    }

    const dotColors = {
      default: 'bg-text-muted',
      primary: 'bg-accent-blue',
      success: 'bg-green-500',
      warning: 'bg-amber-500',
      danger: 'bg-red-500',
      info: 'bg-blue-500',
      new: 'bg-white animate-pulse',
      outline: 'bg-text-muted',
      ghost: 'bg-text-muted',
    }

    return (
      <span
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              'w-1.5 h-1.5 rounded-full flex-shrink-0 transition-all duration-fast',
              dotColors[variant],
              isHovered && 'scale-125'
            )}
            aria-hidden="true"
          />
        )}
        {children}
        {dismissible && isVisible && (
          <button
            type="button"
            onClick={() => {
              setIsVisible(false)
              onDismiss?.()
            }}
            className={cn(
              'ml-1 p-0.5 rounded-full text-current opacity-50 hover:opacity-100 hover:bg-current/10 transition-all duration-fast',
              size === 'sm' && '-ml-1',
              size === 'lg' && 'ml-0.5'
            )}
            aria-label="Dispensar"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </span>
    )
  }
)

Badge.displayName = 'Badge'

/**
 * BadgeGroup - For multiple badges with consistent spacing
 */
export interface BadgeGroupProps {
  children: React.ReactNode
  className?: string
  maxVisible?: number
}

export function BadgeGroup({ children, className = '', maxVisible = 3 }: BadgeGroupProps) {
  const badges = React.Children.toArray(children).filter(React.isValidElement)
  const visibleBadges = badges.slice(0, maxVisible)
  const remainingCount = badges.length - maxVisible

  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1.5', className)}>
      {visibleBadges.map((badge, index) =>
        React.cloneElement(badge as React.ReactElement<any>, {
          key: badge.key || index,
        })
      )}
      {remainingCount > 0 && (
        <Badge variant="ghost" size="sm">
          +{remainingCount}
        </Badge>
      )}
    </div>
  )
}