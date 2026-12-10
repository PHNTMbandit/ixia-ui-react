import { CodeIcon, EyeIcon } from '@phosphor-icons/react'
import type { StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { expect, within } from 'storybook/test'

import preview from '#.storybook/preview'

import { Button } from '../button'
import { Tabs } from './index'

const meta = preview.meta({
  argTypes: {
    fill: {
      control: 'boolean',
      description: 'Whether tabs should fill available width.',
      table: {
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    showBorder: {
      control: 'boolean',
      description: 'Whether underline tabs show a bottom border.',
      table: {
        defaultValue: { summary: 'true' },
        type: { summary: 'boolean' },
      },
    },
    size: {
      control: { type: 'inline-radio' },
      description: 'Size of the tabs and indicator.',
      options: ['small', 'medium', 'large'],
      table: {
        defaultValue: { summary: 'medium' },
        type: { summary: 'small | medium | large' },
      },
    },
    tone: {
      control: { type: 'inline-radio' },
      description: 'Color tone of the tabs.',
      options: ['brand', 'accent', 'neutral', 'error', 'info', 'success', 'warning'],
      table: {
        defaultValue: { summary: 'brand' },
        type: { summary: 'brand | accent | neutral | error | info | success | warning' },
      },
    },
    variant: {
      control: { type: 'inline-radio' },
      description: 'Visual style of the tabs list.',
      options: ['default', 'ghost', 'underline'],
      table: {
        defaultValue: { summary: 'default' },
        type: { summary: 'default | ghost | underline' },
      },
    },
  },
  args: {
    fill: true,
    size: 'medium',
    variant: 'default',
  },
  component: Tabs,
  parameters: {
    docs: {
      description: {
        component:
          'The Tabs component allows users to navigate between different sections of content within the same context. Each tab corresponds to a panel that displays related information when selected.',
      },
      subtitle: 'A component for organizing content into separate views',
    },
  },
  subcomponents: {
    TabsIndicator: Tabs.Indicator,
    TabsList: Tabs.List,
    TabsPanel: Tabs.Panel,
    TabsTab: Tabs.Tab,
  },
  title: 'Components/Tabs',
})

type Story = StoryObj<typeof Tabs>

const BasicTemplate = (args: Story['args']) => (
  <div className="w-[500px]">
    <Tabs defaultValue="overview" {...args}>
      <Tabs.List>
        <Tabs.Tab value="overview">Overview</Tabs.Tab>
        <Tabs.Tab value="details">Details</Tabs.Tab>
        <Tabs.Tab value="activity">Activity</Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="overview" className="rounded-md border border-surface-3 bg-surface p-md">
        <p className="style-text-prose-0 text-on-surface">Overview content for this workspace.</p>
      </Tabs.Panel>
      <Tabs.Panel value="details" className="rounded-md border border-surface-3 bg-surface p-md">
        <p className="style-text-prose-0 text-on-surface">Detailed metadata and settings.</p>
      </Tabs.Panel>
      <Tabs.Panel value="activity" className="rounded-md border border-surface-3 bg-surface p-md">
        <p className="style-text-prose-0 text-on-surface">Recent activity appears here.</p>
      </Tabs.Panel>
    </Tabs>
  </div>
)

export const Playground = meta.story({
  render: (args) => BasicTemplate(args),
})

export const VariantDefault = meta.story({
  args: {
    fill: true,
    variant: 'default',
  },
  render: (args) => BasicTemplate(args),
})

export const VariantUnderline = meta.story({
  args: {
    fill: true,
    variant: 'underline',
  },
  play: async ({ canvas }) => {
    const list = canvas.getByRole('tablist').getBoundingClientRect(),
      lastTab = canvas.getAllByRole('tab').at(-1)!.getBoundingClientRect()

    await expect(lastTab.right).toBeCloseTo(list.right, 0)
  },
  render: (args) => BasicTemplate(args),
})

function UnderlineBorderExample() {
  const [showBorder, setShowBorder] = useState(false),
    borderOptions = [{ id: 'default' }, { id: 'controlled', showBorder }]

  return (
    <div className="w-[500px] space-y-md">
      <Button onClick={() => setShowBorder((value) => !value)}>Toggle underline border</Button>
      {(['small', 'medium', 'large'] as const).map((size) => (
        <section className="space-y-xs" key={size}>
          <h3 className="style-text-strong-0 capitalize">{size}</h3>
          {borderOptions.map(({ id, ...options }) => (
            <Tabs
              key={id}
              defaultValue="first"
              variant="underline"
              size={size}
              data-testid={`${size}-${id}`}
              {...options}
            >
              <Tabs.List>
                <Tabs.Tab value="first">First</Tabs.Tab>
                <Tabs.Tab value="second">Second</Tabs.Tab>
              </Tabs.List>
            </Tabs>
          ))}
        </section>
      ))}
      <Tabs defaultValue="first" variant="ghost" showBorder={showBorder} data-testid="ghost">
        <Tabs.List>
          <Tabs.Tab value="first">First</Tabs.Tab>
          <Tabs.Tab value="second">Second</Tabs.Tab>
        </Tabs.List>
      </Tabs>
    </div>
  )
}

export const UnderlineBorder = meta.story({
  parameters: {
    docs: {
      description: {
        story:
          'Underline tabs show a bottom border by default. Set `showBorder={false}` to hide it without hiding the active-tab indicator.',
      },
    },
  },
  render: () => <UnderlineBorderExample />,
  play: async ({ canvas, userEvent }) => {
    const expectBorder = async (root: HTMLElement, width: string) => {
        const list = within(root).getByRole('tablist')

        await expect(getComputedStyle(list).borderBottomWidth).toBe(width)
        await expect(list.querySelector('[role="presentation"]')).toBeInTheDocument()
        await expect(root).not.toHaveAttribute('showborder')
      },
      expectBorders = async (controlledWidth: string) => {
        for (const size of ['small', 'medium', 'large']) {
          await expectBorder(canvas.getByTestId(`${size}-default`), '1px')
          await expectBorder(canvas.getByTestId(`${size}-controlled`), controlledWidth)
        }
        await expectBorder(canvas.getByTestId('ghost'), '0px')
      },
      toggle = canvas.getByRole('button', { name: 'Toggle underline border' })

    await expectBorders('0px')
    const secondTab = within(canvas.getByTestId('medium-controlled')).getByRole('tab', {
      name: 'Second',
    })
    await userEvent.click(secondTab)
    await expect(secondTab).toHaveAttribute('aria-selected', 'true')

    await userEvent.click(toggle)
    await expectBorders('1px')
    await expect(secondTab).toHaveAttribute('aria-selected', 'true')

    await userEvent.click(toggle)
    await expectBorders('0px')
    await expect(secondTab).toHaveAttribute('aria-selected', 'true')
  },
})

export const VariantGhost = meta.story({
  args: {
    fill: true,
    variant: 'ghost',
  },
  render: (args) => BasicTemplate(args),
})

export const BehaviorFitContent = meta.story({
  args: {
    fill: false,
    variant: 'default',
  },
  render: (args) => BasicTemplate(args),
})

export const CompositionPreviewCode = meta.story({
  args: {
    fill: false,
    variant: 'default',
  },
  render: (args) => (
    <div className="w-[500px]">
      <Tabs defaultValue="preview" {...args}>
        <Tabs.List>
          <Tabs.Tab value="preview">
            <EyeIcon weight="bold" />
            Preview
          </Tabs.Tab>
          <Tabs.Tab value="code">
            <CodeIcon weight="bold" />
            Code
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="preview" className="rounded-md border border-surface-3 bg-surface p-md">
          <p className="style-text-prose-0">Live component preview area.</p>
        </Tabs.Panel>
        <Tabs.Panel value="code" className="rounded-md border border-surface-3 bg-surface p-md">
          <pre className="overflow-x-auto style-text-default--1 text-on-surface-muted">
            {`<Tabs defaultValue="preview">
  <TabsList>
    <TabsTab value="preview">Preview</TabsTab>
    <TabsTab value="code">Code</TabsTab>
    <TabsIndicator />
  </TabsList>
</Tabs>`}
          </pre>
        </Tabs.Panel>
      </Tabs>
    </div>
  ),
})

export const CompositionSettingsPage = meta.story({
  args: {
    fill: false,
    variant: 'underline',
  },
  play: async ({ canvas }) => {
    const tablist = canvas.getByRole('tablist'),
      list = tablist.getBoundingClientRect(),
      lastTab = canvas.getAllByRole('tab').at(-1)!.getBoundingClientRect()

    await expect(lastTab.right).toBeLessThan(list.right)
    await expect(getComputedStyle(tablist).borderBottomWidth).not.toBe('0px')
  },
  render: (args) => (
    <div className="w-[500px] space-y-md rounded-lg border border-surface-3 bg-surface p-md">
      <header>
        <h3 className="style-text-strong-2">Workspace Settings</h3>
        <p className="style-text-prose--1 text-on-surface-variant">
          Manage access, billing, and notifications.
        </p>
      </header>
      <Tabs defaultValue="general" {...args}>
        <Tabs.List>
          <Tabs.Tab value="general">General</Tabs.Tab>
          <Tabs.Tab value="members">Members</Tabs.Tab>
          <Tabs.Tab value="billing">Billing</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel
          value="general"
          className="rounded-md border border-surface-3 bg-surface-2 p-md"
        >
          <p className="style-text-prose-0">Workspace name, URL and locale preferences.</p>
        </Tabs.Panel>
        <Tabs.Panel
          value="members"
          className="rounded-md border border-surface-3 bg-surface-2 p-md"
        >
          <p className="style-text-prose-0">Invite and manage team member permissions.</p>
        </Tabs.Panel>
        <Tabs.Panel
          value="billing"
          className="rounded-md border border-surface-3 bg-surface-2 p-md"
        >
          <p className="style-text-prose-0">Plans, invoices and payment methods.</p>
        </Tabs.Panel>
      </Tabs>
    </div>
  ),
})

export const AllSizes = meta.story({
  args: {
    variant: 'default',
  },
  render: (args) => (
    <div className="w-[500px] space-y-md rounded-lg border border-surface-3 bg-surface p-md">
      {(['small', 'medium', 'large'] as const).map((size) => (
        <section className="space-y-xs" key={size}>
          <h3 className="style-text-strong-0 capitalize">{size}</h3>
          <Tabs defaultValue="general" {...args} size={size}>
            <Tabs.List>
              <Tabs.Tab value="general">General</Tabs.Tab>
              <Tabs.Tab value="members">Members</Tabs.Tab>
              <Tabs.Tab value="billing">Billing</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel
              value="general"
              className="rounded-md border border-surface-3 bg-surface-2 p-md"
            >
              <p className="style-text-prose-0">Workspace name, URL and locale preferences.</p>
            </Tabs.Panel>
            <Tabs.Panel
              value="members"
              className="rounded-md border border-surface-3 bg-surface-2 p-md"
            >
              <p className="style-text-prose-0">Invite and manage team member permissions.</p>
            </Tabs.Panel>
            <Tabs.Panel
              value="billing"
              className="rounded-md border border-surface-3 bg-surface-2 p-md"
            >
              <p className="style-text-prose-0">Plans, invoices and payment methods.</p>
            </Tabs.Panel>
          </Tabs>
        </section>
      ))}
    </div>
  ),
})
