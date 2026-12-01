import type { Input as BaseInput } from '@base-ui/react/input'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

const BYTES_PER_KILOBYTE = 1000,
  INITIAL_UNIT_INDEX = 0,
  INTEGER_PRECISION = 0,
  FRACTIONAL_PRECISION = 1,
  UNIT_INDEX_INCREMENT = 1,
  getPrecision = (size: number): number => {
    if (Number.isInteger(size)) {
      return INTEGER_PRECISION
    }
    return FRACTIONAL_PRECISION
  },
  formatFileSize = (bytes: number): string => {
    if (bytes < BYTES_PER_KILOBYTE) {
      return `${bytes} B`
    }

    const units = ['KB', 'MB', 'GB', 'TB']
    let size = bytes / BYTES_PER_KILOBYTE,
      unitIndex = INITIAL_UNIT_INDEX

    while (size >= BYTES_PER_KILOBYTE && unitIndex < units.length - UNIT_INDEX_INCREMENT) {
      size /= BYTES_PER_KILOBYTE
      unitIndex += UNIT_INDEX_INCREMENT
    }

    return `${size.toFixed(getPrecision(size))} ${units[unitIndex]}`
  },
  inputSurfaceVariants = {
    ghost: 'bg-transparent outline-transparent',
    outline: 'bg-transparent outline-border',
    primary: 'bg-surface shadow-2xs',
    secondary: 'bg-neutral-container',
  } as const,
  inputVariants = cva(
    'group flex w-full items-center border border-transparent text-ellipsis caret-brand-border-strong transition-all duration-hover outline-none placeholder:text-on-surface-muted focus-within:border-brand-border-strong not-focus-within:hover:border-border-strong disabled:cursor-not-allowed aria-invalid:border-error-border-strong aria-invalid:bg-error-container aria-invalid:text-error-on-container aria-invalid:caret-error-border-strong aria-invalid:focus-within:border-error-border-strong aria-invalid:not-focus-within:hover:border-error-border-strong data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-50',
    {
      defaultVariants: {
        size: 'medium',
        variant: 'primary',
      },
      variants: {
        size: {
          large: 'h-2xl gap-xs rounded-2xl px-md style-text-prose-1',
          medium: 'h-xl gap-2xs rounded-xl px-sm style-text-prose-0',
          small: 'h-lg gap-3xs rounded-lg pr-3xs pl-xs style-text-prose--1',
        },
        variant: {
          ...inputSurfaceVariants,
          ghost: 'bg-transparent',
          outline: 'border-border bg-transparent',
        },
      },
    },
  )

type InputProps = VariantProps<typeof inputVariants> &
  Omit<ComponentProps<typeof BaseInput>, 'size'> & {
    fileUploadButtonLabel?: string
    fileUploadButtonIcon?: React.ReactNode
    maxFiles?: number
    maxFileSize?: number
    clearFilesLabel?: string
    filesSelectedLabel?: (count: number) => string
    maxFilesErrorLabel?: (maxFiles: number) => string
    maxFileSizeErrorLabel?: (fileName: string, maxFileSize: string) => string
    compact?: boolean
  }

export { formatFileSize, inputSurfaceVariants, inputVariants, type InputProps }
