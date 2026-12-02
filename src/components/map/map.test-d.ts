import type { EditableGeoJsonLayer } from '@deck.gl-community/editable-layers'

import type { EditableGeoJsonLayerConfig, MapLayerConfig, MapLayerMetadata } from './index'

type AssertNever<Value extends never> = Value
type Differences<Actual, Expected> = Exclude<Actual, Expected> | Exclude<Expected, Actual>

type EditableLayerContract = AssertNever<Exclude<EditableGeoJsonLayerConfig, MapLayerConfig>>

type LayerMetadataContract = AssertNever<Exclude<MapLayerConfig, MapLayerMetadata>>

type RawEditableLayerContract = AssertNever<Extract<EditableGeoJsonLayer, MapLayerConfig>>

type EditableDataContract = AssertNever<
  Differences<
    Parameters<
      NonNullable<EditableGeoJsonLayerConfig['layerProps']['onEdit']>
    >[number]['updatedData'],
    NonNullable<EditableGeoJsonLayerConfig['layerProps']['data']>
  >
>

type EditableVisibilityContract = AssertNever<
  Extract<keyof EditableGeoJsonLayerConfig['layerProps'], 'id' | 'visible'>
>

export type {
  EditableDataContract,
  EditableLayerContract,
  EditableVisibilityContract,
  LayerMetadataContract,
  RawEditableLayerContract,
}
