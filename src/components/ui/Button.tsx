"use client";

import React, { forwardRef, ButtonHTMLAttributes, useState, useEffect } from 'react'
import { cn } from '../../lib/utils'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'glass'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  fullWidth?: boolean
  /** Microinteraction: ripple effect on click */
  ripple?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      disabled,
      children,
      ripple = true,
      onClick,
      ...props
    },
    ref
  ) => {
    const [isPressed, setIsPressed] = useState(false)
    const [rippleCoords, setRippleCoords] = useState<{ x: number; y: number } | null>(null)

    // Microinteraction: ripple effect
    const handleMouseDown = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (!ripple || disabled || loading) return
      const rect = e.currentTarget.getBoundingClientRect()
      setRippleCoords({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
      setIsPressed(true)
    }

    const handleMouseUp = () => {
      setIsPressed(false)
      setTimeout(() => setRippleCoords(null), 300)
    }

    const handleMouseLeave = () => {
      setIsPressed(false)
    }

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled || loading) {
        e.preventDefault()
        return
      }
      onClick?.(e)
    }

    // Base styles with microinteractions
    const baseStyles = cn(
      'relative inline-flex items-center justify-center gap-2 font-ui font-medium rounded-radius-full',
      'transition-all duration-fast ease-out-expo',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-blue focus-visible:ring-offset-2',
      'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100',
      'active:scale-[0.98]',
      'overflow-hidden', // for ripple
      fullWidth && 'w-full',
      isPressed && 'scale-[0.98]',
      className
    )

    // Variants using new design tokens
    const variants = {
      primary: cn(
        'bg-accent-blue text-white shadow-glow-blue',
        'hover:bg-accent-blue-hover hover:shadow-glow-blue-strong',
        'text-shadow-sm'
      ),
      secondary: cn(
        'bg-bg-card border border-border text-text',
        'hover:bg-bg-card-hover hover:border-border-strong hover:shadow-card-hover'
      ),
      ghost: cn(
        'bg-transparent text-text-muted',
        'hover:text-text hover:bg-bg-soft'
      ),
      outline: cn(
        'border-2 border-accent-blue text-accent-blue bg-transparent',
        'hover:bg-accent-blue-light hover:shadow-glow-blue'
      ),
      danger: cn(
        'bg-red-600 text-white shadow-[0_0_30px_rgba(239,68,68,0.15)]',
        'hover:bg-red-700 hover:shadow-[0_0_40px_rgba(239,68,68,0.25)]'
      ),
      glass: cn(
        'bg-white/70 dark:bg-bg-card/70 backdrop-blur-xl border border-white/20 dark:border-border/20 text-text',
        'hover:bg-white/90 dark:hover:bg-bg-card/90 hover:shadow-card-hover'
      ),
    }

    const sizes = {
      sm: 'px-4 py-2 text-ui-sm gap-1.5 min-h-[40px]',
      md: 'px-6 py-3 text-ui-base gap-2 min-h-[48px]',
      lg: 'px-8 py-4 text-ui-lg gap-2 min-h-[56px]',
    }

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size])}
        disabled={disabled || loading}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        aria-busy={loading}
        aria-disabled={disabled || loading}
        {...props}
      >
        {/* Ripple effect */}
        {ripple && rippleCoords && (
          <span
            className="absolute rounded-full bg-white/30 dark:bg-white/10 pointer-events-none animate-ripple"
            style={{
              left: rippleCoords.x,
              top: rippleCoords.y,
              width: '0',
              height: '0',
              transform: 'translate(-50%, -50%)',
            }}
          />
        )}

        {loading ? (
          <>
            <svg
              className="animate-spin h-5 w-5 flex-shrink-0"
              viewBox="0 0 24 24"
              aria-hidden="true"
              fill="none"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span className="sr-only">Carregando...</span>
          </>
        ) : (
          <>
            {leftIcon && <span className="flex-shrink-0" aria-hidden="true">{leftIcon}</span>}
            {children}
            {rightIcon && <span className="flex-shrink-0" aria-hidden="true">{rightIcon}</span>}
          </>
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'

/**
 * ButtonGroup - Compound component for grouped actions
 */
export interface ButtonGroupProps {
  children: React.ReactNode
  className?: string
  orientation?: 'horizontal' | 'vertical'
}

export function ButtonGroup({ children, className = '', orientation = 'horizontal' }: ButtonGroupProps) {
  return (
    <div
      className={cn(
        'inline-flex rounded-radius-lg overflow-hidden',
        orientation === 'horizontal' ? 'flex-row' : 'flex-col',
        className
      )}
      role="group"
    >
      {React.Children.map(children, (child, index) => {
        if (!React.isValidElement(child)) return child
        return React.cloneElement(child as React.ReactElement<any>, {
          className: cn(
            (child.props.className || ''),
            'rounded-none',
            index > 0 && orientation === 'horizontal' && 'border-l-0 border-border',
            index > 0 && orientation === 'vertical' && 'border-t-0 border-border',
          ),
        })
      })}
    </div>
  )
}