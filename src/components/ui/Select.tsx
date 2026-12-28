import { forwardRef, HTMLAttributes, useId, useRef, useState, useEffect } from 'react'
import { cn } from '../../lib/utils'
import { ChevronDown, ChevronUp, Check } from 'lucide-react'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
  icon?: React.ReactNode
  description?: string
}

export interface SelectProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  label?: string
  error?: string
  helperText?: string
  placeholder?: string
  options: SelectOption[]
  disabled?: boolean
  required?: boolean
  value?: string
  onChange?: (value: string) => void
  searchable?: boolean
  multiple?: boolean
  clearable?: boolean
}

export const Select = forwardRef<HTMLDivElement, SelectProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      placeholder = 'Selecione...',
      options,
      value,
      onChange,
      searchable = false,
      multiple = false,
      clearable = false,
      id,
      disabled,
      required,
      ...props
    },
    ref
  ) => {
    const generatedId = useId()
    const selectId = id || generatedId
    const [isOpen, setIsOpen] = useState(false)
    const [search, setSearch] = useState('')
    const [highlightedIndex, setHighlightedIndex] = useState(-1)
    const dropdownRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)

    const filteredOptions = searchable
      ? options.filter((opt) =>
          opt.label.toLowerCase().includes(search.toLowerCase()) ||
          opt.value.toLowerCase().includes(search.toLowerCase())
        )
      : options

    const selectedValues = multiple ? value?.split(',') ?? [] : []
    const selectedOptions = selectedValues
      .map((selectedValue) => options.find((option) => option.value === selectedValue))
      .filter((option) => option !== undefined)

    useEffect(() => {
      function handleClickOutside(event: MouseEvent) {
        if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
          if (triggerRef.current && !triggerRef.current.contains(event.target as Node)) {
            setIsOpen(false)
            setSearch('')
            setHighlightedIndex(-1)
          }
        }
      }

      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    useEffect(() => {
      if (isOpen) {
        setHighlightedIndex(-1)
      }
    }, [isOpen, filteredOptions])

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
          setSearch('')
          setHighlightedIndex(-1)
          triggerRef.current?.focus()
          break
        case 'ArrowDown':
          e.preventDefault()
          setHighlightedIndex((prev) => Math.min(prev + 1, filteredOptions.length - 1))
          break
        case 'ArrowUp':
          e.preventDefault()
          setHighlightedIndex((prev) => Math.max(prev - 1, 0))
          break
        case 'Enter':
        case ' ':
          e.preventDefault()
          if (highlightedIndex >= 0) {
            const opt = filteredOptions[highlightedIndex]
            if (!opt.disabled) handleSelect(opt.value)
          }
          break
        case 'Tab':
          setIsOpen(false)
          setSearch('')
          setHighlightedIndex(-1)
          break
        default:
          if (searchable && e.key.length === 1) {
            setSearch((prev) => prev + e.key.toLowerCase())
          }
      }
    }

    const handleSelect = (optValue: string) => {
      if (multiple) {
        const current = value ? value.split(',') : []
        const next = current.includes(optValue) ? current.filter((v) => v !== optValue) : [...current, optValue]
        onChange?.(next.join(','))
      } else {
        onChange?.(optValue)
        setIsOpen(false)
        setSearch('')
        setHighlightedIndex(-1)
      }
    }

    const handleClear = (e: React.MouseEvent) => {
      e.stopPropagation()
      onChange?.('')
      setIsOpen(false)
    }

    const displayValue = multiple
      ? selectedOptions.map((option) => option.label).join(', ')
      : options.find((option) => option.value === value)?.label ?? ''

    return (
      <div ref={ref} className={cn('relative w-full', className)} {...props}>
        {label && (
          <label htmlFor={selectId} className="block text-ui-sm font-medium text-text-muted mb-2">
            {label}
            {required && <span className="text-accent-orange ml-1" aria-hidden="true">*</span>}
          </label>
        )}

        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            id={selectId}
            onClick={() => !disabled && setIsOpen(!isOpen)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={`${selectId}-listbox`}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined}
            className={cn(
              'w-full flex items-center justify-between gap-3 px-4 py-3 bg-bg-soft border rounded-radius-md text-left transition-all duration-fast',
              'focus:border-accent-teal focus:ring-2 focus:ring-accent-teal/20 focus:bg-bg-card focus:outline-none',
              'hover:border-accent-teal/30',
              disabled && 'opacity-50 cursor-not-allowed',
              error && 'border-accent-orange/50 focus:border-accent-orange focus:ring-accent-orange/20',
              !error && 'border-border'
            )}
          >
            <div className="flex-1 flex items-center gap-2 min-w-0">
              {searchable && isOpen && (
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder={placeholder}
                  className="flex-1 bg-transparent text-text placeholder-text-muted text-ui-base outline-none"
                  autoFocus
                />
              )}
              {!isOpen || !searchable ? (
                <span className={cn('truncate block', !displayValue && 'text-text-muted')}>
                  {displayValue || placeholder}
                </span>
              ) : null}
              {multiple && selectedOptions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1" aria-hidden="true">
                  {selectedOptions.slice(0, 3).map((opt) => (
                    <span key={opt!.value} className="badge-teal text-ui-xs px-2 py-0.5">
                      {opt!.label}
                    </span>
                  ))}
                  {selectedOptions.length > 3 && (
                    <span className="badge text-ui-xs px-2 py-0.5">+{selectedOptions.length - 3}</span>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              {clearable && value && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="p-1 text-text-muted hover:text-accent-orange rounded-radius-sm hover:bg-bg-soft transition-colors"
                  aria-label="Limpar seleção"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
              {isOpen ? <ChevronUp className="w-5 h-5 text-text-muted transition-transform" /> : <ChevronDown className="w-5 h-5 text-text-muted transition-transform" />}
            </div>
          </button>

          {isOpen && (
            <div
              ref={dropdownRef}
              id={`${selectId}-listbox`}
              role="listbox"
              aria-multiselectable={multiple}
              className="absolute z-50 mt-1.5 w-full max-h-64 overflow-y-auto bg-bg-card border border-border rounded-radius-lg shadow-glow-teal animate-fade-in"
            >
              {searchable && (
                <div className="p-2 border-b border-border sticky top-0 bg-bg-card/95 backdrop-blur-sm">
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    placeholder="Buscar..."
                    className="w-full px-3 py-2 bg-bg-soft border border-border rounded-radius-md text-text placeholder-text-muted text-ui-sm outline-none focus:border-accent-teal"
                  />
                </div>
              )}
              {filteredOptions.length === 0 ? (
                <div className="px-4 py-6 text-center text-text-muted text-ui-sm">
                  {searchable ? 'Nenhum resultado encontrado' : 'Nenhuma opção disponível'}
                </div>
              ) : (
                <ul role="presentation" className="py-1">
                  {filteredOptions.map((option, index) => (
                    <li key={option.value}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={multiple ? (value?.split(',') || []).includes(option.value) : value === option.value}
                        aria-disabled={option.disabled}
                        onClick={() => !option.disabled && handleSelect(option.value)}
                        onMouseEnter={() => setHighlightedIndex(index)}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors',
                          'hover:bg-bg-soft focus:bg-bg-soft',
                          highlightedIndex === index && 'bg-bg-soft outline-none',
                          option.disabled && 'opacity-40 cursor-not-allowed text-text-subtle'
                        )}
                      >
                        {option.icon && <span className="w-5 h-5 flex-shrink-0 text-text-muted">{option.icon}</span>}
                        <div className="flex-1 min-w-0">
                          <span className="truncate block text-text font-medium">{option.label}</span>
                          {option.description && <span className="truncate block text-ui-xs text-text-subtle">{option.description}</span>}
                        </div>
                        {multiple && (value?.split(',') || []).includes(option.value) && (
                          <Check className="w-5 h-5 text-accent-teal flex-shrink-0" />
                        )}
                        {!multiple && value === option.value && (
                          <Check className="w-5 h-5 text-accent-teal flex-shrink-0" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {error && (
          <p id={`${selectId}-error`} className="mt-2 text-ui-sm text-accent-orange flex items-center gap-1" role="alert">
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={`${selectId}-helper`} className="mt-2 text-ui-sm text-text-subtle">
            {helperText}
          </p>
        )}
      </div>
    )
  }
)

Select.displayName = 'Select'