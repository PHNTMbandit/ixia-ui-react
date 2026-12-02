import { cn } from '@/utils'

import { ToggleGroup } from '../toggle-group'
import { useIxiaMap } from './map.context'
import type { MapEditModeGroupProps } from './map.types'

export function MapEditModeGroup({ className, ref, ...props }: MapEditModeGroupProps) {
  const { editMode } = useIxiaMap(),
    value = [editMode?.constructor.name ?? '']

  return (
    <ToggleGroup
      orientation="vertical"
      value={value}
      className={cn('', className)}
      ref={ref}
      {...props}
    />
  )
}
