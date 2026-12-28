"use client";

import React, { forwardRef, InputHTMLAttributes, TextareaHTMLAttributes, LabelHTMLAttributes, useState, useId, useRef, useImperativeHandle } from 'react'
import { cn } from '../../lib/utils'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  helperText?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  /** Show character counter for maxLength */
  showCount?: boolean
  /** Microinteraction: clear button when value exists */
  clearable?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      id,
      showCount = false,
      clearable = false,
      onChange,
      value,
      ...props
    },
    ref
  ) => {
    const inputRef = useRef<HTMLInputElement>(null)
    useImperativeHandle(ref, () => inputRef.current!)
    const generatedId = useId()
    const inputId = id || generatedId
    const errorId = `${inputId}-error`
    const helperId = `${inputId}-helper`
    const [isFocused, setIsFocused] = useState(false)
    const [showClear, setShowClear] = useState(false)

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (clearable) setShowClear(e.target.value.length > 0)
      onChange?.(e)
    }

    const handleClear = (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const input = inputRef.current
      if (!input) return
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
      setValue?.call(input, '')
      input.dispatchEvent(new Event('input', { bubbles: true }))
      setShowClear(false)
      input.focus()
    }

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              'block text-ui-sm font-medium text-text-muted mb-2 transition-colors duration-fast',
              isFocused && 'text-accent-blue',
              error && 'text-red-600 dark:text-red-400'
            )}
          >
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div
              className={cn(
                'absolute left-4 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none transition-colors duration-fast',
                isFocused && 'text-accent-blue',
                error && 'text-red-600 dark:text-red-400'
              )}
              aria-hidden="true"
            >
              {leftIcon}
            </div>
          )}
          <input
            ref={inputRef}
            id={inputId}
            className={cn(
              'w-full bg-bg-card border rounded-radius-md text-text placeholder-text-subtle transition-all duration-fast ease-out-expo',
              'focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/20 focus:bg-bg-card focus:outline-none',
              'hover:border-border-strong',
              leftIcon ? 'pl-12' : 'pl-4',
              rightIcon || showCount || (clearable && showClear) ? 'pr-12' : 'pr-4',
              'py-3 min-h-[48px]',
              error
                ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/20 bg-red-50 dark:bg-red-900/20'
                : 'border-border',
              isFocused && 'ring-1 ring-accent-blue/20',
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => { setIsFocused(false); setShowClear(false); }}
            value={value}
            {...props}
          />
          {(rightIcon || (clearable && showClear) || showCount) && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
              {rightIcon && (
                <span
                  className={cn(
                    'text-text-muted transition-colors duration-fast',
                    isFocused && 'text-accent-blue'
                  )}
                  aria-hidden="true"
                >
                  {rightIcon}
                </span>
              )}
              {clearable && showClear && (
                <button
                  type="button"
                  onMouseDown={handleClear}
                  className="p-1 rounded-md text-text-muted hover:text-text hover:bg-bg-soft transition-colors duration-fast"
                  aria-label="Limpar"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
              {showCount && props.maxLength && (
                <span className="text-ui-xs text-text-subtle font-mono tabular-nums" aria-hidden="true">
                  {(value?.toString().length || 0)}/{props.maxLength}
                </span>
              )}
            </div>
          )}
        </div>
        {error && (
          <p
            id={errorId}
            className="mt-2 text-ui-sm text-red-600 dark:text-red-400 flex items-center gap-1.5 animate-slide-down"
            role="alert"
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={helperId} className="mt-2 text-ui-sm text-text-subtle">
            {helperText}
          </p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

/**
 * Textarea - Multiline input with same microinteractions
 */
export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  helperText?: string
  showCount?: boolean
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      label,
      error,
      helperText,
      id,
      showCount = false,
      onChange,
      value,
      ...props
    },
    ref
  ) => {
    const generatedId = useId()
    const textareaId = id || generatedId
    const errorId = `${textareaId}-error`
    const helperId = `${textareaId}-helper`
    const [isFocused, setIsFocused] = useState(false)

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className={cn(
              'block text-ui-sm font-medium text-text-muted mb-2 transition-colors duration-fast',
              isFocused && 'text-accent-blue',
              error && 'text-red-600 dark:text-red-400'
            )}
          >
            {label}
          </label>
        )}
        <div className="relative">
          <textarea
            ref={ref}
            id={textareaId}
            className={cn(
              'w-full bg-bg-card border rounded-radius-md px-4 py-3 text-text placeholder-text-subtle transition-all duration-fast ease-out-expo resize-y min-h-[100px]',
              'focus:border-accent-blue focus:ring-2 focus:ring-accent-blue/20 focus:bg-bg-card focus:outline-none',
              'hover:border-border-strong',
              'pr-4',
              error
                ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/20 bg-red-50 dark:bg-red-900/20'
                : 'border-border',
              isFocused && 'ring-1 ring-accent-blue/20',
              className
            )}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? errorId : helperText ? helperId : undefined}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            value={value}
            {...props}
          />
          {showCount && props.maxLength && (
            <div className="absolute bottom-2 right-2 text-ui-xs text-text-subtle font-mono tabular-nums pointer-events-none" aria-hidden="true">
              {(value?.toString().length || 0)}/{props.maxLength}
            </div>
          )}
        </div>
        {error && (
          <p
            id={errorId}
            className="mt-2 text-ui-sm text-red-600 dark:text-red-400 flex items-center gap-1.5 animate-slide-down"
            role="alert"
          >
            <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
        {helperText && !error && (
          <p id={helperId} className="mt-2 text-ui-sm text-text-subtle">
            {helperText}
          </p>
        )}
      </div>
    )
  }
)

Textarea.displayName = 'Textarea'

/**
 * Label - Standalone label component
 */
export interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean
}

export const Label = forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, required, children, ...props }, ref) => (
    <label
      ref={ref}
      className={cn('block text-ui-sm font-medium text-text-muted mb-2 flex items-center gap-1', className)}
      {...props}
    >
      {children}
      {required && <span className="text-red-600 dark:text-red-400" aria-hidden="true">*</span>}
    </label>
  )
)

Label.displayName = 'Label'

/**
 * InputGroup - Compound component for grouped inputs (e.g. with prefix/suffix)
 */
export interface InputGroupProps {
  children: React.ReactNode
  className?: string
}

export function InputGroup({ children, className = '' }: InputGroupProps) {
  return (
    <div className={cn('flex w-full rounded-radius-md border border-border overflow-hidden', className)}>
      {React.Children.map(children, (child, index) => {
        if (!React.isValidElement(child)) return child
        return React.cloneElement(child as React.ReactElement<any>, {
          className: cn(
            (child.props.className || ''),
            'border-0 rounded-none focus:ring-0 focus:border-transparent',
            'flex-1 min-w-0',
            index > 0 && 'border-l-0 border-border',
          ),
        })
      })}
    </div>
  )
}

/**
 * InputPrefix / InputSuffix - For use inside InputGroup
 */
export interface InputAffixProps {
  children: React.ReactNode
  className?: string
}

export function InputPrefix({ children, className = '' }: InputAffixProps) {
  return (
    <div
      className={cn(
        'flex items-center px-3 bg-bg-soft border-r border-border text-text-muted',
        className
      )}
    >
      {children}
    </div>
  )
}

export function InputSuffix({ children, className = '' }: InputAffixProps) {
  return (
    <div
      className={cn(
        'flex items-center px-3 bg-bg-soft border-l border-border text-text-muted',
        className
      )}
    >
      {children}
    </div>
  )
}