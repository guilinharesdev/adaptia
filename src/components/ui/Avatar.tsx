import { forwardRef, HTMLAttributes } from 'react'
import { cn } from '../../lib/utils'
import { getInitials } from '../../lib/utils'

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  src?: string | null
  alt?: string
  name?: string
  avatar?: string
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'
  shape?: 'circle' | 'square'
  status?: 'online' | 'offline' | 'busy' | 'away'
  border?: boolean
}

const sizes = {
  xs: 'w-6 h-6 text-ui-xs',
  sm: 'w-8 h-8 text-ui-sm',
  md: 'w-10 h-10 text-ui-base',
  lg: 'w-12 h-12 text-ui-lg',
  xl: 'w-16 h-16 text-2xl',
  '2xl': 'w-24 h-24 text-3xl',
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  (
    {
      className,
      src,
      alt,
      name,
      avatar,
      size = 'md',
      shape = 'circle',
      status,
      border = false,
      ...props
    },
    ref
  ) => {
    const statusSizes = {
      xs: 'w-1.5 h-1.5',
      sm: 'w-2 h-2',
      md: 'w-2.5 h-2.5',
      lg: 'w-3 h-3',
      xl: 'w-4 h-4',
      '2xl': 'w-5 h-5',
    }

    const statusColors = {
      online: 'bg-green-500',
      offline: 'bg-text-subtle',
      busy: 'bg-accent-orange',
      away: 'bg-yellow-500',
    }

    return (
      <div
        ref={ref}
        className={cn(
          'inline-flex items-center justify-center font-display font-bold bg-gradient-to-br from-accent-teal to-accent-orange text-bg overflow-hidden',
          sizes[size],
          shape === 'circle' ? 'rounded-full' : 'rounded-radius-md',
          border && 'ring-2 ring-bg',
          className
        )}
        {...props}
      >
        {src ? (
          <img
            src={src}
            alt={alt || name || 'Avatar'}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : avatar || name ? (
          <span aria-hidden="true">{avatar || getInitials(name ?? '')}</span>
        ) : (
          <span aria-hidden="true">?</span>
        )}
        {status && (
          <span
            className={cn(
              'absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-bg',
              statusSizes[size],
              statusColors[status]
            )}
            aria-label={`Status: ${status}`}
          />
        )}
      </div>
    )
  }
)

Avatar.displayName = 'Avatar'

export const AvatarGroup = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement> & { max?: number }>(
  ({ className, max = 5, children, ...props }, ref) => {
    const kids = Array.isArray(children) ? children : [children]
    const visible = kids.slice(0, max)
    const remaining = kids.length - max

    return (
      <div ref={ref} className={cn('flex -space-x-2', className)} {...props}>
        {visible.map((child, index) => (
          <span key={index} className="relative z-[{kids.length - index}]">
            {child}
          </span>
        ))}
        {remaining > 0 && (
          <span className={cn(sizes.md, 'bg-bg-card border-2 border-bg flex-shrink-0')}>
            +{remaining}
          </span>
        )}
      </div>
    )
  }
)

AvatarGroup.displayName = 'AvatarGroup'