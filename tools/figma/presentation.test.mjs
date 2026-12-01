import assert from 'node:assert/strict'
import { test } from 'node:test'

import { PRESENTATION_LIMIT, presentationSamples, staticLayer } from './presentation.ts'

const frame = {
    kind: 'frame',
    name: 'Preview',
    x: 0,
    y: 0,
    width: 240,
    height: 80,
    opacity: 1,
  },
  sample = (name, state = 'Default') => ({
    id: name,
    name,
    family: 'Button',
    state,
    layer: frame,
  }),
  library = (samples, components = []) => ({
    samples,
    parts: { components },
    viewport: { width: 1440, height: 1000 },
  })

test('presentation is bounded, prioritizes playgrounds and keeps one open state per story', () => {
  const samples = [
      sample('Other'),
      sample('Variants'),
      sample('Playground'),
      sample('More'),
      sample('Playground', 'Open'),
      sample('Last'),
    ],
    result = presentationSamples(library(samples), 'Button')
  assert.equal(result.samples.length, PRESENTATION_LIMIT)
  assert.deepEqual(
    result.samples.map(({ name, state }) => [name, state]),
    [
      ['Playground', 'Open'],
      ['Variants', 'Default'],
      ['Other', 'Default'],
    ],
  )
})

test('static layers preserve text, token bindings and geometry without slots or component references', () => {
  const source = {
      ...frame,
      figma: { part: 'Missing dependency' },
      fillToken: { name: 'color/brand/default' },
      children: [
        { ...frame, name: 'Hidden icon', figma: { show: 'showIcon=false' } },
        {
          ...frame,
          name: 'Content',
          figma: { slot: 'body' },
          children: [{ ...frame, kind: 'text', text: 'Editable', figma: { text: 'label' } }],
        },
      ],
    },
    before = structuredClone(source),
    result = staticLayer(source)
  assert.deepEqual(source, before)
  assert.equal(result.figma, undefined)
  assert.deepEqual(result.fillToken, source.fillToken)
  assert.equal(result.width, source.width)
  assert.equal(result.children.length, 1)
  assert.equal(result.children[0].figma, undefined)
  assert.equal(result.children[0].children[0].figma, undefined)
  assert.equal(result.children[0].children[0].text, 'Editable')
})

test('parts-only and oversized story pages use the compact default component capture', () => {
  const part = {
    component: 'Chart',
    group: 'Chart',
    defaults: { size: 'small' },
    variants: [
      { props: { size: 'large' }, layer: { ...frame, width: 1200 } },
      { props: { size: 'small' }, layer: frame },
    ],
  }
  for (const samples of [
    [],
    [{ ...sample('Area'), family: 'Chart', layer: { ...frame, height: 20716 } }],
  ]) {
    const result = presentationSamples(library(samples, [part]), 'Chart')
    assert.equal(result.samples.length, 1)
    assert.equal(result.samples[0].layer.width, 240)
    assert.equal(result.samples[0].layer.height, 80)
    assert.equal(result.warnings.length, samples.length ? 1 : 0)
  }
})

test('a family without any visuals fails explicitly', () => {
  assert.throws(() => presentationSamples(library([]), 'Missing'), /no captured visuals/)
})

test('Map key prompts become a labelled, token-bound offline schematic', () => {
  const next = {
      ...library([
        {
          ...sample('Playground'),
          family: 'Map/Google Map',
          layer: {
            ...frame,
            children: [{ ...frame, kind: 'text', text: 'VITE_GOOGLE_MAPS_API_KEY' }],
          },
        },
      ]),
      tokens: [
        'color/brand/default',
        'color/surface/background',
        'color/on/surface',
        'color/neutral/container',
        'color/border',
      ].map((name) => ({
        name,
        values: { light: { r: 0.1, g: 0.2, b: 0.3, a: 1 } },
      })),
    },
    result = presentationSamples(next, 'Map'),
    serialized = JSON.stringify(result.samples)
  assert.equal(result.samples.length, 1)
  assert.match(serialized, /not live map data/)
  assert.match(serialized, /color\/brand\/default/)
  assert.doesNotMatch(serialized, /VITE_GOOGLE_MAPS_API_KEY/)
  assert.match(result.warnings[0], /illustrative offline schematic/)
  assert.equal(result.samples[0].layer.width, 880)
  assert.equal(result.samples[0].layer.height, 480)
  assert.throws(
    () => presentationSamples({ ...next, tokens: [] }, 'Map'),
    /needs the .* color token/,
  )
})

test('Map uses actual visual captures when present instead of inventing a replacement', () => {
  const actual = { ...sample('Playground'), family: 'Map/Google Map' },
    result = presentationSamples(library([actual]), 'Map')
  assert.deepEqual(result.samples, [actual])
  assert.deepEqual(result.warnings, [])
})
