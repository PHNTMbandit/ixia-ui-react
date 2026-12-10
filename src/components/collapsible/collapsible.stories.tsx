import preview from '#.storybook/preview'

import { Collapsible } from './index'

const meta = preview.meta({
  component: Collapsible,
  parameters: {
    docs: {
      description: {
        component:
          'The Collapsible component is used to create collapsible sections of content. It typically consists of a trigger that can be clicked to expand or collapse the content.',
      },
      subtitle: 'Collapsibles are used to hide and show content.',
    },
  },
  render: (args) => (
    <Collapsible {...args} className={'w-[200px]'}>
      <Collapsible.Trigger>Toggle Content</Collapsible.Trigger>
      <Collapsible.Panel>
        <div>alien-bean-pasta</div>
        <div>wild-irish-burrito</div>
        <div>horse-battery-staple</div>
      </Collapsible.Panel>
    </Collapsible>
  ),
  subcomponents: {
    CollapsiblePanel: Collapsible.Panel,
    CollapsibleTrigger: Collapsible.Trigger,
  },
  title: 'Components/Collapsible',
})

export const Playground = meta.story()

export const Ghost = meta.story({
  name: 'Tone / Ghost',
  render: (args) => (
    <Collapsible {...args}>
      <Collapsible.Trigger variant="ghost">Toggle Content</Collapsible.Trigger>
      <Collapsible.Panel>
        <div>alien-bean-pasta</div>
        <div>wild-irish-burrito</div>
        <div>horse-battery-staple</div>
      </Collapsible.Panel>
    </Collapsible>
  ),
})

export const Elevated = meta.story({
  name: 'Tone / Elevated',
  render: (args) => (
    <Collapsible {...args}>
      <Collapsible.Trigger variant="elevated">Toggle Content</Collapsible.Trigger>
      <Collapsible.Panel>
        <div>alien-bean-pasta</div>
        <div>wild-irish-burrito</div>
        <div>horse-battery-staple</div>
      </Collapsible.Panel>
    </Collapsible>
  ),
})

export const Outline = meta.story({
  name: 'Tone / Outlined',
  render: (args) => (
    <Collapsible {...args}>
      <Collapsible.Trigger variant="outline">Toggle Content</Collapsible.Trigger>
      <Collapsible.Panel>
        <div>alien-bean-pasta</div>
        <div>wild-irish-burrito</div>
        <div>horse-battery-staple</div>
      </Collapsible.Panel>
    </Collapsible>
  ),
})
