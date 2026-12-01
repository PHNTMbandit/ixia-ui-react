import { MinusIcon, PlusIcon } from '@phosphor-icons/react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn, userEvent } from 'storybook/test'

import { Button } from '../button'
import { Input } from '../input'
import { InputGroup, InputGroupAddon, InputGroupInput } from '../input-group'
import { ButtonGroup, ButtonGroupDivider, ButtonGroupText } from './index'

const TONES = ['brand', 'accent', 'neutral', 'error', 'info', 'success', 'warning'] as const,
  VARIANTS = ['fill', 'secondary', 'outline', 'ghost', 'elevated'] as const,
  SIZES = ['large', 'medium', 'small', 'extraSmall'] as const,
  disabledActivation = fn()

export default {
  argTypes: {
    orientation: {
      control: 'radio',
      description: 'Lays out the group horizontally or vertically.',
      options: ['horizontal', 'vertical'],
      table: { defaultValue: { summary: 'horizontal' } },
    },
    separator: {
      control: 'boolean',
      description:
        'Draws a divider between adjacent items. Explicit ButtonGroupDivider elements and nested groups are skipped.',
      table: { defaultValue: { summary: 'true' } },
    },
  },
  args: { orientation: 'horizontal', separator: true, 'aria-label': 'Related actions' },
  component: ButtonGroup,
  parameters: {
    docs: {
      description: {
        component:
          'A layout-only container for related actions. Set size, tone, and variant on each Button. Compose buttons, inputs, and ButtonGroupText. A short, centred divider in the current text colour is drawn between adjacent items by default, and inner borders of outline buttons are removed; set separator={false} to hide it, or place an explicit ButtonGroupDivider for custom dividers. Nested groups retain their corners and are spaced apart. Use aria-label or aria-labelledby to name the group; Tab navigates its controls. Use ToggleGroup instead for selectable state. Migration: group-level size, tone, and variant props have been removed; move them onto individual buttons.',
      },
      subtitle: 'Composable, connected action groups.',
    },
  },
  render: (args) => (
    <ButtonGroup {...args}>
      <Button>Button 1</Button>
      <Button>Button 2</Button>
      <Button>Button 3</Button>
    </ButtonGroup>
  ),
  title: 'Components/Button Group',
} satisfies Meta<typeof ButtonGroup>

type Story = StoryObj<typeof ButtonGroup>

export const Playground: Story = {
  play: async ({ canvas, userEvent: interaction }) => {
    const group = canvas.getByRole('group', { name: 'Related actions' }),
      buttons = canvas.getAllByRole('button'),
      first = getComputedStyle(buttons[0]),
      middle = getComputedStyle(buttons[1]),
      last = getComputedStyle(buttons[2])

    await expect(group).toHaveAttribute('data-orientation', 'horizontal')
    await expect(first.borderTopLeftRadius).not.toBe('0px')
    await expect(first.borderTopRightRadius).toBe('0px')
    await expect(middle.borderRadius).toBe('0px')
    await expect(last.borderTopLeftRadius).toBe('0px')
    await expect(last.borderTopRightRadius).not.toBe('0px')
    await expect(getComputedStyle(buttons[0], '::before').content).toBe('none')
    for (const button of buttons.slice(1)) {
      const divider = getComputedStyle(button, '::before')
      await expect(divider.width).toBe('1px')
      await expect(parseFloat(divider.height)).toBeCloseTo(
        button.getBoundingClientRect().height / 2,
        1,
      )
      await expect(parseFloat(divider.top)).toBeCloseTo(
        button.getBoundingClientRect().height / 4,
        1,
      )
      await expect(divider.opacity).toBe('1')
      await expect(divider.borderRadius).toBe('0px')
      await expect(divider.backgroundColor).toContain('/ 0.15)')
    }
    await expect(buttons[1].getBoundingClientRect().left).toBeCloseTo(
      buttons[0].getBoundingClientRect().right - 1,
    )
    buttons[0].focus()
    await expect(getComputedStyle(buttons[0]).zIndex).toBe('20')
    await expect(
      buttons[1].getBoundingClientRect().left +
        parseFloat(getComputedStyle(buttons[1], '::before').left),
    ).toBeCloseTo(buttons[0].getBoundingClientRect().right - 1, 1)
    if ('__vitest_browser_runner__' in globalThis) {
      const browser = await import('vite-plus/test/browser')
      buttons[0].blur()
      await browser.userEvent.hover(buttons[0])
      await expect(getComputedStyle(buttons[0]).zIndex).toBe('10')
      await expect(getComputedStyle(buttons[1], '::before').zIndex).toBe('15')
      await browser.userEvent.unhover(buttons[0])
      buttons[0].focus()
    }
    await interaction.tab()
    await expect(buttons[1]).toHaveFocus()
    await interaction.tab()
    await expect(buttons[2]).toHaveFocus()
  },
}

export const Vertical: Story = {
  args: { orientation: 'vertical' },
  render: (args) => (
    <ButtonGroup {...args}>
      <Button aria-label="Increase">
        <PlusIcon />
      </Button>
      <Button aria-label="Decrease">
        <MinusIcon />
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const [first, last] = canvas.getAllByRole('button'),
      firstStyle = getComputedStyle(first),
      lastStyle = getComputedStyle(last)
    await expect(firstStyle.borderTopLeftRadius).not.toBe('0px')
    await expect(firstStyle.borderBottomLeftRadius).toBe('0px')
    await expect(lastStyle.borderTopLeftRadius).toBe('0px')
    await expect(lastStyle.borderBottomLeftRadius).not.toBe('0px')
    await expect(last.getBoundingClientRect().top).toBeCloseTo(
      first.getBoundingClientRect().bottom - 1,
    )
    const divider = getComputedStyle(last, '::before')
    await expect(divider.height).toBe('1px')
    await expect(parseFloat(divider.width)).toBeCloseTo(last.getBoundingClientRect().width / 2, 1)
    first.focus()
    await expect(last.getBoundingClientRect().top + parseFloat(divider.top)).toBeCloseTo(
      first.getBoundingClientRect().bottom,
      1,
    )
  },
}

export const WithoutSeparator: Story = {
  args: { separator: false },
  play: async ({ canvas }) => {
    for (const button of canvas.getAllByRole('button')) {
      await expect(getComputedStyle(button, '::before').content).toBe('none')
    }
  },
}

export const TonesAndVariants: Story = {
  name: 'Style / Tones and Variants',
  render: () => (
    <div className="flex flex-wrap gap-lg">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex flex-col gap-sm">
          {TONES.map((tone) => (
            <ButtonGroup key={tone} aria-label={`${tone} ${variant}`}>
              <Button tone={tone} variant={variant}>
                Action
              </Button>
              <Button tone={tone} variant={variant} aria-label={`${tone} more actions`}>
                <PlusIcon />
              </Button>
            </ButtonGroup>
          ))}
        </div>
      ))}
    </div>
  ),
}

export const SizeParity: Story = {
  name: 'Size / Button Parity',
  render: () => (
    <div className="flex flex-col gap-md">
      {SIZES.flatMap((size) =>
        [false, true].map((iconOnly) => (
          <div
            key={`${size}-${iconOnly}`}
            data-testid={`${size}-${iconOnly}`}
            className="flex items-start gap-md"
          >
            <Button size={size} aria-label="Standalone action">
              <PlusIcon />
              {!iconOnly && 'Action'}
            </Button>
            {(['horizontal', 'vertical'] as const).map((orientation) => (
              <ButtonGroup
                key={orientation}
                orientation={orientation}
                aria-label={`${orientation} actions`}
              >
                <Button size={size} aria-label={`${orientation} action`}>
                  <PlusIcon />
                  {!iconOnly && 'Action'}
                </Button>
                <Button
                  size={size}
                  aria-label={`${orientation} other action`}
                  data-testid="opposite"
                >
                  <PlusIcon />
                  {iconOnly && 'Action'}
                </Button>
              </ButtonGroup>
            ))}
          </div>
        )),
      )}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const size of SIZES) {
      for (const iconOnly of [false, true]) {
        const row = canvas.getByTestId(`${size}-${iconOnly}`),
          standalone = row.querySelector('button')!,
          reference = getComputedStyle(standalone),
          referenceIcon = getComputedStyle(standalone.querySelector('svg')!)
        for (const grouped of row.querySelectorAll('button:not([data-testid="opposite"])')) {
          if (grouped === standalone) continue
          const actual = getComputedStyle(grouped),
            icon = getComputedStyle(grouped.querySelector('svg')!)
          for (const property of [
            'height',
            'paddingLeft',
            'paddingRight',
            'fontSize',
            'lineHeight',
          ] as const) {
            await expect(actual[property], `${size}: ${property}`).toBe(reference[property])
          }
          await expect(icon.width).toBe(referenceIcon.width)
          await expect(icon.height).toBe(referenceIcon.height)
          if (iconOnly) await expect(actual.width).toBe(reference.width)
        }
      }
    }
  },
}

export const Nested: Story = {
  name: 'Composition / Nested',
  render: (args) => (
    <ButtonGroup {...args}>
      <ButtonGroup aria-label="History">
        <Button>Undo</Button>
        <Button>Redo</Button>
      </ButtonGroup>
      <ButtonGroup aria-label="Changes">
        <Button>Save</Button>
        <Button>Discard</Button>
      </ButtonGroup>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const history = canvas.getByRole('group', { name: 'History' }),
      changes = canvas.getByRole('group', { name: 'Changes' }),
      redo = canvas.getByRole('button', { name: 'Redo' }),
      save = canvas.getByRole('button', { name: 'Save' })
    await expect(changes.getBoundingClientRect().left).toBeGreaterThan(
      history.getBoundingClientRect().right,
    )
    await expect(getComputedStyle(redo).borderTopRightRadius).not.toBe('0px')
    await expect(getComputedStyle(save).borderTopLeftRadius).not.toBe('0px')
  },
}

export const Split: Story = {
  name: 'Composition / Split',
  render: (args) => (
    <div className="flex items-start gap-md">
      <ButtonGroup {...args}>
        <Button>Save</Button>
        <ButtonGroupDivider />
        <Button aria-label="More save actions">
          <PlusIcon />
        </Button>
      </ButtonGroup>
      <ButtonGroup orientation="vertical" aria-label="Vertical actions">
        <Button>Increase</Button>
        <ButtonGroupDivider orientation="horizontal" />
        <Button>Decrease</Button>
      </ButtonGroup>
    </div>
  ),
  play: async ({ canvas }) => {
    const [vertical, horizontal] = canvas.getAllByRole('separator'),
      save = canvas.getByRole('button', { name: 'Save' }),
      more = canvas.getByRole('button', { name: 'More save actions' }),
      increase = canvas.getByRole('button', { name: 'Increase' })
    await expect(vertical).toHaveAttribute('aria-orientation', 'vertical')
    await expect(vertical.getBoundingClientRect().width).toBe(1)
    await expect(vertical.getBoundingClientRect().height).toBe(save.getBoundingClientRect().height)
    await expect(more.getBoundingClientRect().left).toBeCloseTo(
      vertical.getBoundingClientRect().right,
    )
    await expect(getComputedStyle(more, '::before').content).toBe('none')
    await expect(horizontal.getBoundingClientRect().height).toBe(1)
    await expect(horizontal.getBoundingClientRect().width).toBe(
      increase.getBoundingClientRect().width,
    )
  },
}

export const InputWithButton: Story = {
  name: 'Composition / Input with Button',
  args: {
    separator: false,
  },
  render: (args) => (
    <ButtonGroup {...args}>
      <Input aria-label="Search" placeholder="Search..." variant={'outline'} />
      <Button variant={'outline'} tone="neutral">
        Search
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox'),
      button = canvas.getByRole('button')
    await userEvent.type(input, 'Ixia')
    await expect(input).toHaveValue('Ixia')
    await expect(getComputedStyle(input).borderTopLeftRadius).not.toBe('0px')
    await expect(getComputedStyle(input).borderTopRightRadius).toBe('0px')
    await expect(getComputedStyle(button).borderTopLeftRadius).toBe('0px')
    await expect(input.parentElement).toHaveStyle({ overflow: 'visible' })
  },
}

export const WithInputGroup: Story = {
  name: 'Composition / Input Group',
  render: (args) => (
    <ButtonGroup {...args} className="w-[320px]">
      <Button aria-label="Add" tone="neutral" variant={'secondary'}>
        <PlusIcon />
      </Button>
      <InputGroup variant={'secondary'}>
        <InputGroupAddon>@</InputGroupAddon>
        <InputGroupInput aria-label="Username" placeholder="username" />
      </InputGroup>
      <Button tone="neutral" variant={'secondary'}>
        Send
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox'),
      wrapper = input.parentElement!,
      group = canvas.getByRole('group', { name: 'Related actions' }),
      send = canvas.getByRole('button', { name: 'Send' })
    await userEvent.type(input, 'ixia')
    await expect(input).toHaveValue('ixia')
    await expect(group.getBoundingClientRect().width).toBe(320)
    await expect(getComputedStyle(wrapper).borderRadius).toBe('0px')
    await expect(getComputedStyle(wrapper).borderWidth).toBe('1px')
    await expect(getComputedStyle(wrapper).outlineStyle).toBe('none')
    await expect(getComputedStyle(input).width).not.toBe('0px')
    await expect(input.getBoundingClientRect().right).toBeLessThanOrEqual(
      wrapper.getBoundingClientRect().right,
    )
    await expect(send.getBoundingClientRect().right).toBeLessThanOrEqual(
      group.getBoundingClientRect().right,
    )
    if ('__vitest_browser_runner__' in globalThis) {
      const browser = await import('vite-plus/test/browser'),
        { right, top, height } = wrapper.getBoundingClientRect()
      input.blur()
      await browser.userEvent.hover(wrapper)
      await expect(getComputedStyle(wrapper).zIndex).toBe('10')
      await expect(document.elementFromPoint(right - 0.5, top + height / 2)).toBe(wrapper)
      await browser.userEvent.unhover(wrapper)
    }
  },
}

export const Text: Story = {
  name: 'Composition / Text and Custom Label',
  args: { separator: false },
  render: (args) => (
    <ButtonGroup {...args} aria-labelledby="amount-label">
      <ButtonGroupText id="amount-label" render={<label htmlFor="amount" />}>
        Amount
      </ButtonGroupText>
      <Input id="amount" defaultValue="10" variant={'outline'} />
      <Button tone="neutral" variant={'outline'}>
        Apply
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const input = canvas.getByRole('textbox', { name: 'Amount' }),
      label = canvas.getByText('Amount').closest('label')!
    await expect(canvas.getByRole('group', { name: 'Amount' })).toBeVisible()
    await expect(label.tagName).toBe('LABEL')
    await expect(label).toHaveAttribute('data-slot', 'button-group-text')
    await userEvent.click(label)
    await expect(input).toHaveFocus()
  },
}

export const IndependentStyles: Story = {
  name: 'Composition / Independent Styles',
  render: (args) => (
    <div className="flex items-start gap-md">
      <ButtonGroup {...args}>
        <Button size="large" tone="neutral" variant="secondary">
          Large action
        </Button>
        <Button size="small" tone="accent" variant="ghost">
          Small action
        </Button>
      </ButtonGroup>
      <Button size="small" tone="accent" variant="ghost">
        Reference
      </Button>
    </div>
  ),
  play: async ({ canvas }) => {
    const actual = getComputedStyle(canvas.getByRole('button', { name: 'Small action' })),
      expected = getComputedStyle(canvas.getByRole('button', { name: 'Reference' }))
    for (const property of ['height', 'fontSize', 'color', 'backgroundColor'] as const) {
      await expect(actual[property]).toBe(expected[property])
    }
  },
}

export const LinkButtons: Story = {
  name: 'Composition / Links and Disabled Actions',
  render: (args) => (
    <ButtonGroup {...args}>
      <Button tone="neutral">Native action</Button>
      <Button tone="neutral" nativeButton={false} render={<a href="#details" />}>
        Details
      </Button>
      <Button
        tone="neutral"

        disabled
        nativeButton={false}
        onClick={disabledActivation}
        render={<a href="#unavailable" />}
      >
        Unavailable link
      </Button>
      <Button tone="neutral" disabled onClick={disabledActivation}>
        Unavailable action
      </Button>
    </ButtonGroup>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole('button', { name: 'Details' }),
      disabledLink = canvas.getByRole('button', { name: 'Unavailable link' }),
      disabledNative = canvas.getByRole('button', { name: 'Unavailable action' })
    disabledActivation.mockClear()
    await expect(link.tagName).toBe('A')
    await expect(getComputedStyle(link).borderRadius).toBe('0px')
    link.focus()
    await expect(
      disabledLink.getBoundingClientRect().left +
        parseFloat(getComputedStyle(disabledLink, '::before').left),
    ).toBeCloseTo(link.getBoundingClientRect().right - 1, 1)
    for (const control of [disabledLink, disabledNative]) {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      control.dispatchEvent(event)
      if (control === disabledLink) await expect(event.defaultPrevented).toBe(true)
      await expect(disabledActivation).not.toHaveBeenCalled()
    }
    disabledLink.focus()
    await userEvent.keyboard('{Enter} ')
    await expect(disabledActivation).not.toHaveBeenCalled()
    await expect(disabledLink).toHaveAttribute('aria-disabled', 'true')
    await expect(disabledNative).toBeDisabled()
  },
}

export const RTL: Story = {
  args: { dir: 'rtl' },
  name: 'Orientation / RTL',
  play: async ({ canvas }) => {
    const [first, middle, last] = canvas.getAllByRole('button')
    await expect(getComputedStyle(first).borderTopRightRadius).not.toBe('0px')
    await expect(getComputedStyle(first).borderTopLeftRadius).toBe('0px')
    await expect(getComputedStyle(middle).borderRadius).toBe('0px')
    await expect(getComputedStyle(last).borderTopLeftRadius).not.toBe('0px')
    await expect(getComputedStyle(last).borderTopRightRadius).toBe('0px')
    await expect(middle.getBoundingClientRect().right).toBeCloseTo(
      first.getBoundingClientRect().left + 1,
    )
    first.focus()
    await expect(
      middle.getBoundingClientRect().right - parseFloat(getComputedStyle(middle, '::before').right),
    ).toBeCloseTo(first.getBoundingClientRect().left + 1, 1)
  },
}
