import { forwardRef, HTMLAttributes, useState, useRef, useEffect } from 'react'
import { cn } from '../../lib/utils'
import { createPortal } from 'react-dom'

export interface TooltipProps extends Omit<HTMLAttributes<HTMLDivElement>, 'content'> {
  content: string | React.ReactNode
  children: React.ReactElement
  position?: 'top' | 'bottom' | 'left' | 'right'
  delay?: number
  offset?: number
}

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(
  ({ className, content, children, position = 'top', delay = 200, offset = 8, ...props }, ref) => {
    const [isVisible, setIsVisible] = useState(false)
    const [tooltipPosition, setTooltipPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 })
    const tooltipRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLElement>(null)
    let timeoutId: ReturnType<typeof setTimeout>

    const updatePosition = () => {
      if (!triggerRef.current || !tooltipRef.current) return
      const triggerRect = triggerRef.current.getBoundingClientRect()
      const tooltipRect = tooltipRef.current.getBoundingClientRect()
      const scrollY = window.scrollY
      const scrollX = window.scrollX

      let top = 0
      let left = 0

      switch (position) {
        case 'top':
          top = triggerRect.top - tooltipRect.height - offset + scrollY
          left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2 + scrollX
          break
        case 'bottom':
          top = triggerRect.bottom + offset + scrollY
          left = triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2 + scrollX
          break
        case 'left':
          top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2 + scrollY
          left = triggerRect.left - tooltipRect.width - offset + scrollX
          break
        case 'right':
          top = triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2 + scrollY
          left = triggerRect.right + offset + scrollX
          break
      }

      setTooltipPosition({ top, left })
    }

    const handleMouseEnter = () => {
      timeoutId = setTimeout(() => {
        setIsVisible(true)
        setTimeout(updatePosition, 0)
      }, delay)
    }

    const handleMouseLeave = () => {
      clearTimeout(timeoutId)
      setIsVisible(false)
    }

    const handleFocus = () => {
      setIsVisible(true)
      setTimeout(updatePosition, 0)
    }

    const handleBlur = () => {
      setIsVisible(false)
    }

    useEffect(() => {
      if (isVisible) {
        updatePosition()
        window.addEventListener('scroll', updatePosition, { passive: true })
        window.addEventListener('resize', updatePosition)
      }
      return () => {
        window.removeEventListener('scroll', updatePosition)
        window.removeEventListener('resize', updatePosition)
      }
    }, [isVisible])

    const tooltip = (
      <div
        ref={tooltipRef}
        role="tooltip"
        className={cn(
          'absolute z-50 px-3 py-2 bg-bg-card border border-border rounded-radius-md text-ui-sm text-text shadow-glow-teal',
          'animate-fade-in whitespace-nowrap max-w-xs',
          'pointer-events-none'
        )}
        style={{ top: tooltipPosition.top, left: tooltipPosition.left }}
      >
        {content}
        <div
          className={cn(
            'absolute w-2 h-2 bg-bg-card border border-border transform',
            position === 'top' && 'bottom-[-4px] left-1/2 -translate-x-1/2 rotate-45 border-t-transparent border-l-transparent',
            position === 'bottom' && 'top-[-4px] left-1/2 -translate-x-1/2 rotate-45 border-b-transparent border-r-transparent',
            position === 'left' && 'right-[-4px] top-1/2 -translate-y-1/2 rotate-45 border-t-transparent border-r-transparent',
            position === 'right' && 'left-[-4px] top-1/2 -translate-y-1/2 rotate-45 border-b-transparent border-l-transparent'
          )}
        />
      </div>
    )

    return (
      <div ref={ref} className={cn('inline-block relative', className)} {...props}>
        {createPortal(isVisible ? tooltip : null, document.body)}
        <span
          ref={triggerRef}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onFocus={handleFocus}
          onBlur={handleBlur}
        >
          {children}
        </span>
      </div>
    )
  }
)

Tooltip.displayName = 'Tooltip'