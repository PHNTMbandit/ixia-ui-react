import { CaretUpDownIcon, CheckIcon, SealCheckIcon } from '@phosphor-icons/react'

import preview from '#.storybook/preview'

import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from '../avatar'
import { Button } from '../button'
import { Popover, PopoverDescription, PopoverPanel, PopoverTitle, PopoverTrigger } from '../popover'
import { Profile } from './index'

const meta = preview.meta({
  component: Profile,
  parameters: {
    docs: {
      description: {
        component:
          'The Profile component combines avatar, user identity text, and optional right-side actions. It is optimized for account menus, sidebars, and header controls. Compose with `Avatar`, `AvatarBadge`, `ProfileContent`, `ProfileName`, and `ProfileSubname` for full control over layout and styling.',
      },
      subtitle: 'A profile identity row with avatar, content, and optional actions.',
    },
  },
  render: (args) => (
    <Profile {...args}>
      <Avatar>
        <AvatarFallback>DP</AvatarFallback>
        <AvatarImage src={'https://github.com/shadcn.png'} alt={'Profile Image'} />
      </Avatar>
      <Profile.Content>
        <Profile.Name>Domenic Pittari</Profile.Name>
        <Profile.Subname>dom.pittari@gmail.com</Profile.Subname>
      </Profile.Content>
    </Profile>
  ),
  title: 'Components/Profile',
})

export const Playground = meta.story({
  parameters: {
    docs: {
      description: {
        story:
          'Use controls to explore profile display variants and built-in avatar badge settings.',
      },
    },
  },
})

export const Default = meta.story({
  name: 'State / Default',
})

export const WithoutImage = meta.story({
  name: 'State / Fallback Initials',
  parameters: {
    docs: {
      description: {
        story: 'When no image URL is provided, initials are generated automatically from the name.',
      },
    },
  },
  render: (args) => (
    <Profile {...args}>
      <Avatar>
        <AvatarFallback>DP</AvatarFallback>
      </Avatar>
      <Profile.Content>
        <Profile.Name>Domenic Pittari</Profile.Name>
        <Profile.Subname>dom.pittari@gmail.com</Profile.Subname>
      </Profile.Content>
    </Profile>
  ),
})

export const WithBadgeDot = meta.story({
  name: 'Badge / Dot',
  parameters: {
    docs: {
      description: {
        story: 'Enable a simple status dot badge without additional content.',
      },
    },
  },
  render: (args) => (
    <Profile {...args}>
      <Avatar>
        <AvatarFallback>DP</AvatarFallback>
        <AvatarImage src="" alt="Profile Image" />
        <AvatarBadge tone="success" />
      </Avatar>
      <Profile.Content>
        <Profile.Name>Domenic Pittari</Profile.Name>
        <Profile.Subname>dom.pittari@gmail.com</Profile.Subname>
      </Profile.Content>
    </Profile>
  ),
})

export const WithBadgeIcon = meta.story({
  name: 'Badge / Icon',
  parameters: {
    docs: {
      description: {
        story: 'Use icon content to communicate role or priority directly on the avatar badge.',
      },
    },
  },
  render: (args) => (
    <Profile {...args}>
      <Avatar>
        <AvatarFallback>DP</AvatarFallback>
        <AvatarImage src="" alt="Profile Image" />
        <AvatarBadge tone="success">
          <CheckIcon weight="bold" />
        </AvatarBadge>
      </Avatar>
      <Profile.Content>
        <Profile.Name>Domenic Pittari</Profile.Name>
        <Profile.Subname>dom.pittari@gmail.com</Profile.Subname>
      </Profile.Content>
    </Profile>
  ),
})

export const AsButton = meta.story({
  name: 'Composition / In Popover Trigger',
  render: (args) => (
    <Popover>
      <PopoverTrigger>
        <Button variant="ghost" tone="neutral" size="large">
          <Profile {...args} className="w-[400px]">
            <Avatar>
              <AvatarFallback>DP</AvatarFallback>
              <AvatarImage src="" alt="Profile Image" />
              <AvatarBadge tone="success">
                <CheckIcon weight="bold" />
              </AvatarBadge>
            </Avatar>
            <Profile.Content>
              <Profile.Name>Domenic Pittari</Profile.Name>
              <Profile.Subname>dom.pittari@gmail.com</Profile.Subname>
            </Profile.Content>
            <Profile.Action>
              <CaretUpDownIcon />
            </Profile.Action>
          </Profile>
        </Button>
      </PopoverTrigger>
      <PopoverPanel side="top">
        <PopoverTitle>Profile Options</PopoverTitle>
        <PopoverDescription>View your profile, settings, or log out.</PopoverDescription>
      </PopoverPanel>
    </Popover>
  ),
})

export const VerifiedAccount = meta.story({
  name: 'Composition / Verified Account',
  render: (args) => (
    <Profile {...args}>
      <Avatar>
        <AvatarFallback>DP</AvatarFallback>
        <AvatarImage src="" alt="Profile Image" />
        <AvatarBadge tone="success">
          <CheckIcon weight="bold" />
        </AvatarBadge>
      </Avatar>
      <Profile.Content>
        <Profile.Name>
          Domenic Pittari
          <SealCheckIcon weight="fill" className="text-success-default" />
        </Profile.Name>
        <Profile.Subname>dom.pittari@gmail.com</Profile.Subname>
      </Profile.Content>
    </Profile>
  ),
})
