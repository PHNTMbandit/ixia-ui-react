import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'

import { cn } from '@/utils/cn'

import { buttonVariants } from '../button/button.types'
import { useToolbarContext } from './toolbar-context'
import type { ToolbarLinkProps } from './toolbar.types'

export function ToolbarLink({ size, tone = 'neutral', className, ...props }: ToolbarLinkProps) {
  const toolbar = useToolbarContext()

  return (
    <BaseToolbar.Link
      {...props}
      className={cn(
        buttonVariants({ size: size ?? toolbar?.size, tone, variant: 'link' }),
        className,
      )}
    />
  )
}
