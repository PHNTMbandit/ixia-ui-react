import preview from '#.storybook/preview'

import '@/styles/themes/hogarth.css'

import {
  AccessibilityMatrixView,
  matrixParameters,
  SemanticTokensView,
} from './color-palette.shared'

const meta = preview.meta({
  title: 'Color Palette/Themes/Hogarth',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "Alternative theme inspired by Ixia 'Hogarth': cream-gold brand with a carmine-eye rose accent. Light mode uses yellow-800 so filled buttons stay text-safe. Apply with data-brand='hogarth' after importing styles/themes/hogarth.css.",
      },
    },
  },
})

export const SemanticTokens = meta.story({
  render: () => <SemanticTokensView brand="hogarth" />,
})

export const AccessibilityMatrix = meta.story({
  parameters: matrixParameters,
  render: () => <AccessibilityMatrixView brand="hogarth" />,
})
