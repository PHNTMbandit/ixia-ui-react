import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'

import { cn } from '@/utils/cn'

import { Button } from '../button'
import { useToolbarContext } from './toolbar-context'
import type { ToolbarButtonProps } from './toolbar.types'

const ghostHoverOnBackground = {
  accent: 'hover:bg-accent-container-high',
  brand: 'hover:bg-brand-container-high',
  error: 'hover:bg-error-container-high',
  info: 'hover:bg-info-container-high',
  neutral: 'hover:bg-neutral-container-high',
  success: 'hover:bg-success-container-high',
  warning: 'hover:bg-warning-container-high',
} as const

export function ToolbarButton({
  size,
  tone = 'neutral',
  variant = 'ghost',
  className,
  ...props
}: ToolbarButtonProps) {
  const toolbar = useToolbarContext()

  return (
    <BaseToolbar.Button
      {...props}
      render={(innerProps) => (
        <Button
          {...innerProps}
          size={size ?? toolbar?.size}
          tone={tone}
          variant={variant}
          className={cn(
            toolbar?.hasBackground &&
              variant === 'ghost' &&
              ghostHoverOnBackground[tone ?? 'neutral'],
            className,
          )}
        />
      )}
    />
  )
}
