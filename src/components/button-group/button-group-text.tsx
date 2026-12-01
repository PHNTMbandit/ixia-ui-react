import { useRender } from '@base-ui/react/use-render'

import { cn } from '@/utils/cn'
import { trimTextChildren } from '@/utils/trim-text-children'

import type { ButtonGroupTextProps } from './button-group.types'

export function ButtonGroupText({
  render,
  className,
  children,
  ref,
  ...props
}: ButtonGroupTextProps) {
  return useRender({
    defaultTagName: 'div',
    props: {
      children: trimTextChildren(children),
      className: cn(
        'flex items-center justify-center gap-2xs rounded-xl border border-neutral-border bg-neutral-container px-sm style-text-default-0 [&>svg]:size-md',
        className,
      ),
      'data-slot': 'button-group-text',
      ...props,
    },
    ref,
    render,
  })
}
