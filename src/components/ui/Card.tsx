"use client";

import { forwardRef, HTMLAttributes, useState } from 'react'
import { cn } from '../../lib/utils'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'interactive' | 'glass' | 'gradient-border' | 'elevated' | 'outlined'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  /** Microinteraction: hover lift with shadow */
  hoverLift?: boolean
  /** Microinteraction: subtle border glow on hover */
  hoverGlow?: boolean
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      variant = 'default',
      padding = 'md',
      children,
      hoverLift = false,
      hoverGlow = false,
      ...props
    },
    ref
  ) => {
    const [isHovered, setIsHovered] = useState(false)

    const baseStyles = cn(
      'rounded-radius-lg transition-all duration-base ease-out-expo',
      hoverLift && 'hover:-translate-y-1 hover:shadow-card-strong',
      hoverGlow && 'hover:border-accent-blue/50 hover:shadow-glow-blue'
    )

    const variants = {
      default: cn(
        'bg-bg-card border border-border',
        'hover:border-border-strong hover:shadow-card-hover'
      ),
      interactive: cn(
        'bg-bg-card border border-border cursor-pointer',
        'hover:-translate-y-1 hover:shadow-card-strong hover:border-accent-blue/30'
      ),
      elevated: cn(
        'bg-bg-card border border-transparent shadow-card-strong',
        'hover:shadow-[0_20px_50px_rgba(0,0,0,0.12)]'
      ),
      outlined: cn(
        'bg-transparent border-2 border-border',
        'hover:border-accent-blue/50 hover:bg-accent-blue/5 hover:shadow-glow-blue'
      ),
      glass: cn(
        'bg-white/70 dark:bg-bg-card/70 backdrop-blur-xl border border-white/20 dark:border-border/20',
        'hover:bg-white/90 dark:hover:bg-bg-card/90 hover:shadow-card-hover'
      ),
      'gradient-border': cn(
        'relative bg-bg-card',
        'before:absolute before:inset-0 before:rounded-radius-lg before:p-[1px] before:-z-10',
        'before:bg-gradient-to-r before:from-accent-blue before:to-accent-blue-hover',
        'hover:before:from-accent-blue-hover hover:before:to-accent-blue'
      ),
    }

    const paddings = {
      none: '',
      sm: 'p-4',
      md: 'p-6 sm:p-8',
      lg: 'p-8 sm:p-10',
    }

    return (
      <div
        ref={ref}
        className={cn(baseStyles, variants[variant], paddings[padding], className)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        {...props}
      >
        {children}
      </div>
    )
  }
)

Card.displayName = 'Card'

/**
 * CardHeader - Section header with title and description
 */
export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('mb-4', className)} {...props} />
  )
)

CardHeader.displayName = 'CardHeader'

/**
 * CardTitle - Typography consistent heading
 */
export const CardTitle = forwardRef<HTMLHeadingElement, HTMLAttributes<HTMLHeadingElement> & { asChild?: boolean }>(
  ({ className, asChild = false, ...props }, ref) => {
    const Comp = asChild ? 'span' : 'h3'
    return (
      <Comp
        ref={ref}
        className={cn('font-display text-display-sm text-text', className)}
        {...props}
      />
    )
  }
)

CardTitle.displayName = 'CardTitle'

/**
 * CardDescription - Muted description text
 */
export const CardDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn('text-ui-base text-text-muted mt-1', className)} {...props} />
  )
)

CardDescription.displayName = 'CardDescription'

/**
 * CardContent - Main content area
 */
export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('', className)} {...props} />
  )
)

CardContent.displayName = 'CardContent'

/**
 * CardFooter - Footer with border separator
 */
export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn('flex items-center gap-3 mt-4 pt-4 border-t border-border', className)}
      {...props}
    />
  )
)

CardFooter.displayName = 'CardFooter'

/**
 * CardAction - Convenience component for action buttons in cards
 */
export interface CardActionProps extends HTMLAttributes<HTMLDivElement> {
  align?: 'start' | 'center' | 'end' | 'between'
}

export const CardAction = forwardRef<HTMLDivElement, CardActionProps>(
  ({ className, align = 'end', children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex items-center gap-2 mt-4 pt-4 border-t border-border',
        align === 'start' && 'justify-start',
        align === 'center' && 'justify-center',
        align === 'end' && 'justify-end',
        align === 'between' && 'justify-between',
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
)

CardAction.displayName = 'CardAction'