import { forwardRef, HTMLAttributes, useState, useRef, useEffect, createElement } from 'react'
import { cn } from '../../lib/utils'

export interface TabItem {
  value: string
  label: string
  icon?: React.ComponentType<{ className?: string }>
  count?: number
  disabled?: boolean
}

export interface TabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  tabs: TabItem[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  variant?: 'default' | 'pills' | 'underline' | 'segmented'
  fullWidth?: boolean
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(
  ({ className, tabs, value, defaultValue, onChange, variant = 'default', fullWidth = false, ...props }, ref) => {
    const [internalValue, setInternalValue] = useState<string>(defaultValue || tabs[0]?.value || '')
    const activeValue = value !== undefined ? value : internalValue

    const handleChange = (next: string) => {
      setInternalValue(next)
      onChange?.(next)
    }

    return (
      <div ref={ref} className={cn('w-full', className)} {...props}>
        <div
          role="tablist"
          aria-label="Abas"
          className={cn(
            'flex gap-1',
            variant === 'pills' && 'bg-bg-soft p-1 rounded-radius-lg',
            variant === 'underline' && 'border-b border-border -mb-px',
            variant === 'segmented' && 'bg-bg-soft p-1 rounded-radius-lg',
            fullWidth && 'w-full'
          )}
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              role="tab"
              aria-selected={activeValue === tab.value}
              aria-disabled={tab.disabled}
              aria-controls={`${tab.value}-panel`}
              id={`${tab.value}-trigger`}
              onClick={() => !tab.disabled && handleChange(tab.value)}
              disabled={tab.disabled}
              className={cn(
                'flex items-center justify-center gap-2 px-4 py-2.5 rounded-radius-md font-medium text-ui-sm transition-all duration-fast',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-teal focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
                tab.disabled && 'opacity-50 cursor-not-allowed',
                variant === 'default' &&
                  (activeValue === tab.value
                    ? 'bg-accent-teal/15 text-accent-teal border border-accent-teal/30 shadow-sm'
                    : 'text-text-muted hover:text-text hover:bg-bg-soft'),
                variant === 'pills' &&
                  (activeValue === tab.value
                    ? 'bg-accent-teal text-bg shadow-glow-teal'
                    : 'text-text-muted hover:text-text hover:bg-bg-card'),
                variant === 'underline' &&
                  (activeValue === tab.value
                    ? 'text-accent-teal border-b-2 border-accent-teal -mb-px'
                    : 'text-text-muted hover:text-text border-b-2 border-transparent -mb-px'),
                variant === 'segmented' &&
                  (activeValue === tab.value
                    ? 'bg-bg-card text-text shadow-card border border-border'
                    : 'text-text-muted hover:text-text'),
                fullWidth && 'flex-1'
              )}
            >
              {tab.icon && (
                <span className="flex-shrink-0">
                  {createElement(tab.icon as React.ComponentType<{ className?: string }>, {
                    className: 'w-4 h-4',
                  })}
                </span>
              )}
              {tab.label}
              {tab.count !== undefined && (
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-radius-full text-ui-xs font-medium',
                    activeValue === tab.value
                      ? 'bg-accent-teal/20 text-accent-teal'
                      : 'bg-bg-soft text-text-muted'
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    )
  }
)

Tabs.displayName = 'Tabs'

export interface TabPanelProps extends HTMLAttributes<HTMLDivElement> {
  value: string
  activeValue: string
}

export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(
  ({ className, value, activeValue, children, ...props }, ref) => {
    if (value !== activeValue) return null
    return (
      <div
        ref={ref}
        role="tabpanel"
        className={cn('animate-fade-in', className)}
        {...props}
      >
        {children}
      </div>
    )
  }
)

TabPanel.displayName = 'TabPanel'