import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'

import { Toggle } from '../toggle'
import type { ToolbarToggleProps } from './toolbar.types'

export function ToolbarToggle({ disabled, ...props }: ToolbarToggleProps) {
  return <BaseToolbar.Button disabled={disabled} render={<Toggle {...props} />} />
}
