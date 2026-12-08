import { composeStory } from '@storybook/react-vite'
import chroma from 'chroma-js'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
// The test globals have no TypeScript types in this project, so they must be imported.
// oxlint-disable-next-line vitest/no-importing-vitest-globals
import { describe, expect, it, vi } from 'vite-plus/test'

import { useIxiaMap } from '../map.context'
import type { MapLayerConfig } from '../map.types'
import meta, { Draw } from './google-map.stories'

import '../../../styles/input.css'

const captureLayer = vi.hoisted(() => vi.fn<(layer: MapLayerConfig) => void>()),
  OPAQUE_ALPHA = 255

vi.mock(import('@vis.gl/react-google-maps'), async (importOriginal) => ({
  ...(await importOriginal()),
  // oxlint-disable-next-line unicorn/no-null
  useMap: () => null,
}))

vi.mock(import('./google-map-deckgl-overlay'), () => ({
  GoogleMapDeckGLOverlay() {
    const [layer] = useIxiaMap().layers
    captureLayer(layer)
    return undefined
  },
}))

function getLayerProps() {
  const [layer] = captureLayer.mock.lastCall ?? []
  if (layer?.kind !== 'deckgl' || !('selectedFeatureIndexes' in layer.layerProps)) {
    throw new Error('Expected the editable deck.gl layer')
  }
  return layer.layerProps
}

describe('measurement tooltips in the Draw story', () => {
  it('uses Tooltip tokens and refreshes them on a theme change without changing selection', () => {
    expect.hasAssertions()

    let theme = 'light'
    const DrawStory = composeStory(Draw, {
        ...meta,
        decorators: [(story, { globals }) => story({ globals: { ...globals, theme } })],
      }),
      host = document.createElement('div'),
      reference = document.createElement('span'),
      root = createRoot(host)

    Object.assign(reference.style, {
      backgroundColor: 'var(--ixia-surface-2)',
      borderRadius: 'var(--ixia-radius-md)',
      color: 'var(--ixia-on-surface)',
      fontFamily: 'var(--ixia-font-body)',
      fontSize: 'var(--ixia-text-sm)',
      padding: 'var(--ixia-spacing-3xs) var(--ixia-spacing-xs)',
    })
    document.body.append(host, reference)
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)

    function renderTheme(scheme: 'light' | 'dark') {
      theme = scheme
      reference.dataset.theme = scheme
      act(() => root.render(<DrawStory apiKey="offline-test" />))
      const style = getComputedStyle(reference),
        props = getLayerProps()

      expect(props).toMatchObject({
        _subLayerProps: {
          tooltips: {
            background: true,
            backgroundBorderRadius: Number.parseFloat(style.borderTopLeftRadius),
            backgroundPadding: [
              Number.parseFloat(style.paddingInlineStart),
              Number.parseFloat(style.paddingBlockStart),
            ],
            fontFamily: style.fontFamily,
            getBackgroundColor: [...chroma(style.backgroundColor).rgb(), OPAQUE_ALPHA],
            getColor: [...chroma(style.color).rgb(), OPAQUE_ALPHA],
            getSize: Number.parseFloat(style.fontSize),
          },
        },
      })

      return props.selectedFeatureIndexes
    }

    try {
      const lightSelection = renderTheme('light'),
        lightBackgroundColor = getComputedStyle(reference).backgroundColor

      expect(renderTheme('dark')).toBe(lightSelection)
      expect(getComputedStyle(reference).backgroundColor).not.toBe(lightBackgroundColor)
    } finally {
      act(() => root.unmount())
      vi.unstubAllGlobals()
      host.remove()
      reference.remove()
    }
  })
})
