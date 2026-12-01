import type { Separator as BaseSeparator } from '@base-ui/react/separator'
import type { useRender } from '@base-ui/react/use-render'
import { cva } from 'class-variance-authority'
import type { VariantProps } from 'class-variance-authority'

export const buttonGroupVariants = cva(
  'isolate flex w-fit items-stretch [&:has(>[data-slot=button-group])]:gap-xs [&>*]:focus-within:relative [&>*]:focus-within:z-20 [&>*]:hover:relative [&>*]:hover:z-10',
  {
    compoundVariants: [
      {
        className:
          '[&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:inset-s-0 [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:top-1/4 [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:h-1/2 [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:w-px [&>[data-slot=button]:not(:first-child)]:border-s-0 [&>[data-slot=button]:not(:last-child)]:border-e-0',
        orientation: 'horizontal',
        separator: true,
      },
      {
        className:
          '[&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:inset-s-1/4 [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:top-px [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:h-px [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:w-1/2 [&>[data-slot=button]:not(:first-child)]:border-t-0 [&>[data-slot=button]:not(:last-child)]:border-b-0',
        orientation: 'vertical',
        separator: true,
      },
    ],
    defaultVariants: {
      orientation: 'horizontal',
      separator: true,
    },
    variants: {
      orientation: {
        horizontal:
          '[&>:not([data-slot=button-group]):not(:first-child)]:rounded-s-none [&>:not([data-slot=button-group]):not(:last-child)]:rounded-e-none [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:-ms-px',
        vertical:
          'flex-col [&>:not([data-slot=button-group]):not(:first-child)]:rounded-t-none [&>:not([data-slot=button-group]):not(:last-child)]:rounded-b-none [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:-mt-px',
      },
      separator: {
        false: '',
        true: "[&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:relative [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:pointer-events-none [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:absolute [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:z-15 [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:bg-[color-mix(in_srgb,currentColor_15%,transparent)] [&>:not([data-slot=button-group]):not([data-slot=button-group-separator])+*:not([data-slot=button-group]):not([data-slot=button-group-separator])]:before:content-['']",
      },
    },
  },
)

export type ButtonGroupProps = React.ComponentProps<'div'> &
  VariantProps<typeof buttonGroupVariants>
export type ButtonGroupDividerProps = React.ComponentProps<typeof BaseSeparator>
export type ButtonGroupTextProps = useRender.ComponentProps<'div'>
