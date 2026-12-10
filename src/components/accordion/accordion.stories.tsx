import {
  BellIcon,
  CaretDownIcon,
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon,
} from '@phosphor-icons/react'
import { expect } from 'storybook/test'

import preview from '#.storybook/preview'

import {
  Accordion,
  AccordionExpandIcon,
  AccordionHeader,
  AccordionHeaderContent,
  AccordionIcon,
  AccordionItem,
  AccordionPanel,
  AccordionSubtitle,
  AccordionTitle,
} from './index'

const TONE_ICONS = {
    accent: <BellIcon weight="duotone" />,
    brand: <InfoIcon weight="duotone" />,
    error: <XCircleIcon weight="duotone" />,
    info: <InfoIcon weight="duotone" />,
    neutral: <InfoIcon weight="duotone" />,
    success: <CheckCircleIcon weight="duotone" />,
    warning: <WarningIcon weight="duotone" />,
  },
  TONE_CONTENT: Record<string, { title: string; subtitle: string; body: string }> = {
    accent: {
      body: 'Discover the latest features and improvements in this release. This section highlights notable changes and enhancements that improve the overall user experience.',
      subtitle: 'Check out this new update',
      title: 'Highlighted Feature',
    },
    brand: {
      body: 'This section contains important brand-related information, including color usage, typography standards, and logo guidelines to ensure a consistent visual identity.',
      subtitle: 'Core brand guidelines and assets',
      title: 'Brand Information',
    },
    error: {
      body: 'An error occurred while processing your request. Please review the details below and take the appropriate action to resolve the issue before continuing.',
      subtitle: 'Something went wrong',
      title: 'Error Details',
    },
    info: {
      body: 'This section provides additional context and background information. Expanding this panel will give you a deeper understanding of the subject matter.',
      subtitle: 'Learn more about this topic',
      title: 'Additional Information',
    },
    neutral: {
      body: 'This section provides general context and supplementary information. It is intended for neutral, non-critical content that supports the main content of the page.',
      subtitle: 'Background context and details',
      title: 'General Information',
    },
    success: {
      body: 'The operation completed successfully. All changes have been persisted and will take effect immediately. No further action is required on your part.',
      subtitle: 'Your changes have been saved',
      title: 'Action Completed',
    },
    warning: {
      body: 'This action may have significant consequences. Please read the following information carefully before proceeding to ensure you understand the potential impact.',
      subtitle: 'Review before continuing',
      title: 'Proceed with Caution',
    },
  },
  TONES = ['brand', 'accent', 'neutral', 'error', 'info', 'success', 'warning'] as const

type Tone = (typeof TONES)[number]

const SingleItem = ({ tone = 'brand' }: { tone?: Tone }) => {
    const { title, subtitle, body } = TONE_CONTENT[tone]
    return (
      <Accordion.Item tone={tone}>
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>{TONE_ICONS[tone]}</Accordion.Icon>
            <Accordion.Title>{title}</Accordion.Title>
            <Accordion.Subtitle>{subtitle}</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>{body}</Accordion.Panel>
      </Accordion.Item>
    )
  },
  AllTonesItems = () => (
    <>
      {TONES.map((tone) => (
        <SingleItem key={tone} tone={tone} />
      ))}
    </>
  )

const meta = preview.meta({
  argTypes: {
    disabled: {
      control: 'boolean',
    },
    size: {
      control: 'select',
      options: ['small', 'medium', 'large'],
    },
    tone: {
      control: 'select',
      options: TONES,
    },
  },
  args: {
    disabled: false,
    size: 'medium',
    tone: 'brand',
  },
  component: Accordion.Item,
  parameters: {
    docs: {
      description: {
        component:
          'The Accordion component displays collapsible content panels. Items support multiple tones (`brand`, `accent`, `neutral`, `error`, `info`, `success`, `warning`) and two layout variants (`surface`, `ghost`). Multiple panels can optionally be open at once via the `multiple` prop on the root.',
      },
      subtitle: 'A vertically stacked set of interactive headings that reveal associated content.',
    },
  },
  render: (args) => (
    <Accordion className="w-[520px]">
      <Accordion.Item {...args}>
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>
              <InfoIcon weight="duotone" />
            </Accordion.Icon>
            <Accordion.Title>Accordion Item</Accordion.Title>
            <Accordion.Subtitle>A brief description of this section</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>
          Expand this panel to reveal additional content. You can place any content here, including
          text, images, or other components.
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  subcomponents: {
    Accordion,
    AccordionItem,
    AccordionHeader,
    AccordionHeaderContent,
    AccordionExpandIcon,
    AccordionPanel,
    AccordionSubtitle,
    AccordionTitle,
    AccordionIcon,
  },
  title: 'Components/Accordion',
})

export const Brand = meta.story({
  args: { tone: 'brand' },
})

export const Accent = meta.story({
  args: { tone: 'accent' },
})

export const Neutral = meta.story({
  args: { tone: 'neutral' },
})

export const Error = meta.story({
  args: { tone: 'error' },
})

export const Info = meta.story({
  args: { tone: 'info' },
})

export const Success = meta.story({
  args: { tone: 'success' },
})

export const Warning = meta.story({
  args: { tone: 'warning' },
})

export const Surface = meta.story({
  render: () => (
    <Accordion className="w-[520px]" variant="surface">
      <AllTonesItems />
    </Accordion>
  ),
})

export const Ghost = meta.story({
  render: () => (
    <Accordion className="w-[520px]" variant="ghost">
      <AllTonesItems />
    </Accordion>
  ),
})

export const Multiple = meta.story({
  render: () => (
    <Accordion className="w-[520px]" multiple>
      <SingleItem tone="brand" />
      <SingleItem tone="accent" />
      <SingleItem tone="success" />
    </Accordion>
  ),
})

export const Nested = meta.story({
  render: () => (
    <Accordion className="w-[520px]">
      <Accordion.Item tone="brand">
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>
              <InfoIcon weight="duotone" />
            </Accordion.Icon>
            <Accordion.Title>Parent Accordion Item</Accordion.Title>
            <Accordion.Subtitle>Expand to reveal a nested accordion</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>
          <Accordion variant="ghost" multiple>
            <SingleItem tone="info" />
            <SingleItem tone="warning" />
            <SingleItem tone="success" />
          </Accordion>
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item tone="neutral">
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>
              <InfoIcon weight="duotone" />
            </Accordion.Icon>
            <Accordion.Title>Sibling Parent Item</Accordion.Title>
            <Accordion.Subtitle>Regular parent accordion content</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>
          This is a standard panel next to the nested example for quick comparison.
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
})

export const Disabled = meta.story({
  args: { disabled: true },
})

export const WithoutSubtitle = meta.story({
  render: () => (
    <Accordion className="w-[520px]">
      {TONES.map((tone) => (
        <Accordion.Item key={tone} tone={tone}>
          <Accordion.Header>
            <Accordion.HeaderContent>
              <Accordion.Icon>{TONE_ICONS[tone]}</Accordion.Icon>
              <Accordion.Title>{TONE_CONTENT[tone].title}</Accordion.Title>
            </Accordion.HeaderContent>
            <Accordion.ExpandIcon>
              <CaretDownIcon weight="bold" />
            </Accordion.ExpandIcon>
          </Accordion.Header>
          <Accordion.Panel>{TONE_CONTENT[tone].body}</Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  ),
})

export const WithoutSeparators = meta.story({
  render: () => (
    <Accordion className="w-[520px]" withSeparator={false}>
      <AllTonesItems />
    </Accordion>
  ),
})

export const AllTones = meta.story({
  render: () => (
    <Accordion className="w-[520px]">
      <AllTonesItems />
    </Accordion>
  ),
})

export const AllSizes = meta.story({
  render: () => (
    <Accordion className="w-[520px]">
      <Accordion.Item size="small" tone="brand">
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>{TONE_ICONS['brand']}</Accordion.Icon>
            <Accordion.Title>Small Accordion Item</Accordion.Title>
            <Accordion.Subtitle>This is a small accordion item</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>Content for the small accordion item.</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item size="medium" tone="brand">
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>{TONE_ICONS['brand']}</Accordion.Icon>
            <Accordion.Title>Medium Accordion Item</Accordion.Title>
            <Accordion.Subtitle>This is a medium accordion item</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>Content for the medium accordion item.</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item size="large" tone="brand">
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>{TONE_ICONS['brand']}</Accordion.Icon>
            <Accordion.Title>Large Accordion Item</Accordion.Title>
            <Accordion.Subtitle>This is a large accordion item</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>Content for the large accordion item.</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
})

export const NoIcon = meta.story({
  render: () => (
    <Accordion className="w-[520px]">
      <Accordion.Item tone="brand">
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Title>Accordion Item Without Icon</Accordion.Title>
            <Accordion.Subtitle>This item has no icon in the header</Accordion.Subtitle>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>Content for the accordion item without an icon.</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
})

export const IconSizing = meta.story({
  name: 'Icon / Sizing and Override',
  render: () => (
    <Accordion className="w-[520px]">
      {(['small', 'medium', 'large'] as const).map((size) => (
        <Accordion.Item key={size} size={size} tone="brand" data-testid={size}>
          <Accordion.Header>
            <Accordion.HeaderContent>
              <Accordion.Icon>{TONE_ICONS['brand']}</Accordion.Icon>
              <Accordion.Title>{size} item</Accordion.Title>
            </Accordion.HeaderContent>
            <Accordion.ExpandIcon>
              <CaretDownIcon weight="bold" />
            </Accordion.ExpandIcon>
          </Accordion.Header>
          <Accordion.Panel>Content</Accordion.Panel>
        </Accordion.Item>
      ))}
      <Accordion.Item tone="brand" data-testid="override">
        <Accordion.Header>
          <Accordion.HeaderContent>
            <Accordion.Icon>
              <InfoIcon weight="duotone" className="size-xs" />
            </Accordion.Icon>
            <Accordion.Title>override item</Accordion.Title>
          </Accordion.HeaderContent>
          <Accordion.ExpandIcon>
            <CaretDownIcon weight="bold" className="size-xs" />
          </Accordion.ExpandIcon>
        </Accordion.Header>
        <Accordion.Panel>Content</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
  play: async ({ canvas }) => {
    const measure = (testId: string) => {
      const item = canvas.getByTestId(testId),
        icon = item.querySelector('[data-slot="accordion-icon"] svg')!.getBoundingClientRect(),
        expand = item
          .querySelector('[data-slot="accordion-down-icon"] svg')!
          .getBoundingClientRect(),
        header = item.querySelector('button')!.getBoundingClientRect()

      return { expand, header, icon }
    }

    const small = measure('small'),
      medium = measure('medium'),
      large = measure('large'),
      override = measure('override')

    await expect(small.icon.width).toBeLessThan(medium.icon.width)
    await expect(medium.icon.width).toBeLessThan(large.icon.width)
    await expect(small.expand.width).toBeLessThan(medium.expand.width)
    await expect(medium.expand.width).toBeLessThan(large.expand.width)

    const reference = document.createElement('div')
    reference.style.width = 'var(--spacing-xs)'
    document.body.append(reference)
    const xs = reference.getBoundingClientRect().width
    reference.remove()

    await expect(override.icon.width).toBeCloseTo(xs, 1)
    await expect(override.expand.width).toBeCloseTo(xs, 1)
    await expect(override.icon.width).toBeLessThan(medium.icon.width)

    for (const { expand, header, icon } of [small, medium, large, override]) {
      const headerCenter = header.top + header.height / 2
      await expect(icon.top + icon.height / 2).toBeCloseTo(headerCenter, 0)
      await expect(expand.top + expand.height / 2).toBeCloseTo(headerCenter, 0)
    }
  },
})
