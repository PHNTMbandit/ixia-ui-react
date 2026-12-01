# Button Group

> Generated from Ixia public exports and Storybook descriptions. Run `vp run docs:llms` to update.

A layout-only container for related actions. Set size, tone, and variant on each Button. Compose buttons, inputs, and ButtonGroupText. A short, centred divider in the current text colour is drawn between adjacent items by default, and inner borders of outline buttons are removed; set separator={false} to hide it, or place an explicit ButtonGroupDivider for custom dividers. Nested groups retain their corners and are spaced apart. Use aria-label or aria-labelledby to name the group; Tab navigates its controls. Use ToggleGroup instead for selectable state. Migration: group-level size, tone, and variant props have been removed; move them onto individual buttons.

## Import

```tsx
import { ButtonGroup } from 'ixia-ui-react/button-group'
```

## Selected Storybook controls

These controls are a partial guide and may include example-specific values. Storybook-reported defaults can differ from component defaults; see the TypeScript types and implementation for the complete API.

- `orientation`: Lays out the group horizontally or vertically. Options: `horizontal`, `vertical`. Storybook-reported default: `horizontal`.
- `separator`: Draws a divider between adjacent items. Explicit ButtonGroupDivider elements and nested groups are skipped. Storybook-reported default: `true`.

## Runtime exports

- `ButtonGroup`
- `ButtonGroupDivider`
- `ButtonGroupText`

## Type exports

- `ButtonGroupProps`
- `ButtonGroupDividerProps`
- `ButtonGroupTextProps`

## Further reading

- [Public entry point on GitHub (main branch)](https://github.com/PHNTMbandit/ixia-ui-react/blob/main/src/components/button-group/index.ts)
- [Storybook examples on GitHub (main branch)](https://github.com/PHNTMbandit/ixia-ui-react/blob/main/src/components/button-group/button-group.stories.tsx)
- [Getting started](../guides/getting-started.md)
