import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'

import { cn } from '@/utils/cn'

import { ToggleGroupContext } from '../toggle-group/toggle-group-context'
import { ToolbarContext } from './toolbar-context'
import { toolbarVariants } from './toolbar.types'
import type { ToolbarProps } from './toolbar.types'

export function Toolbar({ size, variant, className, ref, ...props }: ToolbarProps) {
  const displaySize = size ?? 'medium',
    hasBackground = variant === undefined || variant === 'default' || variant === 'elevated'

  return (
    <ToolbarContext value={{ hasBackground, size: displaySize }}>
      <ToggleGroupContext value={{ hasBackground, size: displaySize }}>
        <BaseToolbar.Root
          className={cn(toolbarVariants({ size: displaySize, variant }), className)}
          data-size={displaySize}
          ref={ref}
          {...props}
        />
      </ToggleGroupContext>
    </ToolbarContext>
  )
}
