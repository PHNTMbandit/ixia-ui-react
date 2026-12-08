import type { Toolbar as BaseToolbar } from '@base-ui/react/toolbar'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'

import type { ButtonProps } from '../button/button.types'
import type { ToggleProps } from '../toggle/toggle.types'

const toolbarVariants = cva(
    'group flex w-fit items-center gap-3xs rounded-full data-[orientation=vertical]:flex-col',
    {
      compoundVariants: [
        {
          className: 'p-3xs',
          size: 'small',
          variant: ['default', 'elevated'],
        },
        {
          className: 'p-2xs',
          size: ['medium', 'large'],
          variant: ['default', 'elevated'],
        },
      ],
      defaultVariants: {
        size: 'medium',
        variant: 'default',
      },
      variants: {
        size: {
          large: '',
          medium: '',
          small: '',
        },
        variant: {
          default: 'bg-neutral-container',
          elevated: 'bg-surface-2 shadow-xs',
          ghost: 'bg-transparent',
        },
      },
    },
  ),
  toolbarGroupVariants = cva(
    'flex items-center gap-3xs data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch',
  ),
  toolbarSeparatorVariants = cva(
    'shrink-0 self-stretch rounded-full bg-neutral-border data-[orientation=horizontal]:h-px data-[orientation=vertical]:w-px',
  )

type ToolbarProps = Omit<React.ComponentProps<typeof BaseToolbar.Root>, 'className'> &
  VariantProps<typeof toolbarVariants> & {
    className?: string
  }
type ToolbarGroupProps = Omit<React.ComponentProps<typeof BaseToolbar.Group>, 'className'> & {
  className?: string
}
type ToolbarButtonProps = Omit<
  React.ComponentProps<typeof BaseToolbar.Button>,
  'className' | 'render'
> &
  Pick<ButtonProps, 'size' | 'tone' | 'variant'> & {
    className?: string
  }
type ToolbarToggleProps = Omit<ToggleProps, 'render'>
type ToolbarLinkProps = Omit<
  React.ComponentProps<typeof BaseToolbar.Link>,
  'className' | 'render'
> &
  Pick<ButtonProps, 'size' | 'tone'> & {
    className?: string
  }
type ToolbarSeparatorProps = Omit<
  React.ComponentProps<typeof BaseToolbar.Separator>,
  'className'
> & {
  className?: string
}

export { toolbarGroupVariants, toolbarSeparatorVariants, toolbarVariants }
export type {
  ToolbarProps,
  ToolbarGroupProps,
  ToolbarButtonProps,
  ToolbarToggleProps,
  ToolbarLinkProps,
  ToolbarSeparatorProps,
}
