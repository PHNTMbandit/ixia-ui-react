import { BowlFoodIcon, CaretUpDownIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { expect, userEvent, waitFor, within } from 'storybook/test'

import preview from '#.storybook/preview'

import { Select } from './index'
import type { SelectProps, SelectTriggerProps } from './select.types'

const VARIANTS = ['primary', 'secondary', 'ghost', 'outline'] as const,
  SIZES = ['small', 'medium', 'large'] as const

type SelectVariant = NonNullable<SelectTriggerProps['variant']>
type SelectSize = NonNullable<SelectTriggerProps['size']>
type SelectStoryArgs = Omit<SelectProps<string>, 'defaultValue'> & {
  defaultValue?: string | string[]
  variant?: SelectVariant
  size?: SelectSize
}

function findVisibleOption(page: ReturnType<typeof within>, name: RegExp) {
  return waitFor(() => {
    const option = page.getByRole('option', { name })
    expect(option).toBeVisible()
    return option
  })
}

function createSwatch(canvasElement: HTMLElement) {
  const swatch = canvasElement.ownerDocument.createElement('span')
  swatch.setAttribute('aria-hidden', 'true')
  Object.assign(swatch.style, {
    height: '8px',
    left: '0',
    position: 'fixed',
    top: '0',
    width: '8px',
    zIndex: '1',
  })
  canvasElement.append(swatch)
  return swatch
}

const apples = [
    { label: 'Gala', value: 'gala' },
    { label: 'Fuji', value: 'fuji' },
    { label: 'Honeycrisp', value: 'honeycrisp' },
    { label: 'Granny Smith', value: 'granny-smith' },
    { label: 'Pink Lady', value: 'pink-lady' },
    { label: 'Red Delicious', value: 'red-delicious' },
    { label: 'Golden Delicious', value: 'golden-delicious' },
    { label: 'Braeburn', value: 'braeburn' },
    { label: 'McIntosh', value: 'mcintosh' },
    { label: 'Cortland', value: 'cortland' },
    { label: 'Empire', value: 'empire' },
  ],
  groupedProduce = [
    {
      items: [
        { value: 'apple', label: 'Apple' },
        { value: 'banana', label: 'Banana' },
        { value: 'mango', label: 'Mango' },
        { value: 'kiwi', label: 'Kiwi' },
        { value: 'grape', label: 'Grape' },
        { value: 'orange', label: 'Orange' },
        { value: 'strawberry', label: 'Strawberry' },
        { value: 'watermelon', label: 'Watermelon' },
      ],
      value: 'Fruits',
    },
    {
      items: [
        { value: 'broccoli', label: 'Broccoli' },
        { value: 'carrot', label: 'Carrot' },
        { value: 'cauliflower', label: 'Cauliflower' },
        { value: 'cucumber', label: 'Cucumber' },
        { value: 'kale', label: 'Kale' },
        { value: 'pepper', label: 'Bell pepper' },
        { value: 'spinach', label: 'Spinach' },
        { value: 'zucchini', label: 'Zucchini' },
      ],
      value: 'Vegetables',
    },
  ],
  AppleSelect = ({
    defaultValue,
    multiple = false,
    variant = 'primary',
    size = 'medium',
    placeholder = 'Select an apple',
    disabled = false,
  }: {
    defaultValue?: string | string[]
    multiple?: boolean
    variant?: SelectVariant
    size?: SelectSize
    placeholder?: string
    disabled?: boolean
  }) => (
    <Select defaultValue={defaultValue} multiple={multiple} disabled={disabled}>
      <Select.Trigger aria-label={placeholder} variant={variant} size={size}>
        <Select.Value placeholder={placeholder}>
          {(value: keyof typeof apples) => (
            <>
              <BowlFoodIcon />
              <span>{apples.find((apple) => apple.value === value)?.label || placeholder}</span>
            </>
          )}
        </Select.Value>
        <Select.Icon>
          <CaretUpDownIcon weight="bold" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Popup alignItemWithTrigger={false} sideOffset={8}>
        <Select.List>
          {apples.map(({ label, value }) => (
            <Select.Item key={label} value={value}>
              <Select.Title>
                <BowlFoodIcon />
                {label}
              </Select.Title>
            </Select.Item>
          ))}
        </Select.List>
      </Select.Popup>
    </Select>
  ),
  IconAppleSelect = ({
    variant = 'primary',
    size = 'medium',
  }: {
    variant?: SelectVariant
    size?: SelectSize
  }) => (
    <Select>
      <Select.Trigger aria-label="Select an apple" variant={variant} size={size}>
        <Select.Value placeholder="Select an apple">
          <BowlFoodIcon />
        </Select.Value>
      </Select.Trigger>
      <Select.Popup alignItemWithTrigger={false} sideOffset={8}>
        <Select.List>
          {apples.map(({ label, value }) => (
            <Select.Item key={label} value={value}>
              <Select.Title>
                <BowlFoodIcon />
                {label}
              </Select.Title>
            </Select.Item>
          ))}
        </Select.List>
      </Select.Popup>
    </Select>
  ),
  GroupedProduceSelect = ({ multiple = false }: { multiple?: boolean }) => (
    <Select multiple={multiple}>
      <Select.Trigger aria-label="Select produce">
        <Select.Value placeholder="Select produce" />
        <Select.Icon>
          <CaretUpDownIcon weight="bold" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Popup alignItemWithTrigger={false} sideOffset={8}>
        <Select.List>
          {groupedProduce.map((group) => (
            <Select.Group key={group.value}>
              <Select.GroupLabel>{group.value}</Select.GroupLabel>
              {group.items.map((item) => (
                <Select.Item key={item.value} value={item.value}>
                  <Select.Title>{item.label}</Select.Title>
                </Select.Item>
              ))}
            </Select.Group>
          ))}
        </Select.List>
      </Select.Popup>
    </Select>
  ),
  applesWithDescription = [
    { description: 'Mild and sweet with a crisp bite', label: 'Gala', value: 'gala' },
    { description: 'Extra sweet and juicy, great for snacking', label: 'Fuji', value: 'fuji' },
    {
      description: 'Explosively crisp with balanced tartness',
      label: 'Honeycrisp',
      value: 'honeycrisp',
    },
    {
      description: 'Tart and firm, ideal for baking',
      label: 'Granny Smith',
      value: 'granny-smith',
    },
    { description: 'Sweet-tart with a refreshing finish', label: 'Pink Lady', value: 'pink-lady' },
    {
      description: 'Mellow, sweet, and classically crunchy',
      label: 'Red Delicious',
      value: 'red-delicious',
    },
  ],
  AppleDescriptionSelect = ({
    multiple = false,
    placeholder = 'Select an apple',
  }: {
    multiple?: boolean
    placeholder?: string
  }) => (
    <Select multiple={multiple}>
      <Select.Trigger aria-label={placeholder}>
        <Select.Value placeholder={placeholder}>
          {(value: string) => (
            <>
              <BowlFoodIcon />
              <span>
                {applesWithDescription.find((apple) => apple.value === value)?.label || placeholder}
              </span>
            </>
          )}
        </Select.Value>
        <Select.Icon>
          <CaretUpDownIcon weight="bold" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Popup alignItemWithTrigger={false} sideOffset={8}>
        <Select.List>
          {applesWithDescription.map(({ label, value, description }) => (
            <Select.Item key={value} value={value}>
              <Select.Title>{label}</Select.Title>
              <Select.Description>{description}</Select.Description>
            </Select.Item>
          ))}
        </Select.List>
      </Select.Popup>
    </Select>
  )

const meta = preview.type<{ args: SelectStoryArgs }>().meta({
  argTypes: {
    defaultValue: {
      control: 'object',
      description: 'Initial selected value or values for uncontrolled selects.',
    },
    multiple: {
      control: 'boolean',
      description: 'Allows selecting more than one option from the list.',
      table: {
        defaultValue: { summary: '' },
      },
    },
    size: {
      control: 'radio',
      description: 'Controls the trigger height and spacing.',
      options: SIZES,
      table: {
        defaultValue: { summary: 'medium' },
      },
    },
    variant: {
      control: 'radio',
      description: 'Controls the trigger visual style.',
      options: VARIANTS,
      table: {
        defaultValue: { summary: 'primary' },
      },
    },
  },
  args: {
    multiple: false,
  },
  component: AppleSelect,
  parameters: {
    docs: {
      description: {
        component:
          'The Select component presents a controlled or uncontrolled choice list inside a popup. It supports single and multiple selection, grouped options, trigger variants (`primary`, `secondary`, `ghost`, `outline`), trigger sizes (`small`, `medium`, `large`), custom trigger/value composition, and scrollable lists for longer datasets. Trigger border and outline colors transition smoothly, with a brand outline only while the popup is open. Invalid triggers retain their error outline. The popup has no border or focus outline.',
      },
      subtitle: 'A composed selection control for choosing one or more options from a popup list.',
    },
  },
  render: (args) => {
    const { defaultValue, multiple, variant, size } = args

    return (
      <AppleSelect defaultValue={defaultValue} multiple={multiple} variant={variant} size={size} />
    )
  },
  subcomponents: {
    SelectIcon: Select.Icon,
    SelectItem: Select.Item,
    SelectList: Select.List,
    SelectPopup: Select.Popup,
    SelectTrigger: Select.Trigger,
    SelectValue: Select.Value,
  },
  title: 'Components/Select',
})

export const Playground = meta.story({
  name: 'Playground',
  parameters: {
    docs: {
      description: {
        story:
          'Use the controls panel to explore single or multiple selection with the base apple dataset.',
      },
    },
  },
})

export const Default = meta.story({
  name: 'Selection / Single',
  parameters: {
    docs: {
      description: {
        story: 'Default single-select usage for choosing one option from a short list.',
      },
    },
  },
})

export const Multiple = meta.story({
  name: 'Selection / Multiple',
  parameters: {
    docs: {
      description: {
        story: 'Enables multi-select behavior for tag-like or filter-style selection flows.',
      },
    },
  },
})

export const VariantPrimary = meta.story({
  name: 'Variant / Primary',
  parameters: {
    docs: {
      description: {
        story: 'Primary trigger style for standard forms and data-entry flows.',
      },
    },
  },
  render: () => <AppleSelect variant="primary" />,
  play: async ({ canvas }) => {
    await expect(getComputedStyle(canvas.getByRole('combobox')).paddingLeft).not.toBe('0px')
  },
})

export const VariantSecondary = meta.story({
  name: 'Variant / Secondary',
  parameters: {
    docs: {
      description: {
        story: 'Secondary trigger style for lower-emphasis or supportive selection inputs.',
      },
    },
  },
  render: () => <AppleSelect variant="secondary" />,
})

export const VariantGhost = meta.story({
  name: 'Variant / Ghost',
  parameters: {
    docs: {
      description: {
        story:
          'Ghost trigger style for minimal or inline selection controls, often used in toolbars or dense UIs.',
      },
    },
  },
  render: () => <AppleSelect variant="ghost" />,
})

export const VariantOutline = meta.story({
  name: 'Variant / Outline',
  parameters: {
    docs: {
      description: {
        story:
          'Transparent trigger with a neutral border and keyboard focus outline. The border becomes branded only while the popup is open.',
      },
    },
  },
  render: () => <AppleSelect variant="outline" />,
  play: async ({ canvas, canvasElement }) => {
    const trigger = canvas.getByRole('combobox'),
      page = within(canvasElement.ownerDocument.body),
      swatch = createSwatch(canvasElement),
      browser =
        '__vitest_browser_runner__' in globalThis
          ? await import('vite-plus/test/browser')
          : undefined
    swatch.style.outlineColor = 'var(--color-border)'
    try {
      if (browser) await browser.userEvent.hover(swatch)
      await expect(trigger).toHaveClass('bg-transparent', 'outline-border', 'rounded-xl')
      await expect(getComputedStyle(trigger).backgroundColor).toBe('rgba(0, 0, 0, 0)')
      await expect(getComputedStyle(trigger).boxShadow).toBe('none')
      await expect(getComputedStyle(trigger).outlineWidth).toBe('1px')
      await waitFor(() =>
        expect(getComputedStyle(trigger).outlineColor).toBe(getComputedStyle(swatch).outlineColor),
      )

      if (browser) {
        swatch.style.outlineColor = 'var(--color-border-strong)'
        await browser.userEvent.hover(trigger)
        await expect(trigger.matches(':hover')).toBe(true)
        await waitFor(() =>
          expect(getComputedStyle(trigger).outlineColor).toBe(
            getComputedStyle(swatch).outlineColor,
          ),
        )
        await browser.userEvent.hover(swatch)
        await browser.userEvent.keyboard('{Shift}')
        trigger.focus()
        await expect(trigger.matches(':focus-visible')).toBe(true)
        swatch.style.outlineColor = 'var(--color-border-strong)'
        await waitFor(() =>
          expect(getComputedStyle(trigger).outlineColor).toBe(
            getComputedStyle(swatch).outlineColor,
          ),
        )
      } else {
        trigger.focus()
      }
      await userEvent.keyboard('{ArrowDown}')
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'true'))

      const option = await findVisibleOption(page, /^Fuji$/)
      await userEvent.click(option)
      await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
      await expect(trigger).toHaveTextContent('Fuji')

      trigger.setAttribute('aria-invalid', 'true')
      swatch.style.backgroundColor = 'var(--color-error-container)'
      swatch.style.outlineColor = 'var(--color-error-border-strong)'
      if (browser) await browser.userEvent.hover(trigger)
      await waitFor(async () => {
        await expect(getComputedStyle(trigger).backgroundColor).toBe(
          getComputedStyle(swatch).backgroundColor,
        )
        await expect(getComputedStyle(trigger).outlineColor).toBe(
          getComputedStyle(swatch).outlineColor,
        )
      })
    } finally {
      trigger.removeAttribute('aria-invalid')
      swatch.remove()
    }
  },
})

export const SizeSmall = meta.story({
  name: 'Size / Small',
  parameters: {
    docs: {
      description: {
        story: 'Compact trigger size suited to dense layouts and table filters.',
      },
    },
  },
  render: () => <AppleSelect size="small" />,
})

export const SizeMedium = meta.story({
  name: 'Size / Medium',
  parameters: {
    docs: {
      description: {
        story: 'Default trigger size for most form and settings interfaces.',
      },
    },
  },
  render: () => <AppleSelect size="medium" />,
})

export const SizeLarge = meta.story({
  name: 'Size / Large',
  parameters: {
    docs: {
      description: {
        story: 'Larger trigger size for touch-friendly forms and prominent controls.',
      },
    },
  },
  render: () => <AppleSelect size="large" />,
})

export const IndicatorSizes = meta.story({
  name: 'Composition / Indicator Sizes',
  parameters: {
    docs: {
      description: {
        story:
          'The dropdown indicator is one size smaller than the leading value icon at each trigger size.',
      },
    },
  },
  render: () => (
    <div className="flex items-center gap-sm">
      {SIZES.map((size) => (
        <div key={size} data-testid={size}>
          <AppleSelect size={size} defaultValue="fuji" />
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    for (const [index, size] of SIZES.entries()) {
      const row = canvas.getByTestId(size),
        valueIcon = row.querySelector('[data-value] svg')!,
        indicator = row.querySelector('[data-slot="select-icon"] svg')!,
        reference = document.createElement('div')

      reference.style.width = `var(--spacing-${['sm', 'md', 'lg'][index]})`
      reference.style.height = `var(--spacing-${['xs', 'sm', 'md'][index]})`
      row.append(reference)

      try {
        const bounds = reference.getBoundingClientRect()

        await expect(valueIcon.getBoundingClientRect().width).toBeCloseTo(bounds.width, 1)
        await expect(valueIcon.getBoundingClientRect().height).toBeCloseTo(bounds.width, 1)
        await expect(indicator.getBoundingClientRect().width).toBeCloseTo(bounds.height, 1)
        await expect(indicator.getBoundingClientRect().height).toBeCloseTo(bounds.height, 1)
      } finally {
        reference.remove()
      }
    }
  },
})

export const IconSmall = meta.story({
  name: 'Size / Icon Small',
  parameters: {
    docs: {
      description: {
        story: 'Compact icon-only trigger using the small size with square, padding-free styling.',
      },
    },
  },
  render: () => <IconAppleSelect size="small" />,
})

export const IconMedium = meta.story({
  name: 'Size / Icon Medium',
  parameters: {
    docs: {
      description: {
        story: 'Default icon-only trigger using the medium size and an accessible label.',
      },
    },
  },
  render: () => <IconAppleSelect size="medium" />,
})

export const IconLarge = meta.story({
  name: 'Size / Icon Large',
  parameters: {
    docs: {
      description: {
        story:
          'Prominent icon-only trigger using the large size with a proportionally larger icon.',
      },
    },
  },
  render: () => <IconAppleSelect size="large" />,
})

export const IconSizes = meta.story({
  name: 'Composition / Icon Sizes',
  parameters: {
    docs: {
      description: {
        story:
          'All three icon-only sizes across primary, secondary, ghost, and outline variants. The trigger keeps its regular size-based height and uses square, centered, padding-free sizing.',
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-sm">
      {VARIANTS.map((variant) => (
        <div key={variant} className="flex items-center gap-sm">
          {SIZES.map((size) => (
            <div key={size} data-testid={`${variant}-${size}`}>
              <IconAppleSelect variant={variant} size={size} />
            </div>
          ))}
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    for (const variant of VARIANTS) {
      for (const [index, size] of SIZES.entries()) {
        const row = canvas.getByTestId(`${variant}-${size}`),
          trigger = within(row).getByRole('combobox'),
          bounds = trigger.getBoundingClientRect(),
          icon = trigger.querySelector('[data-value] svg')!,
          reference = document.createElement('div')

        reference.style.width = `var(--spacing-${['lg', 'xl', '2xl'][index]})`
        reference.style.height = `var(--spacing-${['sm', 'md', 'lg'][index]})`
        row.append(reference)

        try {
          await expect(trigger).toHaveAccessibleName('Select an apple')
          await expect(Number.parseFloat(getComputedStyle(trigger).lineHeight)).toBeCloseTo(
            Number.parseFloat(getComputedStyle(trigger).fontSize),
            1,
          )
          await expect(bounds.width).toBeCloseTo(reference.getBoundingClientRect().width, 1)
          await expect(bounds.height).toBeCloseTo(bounds.width, 1)
          await expect(
            icon.getBoundingClientRect().x + icon.getBoundingClientRect().width / 2,
          ).toBeCloseTo(bounds.x + bounds.width / 2, 1)
          await expect(getComputedStyle(trigger).paddingLeft).toBe('0px')
          await expect(getComputedStyle(trigger).paddingRight).toBe('0px')
          await expect(trigger.querySelector('svg')!.getBoundingClientRect().width).toBeCloseTo(
            reference.getBoundingClientRect().height,
            1,
          )
        } finally {
          reference.remove()
        }
      }
    }

    const page = within(canvasElement.ownerDocument.body),
      swatch = createSwatch(canvasElement),
      browser =
        '__vitest_browser_runner__' in globalThis
          ? await import('vite-plus/test/browser')
          : undefined
    swatch.style.outlineColor = 'var(--color-brand-border-strong)'
    try {
      for (const variant of VARIANTS) {
        const trigger = within(canvas.getByTestId(`${variant}-medium`)).getByRole('combobox'),
          style = getComputedStyle(trigger),
          duration = trigger.style.transitionDuration

        await expect(style.transitionProperty).toBe('all')
        await expect(Number.parseFloat(style.transitionDuration)).toBeGreaterThan(0)
        if (browser) await browser.userEvent.hover(swatch)
        trigger.blur()
        trigger.getAnimations().forEach((animation) => animation.finish())
        const closedOutline = getComputedStyle(trigger).outlineColor

        try {
          trigger.focus()
          trigger.getAnimations().forEach((animation) => animation.finish())
          const focusedOutline = getComputedStyle(trigger).outlineColor
          trigger.style.transitionDuration = '1s'
          await userEvent.keyboard('{ArrowDown}')
          await waitFor(() => expect(trigger).toHaveAttribute('data-popup-open'))

          const transition = trigger
            .getAnimations()
            .find(
              (animation): animation is CSSTransition =>
                animation instanceof CSSTransition &&
                animation.transitionProperty === 'outline-color',
            )
          if (!transition) throw new Error(`${variant}: missing outline-color transition`)
          transition.pause()
          transition.currentTime = 500
          const intermediateOutline = getComputedStyle(trigger).outlineColor
          await expect(intermediateOutline).not.toBe(focusedOutline)
          await expect(intermediateOutline).not.toBe(getComputedStyle(swatch).outlineColor)
          transition.finish()

          const option = await findVisibleOption(page, /^Fuji$/)
          const popup = page.getByRole('listbox').parentElement
          if (!popup) throw new Error('Select listbox has no popup container')
          if (browser) {
            await browser.userEvent.keyboard('{Shift}')
            popup.focus()
            await expect(popup.matches(':focus-visible')).toBe(true)
          }
          await expect(getComputedStyle(popup).outlineStyle).toBe('none')
          for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
            await expect(getComputedStyle(popup)[`border${side}Width`]).toBe('0px')
          }
          option.focus()
          await expect(trigger).not.toHaveFocus()
          await expect(trigger).toHaveAttribute('data-popup-open')
          if (browser) await browser.userEvent.hover(trigger)
          await expect(getComputedStyle(trigger).outlineColor).toBe(
            getComputedStyle(swatch).outlineColor,
          )

          trigger.setAttribute('aria-invalid', 'true')
          swatch.style.outlineColor = 'var(--color-error-border-strong)'
          trigger.getAnimations().forEach((animation) => animation.finish())
          await expect(getComputedStyle(trigger).outlineColor).toBe(
            getComputedStyle(swatch).outlineColor,
          )
          trigger.removeAttribute('aria-invalid')
          swatch.style.outlineColor = 'var(--color-brand-border-strong)'
          if (browser) {
            await browser.userEvent.click(option)
          } else {
            await userEvent.click(option)
          }
          await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'))
          await waitFor(() => expect(trigger).toHaveFocus())
          trigger.getAnimations().forEach((animation) => animation.finish())
          await expect(getComputedStyle(trigger).outlineColor).not.toBe(
            getComputedStyle(swatch).outlineColor,
          )
          await userEvent.keyboard('{ArrowDown}')
          await expect(await page.findByRole('option', { name: /^Fuji$/ })).toHaveAttribute(
            'aria-selected',
            'true',
          )
          await userEvent.keyboard('{Escape}')
          await waitFor(() => expect(trigger).not.toHaveAttribute('data-popup-open'))
          await waitFor(() => expect(trigger).toHaveFocus())
          trigger.getAnimations().forEach((animation) => animation.finish())
          await expect(getComputedStyle(trigger).outlineColor).not.toBe(
            getComputedStyle(swatch).outlineColor,
          )
          trigger.blur()
          trigger.getAnimations().forEach((animation) => animation.finish())
          await expect(getComputedStyle(trigger).outlineColor).toBe(closedOutline)
        } finally {
          trigger.removeAttribute('aria-invalid')
          trigger.style.transitionDuration = duration
        }
      }
    } finally {
      swatch.remove()
    }
  },
})

export const Grouped = meta.story({
  name: 'Composition / Grouped Options',
  parameters: {
    docs: {
      description: {
        story: 'Grouped lists help organize longer datasets by category or hierarchy.',
      },
    },
  },
  render: () => <GroupedProduceSelect />,
})

export const GroupedMultiple = meta.story({
  name: 'Composition / Grouped Multiple',
  parameters: {
    docs: {
      description: {
        story:
          'Combines grouped organization with multiple selection for richer filter or settings UIs.',
      },
    },
  },
  render: () => <GroupedProduceSelect multiple />,
})

export const WithItemDescription = meta.story({
  name: 'Composition / Item Description',
  parameters: {
    docs: {
      description: {
        story:
          'Renders a secondary description line beneath each option label to add context for richer choices.',
      },
    },
  },
  render: () => <AppleDescriptionSelect />,
})

export const WithDefaultValue = meta.story({
  args: {
    defaultValue: 'honeycrisp',
  },
  name: 'State / Default Value',
  parameters: {
    docs: {
      description: {
        story: 'Use `defaultValue` to initialize an uncontrolled select with a persisted choice.',
      },
    },
  },
})

export const WithDefaultMultipleValues = meta.story({
  args: {
    defaultValue: ['fuji', 'pink-lady'],
  },
  name: 'State / Default Multiple Values',
  parameters: {
    docs: {
      description: {
        story: 'Initializes a multi-select with more than one preselected option.',
      },
    },
  },
})

export const Disabled = meta.story({
  name: 'State / Disabled',
  parameters: {
    docs: {
      description: {
        story:
          'Disables the select trigger and prevents interaction with the popup list. Useful for read-only or conditional states.',
      },
    },
  },
  render: () => <AppleSelect variant="primary" size="medium" defaultValue="fuji" disabled />,
})

export const DisabledOutline = meta.story({
  name: 'State / Disabled Outline',
  parameters: {
    docs: {
      description: {
        story: 'The outline trigger also supports the disabled state.',
      },
    },
  },
  render: () => <AppleSelect variant="outline" disabled />,
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole('combobox')
    await expect(trigger).toBeDisabled()
    await expect(trigger).toHaveClass('outline-border')
    await userEvent.click(trigger)
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  },
})

export const WithOnValueChange = meta.story({
  name: 'State / Controlled onValueChange',
  parameters: {
    docs: {
      description: {
        story:
          'Controlled usage that demonstrates type safety: typing `Select<string>` makes the `onValueChange` value a `string | null`, so `setSelected` and the rendered label are fully inferred without casts.',
      },
    },
  },
  render: () => {
    const [selected, setSelected] = useState<string | null>('gala')

    return (
      <div className="flex flex-col gap-sm">
        <Select<string>
          value={selected}
          onValueChange={(value) => {
            setSelected(value)
          }}
        >
          <Select.Trigger aria-label="Select an apple">
            <Select.Value placeholder="Select an apple">
              {(value: string) => (
                <>
                  <BowlFoodIcon />
                  <span>
                    {apples.find((apple) => apple.value === value)?.label || 'Select an apple'}
                  </span>
                </>
              )}
            </Select.Value>
            <Select.Icon>
              <CaretUpDownIcon weight="bold" />
            </Select.Icon>
          </Select.Trigger>
          <Select.Popup alignItemWithTrigger={false} sideOffset={8}>
            <Select.List>
              {apples.map(({ label, value }) => (
                <Select.Item key={label} value={value}>
                  <Select.Title>
                    <BowlFoodIcon />
                    {label}
                  </Select.Title>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select>
        <p className="style-text-default-0">Selected value: {selected ?? 'none'}</p>
      </div>
    )
  },
})
