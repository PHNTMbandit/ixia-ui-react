import { Button as BaseButton } from '@base-ui/react'

import { cn } from '@/utils/cn'
import { hasSingleElementChild } from '@/utils/has-single-element-child'
import { trimTextChildren } from '@/utils/trim-text-children'

import { buttonVariants } from './button.types'
import type { ButtonProps } from './button.types'

export function Button(buttonProps: ButtonProps) {
  const {
    size = 'medium',
    tone = 'brand',
    variant = 'fill',
    className,
    children,
    ...props
  } = buttonProps

  let iconOnly: '' | undefined = undefined

  if (hasSingleElementChild(children)) {
    iconOnly = ''
  }

  return (
    <BaseButton
      data-slot="button"
      data-icon-only={iconOnly}
      data-size={size}
      className={cn(buttonVariants({ size, tone, variant }), className)}
      {...props}
    >
      {trimTextChildren(children)}
    </BaseButton>
  )
}
