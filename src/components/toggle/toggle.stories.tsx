import { HeartIcon } from '@phosphor-icons/react'

import preview from '#.storybook/preview'

import { ToggleGroup } from '../toggle-group/toggle-group'
import { Toggle } from './toggle'

const meta = preview.meta({
  argTypes: {
    disabled: {
      control: 'boolean',
      description: 'Disables the toggle interaction.',
      table: {
        defaultValue: { summary: 'false' },
        type: { summary: 'boolean' },
      },
    },
    size: {
      control: { type: 'select' },
      description: 'Size and layout of the toggle.',
      options: ['small', 'medium', 'large', 'iconSmall', 'iconMedium', 'iconLarge'],
    },
    tone: {
      control: { type: 'select' },
      description: 'The tone of the toggle, which determines its color scheme.',
      options: ['brand', 'accent', 'neutral', 'error', 'info', 'success', 'warning'],
      table: {
        defaultValue: { summary: 'brand' },
        type: { summary: 'brand | accent | neutral | error | info | success | warning' },
      },
    },
    variant: {
      control: { type: 'select' },
      description:
        'Visual style. `ghost` only tints the text when pressed; `fill` gives the pressed toggle a solid background like a fill button.',
      options: ['ghost', 'fill'],
      table: {
        defaultValue: { summary: 'ghost' },
        type: { summary: 'ghost | fill' },
      },
    },
  },
  args: {
    size: 'medium',
    tone: 'brand',
    variant: 'ghost',
  },
  component: Toggle,
  parameters: {
    docs: {
      description: {
        component:
          'The Toggle component allows users to switch between two states, such as on and off. It supports text and icon-only variants, multiple visual sizes, and semantic tones.',
      },
      subtitle: 'A component for toggling between two states.',
    },
  },
  render: (args) => (
    <div className="flex w-[500px] items-center">
      <Toggle {...args}>
        {({ pressed }) => (
          <>
            {pressed ? <HeartIcon weight="fill" /> : <HeartIcon weight="bold" />}
            {pressed ? 'Liked' : 'Like'}
          </>
        )}
      </Toggle>
    </div>
  ),
  title: 'Components/Toggle',
})

export const Playground = meta.story()

export const ToneAccent = meta.story({
  args: {
    tone: 'accent',
  },
})

export const ToneNeutral = meta.story({
  args: {
    tone: 'neutral',
  },
})

export const ToneError = meta.story({
  args: {
    tone: 'error',
  },
})

export const ToneInfo = meta.story({
  args: {
    tone: 'info',
  },
})

export const ToneSuccess = meta.story({
  args: {
    tone: 'success',
  },
})

export const ToneWarning = meta.story({
  args: {
    tone: 'warning',
  },
})

export const VariantGhost = meta.story({
  args: {
    variant: 'ghost',
  },
})

export const VariantFill = meta.story({
  args: {
    variant: 'fill',
  },
})

export const BehaviorDisabled = meta.story({
  args: {
    disabled: true,
  },
})

export const SizeSmall = meta.story({
  args: {
    size: 'small',
  },
})

export const SizeMedium = meta.story({
  args: {
    size: 'medium',
  },
})

export const SizeLarge = meta.story({
  args: {
    size: 'large',
  },
})

export const CompositionReactionToolbar = meta.story({
  render: () => (
    <div className="w-[500px] rounded-lg border border-surface-3 bg-surface p-md">
      <div className="flex items-center gap-xs">
        <Toggle size="small" tone="brand">
          {({ pressed }) => (
            <>
              <HeartIcon weight={pressed ? 'fill' : 'bold'} />
              Like
            </>
          )}
        </Toggle>
        <Toggle size="small" tone="accent">
          {({ pressed }) => (
            <>
              <HeartIcon weight={pressed ? 'fill' : 'bold'} />
              Favorite
            </>
          )}
        </Toggle>
        <Toggle size="small" tone="neutral">
          {({ pressed }) => (
            <>
              <HeartIcon weight={pressed ? 'fill' : 'bold'} />
              Save
            </>
          )}
        </Toggle>
      </div>
    </div>
  ),
})

export const CompositionInheritedSize = meta.story({
  render: () => (
    <div className="w-[500px] space-y-lg">
      <div className="space-y-xs">
        <p className="style-text-default--1 text-on-surface-variant">
          Toggles inherit size from ToggleGroup (small)
        </p>
        <ToggleGroup size="small" multiple>
          <Toggle tone="brand">
            {({ pressed }) => (
              <>
                <HeartIcon weight={pressed ? 'fill' : 'bold'} />
                Like
              </>
            )}
          </Toggle>
          <Toggle tone="accent">
            {({ pressed }) => (
              <>
                <HeartIcon weight={pressed ? 'fill' : 'bold'} />
                Favorite
              </>
            )}
          </Toggle>
        </ToggleGroup>
      </div>

      <div className="space-y-xs">
        <p className="style-text-default--1 text-on-surface-variant">
          Explicit size prop overrides inherited size
        </p>
        <ToggleGroup size="small" multiple>
          <Toggle size="large" tone="brand">
            {({ pressed }) => (
              <>
                <HeartIcon weight={pressed ? 'fill' : 'bold'} />
                Like
              </>
            )}
          </Toggle>
          <Toggle tone="accent">
            {({ pressed }) => (
              <>
                <HeartIcon weight={pressed ? 'fill' : 'bold'} />
                Favorite
              </>
            )}
          </Toggle>
        </ToggleGroup>
      </div>
    </div>
  ),
})
