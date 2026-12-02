import {
  DeleteMode,
  Draw90DegreePolygonMode,
  DrawEllipseUsingThreePointsMode,
  DrawLineStringMode,
  DrawPointMode,
  DrawPolygonMode,
  DrawRectangleUsingThreePointsMode,
  EditableGeoJsonLayer,
  MeasureAngleMode,
  MeasureAreaMode,
  MeasureDistanceMode,
  ViewMode,
} from '@deck.gl-community/editable-layers'
import type { GeoJsonEditMode } from '@deck.gl-community/editable-layers'
import type { LayersList } from '@deck.gl/core'
import { GoogleMapsOverlay } from '@deck.gl/google-maps'
import { useMap } from '@vis.gl/react-google-maps'
import React from 'react'

import { useIxiaMap } from '../map.context'
import type { DeckGLLayerConfig } from '../map.types'
import type { GoogleMapDeckGLOverlayProps } from './google-map.types'

const CLICK_ONLY_MODES = new Set<unknown>([
  DeleteMode,
  Draw90DegreePolygonMode,
  DrawEllipseUsingThreePointsMode,
  DrawLineStringMode,
  DrawPointMode,
  DrawPolygonMode,
  DrawRectangleUsingThreePointsMode,
  MeasureAngleMode,
  MeasureAreaMode,
  MeasureDistanceMode,
  ViewMode,
])

function cloneLayers(configs: DeckGLLayerConfig[], editMode?: GeoJsonEditMode): LayersList {
  return configs.map(({ id, visualLayer: layer, layerProps, visible }) =>
    layer.clone({
      ...layerProps,
      ...(layer instanceof EditableGeoJsonLayer && editMode && { mode: editMode }),
      id,
      visible: visible ?? true,
    }),
  )
}

export function GoogleMapDeckGLOverlay({
  interleaved = false,
  ...deckProps
}: GoogleMapDeckGLOverlayProps) {
  const map = useMap(),
    ixiaMap = useIxiaMap(),
    overlayRef = React.useRef<GoogleMapsOverlay | undefined>(undefined)

  React.useEffect(() => {
    if (!map) {
      return undefined
    }

    const overlay = new GoogleMapsOverlay({ interleaved })
    overlayRef.current = overlay
    overlay.setMap(map)

    return () => {
      overlayRef.current = undefined
      overlay.finalize()
    }
  }, [map, interleaved])

  React.useEffect(() => {
    let draggableCursor: string | undefined = undefined,
      gestureHandling: 'greedy' | 'none' = 'greedy'

    if (ixiaMap.editMode && !(ixiaMap.editMode instanceof ViewMode)) {
      draggableCursor = 'crosshair'
    }

    // Modes that listen for drags (handles, rectangles, circles, transforms) would otherwise also pan the map.
    if (ixiaMap.editMode && !CLICK_ONLY_MODES.has(ixiaMap.editMode.constructor)) {
      gestureHandling = 'none'
    }

    map?.setOptions({ draggableCursor, gestureHandling })
  }, [map, ixiaMap.editMode])

  React.useEffect(() => {
    overlayRef.current?.setProps({
      ...deckProps,
      interleaved,
      layers: cloneLayers(
        ixiaMap.layers.filter((layer): layer is DeckGLLayerConfig => layer.kind === 'deckgl'),
        ixiaMap.editMode,
      ),
    })
  })

  return undefined
}
