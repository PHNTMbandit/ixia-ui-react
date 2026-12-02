import {
  DeleteMode,
  Draw90DegreePolygonMode,
  DrawCircleByDiameterMode,
  DrawCircleFromCenterMode,
  DrawEllipseByBoundingBoxMode,
  DrawEllipseUsingThreePointsMode,
  DrawLineStringMode,
  DrawPointMode,
  DrawPolygonMode,
  DrawRectangleFromCenterMode,
  DrawRectangleMode,
  DrawRectangleUsingThreePointsMode,
  DrawSquareFromCenterMode,
  DrawSquareMode,
  MeasureAngleMode,
  MeasureAreaMode,
  MeasureDistanceMode,
  ModifyMode,
  TransformMode,
  ViewMode,
} from '@deck.gl-community/editable-layers'
import type { GeoJsonEditMode } from '@deck.gl-community/editable-layers'

import { cn } from '@/utils'

import { Icon } from '../icon'
import type { IconName } from '../icon'
import { Toggle } from '../toggle'
import { useToolbarContext } from '../toolbar/toolbar-context'
import { ToolbarToggle } from '../toolbar/toolbar-toggle'
import { useIxiaMap } from './map.context'
import type { MapEditModeToggleProps } from './map.types'

const editModeIcons = new Map<unknown, IconName>([
  [DeleteMode, 'delete'],
  [Draw90DegreePolygonMode, 'frameCorners'],
  [DrawCircleByDiameterMode, 'circleDashed'],
  [DrawCircleFromCenterMode, 'circle'],
  [DrawEllipseByBoundingBoxMode, 'circleHalf'],
  [DrawEllipseUsingThreePointsMode, 'circleHalfTilt'],
  [DrawLineStringMode, 'line'],
  [DrawPointMode, 'dotOutline'],
  [DrawPolygonMode, 'polygon'],
  [DrawRectangleFromCenterMode, 'boundingBox'],
  [DrawRectangleMode, 'rectangle'],
  [DrawRectangleUsingThreePointsMode, 'rectangleDashed'],
  [DrawSquareFromCenterMode, 'selection'],
  [DrawSquareMode, 'square'],
  [MeasureAngleMode, 'angle'],
  [MeasureAreaMode, 'pencilRuler'],
  [MeasureDistanceMode, 'ruler'],
  [ViewMode, 'cursor'],
  [ModifyMode, 'arrowsOutCardinal'],
  [TransformMode, 'arrowsOutCardinal'],
])

export function MapEditModeToggle({ mode: Mode, className, ...props }: MapEditModeToggleProps) {
  const { setEditMode } = useIxiaMap(),
    toolbar = useToolbarContext(),
    iconName = editModeIcons.get(Mode) ?? 'polygon'
  let ModeToggle: typeof Toggle | typeof ToolbarToggle = Toggle

  if (toolbar) {
    ModeToggle = ToolbarToggle
  }

  return (
    <ModeToggle
      className={cn('', className)}
      value={Mode.name}
      tone="neutral"
      {...props}
      onPressedChange={(pressed) => {
        let nextMode: GeoJsonEditMode = new ViewMode()

        if (pressed) {
          nextMode = new Mode()
        }
        setEditMode?.(nextMode)
      }}
    >
      {({ pressed }) => {
        if (pressed) {
          return <Icon name={iconName} weight="fill" />
        }

        return <Icon name={iconName} weight="regular" />
      }}
    </ModeToggle>
  )
}
