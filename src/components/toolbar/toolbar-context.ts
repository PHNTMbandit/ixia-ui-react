import { createContext, useContext } from 'react'

import type { ToolbarProps } from './toolbar.types'

interface ToolbarContextValue {
  hasBackground: boolean
  size: NonNullable<ToolbarProps['size']>
}

const ToolbarContext = createContext<ToolbarContextValue | undefined>(undefined),
  useToolbarContext = () => useContext(ToolbarContext)

export { ToolbarContext, useToolbarContext }
export type { ToolbarContextValue }
