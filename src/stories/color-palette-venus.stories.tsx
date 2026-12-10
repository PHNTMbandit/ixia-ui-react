import preview from '#.storybook/preview'

import '@/styles/themes/venus.css'

import {
  AccessibilityMatrixView,
  matrixParameters,
  SemanticTokensView,
} from './color-palette.shared'

const meta = preview.meta({
  title: 'Color Palette/Themes/Venus',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "Alternative theme inspired by Ixia 'Venus': orchid-magenta brand with a leaf-emerald accent. Apply with data-brand='venus' after importing styles/themes/venus.css.",
      },
    },
  },
})

export const SemanticTokens = meta.story({
  render: () => <SemanticTokensView brand="venus" />,
})

export const AccessibilityMatrix = meta.story({
  parameters: matrixParameters,
  render: () => <AccessibilityMatrixView brand="venus" />,
})
