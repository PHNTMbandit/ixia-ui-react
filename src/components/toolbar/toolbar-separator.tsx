import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'

import { cn } from '@/utils/cn'

import { toolbarSeparatorVariants } from './toolbar.types'
import type { ToolbarSeparatorProps } from './toolbar.types'

export function ToolbarSeparator({ className, ...props }: ToolbarSeparatorProps) {
  return <BaseToolbar.Separator className={cn(toolbarSeparatorVariants(), className)} {...props} />
}
