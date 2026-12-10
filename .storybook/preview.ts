import addonA11y from '@storybook/addon-a11y'
import addonDocs from '@storybook/addon-docs'

import '@/styles/output.css'
import { withThemeByDataAttribute } from '@storybook/addon-themes'
import { definePreview } from '@storybook/react-vite'

export default definePreview({
  decorators: [
    withThemeByDataAttribute({
      attributeName: 'data-theme',
      defaultTheme: 'dark',
      themes: { dark: 'dark', light: 'light' },
    }),
  ],
  parameters: {
    a11y: {
      test: 'error',
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    docs: {
      toc: true,
    },
    layout: 'centered',
    options: {
      storySort: {
        method: 'alphabetical',
      },
    },
  },
  tags: ['autodocs'],
  addons: [addonA11y(), addonDocs()],
})
