import type React from 'react'

type IconProps = React.ComponentProps<'svg'>
type IconComponent = React.ComponentType<IconProps>
type IconName =
  | 'add'
  | 'angle'
  | 'arrowsOutCardinal'
  | 'boundingBox'
  | 'chevronDown'
  | 'chevronLeft'
  | 'chevronRight'
  | 'chevronUp'
  | 'chevronsUpDown'
  | 'circle'
  | 'circleDashed'
  | 'circleHalf'
  | 'circleHalfTilt'
  | 'close'
  | 'columnFilter'
  | 'copy'
  | 'cursor'
  | 'delete'
  | 'dot'
  | 'dotOutline'
  | 'download'
  | 'ellipsis'
  | 'error'
  | 'fieldError'
  | 'fileUpload'
  | 'filter'
  | 'firstPage'
  | 'folder'
  | 'folderExpandAll'
  | 'folderOpen'
  | 'frameCorners'
  | 'hand'
  | 'hidden'
  | 'info'
  | 'lastPage'
  | 'layers'
  | 'line'
  | 'lineSegment'
  | 'locked'
  | 'minus'
  | 'pencilRuler'
  | 'percent'
  | 'polygon'
  | 'rectangle'
  | 'rectangleDashed'
  | 'ruler'
  | 'search'
  | 'selection'
  | 'selected'
  | 'sort'
  | 'sortAscending'
  | 'sortDescending'
  | 'spinner'
  | 'square'
  | 'success'
  | 'unlocked'
  | 'upload'
  | 'visible'
  | 'warning'
  | '3d'
type IconRegistry = Record<IconName, IconComponent>
type IconOverrides = Partial<IconRegistry>
type IconWeight = 'thin' | 'light' | 'regular' | 'bold' | 'fill' | 'duotone'
type DefaultIconComponent = React.ComponentType<IconProps & { weight?: IconWeight }>
type DefaultIconRegistry = Record<IconName, DefaultIconComponent>

interface IconContextValue {
  icons: IconOverrides
  weight?: IconWeight
}

type IconRenderProps = IconProps & {
  name: IconName
  weight?: IconWeight
}
interface IconProviderProps {
  icons?: IconOverrides
  weight?: IconWeight
  children?: React.ReactNode
}

export type {
  DefaultIconComponent,
  DefaultIconRegistry,
  IconComponent,
  IconContextValue,
  IconName,
  IconOverrides,
  IconProps,
  IconProviderProps,
  IconRegistry,
  IconRenderProps,
  IconWeight,
}
