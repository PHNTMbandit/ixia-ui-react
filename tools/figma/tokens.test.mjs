import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'

import { buildVariables, COLLECTIONS } from './tokens.mjs'

const css = await readFile(new URL('../../src/styles/input.css', import.meta.url), 'utf8'),
  output = buildVariables(css),
  palette = output.collections.find((collection) => collection.name === COLLECTIONS.palette),
  semantics = output.collections.find((collection) => collection.name === COLLECTIONS.colors),
  scales = {
    white: {
      50: '#ffffff',
      100: '#fcfbfa',
      200: '#fcfaf8',
      300: '#f7f4f0',
      400: '#ede8e4',
      500: '#ded8d2',
      600: '#c8c1bb',
      700: '#c0b9b3',
      800: '#958d87',
      900: '#857d77',
      950: '#7d756f',
    },
    black: {
      50: '#766e69',
      100: '#726a65',
      200: '#514a46',
      300: '#3e3834',
      400: '#36302d',
      500: '#332d2a',
      600: '#322c29',
      700: '#2c2724',
      800: '#221d1a',
      900: '#14110f',
      950: '#090807',
    },
  }

function color(hex) {
  return {
    a: 1,
    b: Number.parseInt(hex.slice(5, 7), 16) / 255,
    g: Number.parseInt(hex.slice(3, 5), 16) / 255,
    r: Number.parseInt(hex.slice(1, 3), 16) / 255,
  }
}

await test('exports both achromatic scales and retains the legacy primitives', () => {
  for (const [family, steps] of Object.entries(scales)) {
    for (const [step, hex] of Object.entries(steps)) {
      const primitive = palette.variables.find((variable) => variable.name === `${family}/${step}`)
      assert.ok(primitive, `Missing ${family}/${step}`)
      assert.deepEqual(primitive.values.Default, color(hex))
    }
  }
  assert.deepEqual(
    palette.variables.find((variable) => variable.name === 'white').values.Default,
    color('#ffffff'),
  )
  assert.deepEqual(
    palette.variables.find((variable) => variable.name === 'black').values.Default,
    color('#000000'),
  )
  assert.ok(palette.variables.some((variable) => variable.name === 'neutral/200'))
})

await test('exports the achromatic semantic mappings as light and dark aliases', () => {
  const mappings = {
    'neutral/default': ['black/800', 'white/200'],
    'neutral/muted': ['black/200', 'white/700'],
    'neutral/on/default': ['white/50', 'black/900'],
    'neutral/container/low': ['white/300', 'black/800'],
    'neutral/container': ['white/400', 'black/600'],
    'neutral/container/high': ['white/500', 'black/300'],
    'neutral/on/container': ['black/800', 'white/200'],
    'neutral/on/container/muted': ['black/200', 'white/600'],
    'surface/background': ['white/200', 'black/900'],
    surface: ['white/50', 'black/800'],
    'surface/2': ['white/50', 'black/700'],
    'surface/3': ['white/50', 'black/500'],
    'surface/low': ['white/300', 'black/950'],
    'on/surface': ['black/900', 'white/200'],
    'on/surface/variant': ['black/200', 'white/500'],
    'on/surface/muted': ['black/50', 'white/700'],
    'on/surface/disabled': ['white/700', 'black/100'],
    border: ['white/400', 'black/400'],
    'border/strong': ['white/700', 'black/200'],
    'surface/inverse': ['black/800', 'white/300'],
    'on/surface/inverse': ['white/200', 'black/800'],
  }
  for (const tone of ['brand', 'accent', 'error', 'info', 'success', 'warning']) {
    mappings[`${tone}/on/default`] = ['white/50', 'black/900']
  }
  for (const [token, [light, dark]] of Object.entries(mappings)) {
    const alias = output.tokens[`color/${token}`],
      variable = semantics.variables.find((entry) => `${semantics.name}::${entry.name}` === alias)
    assert.ok(variable, `Missing color/${token}`)
    assert.deepEqual(variable.values, {
      Dark: { alias: `${COLLECTIONS.palette}::${dark}` },
      Light: { alias: `${COLLECTIONS.palette}::${light}` },
    })
  }
  assert.equal(output.tokens['color/white'], `${COLLECTIONS.palette}::white/50`)
  assert.equal(output.tokens['color/black'], `${COLLECTIONS.palette}::black`)
})

await test('preserves semantic aliases in both modes', () => {
  const mappings = {
    'error/on/surface': 'error/default',
    'neutral/border': 'border',
    'neutral/border/strong': 'border/strong',
    'surface/focus/ring': 'brand/default',
  }
  for (const [token, target] of Object.entries(mappings)) {
    const alias = output.tokens[`color/${token}`],
      variable = semantics.variables.find((entry) => `${semantics.name}::${entry.name}` === alias)
    assert.ok(variable, `Missing color/${token}`)
    for (const mode of ['Light', 'Dark']) {
      assert.deepEqual(variable.values[mode], { alias: output.tokens[`color/${target}`] })
    }
  }
})

await test('exports Ixia container levels as palette aliases in both modes', () => {
  const roles = {
    accent: ['lime', 'lime'],
    brand: ['blue', 'blue'],
    error: ['red', 'red'],
    info: ['cyan', 'cyan'],
    success: ['green', 'green'],
    warning: ['orange', 'amber'],
  }

  for (const [role, [light, dark]] of Object.entries(roles)) {
    const name = role[0].toUpperCase() + role.slice(1),
      low = semantics.variables.find((entry) => entry.name === `${name}/${name} Container Low`),
      container = semantics.variables.find((entry) => entry.name === `${name}/${name} Container`),
      high = semantics.variables.find((entry) => entry.name === `${name}/${name} Container High`)
    assert.ok(low, `Missing ${role} container low`)
    assert.ok(container, `Missing ${role} container`)
    assert.ok(high, `Missing ${role} container high`)
    assert.deepEqual(low.values, {
      Light: { alias: `${COLLECTIONS.palette}::${light}/50` },
      Dark: { alias: `${COLLECTIONS.palette}::${dark}/950` },
    })
    assert.deepEqual(container.values, {
      Light: { alias: `${COLLECTIONS.palette}::${light}/100` },
      Dark: { alias: `${COLLECTIONS.palette}::${dark}/900` },
    })
    assert.deepEqual(high.values, {
      Light: { alias: `${COLLECTIONS.palette}::${light}/200` },
      Dark: { alias: `${COLLECTIONS.palette}::${dark}/800` },
    })
  }
})

await test('sRGB mixing premultiplies alpha, including fully transparent colors', () => {
  const blended = buildVariables(`${css}
    :root {
      --ixia-brand-alpha-test: color-mix(in srgb, rgba(255, 0, 0, 0.5) 25%, rgba(0, 0, 255, 1));
      --ixia-brand-transparent-test: color-mix(in srgb, transparent, transparent);
    }`).collections.find((collection) => collection.name === COLLECTIONS.colors),
    alpha = blended.variables.find((variable) => variable.name === 'Brand/Brand Alpha Test'),
    transparent = blended.variables.find(
      (variable) => variable.name === 'Brand/Brand Transparent Test',
    )
  for (const mode of ['Light', 'Dark']) {
    assert.deepEqual(alpha.values[mode], { a: 0.875, b: 6 / 7, g: 0, r: 1 / 7 })
    assert.deepEqual(transparent.values[mode], { a: 0, b: 0, g: 0, r: 0 })
  }
})

await test('rejects unsupported color-mix spaces instead of exporting the wrong color', () => {
  const invalid = `${css}
    :root {
      --ixia-brand-invalid: color-mix(in lch, var(--blue-50), var(--blue-900));
    }`
  assert.throws(() => buildVariables(invalid), /Cannot resolve --ixia-brand-invalid/)
})

await test(
  'generated container captures match the exported Figma colors in both modes',
  {
    skip: process.env.FIGMA_GENERATED_TEST !== '1',
  },
  async () => {
    const generated = JSON.parse(
        await readFile(new URL('./generated/library.json', import.meta.url), 'utf8'),
      ),
      resolve = (reference, mode) => {
        const [name, key] = reference.split('::'),
          collection = output.collections.find((entry) => entry.name === name)
        assert.ok(collection, name)
        const variable = collection.variables.find((entry) => entry.name === key)
        assert.ok(variable, reference)
        const value = variable.values[collection.modes.includes(mode) ? mode : collection.modes[0]]
        return value.alias ? resolve(value.alias, mode) : value
      }
    for (const role of ['brand', 'accent', 'error', 'info', 'success', 'warning']) {
      for (const level of ['container/low', 'container', 'container/high', 'on/container']) {
        const name = `color/${role}/${level}`,
          captured = generated.tokens.find((token) => token.name === name)
        assert.ok(captured, name)
        for (const [theme, mode] of [
          ['light', 'Light'],
          ['dark', 'Dark'],
        ]) {
          const expected = resolve(output.tokens[name], mode),
            actual = captured.values[theme]
          assert.ok(actual, `${name}/${theme}`)
          for (const channel of ['r', 'g', 'b', 'a']) {
            // Browser captures are quantized to 8-bit channels; Figma variables retain full precision.
            assert.ok(
              Math.abs(actual[channel] - expected[channel]) <= 1 / 255,
              `${name}/${theme}/${channel}: captured ${actual[channel]}, exported ${expected[channel]}`,
            )
          }
        }
      }
    }
  },
)

await test('excludes gradients without dropping flat semantic colors', () => {
  const withGradients = `${css}
    :root {
      --ixia-brand-gradient: linear-gradient(90deg, #000000, #ffffff);
      --ixia-brand-gradient-subtle: linear-gradient(90deg, #00000020, #ffffff20);
    }`
  assert.deepEqual(buildVariables(withGradients), output)
})

await test('rejects a flat color token that does not resolve to a primitive', () => {
  const invalid = css.replace('--ixia-white: var(--white-50);', '--ixia-white: var(--missing);')
  assert.notEqual(invalid, css)
  assert.throws(() => buildVariables(invalid), /--ixia-white must resolve to a color primitive/)
})
