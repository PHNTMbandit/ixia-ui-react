import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'

import { cn } from '@/utils/cn'

import { useToolbarContext } from '../toolbar/toolbar-context'
import { ToggleGroupContext } from './toggle-group-context'
import { toggleGroupVariants } from './toggle-group.types'
import type { ToggleGroupProps } from './toggle-group.types'

export function ToggleGroup({
  size = 'medium',
  variant,
  className,
  ref,
  ...props
}: ToggleGroupProps) {
  const toolbar = useToolbarContext(),
    displaySize = size ?? 'medium',
    hasBackground = variant === undefined || variant === 'default'
  return (
    <ToggleGroupContext.Provider
      value={{ hasBackground: hasBackground || Boolean(toolbar?.hasBackground), size: displaySize }}
    >
      <BaseToggleGroup
        className={cn(
          toggleGroupVariants({ size: displaySize, variant }),
          hasBackground && toolbar?.hasBackground && 'p-0',
          className,
        )}
        data-size={displaySize}
        ref={ref}
        {...props}
      />
    </ToggleGroupContext.Provider>
  )
}
