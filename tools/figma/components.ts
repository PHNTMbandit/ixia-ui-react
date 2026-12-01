import { componentName, iconName, looseKey, propName, titleCase, valueName } from './naming'
import type { Color, Layer, PartComponent, Parts, Sizing, TokenRef } from './schema'

// Builds composable Figma components from tools/figma/parts.mjs output: Auto Layout frames,
// variables bound to semantic tokens, and component properties that follow the library rules:
// Icons are BOOLEAN plus INSTANCE_SWAP or SLOT, text is TEXT, and content regions are SLOTs.
export interface BuildContext {
  createLayer(layer: Layer, parent: BaseNode & ChildrenMixin): Promise<SceneNode>
  styleFrame(frame: FrameNode | ComponentNode, layer: Layer): void
  label(parent: BaseNode & ChildrenMixin, text: string, options: LabelOptions): Promise<TextNode>
  variables: Map<string, Variable>
  // The "Semantics: Spacing" size captured as this many pixels, if any.
  spacing(value: number): Variable | undefined
  notices: Set<string>
  // Reports progress and yields to Figma, so long imports stay responsive.
  progress(message: string, value?: number): Promise<void>
  iconSlots: boolean
  icons: Map<string, ComponentNode>
  iconKeys: Map<string, string>
  sets: Map<string, PartNode>
  canvases: Map<string, FrameNode>
  defaults: Map<string, Record<string, string>>
}
export const NAMESPACE = 'ixiaui'

type Taggable = Pick<BaseNode, 'getSharedPluginData' | 'setSharedPluginData'>

export function tag(node: Taggable, key: string, value: string) {
  try {
    node.setSharedPluginData(NAMESPACE, key, value)
  } catch {
    // Tags only speed up matching; names are the fallback.
  }
}

export function tagOf(node: Taggable, key: string) {
  try {
    return node.getSharedPluginData(NAMESPACE, key)
  } catch {
    return ''
  }
}
// Parts with no variant axes (e.g. Dialog) are a single component rather than a one-variant set.
export type PartNode = ComponentSetNode | ComponentNode
export interface LabelOptions {
  size: number
  weight?: number
  color?: RGB
  opacity?: number
  upper?: boolean
  tracking?: number
  width?: number
}

type PropertyKind = 'TEXT' | 'BOOLEAN' | 'INSTANCE_SWAP' | 'SLOT'
interface Binding {
  node: SceneNode
  kind: PropertyKind
  // Code name (leadingIcon); the Figma property uses propName(code).
  code: string
  value?: string | boolean
  // Captured icon size, reapplied after binding because swapping can reset an instance's size.
  size?: { width: number; height: number }
  iconSlot?: boolean
}
type Container = BaseNode & ChildrenMixin

const FIELD: Record<PropertyKind, string> = {
    BOOLEAN: 'visible',
    INSTANCE_SWAP: 'mainComponent',
    SLOT: 'slotContentId',
    TEXT: 'characters',
  },
  KIND_ORDER: PropertyKind[] = ['TEXT', 'BOOLEAN', 'INSTANCE_SWAP', 'SLOT']

export const variantKey = (props: Record<string, string>) =>
  Object.entries(props)
    .map(([key, value]) => `${propName(key)}=${valueName(value)}`)
    .join(', ')

export function paintsFor(ctx: BuildContext, color?: Color, token?: TokenRef): Paint[] {
  if (!color || color.a < 0.01) {
    return []
  }
  const variable = token ? ctx.variables.get(token.name) : undefined
  if (!variable) {
    return [{ color: { b: color.b, g: color.g, r: color.r }, opacity: color.a, type: 'SOLID' }]
  }
  const base: SolidPaint = {
    color: { b: color.b, g: color.g, r: color.r },
    opacity: token?.opacity ?? 1,
    type: 'SOLID',
  }
  return [figma.variables.setBoundVariableForPaint(base, 'color', variable)]
}

function applyFrameTokens(ctx: BuildContext, frame: FrameNode | ComponentNode, layer: Layer) {
  if (layer.fillToken && layer.kind !== 'image') {
    // Keep embedded gradient bitmaps above the token-bound background color.
    const images = (frame.fills as Paint[]).filter((fill) => fill.type === 'IMAGE')
    frame.fills = [...paintsFor(ctx, layer.fill, layer.fillToken), ...images]
  }
  if (layer.strokeToken && layer.stroke && layer.strokeWidth) {
    frame.strokes = paintsFor(ctx, layer.stroke, layer.strokeToken)
  }
}

// ---------------------------------------------------------------------------
// Icons

export async function buildIcons(
  ctx: BuildContext,
  icons: Parts['icons'],
  parentFor: (name: string) => Container,
) {
  for (const icon of icons) {
    const component = figma.createComponent()
    parentFor(icon.name).appendChild(component)
    tag(component, 'icon', icon.name)
    component.name = iconName(icon.name)
    component.resize(24, 24)
    component.fills = []
    component.clipsContent = false
    component.description = `${titleCase(icon.name)} icon. Use it in the icon properties of any component.`
    const svg = figma.createNodeFromSvg(
      icon.layer.svg || '<svg xmlns="http://www.w3.org/2000/svg"/>',
    )
    component.appendChild(svg)
    svg.x = 0
    svg.y = 0
    svg.resize(24, 24)
    const shapes = svg.findAll(
      (node) =>
        ['VECTOR', 'BOOLEAN_OPERATION', 'ELLIPSE', 'POLYGON', 'STAR', 'LINE'].includes(node.type) ||
        (node.type === 'RECTANGLE' && Array.isArray(node.fills) && node.fills.length > 0),
    )
    if (shapes.length) {
      const glyph = figma.flatten(shapes, component)
      glyph.name = 'Glyph'
      glyph.constraints = { horizontal: 'SCALE', vertical: 'SCALE' }
      glyph.fills = paintsFor(ctx, icon.layer.color, icon.layer.colorToken)
      glyph.strokes = []
    }
    svg.remove()
    ctx.icons.set(icon.name, component)
    if (icon.svgKey) {
      ctx.iconKeys.set(icon.svgKey, icon.name)
    }
  }
}

const nearColor = (paint: RGB, color: Color) =>
  Math.abs(paint.r - color.r) < 0.012 &&
  Math.abs(paint.g - color.g) < 0.012 &&
  Math.abs(paint.b - color.b) < 0.012

// An icon outside the registry stays a vector, but the paints that carry its color are bound to
// the color token like a registered icon's glyph, so they follow the Light/Dark mode. Paints of
// another color (the rest of a multi-color logo) keep their raw value.
function bindIconColor(ctx: BuildContext, root: SceneNode, layer: Layer) {
  const color = layer.color,
    variable = color && layer.colorToken ? ctx.variables.get(layer.colorToken.name) : undefined
  if (!color || !variable) {
    return
  }
  const isIconColor = (paint: Paint) => paint.type === 'SOLID' && nearColor(paint.color, color),
    nodes = [root, ...('findAll' in root ? root.findAll((node) => 'fills' in node) : [])]
  for (const node of nodes) {
    for (const field of ['fills', 'strokes'] as const) {
      const paints = field in node ? (node as GeometryMixin)[field] : undefined
      if (Array.isArray(paints) && paints.some(isIconColor)) {
        ;(node as GeometryMixin)[field] = paints.map((paint: Paint) =>
          isIconColor(paint)
            ? figma.variables.setBoundVariableForPaint(paint as SolidPaint, 'color', variable)
            : paint,
        )
      }
    }
  }
}

function iconNode(ctx: BuildContext, layer: Layer, parent: Container): SceneNode {
  const name = layer.svgKey ? ctx.iconKeys.get(layer.svgKey) : undefined,
    icon = name ? ctx.icons.get(name) : undefined
  if (!icon) {
    const vector = figma.createNodeFromSvg(layer.svg || '<svg xmlns="http://www.w3.org/2000/svg"/>')
    parent.appendChild(vector)
    vector.resize(layer.width, layer.height)
    bindIconColor(ctx, vector, layer)
    if (layer.figma?.swap && !ctx.iconSlots) {
      ctx.notices.add(
        `The ${layer.figma.swap} icon is not in the icon registry, so it stays a vector without a swap property.`,
      )
    }
    return vector
  }
  const instance = icon.createInstance()
  parent.appendChild(instance)
  instance.resize(layer.width, layer.height)
  const glyph = instance.findOne((node) => node.name === 'Glyph')
  if (glyph && 'fills' in glyph) {
    glyph.fills = paintsFor(ctx, layer.color, layer.colorToken)
  }
  instance.name = layer.figma?.swap ? propName(layer.figma.swap) : name ? titleCase(name) : 'Icon'
  return instance
}

// ---------------------------------------------------------------------------
// Layers

type SpacingField =
  | 'itemSpacing'
  | 'paddingTop'
  | 'paddingRight'
  | 'paddingBottom'
  | 'paddingLeft'
  | 'width'
  | 'height'

// Captures are taken at the largest viewport, so a value equal to a spacing size's Max is bound to
// That size and follows the "Semantics: Spacing" mode like text follows the typography mode.
function bindSpacing(ctx: BuildContext, node: SceneNode, field: SpacingField, value: number) {
  const variable = ctx.spacing(value)
  if (!variable || !('setBoundVariable' in node)) {
    return
  }
  try {
    node.setBoundVariable(field, variable)
  } catch {
    // The captured pixel value is already set.
  }
}

function bindFixedSize(ctx: BuildContext, node: SceneNode, layer: Layer, auto: boolean) {
  if (node.type === 'TEXT') {
    return
  }
  for (const [field, sizing, value] of [
    ['width', layer.sizing?.h, layer.width],
    ['height', layer.sizing?.v, layer.height],
  ] as const) {
    if (!auto || layer.absolute || !sizing || sizing === 'FIXED') {
      bindSpacing(ctx, node, field, value)
    }
  }
}

// Borders were added to the padding so content sits where CSS puts it. Including strokes in the
// Layout instead keeps the CSS padding, which is what the spacing variables describe.
function cssPadding(frame: FrameNode | ComponentNode, layer: Layer, padding: number[]) {
  const border = layer.strokeWidths
  if (!border?.some((width) => width > 0) || padding.some((value, i) => value < border[i])) {
    return padding
  }
  try {
    frame.strokesIncludedInLayout = true
  } catch {
    return padding
  }
  return padding.map((value, index) => value - border[index])
}
// Positioned layers follow the edges they were attached to in CSS, so they stay in place when
// the component is resized (an indicator spanning the tab stretches with it).
function constraintFor(start: number, size: number, total: number): ConstraintType {
  const end = total - start - size
  if (Math.abs(start) <= 1.5 && Math.abs(end) <= 1.5) {
    return 'STRETCH'
  }
  if (Math.abs(start + size / 2 - total / 2) <= 1.5 && Math.abs(start) > 1.5) {
    return 'CENTER'
  }
  return Math.abs(end) < Math.abs(start) ? 'MAX' : 'MIN'
}

function constraintsFor(layer: Layer, parent: { width: number; height: number }): Constraints {
  return {
    horizontal: constraintFor(layer.x, layer.width, parent.width),
    vertical: constraintFor(layer.y, layer.height, parent.height),
  }
}

function place(node: SceneNode, layer: Layer, parent: Container) {
  const autoParent =
    'layoutMode' in parent && (parent as FrameNode).layoutMode !== 'NONE' ? parent : undefined
  if (!autoParent || layer.absolute) {
    if (autoParent && 'layoutPositioning' in node) {
      node.layoutPositioning = 'ABSOLUTE'
    }
    node.x = layer.x
    node.y = layer.y
    if ('constraints' in node && 'width' in parent) {
      node.constraints = constraintsFor(layer, parent)
    }
    return
  }
  if (!layer.sizing || !('layoutSizingHorizontal' in node)) {
    return
  }
  if (node.type === 'TEXT') {
    if (layer.sizing.h === 'HUG') {
      node.textAutoResize = 'WIDTH_AND_HEIGHT'
    } else if (layer.sizing.h === 'FILL') {
      node.layoutSizingHorizontal = 'FILL'
    }
    return
  }
  for (const [axis, value] of [
    ['layoutSizingHorizontal', layer.sizing.h],
    ['layoutSizingVertical', layer.sizing.v],
  ] as const) {
    if (value === 'FIXED') {
      continue
    }
    try {
      node[axis] = value
    } catch {
      // HUG is only valid on Auto Layout frames; keep the captured size otherwise.
    }
  }
}

async function layoutChildren(
  ctx: BuildContext,
  frame: FrameNode | ComponentNode,
  layer: Layer,
  bindings: Binding[],
) {
  const { auto } = layer
  const autoLayout = Boolean(auto && auto.mode !== 'NONE')
  if (auto && autoLayout) {
    frame.layoutMode = auto.mode
    frame.itemSpacing = auto.gap || 0
    bindSpacing(ctx, frame, 'itemSpacing', frame.itemSpacing)
    const [top, right, bottom, left] = cssPadding(frame, layer, auto.padding || [0, 0, 0, 0])
    frame.paddingTop = top
    frame.paddingRight = right
    frame.paddingBottom = bottom
    frame.paddingLeft = left
    for (const [field, value] of [
      ['paddingTop', top],
      ['paddingRight', right],
      ['paddingBottom', bottom],
      ['paddingLeft', left],
    ] as const) {
      bindSpacing(ctx, frame, field, value)
    }
    frame.primaryAxisAlignItems = auto.justify || 'MIN'
    frame.counterAxisAlignItems = auto.align || 'MIN'
    frame.primaryAxisSizingMode = 'FIXED'
    frame.counterAxisSizingMode = 'FIXED'
  }
  for (const child of layer.children || []) {
    const node = await buildNode(ctx, child, frame, bindings)
    if (node) {
      place(node, child, frame)
      if (!child.figma?.part) {
        bindFixedSize(ctx, node, child, autoLayout)
      }
    }
  }
}

async function buildNode(
  ctx: BuildContext,
  layer: Layer,
  parent: Container,
  bindings: Binding[],
): Promise<SceneNode | undefined> {
  const annotations = layer.figma || {}
  let node: SceneNode
  if (annotations.part) {
    node = await partInstance(ctx, layer, parent)
  } else if (layer.kind === 'svg') {
    if (annotations.swap && ctx.iconSlots) {
      const frame = figma.createFrame()
      parent.appendChild(frame)
      frame.name = propName(annotations.swap)
      frame.resize(layer.width, layer.height)
      frame.fills = []
      frame.clipsContent = false
      const icon = iconNode(ctx, layer, frame)
      icon.x = 0
      icon.y = 0
      node = frame
    } else {
      node = iconNode(ctx, layer, parent)
    }
  } else if (layer.kind === 'text') {
    node = await ctx.createLayer(layer, parent)
    if (node.type === 'TEXT' && layer.fillToken) {
      node.fills = paintsFor(ctx, layer.fill, layer.fillToken)
    }
  } else if (layer.kind === 'image') {
    node = await ctx.createLayer(layer, parent)
  } else {
    const frame = figma.createFrame()
    parent.appendChild(frame)
    frame.resize(layer.width, layer.height)
    ctx.styleFrame(frame, layer)
    if (layer.synthetic) {
      frame.fills = []
    }
    applyFrameTokens(ctx, frame, layer)
    await layoutChildren(ctx, frame, layer, bindings)
    node = frame
  }
  if (annotations.slot) {
    node.name = propName(annotations.slot)
  } else if (
    node.type === 'FRAME' &&
    !annotations.part &&
    !(ctx.iconSlots && layer.kind === 'svg' && annotations.swap)
  ) {
    node.name = layer.name
  }
  if ('opacity' in node) {
    node.opacity = layer.opacity
  }
  if (layer.rotation && Math.abs(layer.rotation) > 0.5 && 'rotation' in node) {
    node.rotation = -layer.rotation
  }
  if (annotations.text && node.type === 'TEXT') {
    bindings.push({ code: annotations.text, kind: 'TEXT', node, value: node.characters })
  }
  if (annotations.show) {
    const [name, value] = annotations.show.split('=')
    node.visible = value !== 'false'
    bindings.push({ code: name, kind: 'BOOLEAN', node, value: value !== 'false' })
  }
  if (annotations.swap && node.type === 'INSTANCE') {
    const main = await node.getMainComponentAsync()
    if (main) {
      bindings.push({
        code: annotations.swap,
        kind: 'INSTANCE_SWAP',
        node,
        size: { height: layer.height, width: layer.width },
        value: main.id,
      })
    }
  }
  if (annotations.swap && ctx.iconSlots && layer.kind === 'svg' && node.type === 'FRAME') {
    bindings.push({ code: annotations.swap, iconSlot: true, kind: 'SLOT', node })
  }
  if (annotations.slot && node.type === 'FRAME') {
    bindings.push({ code: annotations.slot, kind: 'SLOT', node })
  }
  return node
}

// ---------------------------------------------------------------------------
// Nested component instances

const display = (props: Record<string, string>) =>
  Object.entries(props).map(([key, value]) => [propName(key), valueName(value)] as const)

function findVariant(ctx: BuildContext, component: string, wanted: Record<string, string>) {
  const set = ctx.sets.get(component)
  if (!set) {
    return undefined
  }
  if (set.type === 'COMPONENT') {
    return set
  }
  const defaults = ctx.defaults.get(component) || {}
  let best: { node: ComponentNode; score: number } | undefined
  for (const child of set.children) {
    if (child.type !== 'COMPONENT') {
      continue
    }
    const props = child.variantProperties || {}
    if (display(wanted).some(([key, value]) => props[key] !== value)) {
      continue
    }
    const score = display(defaults).filter(([key, value]) => props[key] === value).length
    if (!best || score > best.score) {
      best = { node: child, score }
    }
  }
  return best?.node
}

interface Overrides {
  props: Record<string, string | boolean>
  slots: Map<string, Layer>
  nested: Layer[]
}

function collectOverrides(ctx: BuildContext, layer: Layer, result: Overrides, root = true) {
  const annotations = layer.figma || {}
  if (!root) {
    if (annotations.part) {
      result.nested.push(layer)
      return
    }
    if (annotations.text && layer.kind === 'text') {
      result.props[annotations.text] = layer.text || ''
    }
    if (annotations.show) {
      const [name, value] = annotations.show.split('=')
      result.props[name] = value !== 'false'
    }
    if (annotations.swap) {
      if (ctx.iconSlots && layer.kind === 'svg') {
        const figma = { ...annotations }
        delete figma.swap
        delete figma.show
        result.slots.set(annotations.swap, {
          ...layer,
          children: [{ ...layer, figma, x: 0, y: 0 }],
        })
        return
      }
      if (layer.svgKey) {
        const icon = ctx.icons.get(ctx.iconKeys.get(layer.svgKey) || '')
        if (icon) {
          result.props[annotations.swap] = icon.id
        }
      }
    }
    if (annotations.slot) {
      result.slots.set(annotations.slot, layer)
      return
    }
  }
  for (const child of layer.children || []) {
    collectOverrides(ctx, child, result, false)
  }
}

async function partInstance(ctx: BuildContext, layer: Layer, parent: Container) {
  const annotations = layer.figma || {},
    component = annotations.part || '',
    wanted = annotations.variant ? (JSON.parse(annotations.variant) as Record<string, string>) : {},
    main = findVariant(ctx, component, wanted)
  if (!main) {
    throw new Error(`${componentName(component)} must be built before its parent instance.`)
  }
  const instance = main.createInstance()
  parent.appendChild(instance)
  instance.name = componentName(component)
  await applyOverrides(ctx, instance, layer, component)
  return instance
}

// Figma can list a sublayer of an instance that no longer exists, and nearly every read of it
// throws ("The node (instance sublayer or table cell) with id … does not exist"). Searches skip
// such nodes instead of failing, which a `findOne` callback cannot.
function attempt<T>(read: () => T): T | undefined {
  try {
    return read()
  } catch {
    return undefined
  }
}

const childrenOf = (node: BaseNode) =>
    (attempt(() => ('children' in node ? node.children : [])) || []) as readonly SceneNode[],
  isSlot = (node: SceneNode) =>
    attempt(
      () =>
        (node.type as string) === 'SLOT' ||
        Boolean((node.componentPropertyReferences as Record<string, string> | null)?.slotContentId),
    ) === true

// Instances nested in a component or instance outside its slots, in layer order. Their own
// nested instances belong to them and are not included.
function nestedInstances(root: BaseNode & ChildrenMixin, skip = new Set<SceneNode>()) {
  const found: InstanceNode[] = [],
    visit = (node: SceneNode) => {
      if (skip.has(node) || isSlot(node) || typeof attempt(() => node.name) !== 'string') {
        return
      }
      if (attempt(() => node.type) === 'INSTANCE') {
        found.push(node as InstanceNode)
      } else {
        childrenOf(node).forEach(visit)
      }
    }
  childrenOf(root).forEach(visit)
  return found
}

type SlotContainer = SceneNode & ChildrenMixin

// The first node in layer order below `root` that `matches`, searching inside the nodes `inside`
// accepts.
function search(
  root: BaseNode,
  matches: (node: SceneNode) => boolean,
  inside: (node: SceneNode) => boolean,
): SceneNode | undefined {
  for (const node of childrenOf(root)) {
    if (attempt(() => matches(node))) {
      return node
    }
    const found = attempt(() => inside(node)) ? search(node, matches, inside) : undefined
    if (found) {
      return found
    }
  }
  return undefined
}

// Figma can replace the nodes inside an instance when one of them changes, and a node found
// earlier then no longer exists ("in remove: The node … does not exist"). The slot and its
// children are therefore looked up again for every step instead of being kept.
function findSlot(instance: InstanceNode, name: string, component: string) {
  const wanted = propName(name),
    named = (node: SceneNode) => node.name === wanted && isSlot(node),
    // A slot of the instance itself wins over one of the same name inside a nested instance.
    slot =
      search(instance, named, (node) => node.type !== 'INSTANCE' && !isSlot(node)) ||
      search(instance, named, () => true)
  if (!slot) {
    throw new Error(`${componentName(component)} is missing its ${wanted} slot.`)
  }
  return slot as SlotContainer
}

function removeFirstChildren(slot: () => SlotContainer, count: number) {
  for (let removed = 0; removed < count; removed++) {
    const before = slot().children.length
    if (!before) {
      return
    }
    slot().children[0].remove()
    if (slot().children.length >= before) {
      throw new Error('A child of the slot could not be removed.')
    }
  }
}

function settleSlotChild(ctx: BuildContext, node: SceneNode, layer: Layer, slot: SlotContainer) {
  place(node, layer, slot)
  if (!layer.figma?.part) {
    bindFixedSize(ctx, node, layer, 'layoutMode' in slot && slot.layoutMode !== 'NONE')
  }
}

const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

// Builds the content outside the instance, where it is built like everything else in the import
// (nested slots are filled before the part is inside another instance), and moves it into the
// slot as the last step. Moving it first and removing the default content afterwards is the
// alternative order, because either one can be the step Figma refuses.
async function fillStaged(
  ctx: BuildContext,
  slot: () => SlotContainer,
  layers: Layer[],
  contentFirst: boolean,
) {
  const staging = figma.createFrame(),
    built: { layer: Layer; node: SceneNode }[] = []
  staging.name = 'Slot content (temporary)'
  try {
    for (const layer of layers) {
      const node = await buildNode(ctx, layer, staging, [])
      if (node) {
        built.push({ layer, node })
      }
    }
    const existing = slot().children.length,
      counts = [existing]
    if (!contentFirst) {
      removeFirstChildren(slot, existing)
      counts.push(slot().children.length)
    }
    for (const { node } of built) {
      slot().appendChild(node)
    }
    counts.push(slot().children.length)
    if (contentFirst) {
      removeFirstChildren(slot, existing)
      counts.push(slot().children.length)
    }
    const count = counts[counts.length - 1]
    if (count !== built.length) {
      throw new Error(
        `The slot holds ${count} children instead of ${built.length} (counts ${counts.join(' → ')}).`,
      )
    }
    built.forEach(({ layer }, index) => {
      settleSlotChild(ctx, slot().children[index], layer, slot())
    })
  } finally {
    staging.remove()
  }
}

// The default content already is what the layers describe when it has the same parts in the same
// order. It can then stay, and only be given their values.
function patchable(slot: () => SlotContainer, layers: Layer[]) {
  const { children } = slot()
  return (
    layers.length > 0 &&
    children.length === layers.length &&
    layers.every(({ figma: annotations }, index) => {
      const part = annotations?.part
      return (
        Boolean(part) &&
        children[index].type === 'INSTANCE' &&
        children[index].name === componentName(part || '')
      )
    })
  )
}

// Removes and adds nothing, so it does not depend on what Figma accepts in a slot.
async function fillPatched(ctx: BuildContext, slot: () => SlotContainer, layers: Layer[]) {
  for (const [index, layer] of layers.entries()) {
    const child = slot().children[index],
      part = layer.figma?.part || ''
    if (child.type !== 'INSTANCE') {
      throw new Error(`The slot has no ${componentName(part)} at position ${index + 1}.`)
    }
    await applyOverrides(ctx, child, layer, part)
  }
  layers.forEach((layer, index) => {
    settleSlotChild(ctx, slot().children[index], layer, slot())
  })
}

async function fillInPlace(ctx: BuildContext, slot: () => SlotContainer, layers: Layer[]) {
  removeFirstChildren(slot, slot().children.length)
  const built: Layer[] = []
  for (const layer of layers) {
    if (await buildNode(ctx, layer, slot(), [])) {
      built.push(layer)
    }
  }
  const count = slot().children.length
  if (count !== built.length) {
    throw new Error(`The slot holds ${count} children instead of ${built.length}.`)
  }
  built.forEach((layer, index) => {
    settleSlotChild(ctx, slot().children[index], layer, slot())
  })
}

// Node ids differ for every instance; without them the same failure is reported once.
const reason = (error: unknown) => String(error).replace(/"I?\d[\d:;]*"/g, '"…"')

function resetContent(slot: () => SlotContainer) {
  const target = slot() as unknown as Partial<SlotNode>
  if (typeof target.resetSlot !== 'function') {
    throw new TypeError('The slot cannot be reset.')
  }
  target.resetSlot()
}

// Puts the default content back after a failed attempt, so the next one starts from the same
// state instead of from what the failure left behind, and lets Figma finish what it was doing.
// Returns what came of it, for the report.
async function restore(slot: () => SlotContainer) {
  let outcome: string
  try {
    resetContent(slot)
    outcome = `then reset: holds ${attempt(() => slot().children.length) ?? 'an unknown number of'}`
  } catch (error) {
    outcome = `not reset: ${reason(error)}`
  }
  await nextTurn()
  return ` [${outcome}]`
}

// Replaces a slot's default content with the captured one. Figma does not always accept the
// obvious way of doing it (the nodes of an instance's slot can be replaced under the plugin's
// feet), so the fill is retried in other ways, each from the slot's default content. As a last
// resort the slot keeps it, which is reported, rather than stopping the whole import.
async function fillSlot(
  ctx: BuildContext,
  instance: InstanceNode,
  name: string,
  slotLayer: Layer,
  component: string,
) {
  const layers = slotLayer.children || [],
    label = `${componentName(component)} ${propName(name)}`,
    slot = () => findSlot(instance, name, component),
    failures: string[] = [],
    ways: { how: string; fits?: () => boolean; fill: () => Promise<void> }[] = [
      { how: 'built outside the instance', fill: () => fillStaged(ctx, slot, layers, false) },
      {
        how: 'patched in place',
        fill: () => fillPatched(ctx, slot, layers),
        fits: () => patchable(slot, layers),
      },
      {
        how: 'added before removing the default content',
        fill: () => fillStaged(ctx, slot, layers, true),
      },
      { how: 'built inside the slot', fill: () => fillInPlace(ctx, slot, layers) },
    ]
  let changed = false
  for (const { how, fits, fill } of ways) {
    if (changed) {
      failures[failures.length - 1] += await restore(slot)
      changed = false
    }
    try {
      if (fits && !fits()) {
        continue
      }
      await fill()
      return
    } catch (error) {
      failures.push(`${how}: ${reason(error)}`)
      changed = true
    }
  }
  if (changed) {
    await nextTurn()
  }
  try {
    resetContent(slot)
  } catch (error) {
    failures.push(`reset: ${reason(error)}`)
    throw new Error(`Could not fill the ${label} slot: ${failures.join('; ')}`, { cause: error })
  }
  ctx.notices.add(
    `Could not fill the ${label} slot, so it keeps its default content (${failures.join('; ')}).`,
  )
}

// Applies a captured fixture to an instance: its variant, text, boolean and swap values, its slot
// contents, and recursively the values of its nested parts (each Paste item keeps its own keys).
async function applyOverrides(
  ctx: BuildContext,
  instance: InstanceNode,
  layer: Layer,
  component: string,
) {
  const annotations = layer.figma || {},
    wanted = annotations.variant ? (JSON.parse(annotations.variant) as Record<string, string>) : {},
    overrides: Overrides = { nested: [], props: {}, slots: new Map() }
  collectOverrides(ctx, layer, overrides)
  const definitions = instance.componentProperties,
    values: Record<string, string | boolean> = {}
  // Nested instances start as the variant chosen in the main component.
  for (const [key, value] of display(wanted)) {
    if (definitions[key]?.type === 'VARIANT' && definitions[key].value !== value) {
      values[key] = value
    }
  }
  for (const [name, value] of Object.entries(overrides.props)) {
    const key = Object.keys(definitions).find(
      (candidate) => candidate.split('#')[0] === propName(name),
    )
    if (key && definitions[key].value !== value) {
      values[key] = value
    }
  }
  if (Object.keys(values).length) {
    try {
      instance.setProperties(values)
    } catch (error) {
      ctx.notices.add(`Could not set ${componentName(component)} properties: ${String(error)}`)
    }
  }
  for (const [name, slotLayer] of overrides.slots) {
    await fillSlot(ctx, instance, name, slotLayer, component)
  }
  // Each nested part is the next unused one of its name, looked up when its turn comes: changing
  // one part can replace the nodes of the others, and a node found before that no longer exists.
  const taken = new Map<string, number>()
  for (const nestedLayer of overrides.nested) {
    const part = nestedLayer.figma?.part || '',
      name = componentName(part),
      seen = taken.get(name) || 0,
      target = nestedInstances(instance).filter((node) => node.name === name)[seen]
    taken.set(name, seen + 1)
    if (target) {
      await applyOverrides(ctx, target, nestedLayer, part)
    }
  }
}

// Nested parts outside slots (a Dialog's close button, a Menu item's shortcut keys) are exposed,
// so their own properties appear on the parent instance. Slot contents are already directly
// editable, and icons are covered by their swap or slot property. Runs before properties are
// bound, so slots are skipped by their bindings.
function exposeNested(ctx: BuildContext, component: ComponentNode, bindings: Binding[]) {
  const skip = new Set(
    bindings
      .filter((binding) => binding.kind === 'SLOT' || binding.kind === 'INSTANCE_SWAP')
      .map((binding) => binding.node),
  )
  for (const node of nestedInstances(component, skip)) {
    if (Object.keys(node.componentProperties).length && !node.isExposedInstance) {
      try {
        node.isExposedInstance = true
      } catch (error) {
        ctx.notices.add(`Could not expose ${node.name} in ${component.name}: ${String(error)}`)
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Component sets

function rootSizing(ctx: BuildContext, component: FrameNode | ComponentNode, layer: Layer) {
  component.resize(layer.width, layer.height)
  if (component.layoutMode === 'NONE' || !layer.sizing) {
    bindFixedSize(ctx, component, layer, false)
    return
  }
  const horizontal = component.layoutMode === 'HORIZONTAL',
    primary = horizontal ? layer.sizing.h : layer.sizing.v,
    counter = horizontal ? layer.sizing.v : layer.sizing.h
  component.primaryAxisSizingMode = primary === 'HUG' ? 'AUTO' : 'FIXED'
  component.counterAxisSizingMode = counter === 'HUG' ? 'AUTO' : 'FIXED'
  // Roots have no parent layout, so only hugging axes are left unbound.
  const fixed = (sizing: Sizing) => (sizing === 'HUG' ? 'HUG' : 'FIXED')
  bindFixedSize(
    ctx,
    component,
    { ...layer, sizing: { h: fixed(layer.sizing.h), v: fixed(layer.sizing.v) } },
    true,
  )
}

// Builds a captured story as plain token-bound frames (documentation examples, not components).
export async function buildLayer(ctx: BuildContext, layer: Layer, parent: Container) {
  const node = await buildNode(ctx, { ...layer, x: 0, y: 0 }, parent, [])
  if (node?.type === 'FRAME') {
    rootSizing(ctx, node, layer)
  }
  return node
}

function sortVariants(part: PartComponent) {
  const axes = Object.keys(part.axes),
    rank = (props: Record<string, string>) =>
      axes.map((axis) => {
        const values = part.axes[axis],
          index = values.indexOf(props[axis])
        // The default value sorts first so the default variant is the set's top-left variant.
        return props[axis] === part.defaults[axis] ? -1 : index
      })
  return (
    part.variants
      .map((variant) => ({ rank: rank(variant.props), variant }))
      // oxlint-disable-next-line unicorn/no-array-sort -- ES2020 has no toSorted.
      .sort((a, b) => {
        for (let index = 0; index < a.rank.length; index++) {
          if (a.rank[index] !== b.rank[index]) {
            return a.rank[index] - b.rank[index]
          }
        }
        return 0
      })
      .map(({ variant }) => variant)
  )
}

const matches = (props: Record<string, string>, subset: Record<string, string>) =>
  Object.entries(subset).every(([key, value]) => props[key] === value)

async function wire(
  ctx: BuildContext,
  part: PartComponent,
  variants: PartComponent['variants'],
  components: ComponentNode[],
) {
  if (!part.interactions.length) {
    return
  }
  const byKey = new Map(
      variants.map((variant, index) => [variantKey(variant.props), components[index]]),
    ),
    axes = Object.keys(part.axes)
  for (const [index, variant] of variants.entries()) {
    const reactions = (transition: Transition | null): Reaction[] =>
      part.interactions.flatMap((rule) => {
        if (!matches(variant.props, rule.from)) {
          return []
        }
        const target = { ...variant.props, ...rule.to },
          ordered = Object.fromEntries(axes.map((axis) => [axis, target[axis]])),
          destination = byKey.get(variantKey(ordered))
        if (!destination) {
          return []
        }
        return [
          {
            actions: [
              {
                destinationId: destination.id,
                navigation: 'CHANGE_TO',
                resetScrollPosition: false,
                transition,
                type: 'NODE',
              },
            ],
            trigger: { type: rule.trigger },
          },
        ]
      })
    if (!reactions(null).length) {
      continue
    }
    try {
      await components[index].setReactionsAsync(
        reactions({ duration: 0.15, easing: { type: 'EASE_OUT' }, type: 'SMART_ANIMATE' }),
      )
    } catch {
      try {
        await components[index].setReactionsAsync(reactions(null))
      } catch (error) {
        ctx.notices.add(
          `${componentName(part.component)}: interactions skipped (${String(error)}).`,
        )
        return
      }
    }
  }
}

function preferredValues(ctx: BuildContext, names: string[] = []): InstanceSwapPreferredValue[] {
  return names.flatMap((name): InstanceSwapPreferredValue[] => {
    if (name === 'Icon') {
      return [...ctx.icons.values()].map((icon) => ({ key: icon.key, type: 'COMPONENT' as const }))
    }
    const set = ctx.sets.get(name)
    return set ? [{ key: set.key, type: set.type }] : []
  })
}

function addProperties(
  ctx: BuildContext,
  part: PartComponent,
  set: PartNode,
  bindings: Binding[][],
) {
  const regionNotes = new Set<string>()
  // A slot's descendants are already editable. Figma rejects directly nested slots and
  // property references added to slot sublayers; nested component instances keep their own.
  bindings = bindings.map((list) => {
    const slots = new Set(
      list.filter((binding) => binding.kind === 'SLOT').map((binding) => binding.node.id),
    )
    return list.filter((binding) => {
      let parent = binding.node.parent,
        containingSlot: string | undefined
      while (parent) {
        if (slots.has(parent.id)) {
          containingSlot = parent.name
        }
        parent = parent.parent
      }
      if (containingSlot === undefined) return true
      if (binding.kind === 'SLOT') {
        const note = `${propName(binding.code)} is an editable frame inside the ${containingSlot} slot, not a nested slot property. Inner preferred-component and child-count restrictions cannot be enforced.`
        regionNotes.add(note)
        ctx.notices.add(`${componentName(part.component)}: ${note}`)
      }
      return false
    })
  })
  if (regionNotes.size) set.description += `\n\n${[...regionNotes].join('\n')}`
  const definitions = new Map<
    string,
    { kind: PropertyKind; value?: string | boolean; iconSlot?: boolean }
  >()
  for (const list of bindings) {
    for (const binding of list) {
      if (!definitions.has(binding.code))
        definitions.set(binding.code, {
          iconSlot: binding.iconSlot,
          kind: binding.kind,
          value: binding.value,
        })
    }
  }
  const ids = new Map<string, string>(),
    // Properties from an earlier sync keep their ids, so overrides in designs survive.
    previous = new Map(
      Object.entries(set.componentPropertyDefinitions)
        .filter(([, definition]) => definition.type !== 'VARIANT')
        .map(([id, definition]) => [looseKey(id.split('#')[0]), { id, type: definition.type }]),
    ),
    used = new Set<string>(),
    label = componentName(part.component),
    // oxlint-disable-next-line unicorn/no-array-sort -- ES2020 has no toSorted.
    ordered = [...definitions].sort(
      (a, b) => KIND_ORDER.indexOf(a[1].kind) - KIND_ORDER.indexOf(b[1].kind),
    )
  for (const [code, { kind, value, iconSlot }] of ordered) {
    const name = propName(code),
      spec = part.slots[code],
      options =
        kind === 'INSTANCE_SWAP'
          ? { preferredValues: preferredValues(ctx, ['Icon']) }
          : kind === 'SLOT'
            ? {
                description: iconSlot
                  ? 'Replace the default icon with a vector or component.'
                  : spec?.description || '',
                preferredValues: preferredValues(ctx, iconSlot ? ['Icon'] : spec?.preferred),
                slotSettings: {
                  allowPreferredValuesOnly: iconSlot
                    ? false
                    : Boolean(spec?.only && spec.preferred?.length),
                  maxChildren: iconSlot ? 1 : (spec?.max ?? null),
                  minChildren: iconSlot ? 0 : (spec?.min ?? null),
                },
              }
            : undefined,
      defaultValue =
        kind === 'BOOLEAN' ? value !== false : kind === 'SLOT' ? '' : String(value ?? ''),
      old = previous.get(looseKey(name))
    if (old && old.type === kind) {
      try {
        ids.set(
          code,
          set.editComponentProperty(old.id, {
            name,
            ...(kind === 'SLOT' ? {} : { defaultValue }),
            ...(kind === 'INSTANCE_SWAP' && options ? options : {}),
          }),
        )
        used.add(old.id)
        continue
      } catch {
        // Fall through and recreate the property.
      }
    }
    try {
      ids.set(code, set.addComponentProperty(name, kind, defaultValue, options))
    } catch (error) {
      if (kind === 'SLOT') {
        throw new Error(
          `${label}: native slots are required for ${name}. Update Figma to a version supporting slots. ${String(error)}`,
          { cause: error },
        )
      }
      ctx.notices.add(
        `${label}: the ${name} ${kind.toLowerCase().replace('_', ' ')} property could not be created (${String(error)}).`,
      )
    }
  }
  for (const [, { id }] of previous) {
    if (!used.has(id) && ![...ids.values()].includes(id)) {
      try {
        set.deleteComponentProperty(id)
      } catch {
        // Already removed with its layers.
      }
    }
  }
  for (const list of bindings) {
    for (const binding of list) {
      const id = ids.get(binding.code)
      if (!id) {
        continue
      }
      try {
        binding.node.componentPropertyReferences = {
          ...binding.node.componentPropertyReferences,
          [FIELD[binding.kind]]: id,
        } as SceneNode['componentPropertyReferences']
        if (binding.size && binding.node.type === 'INSTANCE') {
          binding.node.resize(binding.size.width, binding.size.height)
        }
      } catch (error) {
        if (binding.kind === 'SLOT') {
          throw new Error(
            `${label}: could not bind the ${propName(binding.code)} slot. ${String(error)}`,
            { cause: error },
          )
        }
        ctx.notices.add(`${label}: could not bind ${propName(binding.code)} (${String(error)}).`)
      }
    }
  }
}

export async function buildPart(ctx: BuildContext, part: PartComponent, parent: FrameNode) {
  const variants = sortVariants(part),
    axes = Object.keys(part.axes),
    name = componentName(part.component),
    canvas = figma.createFrame()
  parent.appendChild(canvas)
  canvas.name = 'Variants'
  canvas.fills = []
  canvas.clipsContent = false
  const components: ComponentNode[] = [],
    bindings: Binding[][] = []
  for (const [index, variant] of variants.entries()) {
    const component = figma.createComponent()
    canvas.appendChild(component)
    component.name = variantKey(variant.props)
    component.resize(variant.layer.width, variant.layer.height)
    ctx.styleFrame(component, variant.layer)
    applyFrameTokens(ctx, component, variant.layer)
    const list: Binding[] = []
    await layoutChildren(ctx, component, variant.layer, list)
    rootSizing(ctx, component, variant.layer)
    exposeNested(ctx, component, list)
    components.push(component)
    bindings.push(list)
    if (index % 40 === 0) {
      await ctx.progress(`${name}: ${index + 1}/${variants.length} variants`)
    }
  }

  if (!axes.length) {
    if (components.length !== 1) {
      throw new Error(
        `${name} has ${components.length} variants but no variant properties to tell them apart.`,
      )
    }
    const [single] = components
    single.name = name
    single.description = partDescription(part)
    tag(single, 'component', part.component)
    single.x = 0
    single.y = 0
    canvas.resize(single.width, single.height)
    ctx.sets.set(part.component, single)
    ctx.defaults.set(part.component, part.defaults)
    addProperties(ctx, part, single, bindings)
    await wire(ctx, part, variants, components)
    return { canvas, components: new Map([['', single]]), set: single as PartNode }
  }
  const columnAxis = axes.includes('State') ? 'State' : axes[axes.length - 1],
    columnValues = sortedValues(part, columnAxis),
    rowKey = (props: Record<string, string>) =>
      variantKey(
        Object.fromEntries(
          axes.filter((axis) => axis !== columnAxis).map((axis) => [axis, props[axis]]),
        ),
      ),
    rows = [...new Set(variants.map((variant) => rowKey(variant.props)))],
    gutter = rows.length > 1 || rows[0] ? 260 : 0,
    header = 48,
    pad = 32,
    gap = 32,
    widths = columnValues.map(() => 1),
    heights = rows.map(() => 24),
    cellOf = (props: Record<string, string>) => {
      const column = columnValues.indexOf(props[columnAxis])
      if (column < 0) {
        throw new Error(
          `${name}: variant "${variantKey(props)}" has a ${columnAxis} value that is not one of ${columnValues.join(', ')}.`,
        )
      }
      return { column, row: rows.indexOf(rowKey(props)) }
    }
  for (const [index, variant] of variants.entries()) {
    const { column, row } = cellOf(variant.props)
    widths[column] = Math.max(widths[column], components[index].width)
    heights[row] = Math.max(heights[row], components[index].height)
  }
  const columnX: number[] = []
  let x = pad
  for (const width of widths) {
    columnX.push(x)
    x += width + gap
  }
  const rowY: number[] = []
  let y = pad
  for (const height of heights) {
    rowY.push(y)
    y += height + gap
  }
  const set = figma.combineAsVariants(components, canvas)
  set.name = name
  set.description = partDescription(part)
  tag(set, 'component', part.component)
  set.x = gutter
  set.y = header
  for (const [index, variant] of variants.entries()) {
    const { column, row } = cellOf(variant.props)
    components[index].x = columnX[column]
    components[index].y = rowY[row] + (heights[row] - components[index].height) / 2
  }
  set.resizeWithoutConstraints(x - gap + pad, y - gap + pad)
  for (const [index, value] of columnValues.entries()) {
    const text = await ctx.label(
      canvas,
      columnAxis === 'State' ? valueName(value) : `${propName(columnAxis)}: ${valueName(value)}`,
      {
        opacity: 0.55,
        size: 11,
        tracking: 8,
        upper: true,
        weight: 600,
      },
    )
    text.x = gutter + columnX[index]
    text.y = 16
  }
  for (const [index, row] of rows.entries()) {
    if (!row) {
      continue
    }
    const text = await ctx.label(canvas, row.replace(/=/g, ': ').replace(/, /g, '  ·  '), {
      opacity: 0.75,
      size: 12,
      weight: 500,
      width: gutter - 24,
    })
    text.x = 0
    text.y = header + rowY[index] + (heights[index] - text.height) / 2
  }
  canvas.resize(gutter + set.width, header + set.height)
  ctx.sets.set(part.component, set)
  ctx.defaults.set(part.component, part.defaults)
  addProperties(ctx, part, set, bindings)
  await wire(ctx, part, variants, components)
  return {
    canvas,
    components: new Map(
      variants.map((variant, index) => [variantKey(variant.props), components[index]]),
    ),
    set: set as PartNode,
  }
}

// Flattened auto parts say so where designers pick components (Assets panel, Properties panel).
export function partDescription(part: PartComponent) {
  if (!part.flattened?.length) {
    return part.description
  }
  const note = `Flattened preview: ${part.flattened.join(', ')} are not separate components yet, so this cannot be recomposed without detaching.`
  return part.description ? `${part.description}\n\n${note}` : note
}

function sortedValues(part: PartComponent, axis: string) {
  const values = part.axes[axis] || [],
    first = part.defaults[axis]
  return first && values.includes(first)
    ? [first, ...values.filter((value) => value !== first)]
    : values
}

export function defaultComponent(ctx: BuildContext, part: PartComponent) {
  return findVariant(ctx, part.component, part.defaults)
}
