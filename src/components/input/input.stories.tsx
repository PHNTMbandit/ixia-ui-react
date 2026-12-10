import { expect, waitFor, within } from 'storybook/test'

import preview from '#.storybook/preview'

import { Input } from './input'

const meta = preview.meta({
  argTypes: {
    disabled: {
      control: 'boolean',
      description: 'Disables interaction and applies disabled styling.',
      table: {
        defaultValue: { summary: 'false' },
      },
    },
    size: {
      control: 'select',
      description: 'Adjusts the height, padding, and typography of the input.',
      options: ['small', 'medium', 'large'],
      table: {
        defaultValue: { summary: 'medium' },
      },
    },
    type: {
      control: 'select',
      description: 'Native input type.',
      options: ['text', 'email', 'password', 'search', 'url', 'tel', 'color'],
      table: {
        defaultValue: { summary: 'text' },
      },
    },
    variant: {
      control: 'select',
      description: 'Controls the visual surface style of the input.',
      options: ['primary', 'secondary', 'ghost', 'outline'],
      table: {
        defaultValue: { summary: 'primary' },
      },
    },
  },
  args: {
    disabled: false,
    placeholder: 'Enter text...',
    size: 'medium',
    type: 'text',
    variant: 'primary',
  },
  component: Input,
  parameters: {
    docs: {
      description: {
        component:
          'The Input component is a foundational form control for entering text and selecting colors. Text inputs and the regular color picker support `primary`, `secondary`, `ghost`, and `outline` visual variants, with borders for their boundaries and focus feedback. Text inputs also support invalid styling via `aria-invalid` and disabled states.',
      },
      subtitle: 'A versatile field for text and color input with built-in validation styling.',
    },
  },
  render: (args: React.ComponentProps<typeof Input>) => <Input {...args} id="input" />,
  title: 'Components/Input',
})

export const Playground = meta.story({
  name: 'Playground',
  parameters: {
    docs: {
      description: {
        story: 'Use controls to test all variants, input types, and disabled states interactively.',
      },
    },
  },
})

export const Primary = meta.story({
  args: {
    variant: 'primary',
  },
  name: 'Variant / Primary',
  parameters: {
    docs: {
      description: {
        story: 'Default elevated surface style. Ideal for standard forms and settings pages.',
      },
    },
  },
})

export const Secondary = meta.story({
  args: {
    variant: 'secondary',
  },
  name: 'Variant / Secondary',
  parameters: {
    docs: {
      description: {
        story: 'Lower-emphasis surface style. Useful on already-raised or dense layouts.',
      },
    },
  },
})

export const Ghost = meta.story({
  args: {
    variant: 'ghost',
  },
  name: 'Variant / Ghost',
  parameters: {
    docs: {
      description: {
        story: 'Transparent surface with hover, focus, and invalid-state feedback.',
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    if (args.variant !== 'ghost' || args.type !== 'text') {
      return
    }

    const input = within(canvasElement).getByRole('textbox')
    await expect(input).toHaveClass('bg-transparent', 'border-transparent')
    if (args.size === 'medium' || args.size === undefined) {
      await expect(input).toHaveClass('rounded-xl')
    }
    if (input.getAttribute('aria-invalid') !== 'true') {
      await expect(getComputedStyle(input).backgroundColor).toBe('rgba(0, 0, 0, 0)')
    }
  },
})

export const Outline = meta.story({
  args: {
    variant: 'outline',
  },
  name: 'Variant / Outline',
  parameters: {
    docs: {
      description: {
        story: 'Transparent surface with a visible border.',
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    if (args.variant !== 'outline' || args.type !== 'text' || args.disabled || args['aria-invalid'])
      return

    const input = within(canvasElement).getByRole('textbox'),
      swatch = canvasElement.ownerDocument.createElement('span')
    canvasElement.append(swatch)
    try {
      swatch.style.borderColor = 'var(--color-border)'
      await expect(getComputedStyle(input).borderWidth).toBe('1px')
      await expect(getComputedStyle(input).borderColor).toBe(getComputedStyle(swatch).borderColor)
      await expect(getComputedStyle(input).outlineStyle).toBe('none')

      input.focus()
      swatch.style.borderColor = 'var(--color-brand-border-strong)'
      await waitFor(() =>
        expect(getComputedStyle(input).borderColor).toBe(getComputedStyle(swatch).borderColor),
      )

      input.setAttribute('aria-invalid', 'true')
      swatch.style.borderColor = 'var(--color-error-border-strong)'
      await waitFor(() =>
        expect(getComputedStyle(input).borderColor).toBe(getComputedStyle(swatch).borderColor),
      )
    } finally {
      input.removeAttribute('aria-invalid')
      input.blur()
      swatch.remove()
    }
  },
})

export const Small = meta.story({
  args: {
    size: 'small',
  },
  name: 'Size / Small',
  parameters: {
    docs: {
      description: {
        story: 'Compact size for tight spaces or less critical inputs.',
      },
    },
  },
})

export const Medium = meta.story({
  args: {
    size: 'medium',
  },
  name: 'Size / Medium',
  parameters: {
    docs: {
      description: {
        story: 'Default size with balanced padding and typography for general use.',
      },
    },
  },
})

export const Large = meta.story({
  args: {
    size: 'large',
  },
  name: 'Size / Large',
  parameters: {
    docs: {
      description: {
        story: 'Larger size for emphasis or touch targets, such as on mobile.',
      },
    },
  },
})

export const Disabled = meta.story({
  args: {
    disabled: true,
    placeholder: 'Disabled input',
    variant: 'primary',
  },
  name: 'State / Disabled',
  parameters: {
    docs: {
      description: {
        story: 'Disabled state blocks interaction and visually communicates non-editability.',
      },
    },
  },
})

export const Error = meta.story({
  name: 'State / Invalid',
  parameters: {
    docs: {
      description: {
        story:
          'Setting `aria-invalid` triggers the component error style. Pair this with validation messaging in your form.',
      },
    },
  },
  render: (args) => (
    <form>
      <Input
        {...args}
        aria-invalid
        defaultValue="invalid@email"
        id="input-error"
        placeholder="Enter a valid email"
        type="email"
      />
    </form>
  ),
})

export const Color = meta.story({
  args: {
    type: 'color',
  },
  name: 'Type / Color Picker',
  parameters: {
    docs: {
      description: {
        story:
          'The color type uses a custom trigger UI while preserving native input behavior under the hood.',
      },
    },
  },
})

export const File = meta.story({
  name: 'Type / File',
  parameters: {
    docs: {
      description: {
        story: 'Input configured for file selection with the secondary variant.',
      },
    },
  },
  render: () => (
    <div className="flex w-[720px] flex-col gap-sm">
      <label className="style-text-default-0 text-on-surface" htmlFor="file-upload">
        Upload file
      </label>
      <Input
        id="file-upload"
        type="file"
        multiple
        variant="secondary"
        maxFiles={5}
        maxFileSize={3000}
        clearFilesLabel="Clear selected files"
        filesSelectedLabel={(count) => `${count} files selected`}
        fileUploadButtonLabel="Browse"
        maxFileSizeErrorLabel={(fileName, maxFileSize) =>
          `File "${fileName}" exceeds the maximum size of ${maxFileSize}.`
        }
        maxFilesErrorLabel={(maxFiles) => `You can only upload up to ${maxFiles} files.`}
        placeholder="Upload up to 5 files, each with a max size of 2MB."
      />
    </div>
  ),
})

export const FormRow = meta.story({
  name: 'Composition / Form Row',
  parameters: {
    docs: {
      description: {
        story: 'A realistic single-field form pattern with label and helper text.',
      },
    },
  },
  render: () => (
    <div className="flex w-[420px] flex-col gap-sm">
      <label className="style-text-default-0 text-on-surface" htmlFor="company-name">
        Company name
      </label>
      <Input id="company-name" placeholder="Acme Incorporated" variant="primary" />
      <p className="style-text-default--1 text-on-surface-variant">
        This name will be visible to workspace members.
      </p>
    </div>
  ),
})

export const SearchField = meta.story({
  name: 'Composition / Search Field',
  parameters: {
    docs: {
      description: {
        story: 'Input configured for search interactions with the secondary variant.',
      },
    },
  },
  render: () => (
    <div className="w-[420px]">
      <Input placeholder="Search projects, users, or tags" type="search" variant="secondary" />
    </div>
  ),
})

export const PasswordField = meta.story({
  name: 'Composition / Password Field',
  parameters: {
    docs: {
      description: {
        story: 'Input configured for password entry with the primary variant.',
      },
    },
  },
  render: () => (
    <div className="flex w-[420px] flex-col gap-sm">
      <label className="style-text-default-0 text-on-surface" htmlFor="password">
        Password
      </label>
      <Input id="password" placeholder="Enter your password" type="password" variant="primary" />
    </div>
  ),
})

export const EmailField = meta.story({
  name: 'Composition / Email Field',
  parameters: {
    docs: {
      description: {
        story: 'Input configured for email entry with the primary variant.',
      },
    },
  },
  render: () => (
    <div className="flex w-[420px] flex-col gap-sm">
      <label className="style-text-default-0 text-on-surface" htmlFor="email">
        Email address
      </label>
      <Input id="email" placeholder="Enter your email" type="email" variant="primary" />
    </div>
  ),
})
