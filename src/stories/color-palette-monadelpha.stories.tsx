import preview from '#.storybook/preview'

import '@/styles/themes/monadelpha.css'

import {
  AccessibilityMatrixView,
  matrixParameters,
  SemanticTokensView,
} from './color-palette.shared'

const meta = preview.meta({
  title: 'Color Palette/Themes/Monadelpha',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "Alternative theme inspired by Ixia monadelpha: blue-violet brand with a turquoise-eye teal accent. Apply with data-brand='monadelpha' after importing styles/themes/monadelpha.css.",
      },
    },
  },
})

export const SemanticTokens = meta.story({
  render: () => <SemanticTokensView brand="monadelpha" />,
})

export const AccessibilityMatrix = meta.story({
  parameters: matrixParameters,
  render: () => <AccessibilityMatrixView brand="monadelpha" />,
})
