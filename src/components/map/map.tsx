import { ViewMode } from '@deck.gl-community/editable-layers'
import { useState } from 'react'

import { MapContext } from './map.context'
import type { MapProps } from './map.types'

export function Map({ defaultEditMode, layers, onVisibilityChange, children }: MapProps) {
  const [editMode, setEditMode] = useState(defaultEditMode ?? new ViewMode())

  return (
    <MapContext.Provider
      value={{
        editMode,
        layers,
        onVisibilityChange,
        setEditMode,
      }}
    >
      {children}
    </MapContext.Provider>
  )
}
