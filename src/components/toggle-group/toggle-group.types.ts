import type { ToggleGroup } from '@base-ui/react/toggle-group'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'

export const toggleGroupVariants = cva(
  'group flex w-fit items-center justify-center gap-3xs rounded-full data-[orientation=vertical]:flex-col',
  {
    compoundVariants: [
      {
        className: 'p-3xs',
        size: 'small',
        variant: 'default',
      },
      {
        className: 'p-2xs',
        size: 'medium',
        variant: 'default',
      },
      {
        className: 'p-2xs',
        size: 'large',
        variant: 'default',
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
        ghost: 'bg-transparent',
      },
    },
  },
)

export type ToggleGroupProps = React.ComponentProps<typeof ToggleGroup> &
  VariantProps<typeof toggleGroupVariants>
