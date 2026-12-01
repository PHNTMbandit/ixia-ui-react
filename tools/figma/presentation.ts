import type { Color, Layer, Library, Sample } from './schema'

export const PRESENTATION_LIMIT = 3

// Keep captured visuals, not component references, slots, properties or interactions.
export function staticLayer(layer: Layer): Layer {
  const { figma: _annotations, children, ...visual } = layer
  return {
    ...visual,
    ...(children
      ? {
          children: children
            .filter((child) => !child.figma?.show?.endsWith('=false'))
            .map(staticLayer),
        }
      : {}),
  }
}

function mapPreview(library: Library): Sample {
  const color = (name: string): Color => {
      const value = library.tokens.find((token) => token.name === name)?.values.light
      if (!value || typeof value !== 'object') {
        throw new Error(`The static Map preview needs the ${name} color token.`)
      }
      return value
    },
    frame = (
      name: string,
      x: number,
      y: number,
      width: number,
      height: number,
      token: string,
      radius = 0,
    ): Layer => ({
      fill: color(token),
      fillToken: { name: token },
      height,
      kind: 'frame',
      name,
      opacity: 1,
      radii: [radius, radius, radius, radius],
      width,
      x,
      y,
    }),
    vector = (name: string, paths: string, token: string): Layer => ({
      color: color(token),
      colorToken: { name: token },
      height: 480,
      kind: 'svg',
      name,
      opacity: 1,
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="880" height="480" viewBox="0 0 880 480">${paths}</svg>`,
      width: 880,
      x: 0,
      y: 0,
    }),
    label: Layer = {
      fill: color('color/on/surface'),
      fillToken: { name: 'color/on/surface' },
      fontFamily: library.variables?.textStyles[0]?.family || 'Inter',
      fontSize: 16,
      fontWeight: 500,
      height: 24,
      kind: 'text',
      name: 'Map caption',
      opacity: 1,
      text: 'Offline schematic - not live map data',
      width: 420,
      x: 24,
      y: 24,
    }
  return {
    family: 'Map',
    id: 'presentation-map-schematic',
    layer: {
      ...frame('Offline map schematic', 0, 0, 880, 480, 'color/neutral/container', 16),
      clips: true,
      children: [
        frame('District', 80, 110, 180, 130, 'color/surface/background', 20),
        frame('District', 480, 70, 260, 100, 'color/surface/background', 20),
        frame('District', 500, 300, 240, 110, 'color/surface/background', 20),
        vector(
          'Streets',
          '<path d="M0 270H880M310 0V480M440 0V480M0 60H880M0 440H880M780 0V480" fill="none" stroke="#000" stroke-width="14"/>',
          'color/border',
        ),
        vector(
          'Illustrative route',
          '<path d="M180 190L310 190L310 270L620 270L620 360" fill="none" stroke="#000" stroke-width="6" stroke-linejoin="round"/>',
          'color/brand/default',
        ),
        ...[
          [180, 190],
          [440, 270],
          [620, 360],
        ].map(([x, y]) => frame('Map pin', x - 10, y - 10, 20, 20, 'color/brand/default', 10)),
        {
          ...frame('Caption', 16, 16, 460, 64, 'color/surface/background', 12),
          children: [{ ...label, x: 16, y: 20 }],
        },
      ],
    },
    name: 'Offline schematic (not live map data)',
    state: 'Default',
  }
}

function needsMapKey(layer: Layer): boolean {
  return (
    Boolean(layer.text?.includes('VITE_GOOGLE_MAPS_API_KEY')) ||
    Boolean(layer.children?.some(needsMapKey))
  )
}

export function presentationSamples(library: Library, group: string) {
  const captured = library.samples.filter((sample) => sample.family.split('/')[0] === group),
    warnings: string[] = []
  if (
    group === 'Map' &&
    (!captured.length || captured.every((sample) => needsMapKey(sample.layer)))
  ) {
    return {
      samples: [mapPreview(library)],
      warnings: ['Map uses an illustrative offline schematic, not Google Maps tiles or live data.'],
    }
  }
  // Exclude oversized documentation/measurement wrappers when a compact capture is available.
  let candidates = captured.filter(
    (sample) =>
      sample.layer.width <= library.viewport.width * 2 &&
      sample.layer.height <= library.viewport.height * 2 &&
      !(group === 'Map' && needsMapKey(sample.layer)),
  )
  if (!candidates.length) {
    candidates = (library.parts?.components || [])
      .filter((part) => part.group === group)
      .flatMap((part): Sample[] => {
        const variant =
          part.variants.find((entry) =>
            Object.entries(part.defaults).every(([key, value]) => entry.props[key] === value),
          ) || part.variants[0]
        return variant
          ? [
              {
                family: group,
                id: `presentation-${part.component}`,
                layer: variant.layer,
                name: part.component,
                state: 'Default',
              },
            ]
          : []
      })
    if (captured.length && candidates.length) {
      warnings.push(
        `${group}: using compact component captures instead of oversized story previews.`,
      )
    }
  }
  if (!candidates.length) candidates = captured
  // An open overlay is more informative than a second copy of its closed trigger.
  const stories = new Map<string, Sample>()
  for (const sample of candidates) {
    if (!stories.has(sample.id) || sample.state === 'Open') stories.set(sample.id, sample)
  }
  const priority = (sample: Sample) =>
    /^playground$/i.test(sample.name)
      ? 0
      : /^(default|basic|overview|variants|sizes|tones)$/i.test(sample.name)
        ? 1
        : 2
  const samples = [...stories.values()]
    // oxlint-disable-next-line unicorn/no-array-sort -- the plugin targets ES2020.
    .sort((a, b) => priority(a) - priority(b))
    .slice(0, PRESENTATION_LIMIT)
    .map((sample) => ({ ...sample, layer: staticLayer(sample.layer) }))
  if (!samples.length) throw new Error(`${group} has no captured visuals for a presentation.`)
  return { samples, warnings }
}
