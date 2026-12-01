import type { ButtonGroupProps } from '../button-group/button-group.types'
import type { ButtonProps } from './button.types'

type AssertNever<Value extends never> = Value
type Differences<Actual, Expected> = Exclude<Actual, Expected> | Exclude<Expected, Actual>

type ButtonVariantContract = AssertNever<
  Differences<
    NonNullable<ButtonProps['variant']>,
    'elevated' | 'fill' | 'ghost' | 'link' | 'outline' | 'secondary'
  >
>

type ButtonGroupLayoutContract = AssertNever<
  Extract<keyof ButtonGroupProps, 'size' | 'tone' | 'variant'>
>

export type { ButtonGroupLayoutContract, ButtonVariantContract }
