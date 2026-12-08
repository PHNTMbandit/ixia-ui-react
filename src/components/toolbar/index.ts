import { Toolbar as ToolbarRoot } from './toolbar'
import { ToolbarButton } from './toolbar-button'
import { ToolbarGroup } from './toolbar-group'
import { ToolbarLink } from './toolbar-link'
import { ToolbarSeparator } from './toolbar-separator'
import { ToolbarToggle } from './toolbar-toggle'

const Toolbar = Object.assign(ToolbarRoot, {
  Button: ToolbarButton,
  Group: ToolbarGroup,
  Link: ToolbarLink,
  Separator: ToolbarSeparator,
  Toggle: ToolbarToggle,
})

export type {
  ToolbarButtonProps,
  ToolbarGroupProps,
  ToolbarLinkProps,
  ToolbarProps,
  ToolbarSeparatorProps,
  ToolbarToggleProps,
} from './toolbar.types'
export { ToolbarButton } from './toolbar-button'
export { ToolbarGroup } from './toolbar-group'
export { ToolbarLink } from './toolbar-link'
export { ToolbarSeparator } from './toolbar-separator'
export { ToolbarToggle } from './toolbar-toggle'

export { Toolbar }
