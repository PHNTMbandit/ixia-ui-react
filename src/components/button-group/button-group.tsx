/* eslint-disable jsx-a11y/prefer-tag-over-role -- An action group is not a form fieldset. */
import { cn } from '@/utils/cn'

import { buttonGroupVariants } from './button-group.types'
import type { ButtonGroupProps } from './button-group.types'

export function ButtonGroup({
  orientation = 'horizontal',
  separator = true,
  className,
  ref,
  ...props
}: ButtonGroupProps) {
  return (
    <div
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(buttonGroupVariants({ orientation, separator }), className)}
      ref={ref}
      {...props}
    />
  )
}
