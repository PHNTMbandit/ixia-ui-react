import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'

import { cn } from '@/utils/cn'

import { toolbarGroupVariants } from './toolbar.types'
import type { ToolbarGroupProps } from './toolbar.types'

export function ToolbarGroup({ className, ...props }: ToolbarGroupProps) {
  return <BaseToolbar.Group className={cn(toolbarGroupVariants(), className)} {...props} />
}
