import { Separator as BaseSeparator } from '@base-ui/react/separator'

import { cn } from '@/utils/cn'

import type { ButtonGroupDividerProps } from './button-group.types'

export function ButtonGroupDivider({
  orientation = 'vertical',
  className,
  ref,
  ...props
}: ButtonGroupDividerProps) {
  return (
    <BaseSeparator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn(
        'relative shrink-0 self-stretch bg-surface-background',
        orientation === 'vertical' ? 'h-auto w-px' : 'h-px w-auto',
        className,
      )}
      ref={ref}
      {...props}
    />
  )
}
