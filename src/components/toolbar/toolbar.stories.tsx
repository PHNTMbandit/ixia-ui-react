import {
  AlignCenterHorizontalIcon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  TextBIcon,
  TextItalicIcon,
} from '@phosphor-icons/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import { ToggleGroup } from '../toggle-group'
import { Toolbar } from './index'

export default {
  argTypes: {
    orientation: {
      control: 'select',
      description: 'Layout direction and the arrow keys used for keyboard navigation.',
      options: ['horizontal', 'vertical'],
      table: {
        defaultValue: { summary: 'horizontal' },
        type: { summary: 'horizontal | vertical' },
      },
    },
    size: {
      control: 'select',
      description: 'Size of the toolbar, inherited by its buttons, links and toggles.',
      options: ['small', 'medium', 'large'],
      table: {
        defaultValue: { summary: 'medium' },
        type: { summary: 'small | medium | large' },
      },
    },
    variant: {
      control: 'select',
      description: 'Visual style of the toolbar surface.',
      options: ['default', 'elevated', 'ghost'],
      table: {
        defaultValue: { summary: 'default' },
        type: { summary: 'default | elevated | ghost' },
      },
    },
  },
  args: {
    orientation: 'horizontal',
    size: 'medium',
    variant: 'default',
  },
  component: Toolbar,
  parameters: {
    docs: {
      description: {
        component:
          'Toolbar groups buttons, toggles, toggle groups and links into one tab stop with arrow-key navigation between items.',
      },
      subtitle: 'A container for grouping a set of controls.',
    },
  },
  render: (args) => (
    <Toolbar aria-label="Text formatting" {...args}>
      <Toolbar.Group aria-label="Style">
        <Toolbar.Toggle aria-label="Bold" tone="neutral" value="bold">
          <TextBIcon weight="bold" />
        </Toolbar.Toggle>
        <Toolbar.Toggle aria-label="Italic" tone="neutral" value="italic">
          <TextItalicIcon weight="bold" />
        </Toolbar.Toggle>
      </Toolbar.Group>
      <Toolbar.Separator />
      <ToggleGroup aria-label="Alignment" variant="ghost" size={args.size}>
        <Toolbar.Toggle aria-label="Align left" tone="neutral" value="left">
          <TextAlignLeftIcon weight="bold" />
        </Toolbar.Toggle>
        <Toolbar.Toggle aria-label="Align center" tone="neutral" value="center">
          <TextAlignCenterIcon weight="bold" />
        </Toolbar.Toggle>
        <Toolbar.Toggle aria-label="Align right" tone="neutral" value="right">
          <TextAlignRightIcon weight="bold" />
        </Toolbar.Toggle>
      </ToggleGroup>
      <Toolbar.Separator />
      <Toolbar.Button aria-label="Center on page">
        <AlignCenterHorizontalIcon weight="bold" />
      </Toolbar.Button>
      <Toolbar.Link href="#help">Help</Toolbar.Link>
    </Toolbar>
  ),
  title: 'Components/Toolbar',
} satisfies Meta<typeof Toolbar>

type Story = StoryObj<typeof Toolbar>

export const Playground: Story = {}

export const HoverOnSurface: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement),
      toolbar = canvas.getByRole('toolbar'),
      direct = canvas.getByRole('button', { name: 'Bold' }),
      grouped = canvas.getByRole('button', { name: 'Align left' })

    for (const toggle of [direct, grouped]) {
      await expect(toggle).toHaveClass('hover:not-disabled:bg-neutral-container-high')
      await expect(toggle).not.toHaveClass('hover:not-disabled:bg-neutral-container')
      await userEvent.hover(toggle)
      await waitFor(() =>
        expect(getComputedStyle(toggle).backgroundColor).not.toBe(
          getComputedStyle(toolbar).backgroundColor,
        ),
      )
      await userEvent.unhover(toggle)
    }
  },
}

export const Vertical: Story = {
  args: {
    orientation: 'vertical',
    variant: 'elevated',
  },
  play: async ({ canvasElement }) => {
    const toolbar = within(canvasElement).getByRole('toolbar'),
      group = within(toolbar).getByRole('group', { name: 'Alignment' })

    await expect(Number.parseFloat(getComputedStyle(toolbar).paddingTop)).toBeGreaterThan(0)
    await expect(getComputedStyle(group).padding).toBe('0px')
  },
}

export const Ghost: Story = {
  args: {
    variant: 'ghost',
  },
  play: async ({ canvasElement }) => {
    const toolbar = within(canvasElement).getByRole('toolbar'),
      group = within(toolbar).getByRole('group', { name: 'Alignment' })

    await expect(getComputedStyle(toolbar).padding).toBe('0px')
    await expect(getComputedStyle(group).padding).toBe('0px')
    await expect(within(group).getByRole('button', { name: 'Align left' })).toHaveClass(
      'hover:not-disabled:bg-neutral-container',
    )
  },
}

export const KeyboardNavigation: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement),
      bold = canvas.getByRole('button', { name: 'Bold' }),
      italic = canvas.getByRole('button', { name: 'Italic' })

    bold.focus()
    await userEvent.keyboard('{ArrowRight}')
    await expect(italic).toHaveFocus()
  },
}
