import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

import { chromium } from 'playwright'
import { build } from 'vite-plus'

import { captureDocument } from './capture.mjs'
import { compoundParts as exportedParts, DOCUMENTATION_ONLY_FAMILIES } from './export-utils.mjs'
import { partDependencies } from './order.ts'
import { packLibrary } from './pack.mjs'
import { PRESENTATION_LIMIT, presentationSamples } from './presentation.ts'
import { buildVariables } from './tokens.mjs'

const variables = buildVariables(
  await readFile(new URL('../../src/styles/input.css', import.meta.url), 'utf8'),
)

const text = {
    fontFamily: 'Noto Sans JP',
    fontSize: 16,
    fontStyle: 'normal',
    fontWeight: 400,
    height: 24,
    kind: 'text',
    name: 'Label',
    opacity: 1,
    text: 'Save',
    width: 40,
    x: 8,
    y: 8,
  },
  layer = {
    backgroundBitmap:
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    children: [text],
    fill: { a: 1, b: 0.8, g: 0.3, r: 0 },
    height: 40,
    kind: 'frame',
    layout: {
      align: 'CENTER',
      direction: 'HORIZONTAL',
      gap: 8,
      justify: 'CENTER',
      padding: [8, 8, 8, 8],
    },
    name: 'button',
    opacity: 1,
    radii: [8, 8, 8, 8],
    width: 56,
    x: 0,
    y: 0,
  }
function icon(svgKey) {
  return {
    color: layer.fill,
    colorToken: { name: 'color/brand/default' },
    height: 16,
    kind: 'svg',
    name: 'svg',
    opacity: 1,
    svg: '<svg xmlns="http://www.w3.org/2000/svg"/>',
    svgKey,
    width: 16,
    x: 12,
    y: 10,
  }
}
function partFrame(name, width, height) {
  return {
    children: [],
    height,
    kind: 'frame',
    name,
    opacity: 1,
    radii: [8, 8, 8, 8],
    width,
    x: 0,
    y: 0,
  }
}
function buttonLayer(label) {
  return {
    ...partFrame('button', 80, 36),
    auto: {
      align: 'CENTER',
      gap: 6,
      justify: 'CENTER',
      mode: 'HORIZONTAL',
      padding: [0, 12, 0, 12],
    },
    children: [
      { ...icon('add-key'), figma: { swap: 'leadingIcon', show: 'showLeadingIcon=false' } },
      { ...text, text: label, figma: { text: 'label' }, sizing: { h: 'HUG', v: 'HUG' } },
    ],
    fill: layer.fill,
    fillToken: { name: 'color/brand/default' },
    sizing: { h: 'HUG', v: 'FIXED' },
  }
}
// Compound families: Breadcrumb's items slot holds Link and Separator instances, and each Menu
// item nests a Kbd Group (outside any slot) whose keys slot holds Kbd instances.
function row(name, children) {
  return {
    ...partFrame(name, 120, 32),
    auto: { align: 'CENTER', gap: 4, justify: 'MIN', mode: 'HORIZONTAL', padding: [0, 0, 0, 0] },
    children,
    sizing: { h: 'HUG', v: 'HUG' },
  }
}
const label = (value) => ({
    ...text,
    figma: { text: 'label' },
    sizing: { h: 'HUG', v: 'HUG' },
    text: value,
  }),
  instanceOf = (component, part, variant = {}) => ({
    ...part,
    figma: { ...part.figma, part: component, variant: JSON.stringify(variant) },
  }),
  slotOf = (name, children) => ({ ...row('slot', children), figma: { slot: name } }),
  keyLayer = (value) => row('kbd', [label(value)]),
  keysLayer = (keys) =>
    row('group', [
      slotOf(
        'keys',
        keys.map((key) => instanceOf('Kbd', keyLayer(key))),
      ),
    ]),
  linkLayer = (value) =>
    row('link', [
      { ...icon('add-key'), figma: { swap: 'leadingIcon', show: 'showLeadingIcon=false' } },
      label(value),
    ]),
  separatorLayer = () => row('separator', [icon('add-key')]),
  menuItemLayer = (value, keys) =>
    row('item', [
      label(value),
      {
        ...row('shortcut', [instanceOf('Kbd/Group', keysLayer(keys))]),
        figma: { show: 'showShortcut=true' },
      },
    ]),
  compound = (component, order, layer, extra = {}) => ({
    axes: {},
    component,
    defaults: {},
    description: `${component} part.`,
    group: component.split('/')[0],
    interactions: [],
    order,
    properties: {},
    slots: {},
    usage: `<${component.replace('/', '.')} />`,
    variants: [{ layer, props: {} }],
    ...extra,
  }),
  compoundParts = [
    compound('Kbd', 40, keyLayer('Ctrl')),
    compound('Kbd/Group', 41, keysLayer(['Ctrl', 'Shift']), {
      slots: { keys: { description: 'Kbd instances.', only: true, preferred: ['Kbd'] } },
    }),
    compound('Breadcrumb/Link', 50, undefined, {
      axes: { State: ['Default', 'Hover'] },
      defaults: { State: 'Default' },
      variants: ['Default', 'Hover'].map((State) => ({
        layer: linkLayer('Docs'),
        props: { State },
      })),
    }),
    compound('Breadcrumb/Separator', 51, separatorLayer()),
    compound(
      'Breadcrumb',
      52,
      row('nav', [
        slotOf('items', [
          instanceOf('Breadcrumb/Link', linkLayer('Home'), { State: 'Default' }),
          instanceOf('Breadcrumb/Separator', separatorLayer()),
          instanceOf('Breadcrumb/Link', linkLayer('Docs'), { State: 'Hover' }),
        ]),
      ]),
      {
        slots: {
          items: {
            description: 'Links and separators.',
            only: true,
            preferred: ['Breadcrumb/Link', 'Breadcrumb/Separator'],
          },
        },
      },
    ),
    compound('Menu/Item', 60, menuItemLayer('Copy', ['Ctrl', 'C'])),
    compound(
      'Menu/Popup',
      61,
      row('popup', [
        slotOf('items', [
          instanceOf('Menu/Item', menuItemLayer('Copy', ['Ctrl', 'C'])),
          instanceOf('Menu/Item', menuItemLayer('Paste', ['Ctrl', 'V'])),
        ]),
      ]),
      { slots: { items: { description: 'Menu items.', preferred: ['Menu/Item'] } } },
    ),
    compound('Tabs', 70, row('tabs', [label('One')]), { flattened: ['List', 'Tab'] }),
  ]
const library = {
    docs: {
      Button: { description: 'Buttons trigger actions.', examples: { Brand: 'Primary action.' } },
    },
    failures: [{ id: 'components-map--markers', theme: 'dark', error: 'Network tiles' }],
    generatedAt: '2026-01-01T00:00:00Z',
    parts: {
      components: [
        {
          component: 'Alert',
          group: 'Alert',
          order: 20,
          description: 'Alerts highlight important messages.',
          usage: '<Alert action={<Button>Go</Button>} />',
          properties: { action: 'action' },
          slots: { action: { description: 'Buttons or links.', preferred: ['Button'] } },
          interactions: [],
          axes: { tone: ['brand'] },
          defaults: { tone: 'brand' },
          variants: [
            {
              props: { tone: 'brand' },
              layer: {
                ...partFrame('alert', 200, 60),
                auto: { mode: 'VERTICAL', gap: 8, padding: [12, 12, 12, 12] },
                children: [
                  { ...partFrame('Indicator', 200, 3), y: 57, absolute: true, underlay: true },
                  {
                    ...partFrame('Action', 80, 36),
                    figma: { slot: 'action' },
                    auto: { mode: 'HORIZONTAL', gap: 8, padding: [0, 0, 0, 0] },
                    sizing: { h: 'FILL', v: 'HUG' },
                    children: [
                      {
                        ...buttonLayer('Go'),
                        figma: { part: 'Button', variant: '{"State":"Default"}' },
                      },
                    ],
                  },
                ],
              },
            },
          ],
        },
        {
          component: 'Dialog',
          group: 'Dialog',
          order: 30,
          description: 'Dialogs ask for a decision.',
          usage: '<Dialog />',
          properties: { actions: 'footer' },
          slots: { actions: { description: 'Dialog actions.', preferred: ['Button'] } },
          interactions: [],
          axes: {},
          defaults: {},
          variants: [
            {
              props: {},
              layer: {
                ...partFrame('dialog', 320, 120),
                auto: { mode: 'VERTICAL', gap: 8, padding: [16, 16, 16, 16] },
                children: [
                  {
                    ...partFrame('Actions', 120, 36),
                    figma: { slot: 'actions' },
                    auto: { mode: 'HORIZONTAL', gap: 8, padding: [0, 0, 0, 0] },
                    sizing: { h: 'FILL', v: 'HUG' },
                    children: [
                      {
                        ...buttonLayer('Close'),
                        figma: { part: 'Button', variant: '{"State":"Default"}' },
                      },
                    ],
                  },
                ],
              },
            },
          ],
        },
        {
          component: 'Button',
          group: 'Button',
          order: 10,
          description: 'Buttons trigger actions.',
          usage: '<Button>Save</Button>',
          properties: { label: 'children', leadingIcon: 'leadingIcon' },
          slots: {},
          interactions: [
            { from: { State: 'Default' }, trigger: 'ON_HOVER', to: { State: 'Hover' } },
            { from: { State: 'Hover' }, trigger: 'ON_PRESS', to: { State: 'Pressed' } },
          ],
          axes: { tone: ['brand', 'error'], State: ['Default', 'Hover', 'Pressed'] },
          defaults: { tone: 'brand', State: 'Default' },
          variants: ['error', 'brand'].flatMap((tone) =>
            ['Pressed', 'Hover', 'Default'].map((State) => ({
              props: { tone, State },
              layer: buttonLayer('Save'),
            })),
          ),
        },
        ...compoundParts,
      ],
      icons: [{ name: 'add', svgKey: 'add-key', layer: { ...icon('add-key'), x: 0, y: 0 } }],
    },
    samples: [
      {
        id: 'components-button--brand',
        family: 'Button',
        name: 'Brand',
        state: 'Default',
        layer: { ...layer, fillToken: { name: 'color/brand/default' } },
      },
      {
        id: 'components-badge--status',
        family: 'Badge',
        name: 'Status badges',
        state: 'Default',
        layer: buttonLayer('New'),
      },
    ],
    tokens: [
      {
        name: 'color/brand/default',
        type: 'COLOR',
        values: { light: layer.fill, dark: layer.fill },
      },
      { name: 'text/base', type: 'FLOAT', values: { light: 16, dark: 16 } },
      { name: 'spacing/sm', type: 'FLOAT', values: { light: 12, dark: 12 } },
      { name: 'radius/full', type: 'FLOAT', values: { light: 9999, dark: 9999 } },
    ],
    variables,
    version: 3,
    viewport: { height: 1000, width: 1440 },
    warnings: [],
  },
  bundle = await build({
    build: {
      lib: {
        entry: fileURLToPath(new URL('./plugin.ts', import.meta.url)),
        formats: ['iife'],
        name: 'TestPlugin',
      },
      minify: false,
      target: 'es2020',
      write: false,
    },
    configFile: false,
    define: {
      IXIA_BUILD: JSON.stringify('2026-01-01T00:00:00.000Z'),
      IXIA_LIBRARY: JSON.stringify(packLibrary(library)),
      IXIA_PACKAGE: JSON.stringify({ name: '@test/ui', version: '1.2.3' }),
      IXIA_UI: JSON.stringify(await readFile(new URL('./ui.html', import.meta.url), 'utf8')),
    },
    logLevel: 'silent',
  }),
  bundles = Array.isArray(bundle) ? bundle : [bundle],
  { code } = bundles.flatMap((result) => result.output).find((output) => output.type === 'chunk')

const triggerKeys = { ON_CLICK: ['type'], ON_HOVER: ['type'], ON_PRESS: ['type'] },
  actionKeys = new Set(['type', 'destinationId', 'navigation', 'transition', 'resetScrollPosition'])

function shared(target) {
  const data = {}
  target.setSharedPluginData = (namespace, key, value) => {
    assert.ok(/^[a-z0-9]{3,}$/i.test(namespace))
    data[`${namespace}:${key}`] = value
  }
  target.getSharedPluginData = (namespace, key) => data[`${namespace}:${key}`] || ''
  return target
}

function host({
  availableFonts = [{ family: 'Noto Sans JP', style: 'Regular' }],
  halt,
  onLoadPage,
  modes = true,
  rejectTransitions = false,
  slots = true,
  // Failures of an instance's slots that the plugin has to work around (see armSlot).
  slotFaults = {},
  state,
} = {}) {
  let nextId = 0
  const staleNodes = new WeakSet()
  const nodes = []
  const messages = []
  const switches = []
  const propertyTypes = new Map()
  // State persists between hosts to simulate re-running the plugin on the same file.
  const document = state || { pages: [], collections: [], variables: [], styles: [] }
  function createNode(type) {
    const node = {
      id: String(++nextId) + type,
      type,
      name: '',
      children: [],
      width: 100,
      height: 100,
      x: 0,
      y: 0,
      visible: true,
      layoutMode: 'NONE',
      layoutPositioning: 'AUTO',
      constraints: { horizontal: 'MIN', vertical: 'MIN' },
      fills: [],
      strokes: [],
      effects: [],
      strokeWeight: 0,
      strokeAlign: 'INSIDE',
      strokeTopWeight: 0,
      strokeRightWeight: 0,
      strokeBottomWeight: 0,
      strokeLeftWeight: 0,
      topLeftRadius: 0,
      topRightRadius: 0,
      bottomRightRadius: 0,
      bottomLeftRadius: 0,
      appendChild(child) {
        if (this.armed && slotFaults.rejectMoves && child.parent && child.parent !== this) {
          throw new Error('in appendChild: The node cannot be moved into the slot')
        }
        if (child.parent) child.parent.children.splice(child.parent.children.indexOf(child), 1)
        if (
          this.armed &&
          (slotFaults.dropAppends || (slotFaults.emptiedSlot && !this.children.length))
        ) {
          // The node is accepted without complaint, and is gone.
          child.parent = undefined
          child.removed = true
          staleNodes.add(child)
          return
        }
        this.children.push(child)
        child.parent = this
        if (this.armed && slotFaults.staleAppended) staleNodes.add(child)
      },
      resize(width, height) {
        assert.ok(Number.isFinite(width) && width > 0)
        assert.ok(Number.isFinite(height) && height > 0)
        this.width = width
        this.height = height
        // Figma fixes both Auto Layout axes when a frame is resized.
        if (this.layoutMode !== 'NONE') {
          this.primaryAxisSizingMode = 'FIXED'
          this.counterAxisSizingMode = 'FIXED'
        }
      },
      resizeWithoutConstraints(width, height) {
        this.resize(width, height)
      },
      remove() {
        const { parent } = this
        parent?.beforeRemove?.(this)
        if (parent) parent.children.splice(parent.children.indexOf(this), 1)
        parent?.afterRemove?.()
        this.removed = true
      },
      findOne(predicate) {
        for (const child of this.children) {
          if (predicate(child)) return child
          const found = child.findOne(predicate)
          if (found) return found
        }
        return null
      },
      setPluginData() {
        throw new Error('Cannot set private plugin data in a plugin without an ID.')
      },
      setBoundVariable(field, variable) {
        this.boundVariables = { ...this.boundVariables, [field]: variable.id }
      },
      key: `key-${nextId}`,
      findAll(predicate) {
        return this.children.flatMap((child) => [
          ...(predicate(child) ? [child] : []),
          ...child.findAll(predicate),
        ])
      },
      addComponentProperty(name, propertyType, defaultValue, options) {
        if (propertyType === 'SLOT' && !slots) throw new Error('Unsupported SLOT property')
        // Sets and standalone components accept properties; variants inside a set do not.
        assert.ok(
          this.type === 'COMPONENT_SET' ||
            (this.type === 'COMPONENT' && this.parent?.type !== 'COMPONENT_SET'),
          `${this.type} ${this.name} cannot have component properties`,
        )
        assert.ok(!this.properties?.[name], `duplicate property ${name}`)
        const id = `${name}#${this.id}`
        this.properties = {
          ...this.properties,
          [name]: { id, type: propertyType, defaultValue, options },
        }
        propertyTypes.set(id, propertyType)
        return id
      },
      editComponentProperty(id, { name, defaultValue, preferredValues }) {
        const [key, entry] = Object.entries(this.properties).find(([, value]) => value.id === id)
        delete this.properties[key]
        const next = name ?? key,
          renamedId = `${next}#${this.id}`
        this.properties[next] = {
          ...entry,
          id: renamedId,
          defaultValue: defaultValue ?? entry.defaultValue,
          options: preferredValues ? { ...entry.options, preferredValues } : entry.options,
        }
        propertyTypes.delete(id)
        propertyTypes.set(renamedId, entry.type)
        return renamedId
      },
      deleteComponentProperty(id) {
        const [key] = Object.entries(this.properties).find(([, value]) => value.id === id)
        delete this.properties[key]
        propertyTypes.delete(id)
      },
      get componentPropertyDefinitions() {
        return Object.fromEntries(
          Object.values(this.properties || {}).map(({ id, type: propertyType, defaultValue }) => [
            id,
            { type: propertyType, defaultValue },
          ]),
        )
      },
      createInstance() {
        assert.equal(this.type, 'COMPONENT')
        const instance = createNode('INSTANCE')
        instance.mainComponent = this
        const owner = this.parent?.type === 'COMPONENT_SET' ? this.parent : this,
          definitions = owner.componentPropertyDefinitions || {}
        instance.componentProperties = Object.fromEntries(
          Object.entries(definitions).map(([key, { type: propertyType, defaultValue }]) => [
            key,
            { type: propertyType, value: defaultValue },
          ]),
        )
        instance.setProperties = (values) => {
          for (const key of Object.keys(values)) assert.ok(key in definitions, key)
          instance.overrides = { ...instance.overrides, ...values }
        }
        // Instances mirror their main component's layers; slots become SLOT sublayers.
        for (const child of this.children) instance.appendChild(instantiate(child))
        if (slotFaults.ghostSublayers && instance.findOne((child) => child.type === 'SLOT')) {
          instance.children.unshift(ghost(instance))
        }
        return instance
      },
      async getMainComponentAsync() {
        return this.mainComponent
      },
      // Figma clones into the original's parent.
      clone() {
        const copy = createNode(this.type)
        for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(this))) {
          if (
            'value' in descriptor &&
            typeof descriptor.value !== 'function' &&
            !['id', 'children', 'parent', 'key'].includes(key)
          ) {
            copy[key] = descriptor.value
          }
        }
        copy.x = this.x
        copy.y = this.y
        copy.name = this.name
        for (const child of this.children) copy.appendChild(child.clone())
        if (this.componentPropertyReferences)
          copy.componentPropertyReferences = this.componentPropertyReferences
        this.parent?.appendChild(copy)
        return copy
      },
      setExplicitVariableModeForCollection(collection, modeId) {
        assert.ok(collection.modes.some((mode) => mode.modeId === modeId))
        this.explicitMode = modeId
      },
      async loadAsync() {
        if (this.type === 'PAGE') await onLoadPage?.(this)
      },
      async setTextStyleIdAsync(id) {
        this.textStyleId = id
      },
      async setReactionsAsync(reactions) {
        // Mirrors Figma's runtime validation, which is stricter than the published typings.
        for (const reaction of reactions) {
          const allowed = triggerKeys[reaction.trigger.type]
          if (!allowed) throw new Error(`Unsupported trigger ${reaction.trigger.type}`)
          for (const key of Object.keys(reaction.trigger))
            if (!allowed.includes(key)) throw new Error(`Unrecognized key: "${key}"`)
          for (const action of reaction.actions)
            for (const key of Object.keys(action))
              if (!actionKeys.has(key)) {
                throw new Error(`Unrecognized key: "${key}"`)
              }
          if (rejectTransitions && reaction.actions.some((action) => action.transition)) {
            throw new Error('Transition rejected')
          }
        }
        this.reactions = reactions
      },
    }
    // Figma rejects undefined/NaN positions with this exact error.
    for (const axis of ['x', 'y']) {
      let value = 0
      Object.defineProperty(node, axis, {
        enumerable: true,
        get: () => value,
        set(next) {
          if (!Number.isFinite(next)) {
            throw new Error(
              `in set_${axis}: Property "${axis}" failed validation: Required value missing`,
            )
          }
          value = next
        },
      })
    }
    let references
    Object.defineProperty(node, 'componentPropertyReferences', {
      enumerable: true,
      get: () => references,
      set(next) {
        let parent = node.parent
        while (parent && parent.type !== 'INSTANCE') {
          assert.ok(
            !parent.componentPropertyReferences?.slotContentId && parent.type !== 'SLOT',
            'Cannot set component property references on slot sublayer',
          )
          parent = parent.parent
        }
        const fields = {
          characters: 'TEXT',
          visible: 'BOOLEAN',
          mainComponent: 'INSTANCE_SWAP',
          slotContentId: 'SLOT',
        }
        for (const [field, id] of Object.entries(next)) {
          const type = propertyTypes.get(id)
          assert.ok(type, `Unknown property reference ${id}`)
          assert.equal(type, fields[field], `${field} cannot reference a ${type} property`)
          if (field === 'characters') assert.equal(node.type, 'TEXT')
          if (field === 'mainComponent') assert.equal(node.type, 'INSTANCE')
          if (field === 'slotContentId') {
            assert.ok(['FRAME', 'SLOT'].includes(node.type))
            const hasSlot = (child) =>
              child.type !== 'INSTANCE' &&
              (child.componentPropertyReferences?.slotContentId || child.children.some(hasSlot))
            assert.ok(
              !node.children.some(hasSlot),
              'Slot property cannot be applied to a frame containing another slot',
            )
          }
        }
        references = { ...next }
      },
    })
    // Only instances directly inside a component (not inside another instance) can be exposed.
    let exposed = false
    Object.defineProperty(node, 'isExposedInstance', {
      get: () => exposed,
      set(next) {
        assert.equal(node.type, 'INSTANCE', 'only instances can be exposed')
        let current = node.parent
        while (current && !['COMPONENT', 'COMPONENT_SET'].includes(current.type)) {
          assert.notEqual(current.type, 'INSTANCE', `${node.name} is inside another instance`)
          current = current.parent
        }
        assert.ok(current, `${node.name} is not inside a component`)
        exposed = next
      },
    })
    if (slotFaults.staleAppended || slotFaults.emptiedSlot || slotFaults.dropAppends) {
      let name = ''
      Object.defineProperty(node, 'name', {
        enumerable: true,
        get: () => name,
        set(next) {
          if (staleNodes.has(node)) {
            throw new Error('in set_name: Internal Figma Error: Node not found')
          }
          name = next
        },
      })
    }
    shared(node)
    nodes.push(node)
    return node
  }
  // A sublayer that an instance still lists although it no longer exists: reading its component
  // property references (as Figma's `findOne` callbacks do) throws.
  function ghost(instance) {
    const id = `I${Number.parseInt(instance.id)};${Number.parseInt(instance.id) + 1000}`
    return {
      type: 'FRAME',
      name: 'Ghost',
      parent: instance,
      children: [],
      findOne: () => null,
      findAll: () => [],
      get componentPropertyReferences() {
        throw new Error(
          `in get_componentPropertyReferences: The node (instance sublayer or table cell) with id "${id}" does not exist`,
        )
      },
    }
  }
  // Figma can refuse what a plain frame accepts when the frame is an instance's slot. Each fault
  // is a different way for that to go wrong, and defaults to off:
  // - staleSiblings: removing a child invalidates the other children read before it;
  // - staleAppended: a node appended to the slot can no longer be renamed;
  // - keepOne: the last child cannot be removed;
  // - rejectMoves: nodes that already have a parent cannot be moved into the slot;
  // - stuckDefaults: the component's default children cannot be removed at all;
  // - noReset: resetSlot() fails too;
  // - emptiedSlot: what is appended to a slot that holds nothing is dropped (and cannot be renamed);
  // - dropAppends: whatever is appended to a slot is dropped, so only editing what it holds works;
  // - ghostSublayers: an instance with slots also lists a sublayer that no longer exists.
  function armSlot(slot, source) {
    const children = slot.children,
      defaults = new WeakSet(children),
      stamps = new WeakMap(),
      id = (child) => `I${Number.parseInt(slot.id)};${Number.parseInt(child.id)}`
    let epoch = 0
    slot.armed = true
    if (slotFaults.staleSiblings) {
      Object.defineProperty(slot, 'children', {
        enumerable: true,
        get() {
          for (const child of children) stamps.set(child, epoch)
          return children
        },
      })
    }
    slot.beforeRemove = (child) => {
      const stamp = stamps.get(child)
      if (
        (slotFaults.stuckDefaults && defaults.has(child)) ||
        (slotFaults.keepOne && children.length === 1) ||
        (slotFaults.staleSiblings && stamp !== undefined && stamp !== epoch)
      ) {
        throw new Error(
          `in remove: The node (instance sublayer or table cell) with id "${id(child)}" does not exist`,
        )
      }
    }
    slot.afterRemove = () => {
      epoch++
    }
    slot.resetSlot = () => {
      if (slotFaults.noReset) throw new Error('in resetSlot: Internal Figma Error')
      for (const child of children.splice(0)) {
        child.parent = undefined
        child.removed = true
      }
      for (const child of source.children) {
        const copy = instantiate(child)
        copy.parent = slot
        children.push(copy)
        defaults.add(copy)
      }
    }
  }
  function instantiate(source) {
    const copy =
      source.type === 'INSTANCE'
        ? source.mainComponent.createInstance()
        : createNode(source.componentPropertyReferences?.slotContentId ? 'SLOT' : source.type)
    for (const [key, descriptor] of Object.entries(Object.getOwnPropertyDescriptors(source))) {
      if (
        'value' in descriptor &&
        typeof descriptor.value !== 'function' &&
        ![
          'id',
          'type',
          'children',
          'parent',
          'key',
          'mainComponent',
          'componentProperties',
        ].includes(key)
      ) {
        copy[key] = descriptor.value
      }
    }
    copy.x = source.x
    copy.y = source.y
    copy.name = source.name
    if (source.componentPropertyReferences)
      copy.componentPropertyReferences = source.componentPropertyReferences
    if (source.type !== 'INSTANCE') {
      for (const child of source.children) copy.appendChild(instantiate(child))
    }
    if (copy.type === 'SLOT') armSlot(copy, source)
    return copy
  }
  const root = {
    get children() {
      return document.pages
    },
    insertChild(index, page) {
      const current = document.pages.indexOf(page)
      if (current !== -1) {
        document.pages.splice(current, 1)
      }
      document.pages.splice(index, 0, page)
    },
    appendChild(page) {
      root.insertChild(document.pages.length, page)
    },
    findAllWithCriteria({ types }) {
      assert.ok(document.allPagesLoaded, 'call figma.loadAllPagesAsync() first')
      return document.pages.flatMap((page) =>
        page.findAll((node) => types.includes(node.type) && !node.removed),
      )
    },
  }
  function createVariable(name, collection, type) {
    const variable = {
      id: `variable-${document.variables.length}`,
      name,
      remove() {
        document.variables.splice(document.variables.indexOf(this), 1)
      },
      resolvedType: type,
      scopes: ['ALL_SCOPES'],
      hiddenFromPublishing: false,
      setVariableCodeSyntax(platform, value) {
        assert.equal(platform, 'WEB')
        this.codeSyntax = { WEB: value }
      },
      setValueForMode(mode, value) {
        assert.ok(collection.modes.some((candidate) => candidate.modeId === mode))
        this.values[mode] = value
      },
      values: {},
      variableCollectionId: collection.id,
    }
    document.variables.push(variable)
    return variable
  }
  const figma = {
    base64Decode: (value) => new Uint8Array(Buffer.from(value, 'base64')),
    combineAsVariants(components, parent) {
      const set = createNode('COMPONENT_SET')
      parent.appendChild(set)
      for (const component of components) {
        // Unnamed variants would become a meaningless "Property 1" in Figma.
        assert.ok(
          component.name.split(', ').every((pair) => /^[^=]+=[^=]+$/.test(pair)),
          `variant name "${component.name}" is not "Property=Value"`,
        )
        set.appendChild(component)
        component.variantProperties = Object.fromEntries(
          component.name.split(', ').map((pair) => pair.split('=')),
        )
      }
      return set
    },
    createComponent: () => createNode('COMPONENT'),
    createEllipse: () => createNode('ELLIPSE'),
    createFrame: () => createNode('FRAME'),
    createImage(bytes) {
      assert.deepEqual(Array.from(bytes.slice(0, 4)), [137, 80, 78, 71])
      return { hash: 'test-image' }
    },
    // One vector per path, painted from its own fill/stroke or the root's, like Figma's importer.
    createNodeFromSvg(svg = '') {
      const frame = createNode('FRAME'),
        root = svg.match(/<svg[^>]*>/)?.[0] || '',
        colorOf = (element, property) =>
          element.match(new RegExp(`${property}(?::|=")\\s*rgb\\((\\d+), (\\d+), (\\d+)\\)`)),
        solid = ([, r, g, b]) => ({
          color: { b: b / 255, g: g / 255, r: r / 255 },
          opacity: 1,
          type: 'SOLID',
          visible: true,
        })
      for (const element of svg.match(/<path[^>]*>/g) || ['']) {
        const vector = createNode('VECTOR')
        for (const [field, property] of [
          ['fills', 'fill'],
          ['strokes', 'stroke'],
        ]) {
          const found = colorOf(element, property) || colorOf(root, property)
          if (found) vector[field] = [solid(found)]
        }
        frame.appendChild(vector)
      }
      return frame
    },
    createPage() {
      const page = createNode('PAGE')
      page.remove = () => {
        assert.notEqual(document.currentPage, page, 'cannot remove the current page')
        document.pages.splice(document.pages.indexOf(page), 1)
        page.removed = true
      }
      document.pages.push(page)
      return page
    },
    createText: () => createNode('TEXT'),
    createTextStyle() {
      const style = shared({
        id: `style-${document.styles.length}`,
        name: '',
        remove() {},
        setBoundVariable(field, variable) {
          this.boundVariables = { ...this.boundVariables, [field]: variable.id }
        },
      })
      style.remove = () => document.styles.splice(document.styles.indexOf(style), 1)
      document.styles.push(style)
      return style
    },
    get currentPage() {
      return document.currentPage
    },
    flatten(shapes, parent) {
      const vector = createNode('VECTOR')
      parent.appendChild(vector)
      for (const shape of shapes) shape.remove()
      return vector
    },
    async getLocalTextStylesAsync() {
      return [...document.styles]
    },
    async getNodeByIdAsync(id) {
      return nodes.find((node) => node.id === id) || null
    },
    async loadAllPagesAsync() {
      document.allPagesLoaded = true
    },
    async listAvailableFontsAsync() {
      return availableFonts.map((fontName) => ({ fontName }))
    },
    async loadFontAsync() {},
    notify() {},
    root,
    async setCurrentPageAsync(page) {
      switches.push(page.name)
      document.currentPage = page
    },
    async setFileThumbnailNodeAsync(node) {
      this.thumbnail = node
    },
    showUI() {},
    ui: { postMessage: (message) => messages.push(message) },
    variables: {
      createVariable,
      createVariableAlias: (variable) => ({ type: 'VARIABLE_ALIAS', id: variable.id }),
      createVariableCollection(name) {
        const collection = shared({
          id: `collection-${document.collections.length}-${name}`,
          name,
          defaultModeId: `${name}-mode-0`,
          modes: [{ modeId: `${name}-mode-0`, name: 'Mode 1' }],
          renameMode(modeId, modeName) {
            this.modes.find((mode) => mode.modeId === modeId).name = modeName
          },
          addMode(modeName) {
            if (!modes) throw new Error('Limited to 1 modes only')
            const modeId = `${name}-mode-${this.modes.length}`
            this.modes.push({ modeId, name: modeName })
            return modeId
          },
          remove() {
            document.collections.splice(document.collections.indexOf(this), 1)
          },
        })
        document.collections.push(collection)
        return collection
      },
      async getLocalVariableCollectionsAsync() {
        return [...document.collections]
      },
      async getLocalVariablesAsync() {
        return [...document.variables]
      },
      setBoundVariableForPaint(paint, field, variable) {
        assert.equal(field, 'color')
        return { ...paint, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: variable.id } } }
      },
    },
    viewport: { scrollAndZoomIntoView() {} },
  }
  // Once halt() returns true, timers never fire again, like Figma closing the plugin while it
  // waits between steps.
  let halted = false
  const timer = (callback, delay) => {
    halted ||= Boolean(halt?.(messages))
    return halted ? 0 : setTimeout(callback, delay)
  }
  runInNewContext(code, { figma, setTimeout: timer })
  return { document, figma, messages, nodes, switches }
}

// Objects created inside the plugin sandbox have a different realm, so compare plain copies.
const STAGED = 'Staged components',
  PROBLEMS = 'Import problems',
  plain = (value) => JSON.parse(JSON.stringify(value)),
  componentNamed = (nodes, name) =>
    nodes.find((node) => ['COMPONENT', 'COMPONENT_SET'].includes(node.type) && node.name === name),
  theme = (document) =>
    document.collections.find((collection) => collection.name === 'Semantics: Colours'),
  ancestor = (node, predicate) => {
    for (let current = node.parent; current; current = current.parent) {
      if (predicate(current)) return current
    }
    return null
  }

await test('builds composable Button components with properties, icon swaps and interactions', async () => {
  const { figma, nodes, messages, document } = host()
  await figma.ui.onmessage({
    replace: true,
    themes: ['light', 'dark'],
    type: 'import',
  })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const names = document.pages.map((page) => page.name)
  assert.ok(names.indexOf('↳ Icons') < names.indexOf('↳ Button'))
  // Foundations are built before any component, so an interrupted import never leaves them empty.
  const steps = messages.filter((message) => message.type === 'progress').map((m) => m.message),
    stepOf = (prefix) => steps.findIndex((step) => step.startsWith(prefix))
  assert.ok(stepOf('Building Spacing & radius (page 5 of ') >= 0)
  assert.ok(stepOf('Building Spacing & radius (page') < stepOf('Building Button'))
  assert.ok(
    !document.pages.some((candidate) =>
      candidate.findOne((node) => [STAGED, PROBLEMS].includes(node.name)),
    ),
  )
  const page = document.pages.find((candidate) => candidate.name === '↳ Button')
  assert.deepEqual(
    page.children.map((child) => child.name),
    ['Ixia UI · Button'],
  )
  assert.equal(page.flowStartingPoints[0].nodeId, page.children[0].id)
  for (const frame of nodes.filter(
    (node) => node.type === 'FRAME' && node.layoutMode === 'VERTICAL' && !node.removed,
  )) {
    if (!ancestor(frame, (node) => node.type === 'COMPONENT'))
      assert.equal(frame.primaryAxisSizingMode, 'AUTO', `${frame.name} must grow with its content`)
  }
  const onPage = (node) => ancestor(node, (parent) => parent === page),
    sets = nodes.filter((node) => node.type === 'COMPONENT_SET' && onPage(node))
  assert.deepEqual(
    sets.map((set) => set.name),
    ['Button'],
  )
  // Stories are documentation frames bound to variables: built once, shown in both modes.
  const examples = nodes.filter(
    (node) => node.name === 'Brand' && node.parent?.name.endsWith(' mode') && onPage(node),
  )
  assert.equal(examples.length, 2)
  assert.ok(examples.every((example) => !ancestor(example, (node) => node.type === 'COMPONENT')))
  assert.deepEqual(
    examples.map((example) => ancestor(example, (node) => node.explicitMode)?.explicitMode),
    theme(document).modes.map((mode) => mode.modeId),
  )
  for (const example of examples) {
    assert.equal(example.fills[0].boundVariables.color.type, 'VARIABLE_ALIAS')
  }
  assert.ok(!nodes.some((node) => node.name?.includes('Theme=') || node.name?.includes('Example=')))
  const [button] = sets
  assert.equal(
    ancestor(button, (node) => node.type === 'PAGE'),
    page,
  )
  assert.equal(button.properties.Label.defaultValue, 'Save')
  assert.equal(button.properties['Show leading icon'].defaultValue, false)
  const addIcon = nodes.find((node) => node.name === 'Icon / Add')
  assert.equal(
    ancestor(addIcon, (node) => node.type === 'PAGE'),
    document.pages.find((candidate) => candidate.name === '↳ Icons'),
  )
  assert.equal(button.properties['Leading icon'].type, 'INSTANCE_SWAP')
  assert.equal(button.properties['Leading icon'].defaultValue, addIcon.id)
  assert.deepEqual(plain(button.properties['Leading icon'].options.preferredValues), [
    { key: addIcon.key, type: 'COMPONENT' },
  ])
  const components = button.children
  assert.equal(components.length, 6)
  // The default variant comes first so Figma uses it when inserting the component.
  assert.equal(components[0].name, 'Tone=Brand, State=Default')
  const byName = (name) => components.find((component) => component.name === name)
  for (const component of components) {
    assert.equal(component.layoutMode, 'HORIZONTAL')
    assert.equal(component.primaryAxisSizingMode, 'AUTO')
    assert.equal(component.fills[0].boundVariables.color.type, 'VARIABLE_ALIAS')
    // Captured at the fluid maximum: 6px gap = 2XS, 12px padding = S, 36px height = XL.
    const space = (name) =>
      document.variables.find((variable) => variable.name === `Space size/${name}`).id
    assert.deepEqual(plain(component.boundVariables), {
      height: space('XL'),
      itemSpacing: space('2XS'),
      paddingLeft: space('S'),
      paddingRight: space('S'),
    })
    const label = component.findOne((child) => child.type === 'TEXT')
    assert.equal(label.componentPropertyReferences.characters, `Label#${button.id}`)
    const leading = component.findOne((child) => child.type === 'INSTANCE')
    assert.equal(leading.mainComponent, addIcon)
    assert.equal(leading.visible, false)
    assert.deepEqual([leading.width, leading.height], [16, 16])
    assert.deepEqual(plain(leading.componentPropertyReferences), {
      mainComponent: `Leading icon#${button.id}`,
      visible: `Show leading icon#${button.id}`,
    })
    const expected = component.name.includes('State=Default')
      ? ['ON_HOVER', 'Hover']
      : component.name.includes('State=Hover')
        ? ['ON_PRESS', 'Pressed']
        : undefined
    if (!expected) {
      assert.equal(component.reactions, undefined)
      continue
    }
    const [reaction] = component.reactions
    assert.equal(reaction.trigger.type, expected[0])
    assert.equal(reaction.actions[0].navigation, 'CHANGE_TO')
    assert.equal(reaction.actions[0].transition.type, 'SMART_ANIMATE')
    assert.equal(
      reaction.actions[0].destinationId,
      byName(component.name.replace(/State=\w+/, `State=${expected[1]}`)).id,
    )
  }
  const positions = new Set(components.map((component) => `${component.x},${component.y}`))
  assert.equal(positions.size, components.length)
  const usage = nodes.filter(
    (node) => node.type === 'INSTANCE' && node.mainComponent === components[0] && onPage(node),
  )
  assert.equal(usage.length, 2)
  const modes = usage.map(
    (instance) => ancestor(instance, (node) => node.explicitMode)?.explicitMode,
  )
  assert.deepEqual(
    modes,
    theme(document).modes.map((mode) => mode.modeId),
  )
  assert.ok(nodes.some((node) => node.type === 'TEXT' && node.characters === 'Instance swap'))
  assert.deepEqual(
    theme(document).modes.map((mode) => mode.name),
    ['Light', 'Dark'],
  )
  assert.equal(
    document.variables.length,
    variables.collections.reduce((sum, collection) => sum + collection.variables.length, 0),
  )
})

await test('icon slots accept vector replacements and preserve nested icon overrides', async () => {
  const { figma, nodes, messages } = host(),
    custom = structuredClone(library)
  custom.parts.icons.push({
    name: 'other',
    svgKey: 'other-key',
    layer: { ...icon('other-key'), x: 0, y: 0 },
  })
  const alertPart = custom.parts.components.find((part) => part.component === 'Alert')
  const alertIcon = alertPart.variants[0].layer.children[1].children[0].children[0]
  alertIcon.svgKey = 'other-key'
  alertIcon.figma.show = 'showLeadingIcon=true'
  await figma.ui.onmessage({ type: 'load', library: custom })
  await figma.ui.onmessage({ type: 'import', mode: 'library', iconMode: 'slot' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const button = componentNamed(nodes, 'Button'),
    iconProperty = button.properties['Leading icon'],
    addIcon = componentNamed(nodes, 'Icon / Add'),
    otherIcon = componentNamed(nodes, 'Icon / Other')
  assert.equal(iconProperty.type, 'SLOT')
  assert.equal(iconProperty.options.slotSettings.maxChildren, 1)
  assert.equal(iconProperty.options.slotSettings.allowPreferredValuesOnly, false)
  for (const component of button.children) {
    const slot = component.findOne((child) => child.name === 'Leading icon')
    assert.deepEqual([slot.width, slot.height], [16, 16])
    assert.equal(slot.visible, false)
    assert.deepEqual(plain(slot.componentPropertyReferences), {
      slotContentId: iconProperty.id,
      visible: button.properties['Show leading icon'].id,
    })
    assert.equal(slot.children[0].mainComponent, addIcon)
  }
  const alert = componentNamed(nodes, 'Alert'),
    action = alert.children[0].findOne((node) => node.name === 'Action'),
    nestedIcon = action.children[0].findOne((node) => node.name === 'Leading icon')
  assert.equal(action.children[0].overrides[button.properties['Show leading icon'].id], true)
  assert.equal(nestedIcon.type, 'SLOT')
  assert.equal(nestedIcon.children[0].mainComponent, otherIcon)
  nestedIcon.children[0].remove()
  const vector = figma.createNodeFromSvg('<svg xmlns="http://www.w3.org/2000/svg"/>')
  nestedIcon.appendChild(vector)
  assert.equal(nestedIcon.children[0], vector)
})

await test('icon slots retain unregistered default vectors', async () => {
  const { figma, nodes, messages } = host(),
    custom = structuredClone(library),
    buttonPart = custom.parts.components.find((part) => part.component === 'Button')
  for (const variant of buttonPart.variants) {
    variant.layer.children[0].svgKey = 'unregistered-key'
  }
  await figma.ui.onmessage({ type: 'load', library: custom })
  await figma.ui.onmessage({ type: 'import', mode: 'library', iconMode: 'slot' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const button = componentNamed(nodes, 'Button'),
    slot = button.children[0].findOne((node) => node.name === 'Leading icon')
  assert.equal(button.properties['Leading icon'].type, 'SLOT')
  assert.notEqual(slot.children[0].type, 'INSTANCE')
  assert.ok(
    !messages.at(-1).warnings.some((warning) => warning.includes('without a swap property')),
  )
})

await test('builds dependencies first and fills slots with nested component instances', async () => {
  const { figma, nodes, messages, document } = host()
  await figma.ui.onmessage({ replace: true, themes: ['light', 'dark'], type: 'import' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const names = document.pages.map((page) => page.name)
  assert.ok(names.indexOf('↳ Alert') < names.indexOf('↳ Button'))
  const button = componentNamed(nodes, 'Button'),
    alert = componentNamed(nodes, 'Alert')
  assert.equal(alert.properties.Action.type, 'SLOT')
  assert.deepEqual(plain(alert.properties.Action.options.preferredValues), [
    { key: button.key, type: 'COMPONENT_SET' },
  ])
  assert.equal(alert.properties.Action.options.description, 'Buttons or links.')
  const [component] = alert.children,
    // A positioned underline spanning the bottom edge stretches with the component.
    indicator = component.findOne((node) => node.name === 'Indicator')
  assert.equal(indicator.layoutPositioning, 'ABSOLUTE')
  assert.deepEqual(plain(indicator.constraints), { horizontal: 'STRETCH', vertical: 'MAX' })
  const slot = component.findOne((node) => node.name === 'Action')
  assert.equal(slot.componentPropertyReferences.slotContentId, `Action#${alert.id}`)
  const [nested] = slot.children
  assert.equal(nested.type, 'INSTANCE')
  assert.equal(nested.mainComponent, button.children[0])
  assert.deepEqual(plain(nested.overrides), { [`Label#${button.id}`]: 'Go' })
  assert.ok(!messages.at(-1).warnings.some((warning) => warning.includes('not built yet')))
})

await test('builds parts without variant properties as a single component, not a variant set', async () => {
  const { figma, nodes, messages } = host()
  await figma.ui.onmessage({ replace: true, themes: ['light', 'dark'], type: 'import' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const dialog = componentNamed(nodes, 'Dialog'),
    button = componentNamed(nodes, 'Button')
  assert.equal(dialog.type, 'COMPONENT')
  assert.notEqual(dialog.parent.type, 'COMPONENT_SET')
  assert.equal(dialog.description, 'Dialogs ask for a decision.')
  assert.equal(dialog.properties.Actions.type, 'SLOT')
  const slot = dialog.findOne((node) => node.name === 'Actions'),
    [nested] = slot.children
  assert.equal(slot.componentPropertyReferences.slotContentId, `Actions#${dialog.id}`)
  assert.equal(nested.mainComponent, button.children[0])
  // The default instance shown on the docs page comes from the standalone component.
  assert.ok(nodes.some((node) => node.type === 'INSTANCE' && node.mainComponent === dialog))
})

await test('composes compound families from slots, nested instances and exposed properties', async () => {
  const { figma, nodes, messages } = host()
  await figma.ui.onmessage({ replace: true, themes: ['light', 'dark'], type: 'import' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  assert.ok(!messages.at(-1).warnings.some((warning) => warning.includes('not built yet')))
  const named = (name) => componentNamed(nodes, name),
    slotIn = (node) =>
      node.findOne(
        (child) => child.type === 'SLOT' || child.componentPropertyReferences?.slotContentId,
      ),
    link = named('Breadcrumb Link'),
    separator = named('Breadcrumb Separator'),
    breadcrumb = named('Breadcrumb'),
    variant = (set, name) => set.children.find((child) => child.name === name)

  // The root's items slot accepts only the family's parts and holds real instances of them.
  const items = breadcrumb.properties.Items
  assert.equal(items.type, 'SLOT')
  assert.deepEqual(plain(items.options.preferredValues), [
    { key: link.key, type: 'COMPONENT_SET' },
    { key: separator.key, type: 'COMPONENT' },
  ])
  assert.equal(items.options.slotSettings.allowPreferredValuesOnly, true)
  const trail = slotIn(breadcrumb)
  assert.equal(trail.componentPropertyReferences.slotContentId, items.id)
  assert.deepEqual(
    trail.children.map((child) => child.mainComponent),
    [variant(link, 'State=Default'), separator, variant(link, 'State=Hover')],
  )
  assert.deepEqual(plain(trail.children[0].overrides), { [`Label#${link.id}`]: 'Home' })
  assert.equal(trail.children[2].overrides, undefined)
  // Slot contents are edited in place, so they are not exposed as nested instances.
  assert.ok(trail.children.every((child) => !child.isExposedInstance))

  // A part nested outside a slot is exposed, so its properties show on the parent instance.
  const kbd = named('Kbd'),
    group = named('Kbd Group'),
    item = named('Menu Item'),
    popup = named('Menu Popup'),
    shortcutIn = (node) =>
      node.findOne((child) => child.type === 'INSTANCE' && child.mainComponent === group),
    keys = (instance) =>
      slotIn(instance).children.map((key) => key.overrides?.[`Label#${kbd.id}`] ?? 'Ctrl')
  assert.equal(shortcutIn(item).isExposedInstance, true)
  assert.deepEqual(keys(shortcutIn(item)), ['Ctrl', 'C'])
  assert.ok(slotIn(group).children.every((key) => key.mainComponent === kbd))
  // Each item placed in the popup keeps its own label and nested shortcut keys.
  const [copy, paste] = slotIn(popup).children
  assert.deepEqual([copy.mainComponent, paste.mainComponent], [item, item])
  assert.deepEqual(plain(paste.overrides), { [`Label#${item.id}`]: 'Paste' })
  assert.deepEqual(keys(shortcutIn(copy)), ['Ctrl', 'C'])
  assert.deepEqual(keys(shortcutIn(paste)), ['Ctrl', 'V'])

  // Compound components without a fixture say they are flattened previews.
  const tabs = named('Tabs')
  assert.match(tabs.description, /Flattened preview: List, Tab are not separate components/)
  const gaps = nodes.find((node) => node.name === 'Known gaps')
  assert.ok(
    gaps.findOne(
      (child) =>
        child.characters?.includes('flattened previews') && child.characters.includes('Tabs'),
    ),
  )
})

await test('binds icons outside the registry to their color token on the paints that carry it', async () => {
  // The first path inherits the icon color from the root; the second keeps its own fill.
  const svg =
      '<svg xmlns="http://www.w3.org/2000/svg" style="fill: rgb(0, 77, 204); stroke: rgb(0, 77, 204)"><path d="M0 0"/><path d="M1 1" fill="rgb(255, 0, 0)"/></svg>',
    importIcon = async (colorToken) => {
      const next = structuredClone(library),
        { document, figma, messages, nodes } = host(),
        separator = next.parts.components.find((part) => part.component === 'Breadcrumb/Separator')
      Object.assign(separator.variants[0].layer.children[0], {
        colorToken,
        svg,
        svgKey: 'unregistered-key',
      })
      await figma.ui.onmessage({ type: 'load', library: next })
      await figma.ui.onmessage({ type: 'import', themes: ['light'] })
      assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
      return {
        brand: document.variables.find((variable) => variable.name === 'Brand/Brand Default'),
        vectors: componentNamed(nodes, 'Breadcrumb Separator').findAll(
          (node) => node.type === 'VECTOR',
        ),
      }
    },
    bound = (paint) => paint.boundVariables?.color?.id,
    { brand, vectors } = await importIcon({ name: 'color/brand/default' })
  assert.equal(vectors.length, 2)
  const [inherited, own] = vectors
  assert.equal(bound(inherited.fills[0]), brand.id)
  assert.equal(bound(inherited.strokes[0]), brand.id)
  assert.equal(bound(own.strokes[0]), brand.id)
  // A paint of another color is not the icon color, so it keeps its raw value.
  assert.equal(bound(own.fills[0]), undefined)
  assert.deepEqual(plain(own.fills[0].color), { b: 0, g: 0, r: 1 })
  // The bound paint keeps its own opacity and visibility.
  assert.equal(inherited.fills[0].opacity, 1)
  assert.equal(inherited.fills[0].visible, true)

  // A token without a variable leaves the captured color alone.
  const unbound = await importIcon({ name: 'color/missing/token' })
  assert.ok(unbound.vectors.every((vector) => !bound(vector.fills[0]) && !bound(vector.strokes[0])))
  assert.deepEqual(plain(unbound.vectors[0].fills[0].color), plain(inherited.fills[0].color))
})

await test('full import creates cover, overview, foundations, and ordered component pages', async () => {
  const { figma, messages, document, nodes, switches } = host()
  await figma.ui.onmessage({ replace: true, themes: ['light', 'dark'], type: 'import' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  assert.deepEqual(
    document.pages.map((page) => page.name),
    [
      'Cover',
      'Getting started',
      '---',
      'FOUNDATIONS',
      '↳ Colors',
      '↳ Typography',
      '↳ Spacing & radius',
      '↳ Icons',
      '---',
      'COMPONENTS',
      '↳ Alert',
      '↳ Badge',
      '↳ Breadcrumb',
      '↳ Button',
      '↳ Dialog',
      '↳ Kbd',
      '↳ Menu',
      '↳ Tabs',
    ],
  )
  assert.equal(figma.thumbnail.name, 'Ixia UI · Cover')
  assert.equal(figma.currentPage.name, 'Cover')
  // Pages are built in place: the only switch opens the new cover so old pages can be removed.
  assert.deepEqual(switches, ['Cover'])
  const swatches = nodes.filter(
      (node) =>
        node.fills[0]?.boundVariables &&
        ancestor(node, (parent) => parent.name === 'Ixia UI · Colors'),
    ),
    semantic = variables.collections.find((collection) => collection.name === 'Semantics: Colours'),
    palette = variables.collections.find((collection) => collection.name === 'Primitives: Colours')
  assert.equal(swatches.length, semantic.variables.length * 2 + palette.variables.length)
  assert.notEqual(swatches[0].explicitMode, swatches[1].explicitMode)
  assert.ok(
    nodes.some(
      (node) =>
        node.type === 'TEXT' &&
        node.textStyleId &&
        node.characters === 'Maps your team can rely on',
    ),
  )
  const gaps = nodes.find((node) => node.name === 'Known gaps')
  assert.ok(gaps.findOne((child) => child.characters?.includes('components-map--markers (dark)')))
})

await test('re-running fully rebuilds pages and updates variables and text styles by name', async () => {
  const first = host(),
    notes = first.figma.createPage()
  notes.name = 'Notes'
  const legacy = first.figma.createPage()
  legacy.name = 'Ixia UI / 2026-01-01T00-00-00.000Z'
  legacy.appendChild(first.figma.createComponent())
  first.figma.variables.createVariableCollection('Ixia UI / 2026-01-01T00-00-00.000Z/light')
  first.figma.variables.createVariableCollection('Ixia UI')
  // Generated by an earlier version, which tagged it; no longer generated but left in place.
  const utopia = first.figma.variables.createVariableCollection('Utopia')
  utopia.setSharedPluginData('ixiaui', 'collection', 'Utopia')
  const grid = first.figma.variables.createVariableCollection('Grid'),
    oldPrimitives = first.figma.variables.createVariableCollection('primitives: colours'),
    oldBlue = first.figma.variables.createVariable('Blue/700', oldPrimitives, 'COLOR')
  first.figma.createTextStyle().name = 'Ixia UI/Noto Sans JP/16 Regular · 24lh'
  const custom = first.figma.createPage()
  custom.name = '↳ Button'
  const mine = first.figma.createFrame()
  mine.name = 'My exploration'
  custom.appendChild(mine)
  await first.figma.ui.onmessage({ replace: true, themes: ['light', 'dark'], type: 'import' })
  assert.equal(first.messages.at(-1).type, 'done', first.messages.at(-1).message)
  const styles = first.document.styles.length,
    variableCount = first.document.variables.length,
    button = first.nodes.find((node) => node.type === 'COMPONENT_SET' && node.name === 'Button'),
    variant = button.children[0],
    addIcon = first.nodes.find((node) => node.name === 'Icon / Add'),
    // An instance in the user's own design.
    usage = variant.createInstance()
  notes.appendChild(usage)
  assert.deepEqual(
    first.document.styles.map((style) => style.name).filter((name) => name.startsWith('Default/')),
    variables.textStyles.map((style) => style.name).filter((name) => name.startsWith('Default/')),
  )
  const step = first.document.styles.find((style) => style.name === 'Strong/Step 0')
  assert.deepEqual(Object.keys(step.boundVariables).toSorted(), [
    'fontFamily',
    'fontSize',
    'fontStyle',
  ])
  assert.deepEqual(plain(step.lineHeight), { unit: 'PERCENT', value: 120 })
  assert.equal(oldBlue.name, 'blue/700', 'existing variables are renamed, not duplicated')
  assert.equal(oldPrimitives.name, 'Primitives: Colours')
  assert.equal(oldBlue.codeSyntax.WEB, 'var(--blue-700)')
  const brand = first.document.variables.find((variable) => variable.name === 'Brand/Brand Default')
  assert.deepEqual(
    Object.values(brand.values).map((value) => value.type),
    ['VARIABLE_ALIAS', 'VARIABLE_ALIAS'],
  )
  assert.ok(first.document.variables.some((variable) => variable.hiddenFromPublishing))
  assert.ok(button.getSharedPluginData('ixiaui', 'component'))

  const second = host({ state: first.document })
  await second.figma.ui.onmessage({ replace: true, themes: ['light', 'dark'], type: 'import' })
  assert.equal(second.messages.at(-1).type, 'done', second.messages.at(-1).message)
  const names = second.document.pages.map((page) => page.name)
  assert.equal(names.filter((name) => name === 'Cover').length, 1)
  assert.equal(names.filter((name) => name === '---').length, 2)
  assert.ok(!names.includes('Notes'), 'every existing page is removed')
  assert.ok(!names.some((name) => name.startsWith('Ixia UI / ')))
  assert.ok(!second.document.pages.includes(custom), 'pages with user content are removed too')
  assert.equal(names.filter((name) => name === '↳ Button').length, 1)
  assert.equal(second.document.styles.length, styles)
  assert.equal(styles, variables.textStyles.length, 'legacy text styles are removed')
  assert.equal(second.document.variables.length, variableCount)
  assert.deepEqual(
    second.document.collections.map((collection) => collection.name).toSorted(),
    [...variables.collections.map((collection) => collection.name), 'Grid', 'Utopia'].toSorted(
      (a, b) => a.localeCompare(b),
    ),
  )
  assert.ok(second.document.collections.includes(grid))
  assert.ok(second.document.collections.includes(utopia))
  // Every run builds fresh components; the previous generated pages are removed.
  const page = (node) => ancestor(node, (parent) => parent.type === 'PAGE'),
    live = (node) => second.document.pages.includes(page(node))
  assert.ok(!live(button) && !live(addIcon))
  assert.ok(!second.document.pages.includes(notes), 'user pages are deleted for a fresh install')
  const rebuilt = second.nodes.filter(
    (node) => node.type === 'COMPONENT_SET' && node.name === 'Button' && live(node),
  )
  assert.equal(rebuilt.length, 1, 'components are built fresh, not reused')
  assert.notEqual(rebuilt[0], button)
  assert.doesNotMatch(second.messages.at(-1).message, /in place/)
})

await test('loads a library.json and always runs a full build', async () => {
  const { figma, messages, document } = host()
  await figma.ui.onmessage({ library, type: 'load' })
  assert.equal(messages.at(-1).type, 'ready')
  assert.equal(messages.at(-1).source, 'file')
  await figma.ui.onmessage({
    replace: true,
    sections: ['Badge'],
    themes: ['light', 'dark'],
    type: 'import',
  })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const names = document.pages.map((page) => page.name)
  for (const name of ['Cover', '↳ Colors', '↳ Icons', '↳ Button', '↳ Badge']) {
    assert.ok(names.includes(name), name)
  }
  await figma.ui.onmessage({ type: 'scan' })
  assert.equal(messages.at(-1).type, 'done', 'scan is no longer supported')
  await figma.ui.onmessage({ library: { version: 1 }, type: 'load' })
  assert.equal(messages.at(-1).type, 'error')
})

await test('keeps a single mode when the Figma plan does not allow more', async () => {
  const { figma, messages } = host({ modes: false })
  await figma.ui.onmessage({ themes: ['light', 'dark'], type: 'import' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  assert.ok(messages.at(-1).warnings.some((warning) => warning.includes('variable modes')))
})

await test('keeps interactions when Figma rejects animated transitions', async () => {
  const { figma, messages, nodes } = host({ rejectTransitions: true })
  await figma.ui.onmessage({ themes: ['light'], type: 'import' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const hover = nodes.find(
    (node) => node.type === 'COMPONENT' && node.name === 'Tone=Brand, State=Hover',
  )
  assert.equal(hover.reactions[0].actions[0].transition, null)
})

await test('always imports light and dark and explicitly reports font substitutions', async () => {
  const { figma, nodes, messages, document } = host({
    availableFonts: [{ family: 'Inter', style: 'Regular' }],
  })
  await figma.ui.onmessage({ type: 'import' })
  assert.equal(theme(document).modes.length, 2)
  assert.ok(nodes.some((node) => node.name === 'Light mode'))
  assert.ok(nodes.some((node) => node.name === 'Dark mode'))
  // Story examples are not components; the full library still builds every composable part.
  assert.ok(nodes.some((node) => node.type === 'COMPONENT' && node.name.includes('State=Hover')))
  assert.ok(messages.at(-1).warnings.some((warning) => warning.includes('Missing font')))
})

await test('reports host failures instead of claiming a successful import', async () => {
  const { figma, messages } = host({ availableFonts: [] })
  await figma.ui.onmessage({ themes: ['light'], type: 'import' })
  assert.equal(messages.at(-1).type, 'error')
  assert.match(messages.at(-1).message, /No fonts are available/)
})

await test('families without composable components get an examples-only page', async () => {
  const { figma, messages, document, nodes } = host()
  await figma.ui.onmessage({ themes: ['light', 'dark'], type: 'import' })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const badge = document.pages.find((page) => page.name === '↳ Badge')
  assert.ok(badge)
  assert.ok(
    !nodes.some(
      (node) =>
        ['COMPONENT', 'COMPONENT_SET'].includes(node.type) &&
        ancestor(node, (parent) => parent === badge),
    ),
  )
  const examples = nodes.filter(
    (node) => node.name === 'Status badges' && node.parent?.name.endsWith(' mode'),
  )
  assert.equal(examples.length, 2)
  // Example icons reuse the icon registry when it exists; without it they stay vectors.
  assert.ok(nodes.some((node) => node.name === 'Examples'))
})

await test('semantic number variables alias primitives in every mode', () => {
  const byName = new Map(variables.collections.map((collection) => [collection.name, collection]))
  assert.ok(!byName.has('Utopia'))
  for (const [name, collection] of byName) {
    if (!name.startsWith('Semantics: ') || name === 'Semantics: Colours') continue
    for (const variable of collection.variables) {
      for (const mode of collection.modes) {
        const value = variable.values[mode],
          [target, targetName] = value?.alias?.split('::') || []
        assert.ok(target?.startsWith('Primitives: '), `${name} / ${variable.name} (${mode})`)
        assert.ok(byName.get(target).variables.some((entry) => entry.name === targetName))
      }
    }
  }
  const spacing = byName.get('Semantics: Spacing'),
    pair = spacing.variables.find((variable) => variable.name === 'Space size pairs/S—M')
  assert.deepEqual(pair.values, {
    Max: { alias: 'Primitives: Spacing::Space @max/M' },
    Min: { alias: 'Primitives: Spacing::Space @min/S' },
  })
})

await test('packs the bundled library as ASCII-only gzip that round-trips', async () => {
  const { gunzipSync } = await import('node:zlib'),
    value = { name: '↳ ボタン 🗺️', nested: ['Noto Sans JP', 'é'] },
    bytes = gunzipSync(Buffer.from(packLibrary(value), 'base64'))
  assert.ok(bytes.every((byte) => byte < 0x80))
  assert.deepEqual(JSON.parse(String.fromCharCode(...bytes)), value)
})

await test('imports dependencies before consumers despite reversed numeric and page order', async () => {
  const next = structuredClone(library),
    { document, figma, messages } = host()
  next.parts.components.reverse().forEach((part, index) => {
    part.order = index
  })
  await figma.ui.onmessage({ type: 'load', library: next })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  assert.ok(!messages.at(-1).warnings.some((warning) => /not built|Could not fill/.test(warning)))
  // Menu comes first now, so Kbd is staged on its own page until that page documents it.
  const steps = messages.filter((message) => message.type === 'progress').map((m) => m.message)
  assert.ok(steps.indexOf('Building Kbd') < steps.indexOf('Building Menu Item'))
  assert.ok(
    steps.indexOf('Building Menu Item') <
      steps.findIndex((step) => step.startsWith('Building Kbd (page')),
  )
  assert.ok(!document.pages.some((page) => page.findOne((node) => node.name === STAGED)))
})

await test('rejects missing dependencies before modifying the Figma document', async () => {
  const next = structuredClone(library),
    { figma, messages, nodes } = host()
  next.parts.components = next.parts.components.filter((part) => part.component !== 'Button')
  await figma.ui.onmessage({ type: 'load', library: next })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  assert.equal(messages.at(-1).type, 'error')
  assert.match(messages.at(-1).message, /missing Figma component Button/)
  assert.equal(nodes.length, 0)
})

await test('does not report success when the host cannot create native slots', async () => {
  const { figma, messages } = host({ slots: false })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  assert.equal(messages.at(-1).type, 'error')
  assert.match(messages.at(-1).message, /native slots are required/)
})

const pageNamed = (document, name) => document.pages.find((page) => page.name === name),
  // Finished pages have a flow starting point and nothing staged or marked as failed.
  complete = (page) =>
    page.flowStartingPoints?.length === 1 &&
    !page.findOne((node) => [STAGED, PROBLEMS].includes(node.name))

await test('an interrupted import leaves finished pages complete and later pages untouched', async () => {
  let stop
  const stopped = new Promise((resolve) => {
      stop = resolve
    }),
    { document, figma } = host({
      halt: (messages) => {
        const halt = /^Building Menu \(page/.test(messages.at(-1)?.message || '')
        if (halt) stop()
        return halt
      },
    })
  // The import never finishes: Figma closed the plugin before the Menu page started.
  void figma.ui.onmessage({ type: 'import', themes: ['light'] })
  await stopped
  for (const name of ['Cover', 'Getting started', '↳ Colors', '↳ Icons', '↳ Button', '↳ Kbd']) {
    assert.ok(complete(pageNamed(document, name)), name)
  }
  // Menu's components were built for its page and are staged visibly, not clipped in a 100 × 100 box.
  const [staged, ...rest] = pageNamed(document, '↳ Menu').children
  assert.deepEqual(rest, [])
  assert.equal(staged.name, STAGED)
  assert.deepEqual(plain(staged.fills), [])
  assert.equal(staged.clipsContent, false)
  assert.equal(staged.layoutMode, 'VERTICAL')
  assert.equal(staged.primaryAxisSizingMode, 'AUTO')
  assert.equal(staged.counterAxisSizingMode, 'AUTO')
  assert.equal(staged.children.length, 2)
  for (const name of ['↳ Tabs', '↳ Badge']) {
    assert.deepEqual(pageNamed(document, name).children, [], name)
  }
})

await test('a component that fails to build is reported, its dependents skipped, and the import goes on', async () => {
  const next = structuredClone(library),
    { document, figma, messages } = host(),
    kbd = next.parts.components.find((part) => part.component === 'Kbd')
  // Two variants without variant properties cannot be told apart, so Kbd fails to build.
  kbd.variants.push(structuredClone(kbd.variants[0]))
  await figma.ui.onmessage({ type: 'load', library: next })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  const result = messages.at(-1)
  assert.equal(result.type, 'error')
  assert.match(result.message, /^Import finished with 4 problems; .*Kbd has 2 variants/)
  assert.deepEqual(Array.from(result.problems).slice(1), [
    'Kbd Group was skipped because Kbd could not be built.',
    'Menu Item was skipped because Kbd Group could not be built.',
    'Menu Popup was skipped because Menu Item could not be built.',
  ])
  for (const name of ['↳ Kbd', '↳ Menu']) {
    const page = pageNamed(document, name),
      note = page.findOne((node) => node.name === PROBLEMS)
    assert.ok(note, name)
    assert.ok(!page.findOne((node) => ['COMPONENT', 'COMPONENT_SET'].includes(node.type)), name)
  }
  assert.ok(
    pageNamed(document, '↳ Kbd')
      .findOne((node) => node.name === PROBLEMS)
      .findOne((node) => node.characters?.includes('Kbd has 2 variants')),
  )
  for (const name of ['Cover', '↳ Button', '↳ Breadcrumb', '↳ Tabs', '↳ Badge']) {
    assert.ok(complete(pageNamed(document, name)), name)
  }
  assert.ok(!document.pages.some((page) => page.findOne((node) => node.name === STAGED)))
})

await test('a page that fails keeps what it built, is marked, and the import goes on', async () => {
  const next = structuredClone(library),
    { document, figma, messages } = host()
  next.samples[0].layer = { ...next.samples[0].layer, figma: { part: 'Missing' } }
  await figma.ui.onmessage({ type: 'load', library: next })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  assert.equal(messages.at(-1).type, 'error')
  assert.match(
    messages.at(-1).message,
    /The Button page stopped: Missing must be built before its parent instance/,
  )
  const button = pageNamed(document, '↳ Button'),
    [doc, note] = button.children
  assert.equal(doc.name, 'Ixia UI · Button')
  assert.equal(note.name, PROBLEMS)
  assert.ok(note.y + note.height <= doc.y, 'the note sits above the partial page')
  assert.ok(doc.findOne((node) => node.type === 'COMPONENT_SET' && node.name === 'Button'))
  for (const name of ['↳ Alert', '↳ Menu', '↳ Tabs']) {
    assert.ok(complete(pageNamed(document, name)), name)
  }
})

await test('mock host rejects a text property used as slot content, matching Figma', () => {
  const { figma } = host(),
    component = figma.createComponent(),
    frame = figma.createFrame(),
    text = component.addComponentProperty('Body', 'TEXT', 'Body'),
    slot = component.addComponentProperty('Content', 'SLOT', '')
  component.appendChild(frame)
  assert.throws(() => {
    frame.componentPropertyReferences = { slotContentId: text }
  }, /slotContentId cannot reference a TEXT property/)
  frame.componentPropertyReferences = { slotContentId: slot }
})

// The slot of an instance whose component's slot holds two default frames.
function defaultSlot(figma) {
  const component = figma.createComponent(),
    frame = figma.createFrame()
  component.appendChild(frame)
  frame.componentPropertyReferences = {
    slotContentId: component.addComponentProperty('Items', 'SLOT', ''),
  }
  for (const name of ['Default 1', 'Default 2']) {
    const child = figma.createFrame()
    child.name = name
    frame.appendChild(child)
  }
  return component.createInstance().findOne((node) => node.type === 'SLOT')
}

await test('mock host can fail an instance slot in each of the ways the import has to work around', () => {
  const detached = (figma) => {
      const child = figma.createFrame()
      figma.createFrame().appendChild(child)
      return child
    },
    attempts = {
      staleSiblings: (slot) => [...slot.children].forEach((child) => child.remove()),
      stuckDefaults: (slot) => slot.children[0].remove(),
      keepOne: (slot) => [0, 1].forEach(() => slot.children[0].remove()),
      rejectMoves: (slot, figma) => slot.appendChild(detached(figma)),
      staleAppended(slot, figma) {
        const child = figma.createFrame()
        slot.appendChild(child)
        child.name = 'Renamed'
      },
    },
    expected = /in remove: .*"I\d+;\d+" does not exist|cannot be moved|in set_name: .*not found/
  for (const [fault, attempt] of Object.entries(attempts)) {
    const healthy = host(),
      broken = host({ slotFaults: { [fault]: true } })
    attempt(defaultSlot(healthy.figma), healthy.figma)
    assert.throws(() => attempt(defaultSlot(broken.figma), broken.figma), expected, fault)
  }
  // Resetting restores the component's content, unless that fails as well.
  const { figma } = host({ slotFaults: { stuckDefaults: true } }),
    slot = defaultSlot(figma),
    [first] = slot.children
  slot.resetSlot()
  assert.deepEqual(
    slot.children.map((child) => child.name),
    ['Default 1', 'Default 2'],
  )
  assert.ok(first.removed)
  assert.throws(() => defaultSlot(host({ slotFaults: { noReset: true } }).figma).resetSlot())
})

const slotIn = (node) =>
    node.findOne((child) => {
      try {
        return child.type === 'SLOT' || child.componentPropertyReferences?.slotContentId
      } catch {
        return false
      }
    }),
  // The keys of the shortcut in the Menu item component, then in each item of the Menu popup.
  shortcutKeys = (nodes) => {
    const kbd = componentNamed(nodes, 'Kbd'),
      group = componentNamed(nodes, 'Kbd Group'),
      keys = (item) =>
        slotIn(
          item.findOne((child) => child.type === 'INSTANCE' && child.mainComponent === group),
        ).children.map((key) => key.overrides?.[`Label#${kbd.id}`] ?? 'Ctrl')
    return [
      componentNamed(nodes, 'Menu Item'),
      ...slotIn(componentNamed(nodes, 'Menu Popup')).children,
    ].map(keys)
  },
  leftover = (nodes) =>
    nodes.filter((node) => node.name === 'Slot content (temporary)' && !node.removed),
  // Kbd Group opens with one key, so the two keys filled into it never match its default content.
  unpatchable = () => {
    const next = structuredClone(library)
    next.parts.components.find((part) => part.component === 'Kbd/Group').variants[0].layer =
      keysLayer(['Ctrl'])
    return next
  }

for (const [fault, cause] of [
  ['staleSiblings', 'removing a node invalidates the others'],
  ['staleAppended', 'a node added to the slot cannot be renamed'],
  ['keepOne', 'the last node of the slot cannot be removed'],
  ['rejectMoves', 'nodes cannot be moved into the slot'],
  ['emptiedSlot', 'a slot that holds nothing drops what is added to it'],
  ['dropAppends', 'nothing added to a slot stays in it'],
  ['stuckDefaults', 'the default content of the slot cannot be removed'],
  ['ghostSublayers', 'the instance lists sublayers that no longer exist'],
]) {
  await test(`fills the slots of an instance although ${cause}`, async () => {
    const { figma, messages, nodes } = host({ slotFaults: { [fault]: true } })
    await figma.ui.onmessage({ type: 'import', themes: ['light'] })
    assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
    assert.ok(!messages.at(-1).warnings.some((warning) => /not built|Could not fill/.test(warning)))
    assert.deepEqual(shortcutKeys(nodes), [
      ['Ctrl', 'C'],
      ['Ctrl', 'C'],
      ['Ctrl', 'V'],
    ])
    assert.deepEqual(leftover(nodes), [])
  })
}

await test('a slot whose content cannot be replaced keeps its default content and says so once', async () => {
  const { figma, messages, nodes } = host({ slotFaults: { stuckDefaults: true } })
  await figma.ui.onmessage({ type: 'load', library: unpatchable() })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  const result = messages.at(-1),
    notices = result.warnings.filter((warning) => warning.includes('keeps its default content'))
  assert.equal(result.type, 'done', result.message)
  // Three instances fail the same way, and node ids are left out so they are one notice.
  assert.equal(notices.length, 1)
  assert.match(
    notices[0],
    /^Could not fill the Kbd Group Keys slot, so it keeps its default content \(built outside the instance: .*; added before removing the default content: .*; built inside the slot: .*\)\.$/,
  )
  // Editing the default content is only tried when it has the shape of the new content.
  assert.ok(!notices[0].includes('patched in place'), notices[0])
  // Each attempt after the first one starts from the default content again, and the report says so.
  assert.equal(notices[0].match(/\[then reset: holds 1\]/g)?.length, 2, notices[0])
  assert.ok(!/"I?\d/.test(notices[0]), notices[0])
  assert.deepEqual(shortcutKeys(nodes), [['Ctrl'], ['Ctrl'], ['Ctrl']])
  assert.ok(!result.warnings.some((warning) => /could not be built|was skipped/.test(warning)))
  assert.deepEqual(leftover(nodes), [])
})

await test('a part whose slot can be neither filled nor reset fails and its dependents are skipped', async () => {
  const { figma, messages, nodes } = host({ slotFaults: { noReset: true, stuckDefaults: true } })
  await figma.ui.onmessage({ type: 'load', library: unpatchable() })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  const result = messages.at(-1)
  assert.equal(result.type, 'error')
  assert.equal(result.problems.length, 2)
  assert.match(
    result.problems[0],
    /^Menu Item could not be built: .*Could not fill the Kbd Group Keys slot: built outside the instance: .*; reset: .*in resetSlot/,
  )
  // The failed reset between the attempts is reported as well.
  assert.match(result.problems[0], /\[not reset: Error: in resetSlot/)
  assert.equal(result.problems[1], 'Menu Popup was skipped because Menu Item could not be built.')
  assert.deepEqual(leftover(nodes), [])
})

await test('a slot that can be neither emptied nor reset is still filled by editing what it holds', async () => {
  const { figma, messages, nodes } = host({ slotFaults: { noReset: true, stuckDefaults: true } })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  const result = messages.at(-1)
  assert.equal(result.type, 'done', result.message)
  assert.ok(!result.warnings.some((warning) => /not built|Could not fill/.test(warning)))
  assert.deepEqual(shortcutKeys(nodes), [
    ['Ctrl', 'C'],
    ['Ctrl', 'C'],
    ['Ctrl', 'V'],
  ])
  assert.deepEqual(leftover(nodes), [])
})

await test('a slot that drops what is added while it is empty is filled before it is emptied', async () => {
  const { figma, messages, nodes } = host({ slotFaults: { emptiedSlot: true } })
  await figma.ui.onmessage({ type: 'load', library: unpatchable() })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  const result = messages.at(-1)
  assert.equal(result.type, 'done', result.message)
  assert.ok(!result.warnings.some((warning) => /not built|Could not fill/.test(warning)))
  assert.deepEqual(shortcutKeys(nodes), [
    ['Ctrl', 'C'],
    ['Ctrl', 'C'],
    ['Ctrl', 'V'],
  ])
  assert.deepEqual(leftover(nodes), [])
})

await test('the warning for a slot that keeps its default content counts its children at each step', async () => {
  const { figma, messages, nodes } = host({ slotFaults: { dropAppends: true } })
  await figma.ui.onmessage({ type: 'load', library: unpatchable() })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  const result = messages.at(-1),
    notices = result.warnings.filter((warning) => warning.includes('keeps its default content'))
  assert.equal(result.type, 'done', result.message)
  assert.equal(notices.length, 1)
  assert.match(
    notices[0],
    /built outside the instance: Error: The slot holds 0 children instead of 2 \(counts 1 → 0 → 0\)\. \[then reset: holds 1\]; added before removing the default content: Error: The slot holds 0 children instead of 2 \(counts 1 → 1 → 0\)\. \[then reset: holds 1\]; built inside the slot: /,
  )
  assert.deepEqual(shortcutKeys(nodes), [['Ctrl'], ['Ctrl'], ['Ctrl']])
  assert.deepEqual(leftover(nodes), [])
})

await test('static presentation renders every family without native slots or component dependencies', async () => {
  const next = structuredClone(library),
    { document, figma, messages, nodes } = host({ slots: false, rejectTransitions: true })
  next.samples[0].layer = {
    ...next.samples[0].layer,
    figma: { part: 'Missing' },
    children: [slotOf('body', [label('Static content')])],
  }
  await figma.ui.onmessage({ type: 'load', library: next })
  await figma.ui.onmessage({ type: 'import', mode: 'presentation' })
  const result = messages.at(-1),
    pages = document.pages.filter(
      (page) => !['---', 'FOUNDATIONS', 'COMPONENTS'].includes(page.name),
    )
  assert.equal(result.type, 'done', result.message)
  assert.equal(result.mode, 'presentation')
  assert.equal(result.build, '2026-01-01T00:00:00.000Z')
  assert.equal(result.pages.length, pages.length)
  assert.ok(result.pages.every((page) => page.complete))
  assert.ok(pages.every(complete))
  assert.ok(nodes.some((node) => node.type === 'TEXT' && node.characters === 'Static content'))
  assert.ok(!nodes.some((node) => ['COMPONENT_SET', 'SLOT'].includes(node.type)))
  assert.ok(!nodes.some((node) => node.type === 'COMPONENT' && !node.name.startsWith('Icon / ')))
  assert.ok(
    !nodes.some((node) => node.reactions?.length || Object.keys(node.properties || {}).length),
  )
  const examples = nodes.filter(
    (node) => node.name === 'Brand' && node.parent?.name.endsWith(' mode'),
  )
  assert.equal(examples.length, 2)
  assert.ok(examples.every((node) => node.type === 'FRAME' && node.fills[0].boundVariables.color))
  const count = [
    ...new Set([
      ...next.samples.map((sample) => sample.family.split('/')[0]),
      ...next.parts.components.map((part) => part.group),
    ]),
  ].reduce((sum, group) => sum + presentationSamples(next, group).samples.length, 0)
  assert.equal(result.previews, count)
  assert.ok(count <= (pages.length - 6) * PRESENTATION_LIMIT)
})

for (const mode of ['library', 'presentation']) {
  await test(`${mode} does not report success when the host loses a completed page`, async () => {
    const { document, figma, messages } = host({
      onLoadPage: (page) => {
        if (page.name === 'Getting started') {
          for (const child of [...page.children]) child.remove()
        }
      },
    })
    await figma.ui.onmessage({ type: 'import', mode })
    const result = messages.at(-1)
    assert.equal(result.type, 'error')
    assert.match(result.problems[0], /Getting started failed final verification/)
    assert.equal(result.pages.find((page) => page.page === 'Getting started').complete, false)
    assert.ok(pageNamed(document, 'Getting started').findOne((node) => node.name === PROBLEMS))
    assert.ok(complete(pageNamed(document, '↳ Badge')))
  })
}

await test('rejects unknown modes before changing the document', async () => {
  for (const [options, expected] of [
    [{ mode: 'unknown' }, /supported import mode/],
    [{ iconMode: 'unknown' }, /supported icon editing mode/],
  ]) {
    const { figma, messages, nodes } = host()
    await figma.ui.onmessage({ type: 'import', ...options })
    assert.equal(messages.at(-1).type, 'error')
    assert.match(messages.at(-1).message, expected)
    assert.equal(nodes.length, 0)
  }
})

await test(
  'generated library imports every static presentation page without native slots',
  {
    skip: process.env.FIGMA_GENERATED_TEST !== '1',
  },
  async () => {
    const generated = JSON.parse(
        await readFile(new URL('./generated/library.json', import.meta.url), 'utf8'),
      ),
      { document, figma, messages, nodes } = host({
        availableFonts: [{ family: 'Inter', style: 'Regular' }],
        slots: false,
      }),
      groups = [
        ...new Set([
          ...generated.samples.map((sample) => sample.family.split('/')[0]),
          ...generated.parts.components.map((part) => part.group),
        ]),
      ]
    await figma.ui.onmessage({ type: 'load', library: generated })
    await figma.ui.onmessage({ type: 'import', mode: 'presentation' })
    const result = messages.at(-1)
    assert.equal(result.type, 'done', result.message)
    assert.ok(result.pages.every((page) => page.complete))
    assert.equal(result.pages.length, groups.length + 6)
    assert.ok(result.previews <= groups.length * PRESENTATION_LIMIT)
    assert.ok(!nodes.some((node) => ['COMPONENT_SET', 'SLOT'].includes(node.type)))
    for (const group of groups) {
      const page = pageNamed(document, `↳ ${group}`)
      assert.ok(complete(page), group)
      assert.ok(
        page.findOne((node) => node.name === 'Preview' && node.children.length === 2),
        group,
      )
    }
    const chart = pageNamed(document, '↳ Chart'),
      chartPreviews = chart.findAll(
        (node) => node.name === 'Chart' && node.parent?.name.endsWith(' mode'),
      )
    assert.equal(chartPreviews.length, 2)
    assert.ok(chartPreviews.every((node) => node.width > 100 && node.height <= 1000))
    assert.ok(
      pageNamed(document, '↳ Map').findOne((node) =>
        node.characters?.includes('not live map data'),
      ),
    )
    assert.ok(
      !pageNamed(document, '↳ Map').findOne((node) =>
        node.characters?.includes('VITE_GOOGLE_MAPS_API_KEY'),
      ),
    )
  },
)

await test('keeps nested slot regions editable without invalid nested native slot properties', async () => {
  const next = structuredClone(library),
    content = (value) =>
      row('root', [
        slotOf('outer', [
          slotOf('inner', [label(value)]),
          instanceOf('Kbd/Group', keysLayer(['F1'])),
        ]),
      ]),
    { figma, messages, nodes } = host()
  next.parts.components.push(
    compound('Nested Slots', 1000, content('Default'), {
      slots: { outer: { description: 'Parts' }, inner: { description: 'Body' } },
    }),
    compound(
      'Nested Slots Host',
      1001,
      row('host', [instanceOf('Nested Slots', content('Edited'))]),
    ),
  )
  await figma.ui.onmessage({ type: 'load', library: next })
  await figma.ui.onmessage({ type: 'import', themes: ['light'] })
  assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
  const main = nodes.find((node) => node.type === 'COMPONENT' && node.properties?.Outer),
    // The edited instance inside Nested Slots Host, not an example on the Nested Slots page.
    instance = nodes.find(
      (node) =>
        node.type === 'INSTANCE' &&
        node.mainComponent === main &&
        ancestor(node, (parent) => parent.type === 'COMPONENT'),
    ),
    outer = instance.findOne((node) => node.type === 'SLOT' && node.name === 'Outer'),
    inner = outer.findOne((node) => node.name === 'Inner')
  assert.equal(main.properties.Inner, undefined)
  assert.equal(main.properties.Label, undefined)
  assert.equal(inner.type, 'FRAME')
  assert.ok(inner.findOne((node) => node.type === 'TEXT' && node.characters === 'Edited'))
  assert.ok(outer.findOne((node) => node.type === 'SLOT' && node.name === 'Keys'))
  assert.match(main.description, /editable frame inside the Outer slot/)
})

await test(
  'generated Button and Bento Box fixtures support editable icon slots',
  {
    skip: process.env.FIGMA_GENERATED_TEST !== '1',
  },
  async () => {
    const generated = JSON.parse(
        await readFile(new URL('./generated/library.json', import.meta.url), 'utf8'),
      ),
      byName = new Map(generated.parts.components.map((part) => [part.component, part])),
      selected = new Set()
    function include(name) {
      if (selected.has(name)) return
      const part = byName.get(name)
      assert.ok(part, `Missing ${name}`)
      selected.add(name)
      for (const dependency of partDependencies(part)) include(dependency)
    }
    include('Button')
    include('Bento Box')
    generated.parts.components = generated.parts.components.filter((part) =>
      selected.has(part.component),
    )
    generated.samples = generated.samples.filter((sample) =>
      ['Button', 'Bento Box'].includes(sample.family.split('/')[0]),
    )
    const { figma, messages, nodes } = host({
      availableFonts: [{ family: 'Inter', style: 'Regular' }],
    })
    await figma.ui.onmessage({ type: 'load', library: generated })
    await figma.ui.onmessage({ type: 'import', mode: 'library', iconMode: 'slot' })
    assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
    assert.equal(componentNamed(nodes, 'Button').properties['Leading icon'].type, 'SLOT')
    assert.ok(
      !messages
        .at(-1)
        .warnings.some((warning) => /Could not fill|could not be built|was skipped/.test(warning)),
    )
  },
)

await test(
  'generated library has composable fixtures and imports without broken nesting',
  {
    skip: process.env.FIGMA_GENERATED_TEST !== '1',
  },
  async () => {
    const generated = JSON.parse(
        await readFile(new URL('./generated/library.json', import.meta.url), 'utf8'),
      ),
      { document, figma, messages } = host({
        availableFonts: [{ family: 'Inter', style: 'Regular' }],
      })
    assert.ok(generated.parts.components.length > 100)
    for (const limitation of Object.values(DOCUMENTATION_ONLY_FAMILIES)) {
      assert.ok(generated.warnings.includes(`Parts: ${limitation}`), limitation)
    }
    assert.deepEqual(
      generated.parts.components
        .filter((part) => part.flattened?.length)
        .map((part) => part.component),
      [],
    )
    const iconKeys = new Set(generated.parts.icons.map((icon) => icon.svgKey)),
      invalidSlots = []
    for (const part of generated.parts.components) {
      const walk = (layer) => {
        if (layer.figma?.part) return
        const slot = part.slots[layer.figma?.slot]
        if (slot?.only) {
          for (const child of layer.children || []) {
            const component =
              child.figma?.part ||
              (child.kind === 'svg' && iconKeys.has(child.svgKey) ? 'Icon' : undefined)
            if (!component || !slot.preferred?.includes(component)) {
              invalidSlots.push(
                `${part.component}/${layer.figma.slot}: ${child.name} is not a preferred instance`,
              )
            }
          }
        }
        for (const child of layer.children || []) walk(child)
      }
      for (const variant of part.variants) walk(variant.layer)
    }
    assert.deepEqual([...new Set(invalidSlots)], [])
    const componentRoot = new URL('../../src/components/', import.meta.url),
      normalize = (name) => name.replace(/[^a-z0-9]/gi, '').toLowerCase(),
      documentationOnly = new Set(Object.keys(DOCUMENTATION_ONLY_FAMILIES).map(normalize)),
      fixtures = new Set(
        generated.parts.components
          .filter((part) => !part.auto)
          .map((part) => normalize(part.group)),
      )
    for (const entry of await readdir(componentRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const files = await readdir(new URL(`${entry.name}/`, componentRoot))
      if (!files.includes('index.ts')) continue
      const source = await readFile(new URL(`${entry.name}/index.ts`, componentRoot), 'utf8')
      if (exportedParts(source).length) {
        if (documentationOnly.has(normalize(entry.name))) {
          assert.ok(
            !generated.parts.components.some(
              (part) => normalize(part.group) === normalize(entry.name),
            ),
          )
          continue
        }
        assert.ok(fixtures.has(normalize(entry.name)), `${entry.name} lacks a compound fixture`)
      }
    }
    await figma.ui.onmessage({ type: 'load', library: generated })
    await figma.ui.onmessage({ type: 'import', themes: ['light', 'dark'] })
    assert.equal(messages.at(-1).type, 'done', messages.at(-1).message)
    assert.deepEqual(
      document.pages
        .filter((page) => !['---', 'FOUNDATIONS', 'COMPONENTS'].includes(page.name))
        .filter((page) => !complete(page))
        .map((page) => page.name),
      [],
    )
    assert.deepEqual(
      Array.from(messages.at(-1).warnings).filter((warning) =>
        /Could not (fill|set|expose)|could not (bind|be created)|not built yet|without a swap property/.test(
          warning,
        ),
      ),
      [],
    )
  },
)

await test(
  'generated library fills its slots although Figma refuses the obvious way of doing it',
  {
    skip: process.env.FIGMA_GENERATED_TEST !== '1',
  },
  async () => {
    const generated = JSON.parse(
      await readFile(new URL('./generated/library.json', import.meta.url), 'utf8'),
    )
    for (const fault of [
      'staleSiblings',
      'staleAppended',
      'keepOne',
      'rejectMoves',
      'emptiedSlot',
      'ghostSublayers',
    ]) {
      const { document, figma, messages, nodes } = host({
        availableFonts: [{ family: 'Inter', style: 'Regular' }],
        slotFaults: { [fault]: true },
      })
      await figma.ui.onmessage({ type: 'load', library: generated })
      await figma.ui.onmessage({ type: 'import', themes: ['light'] })
      assert.equal(messages.at(-1).type, 'done', `${fault}: ${messages.at(-1).message}`)
      assert.deepEqual(
        Array.from(messages.at(-1).warnings).filter((warning) =>
          /Could not fill|could not be built|was skipped/.test(warning),
        ),
        [],
        fault,
      )
      assert.deepEqual(
        document.pages
          .filter((page) => !['---', 'FOUNDATIONS', 'COMPONENTS'].includes(page.name))
          .filter((page) => !complete(page))
          .map((page) => page.name),
        [],
        fault,
      )
      assert.deepEqual(leftover(nodes), [], fault)
    }
  },
)
