"use client";

import { forwardRef, HTMLAttributes, useId } from 'react'
import { cn } from '../../lib/utils'

export interface ProgressProps extends HTMLAttributes<HTMLDivElement> {
  value: number
  max?: number
  size?: 'sm' | 'md' | 'lg'
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'gradient'
  showLabel?: boolean
  label?: string
  rounded?: boolean
  animate?: boolean
  /** Microinteraction: indeterminate loading state */
  indeterminate?: boolean
}

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(
  (
    {
      className,
      value,
      max = 100,
      size = 'md',
      variant = 'default',
      showLabel = false,
      label,
      rounded = true,
      animate = true,
      indeterminate = false,
      ...props
    },
    ref
  ) => {
    const percentage = indeterminate ? undefined : Math.min(Math.max((value / max) * 100, 0), 100)
    const progressId = useId()

    const sizes = {
      sm: 'h-1.5',
      md: 'h-2.5',
      lg: 'h-4',
    }

    const variants = {
      default: 'bg-accent-blue',
      primary: 'bg-accent-blue',
      success: 'bg-green-500',
      warning: 'bg-amber-500',
      danger: 'bg-red-500',
      gradient: 'bg-gradient-to-r from-accent-blue to-accent-blue-hover',
    }

    const trackColors = {
      default: 'bg-bg-soft border border-border',
      primary: 'bg-accent-blue/10 border-accent-blue/20',
      success: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
      warning: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800',
      danger: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
      gradient: 'bg-bg-soft border border-border',
    }

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        {(showLabel || label) && (
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-ui-sm font-medium text-text">{label || (percentage !== undefined ? `${Math.round(percentage)}%` : 'Carregando...')}</span>
            {showLabel && !label && percentage !== undefined && (
              <span className="text-ui-sm text-text-muted font-mono tabular-nums">{Math.round(percentage)}%</span>
            )}
          </div>
        )}
        <div
          className={cn(
            'relative overflow-hidden transition-all duration-base',
            sizes[size],
            rounded ? 'rounded-radius-full' : 'rounded-radius-sm',
            trackColors[variant]
          )}
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={label}
          id={progressId}
        >
          {indeterminate ? (
            <div
              className={cn(
                'absolute inset-0 animate-shimmer',
                variants[variant],
                rounded ? 'rounded-radius-full' : 'rounded-radius-sm'
              )}
              style={{ width: '40%' }}
            />
          ) : (
            <div
              className={cn(
                'h-full transition-all duration-slow ease-out-expo',
                variants[variant],
                rounded ? 'rounded-radius-full' : 'rounded-radius-sm',
                animate && 'animate-scale-in'
              )}
              style={{ width: percentage !== undefined ? `${percentage}%` : '0%' }}
            />
          )}
          {variant === 'gradient' && !indeterminate && (
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shimmer" />
          )}
        </div>
      </div>
    )
  }
)

Progress.displayName = 'Progress'

/**
 * CircularProgress - Circular progress indicator
 */
export interface CircularProgressProps {
  value: number
  max?: number
  size?: number
  strokeWidth?: number
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'gradient'
  showValue?: boolean
  className?: string
  /** Microinteraction: animated rotation for indeterminate */
  indeterminate?: boolean
  /** Thickness of the track */
  trackWidth?: number
}

export const CircularProgress = forwardRef<HTMLDivElement, CircularProgressProps>(
  ({
    value,
    max = 100,
    size = 64,
    strokeWidth = 4,
    variant = 'default',
    showValue = true,
    className,
    indeterminate = false,
    trackWidth,
  }, ref) => {
    const percentage = indeterminate ? 0 : Math.min(Math.max((value / max) * 100, 0), 100)
    const radius = (size - strokeWidth) / 2
    const circumference = 2 * Math.PI * radius
    const strokeDashoffset = circumference * (1 - percentage / 100)
    const gradientId = useId()

    const variantColors = {
      default: { stroke: 'var(--accent-blue)', track: 'var(--border)' },
      primary: { stroke: 'var(--accent-blue)', track: 'var(--accent-blue-light)' },
      success: { stroke: '#22c55e', track: '#dcfce7' },
      warning: { stroke: '#f59e0b', track: '#fef3c7' },
      danger: { stroke: '#ef4444', track: '#fee2e2' },
      gradient: { stroke: `url(#${gradientId})`, track: 'var(--border)' },
    }

    const colors = variantColors[variant]

    return (
      <div
        ref={ref}
        className={cn('relative flex items-center justify-center', className)}
        style={{ width: size, height: size }}
        role="progressbar"
        aria-valuenow={indeterminate ? undefined : percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <svg width={size} height={size} className={cn('transform -rotate-90', indeterminate && 'animate-spin')}>
          <defs>
            {variant === 'gradient' && (
              <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--accent-blue)" />
                <stop offset="100%" stopColor="var(--accent-blue-hover)" />
              </linearGradient>
            )}
          </defs>
          {/* Track */}
          <circle
            className="transition-colors duration-base"
            fill="none"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={trackWidth || strokeWidth}
            stroke={colors.track}
          />
          {/* Progress */}
          <circle
            className={cn(
              'transition-all duration-slow ease-out-expo',
              indeterminate && 'animate-dash'
            )}
            fill="none"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            stroke={colors.stroke}
            strokeDasharray={circumference}
            strokeDashoffset={indeterminate ? circumference * 0.75 : strokeDashoffset}
            strokeLinecap="round"
            style={{ filter: 'drop-shadow(0 2px 4px rgba(0,82,204,0.3))' }}
          />
        </svg>
        {showValue && (
          <div className="absolute inset-0 flex items-center justify-center font-display font-bold text-text">
            <span className={cn('text-lg', size < 48 && 'text-base', size < 32 && 'text-sm')}>
              {indeterminate ? '...' : `${Math.round(percentage)}%`}
            </span>
          </div>
        )}
      </div>
    )
  }
)

CircularProgress.displayName = 'CircularProgress'

/**
 * ProgressSteps - Step indicator with progress
 */
export interface ProgressStep {
  label: string
  description?: string
  completed?: boolean
  current?: boolean
  icon?: React.ReactNode
}

export interface ProgressStepsProps {
  steps: ProgressStep[]
  className?: string
  orientation?: 'horizontal' | 'vertical'
  connectorSize?: number
}

export function ProgressSteps({ steps, className = '', orientation = 'horizontal', connectorSize = 2 }: ProgressStepsProps) {
  return (
    <div className={cn('relative', className)}>
      {orientation === 'vertical' && (
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border" aria-hidden="true" />
      )}
      <div className={cn('flex', orientation === 'horizontal' ? 'items-start' : 'flex-col')}>
        {steps.map((step, index) => (
          <div key={index} className={cn('relative flex items-start gap-4', orientation === 'horizontal' ? 'flex-1' : 'w-full')}>
            <div className={cn('relative flex-shrink-0 z-10', orientation === 'horizontal' && 'mx-auto')}>
              <div
                className={cn(
                  'flex items-center justify-center rounded-full border-2 transition-all duration-base',
                  step.completed
                    ? 'bg-accent-blue border-accent-blue text-white'
                    : step.current
                    ? 'bg-bg-card border-accent-blue text-accent-blue ring-4 ring-accent-blue/20'
                    : 'bg-bg-card border-border text-text-muted'
                )}
                style={{
                  width: orientation === 'horizontal' ? '28px' : '28px',
                  height: orientation === 'horizontal' ? '28px' : '28px',
                }}
              >
                {step.completed ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                ) : step.icon || (
                  <span className="font-display font-bold text-ui-sm" aria-hidden="true">
                    {index + 1}
                  </span>
                )}
              </div>
            </div>
            <div className={cn('flex-1 min-w-0', orientation === 'horizontal' ? 'text-center' : '')}>
              <p className={cn(
                'font-medium transition-colors duration-fast',
                step.completed ? 'text-text' : step.current ? 'text-accent-blue' : 'text-text-muted'
              )}>
                {step.label}
              </p>
              {step.description && (
                <p className={cn(
                  'text-ui-sm mt-0.5 transition-colors duration-fast',
                  step.completed ? 'text-text-muted' : step.current ? 'text-accent-blue/80' : 'text-text-subtle'
                )}>
                  {step.description}
                </p>
              )}
            </div>
            {index < steps.length - 1 && orientation === 'horizontal' && (
              <div
                className={cn(
                  'absolute top-7 left-1/2 right-1/2 h-0.5 z-0 transition-colors duration-base',
                  step.completed ? 'bg-accent-blue' : 'bg-border'
                )}
                aria-hidden="true"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}