import { forwardRef, HTMLAttributes, useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/utils'
import { ChevronDown, Check } from 'lucide-react'

export interface DropdownItem {
  label: string
  value: string
  icon?: React.ReactNode
  description?: string
  disabled?: boolean
  danger?: boolean
  divider?: boolean
}

export interface DropdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onSelect'> {
  trigger: React.ReactNode
  items: DropdownItem[]
  onSelect: (value: string) => void
  align?: 'left' | 'right'
  width?: number | 'trigger'
  closeOnSelect?: boolean
}

export const Dropdown = forwardRef<HTMLDivElement, DropdownProps>(
  (
    { className, trigger, items, onSelect, align = 'left', width = 'trigger', closeOnSelect = true, ...props },
    ref
  ) => {
    const [isOpen, setIsOpen] = useState(false)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          if (triggerRef.current && !triggerRef.current.contains(event.target as Node)) {
            setIsOpen(false)
          }
        }
      }
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleKeyDown = (e: React.KeyboardEvent) => {
      if (!isOpen) {
        if (['Enter', ' ', 'ArrowDown'].includes(e.key)) {
          e.preventDefault()
          setIsOpen(true)
        }
        return
      }
      switch (e.key) {
        case 'Escape':
          e.preventDefault()
          setIsOpen(false)
          triggerRef.current?.focus()
          break
        case 'Tab':
          setIsOpen(false)
          break
      }
    }

    const handleItemClick = (value: string, disabled?: boolean) => {
      if (disabled) return
      onSelect(value)
      if (closeOnSelect) setIsOpen(false)
    }

    const dropdownWidth = width === 'trigger' ? undefined : `${width}px`

    const dropdownContent = (
      <div
        ref={dropdownRef}
        role="menu"
        className={cn(
          'absolute z-50 mt-1.5 bg-bg-card border border-border rounded-radius-lg shadow-glow-teal animate-fade-in overflow-hidden',
          'min-w-[180px] max-w-[320px]',
          align === 'right' && 'right-0',
          align === 'left' && 'left-0'
        )}
        style={{ width: dropdownWidth }}
      >
        <ul role="presentation" className="py-1">
          {items.map((item, index) => (
            <li key={`${item.value}-${index}`}>
              {item.divider && (
                <hr className="my-1 border-border" role="separator" />
              )}
              {!item.divider && (
                <button
                  type="button"
                  role="menuitem"
                  aria-disabled={item.disabled}
                  onClick={() => handleItemClick(item.value, item.disabled)}
                  disabled={item.disabled}
                  className={cn(
                    'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                    'hover:bg-bg-soft focus:bg-bg-soft focus:outline-none',
                    item.disabled && 'opacity-40 cursor-not-allowed text-text-subtle',
                    item.danger && 'text-accent-orange hover:bg-accent-orange/10'
                  )}
                >
                  {item.icon && <span className="w-5 h-5 flex-shrink-0 text-text-muted">{item.icon}</span>}
                  <div className="flex-1 min-w-0">
                    <span className="truncate block font-medium">{item.label}</span>
                    {item.description && <span className="truncate block text-ui-xs text-text-subtle">{item.description}</span>}
                  </div>
                </button>
              )}
            </li>
          ))}
        </ul>
      </div>
    )

    return (
      <div ref={ref} className={cn('relative inline-block', className)} {...props}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={handleKeyDown}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          className="flex items-center gap-2"
        >
          {trigger}
          <ChevronDown className={cn('w-4 h-4 transition-transform', isOpen && 'rotate-180')} />
        </button>
        {isOpen && createPortal(dropdownContent, document.body)}
      </div>
    )
  }
)

Dropdown.displayName = 'Dropdown'