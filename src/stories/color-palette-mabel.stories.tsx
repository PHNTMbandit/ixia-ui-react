import preview from '#.storybook/preview'

import '@/styles/themes/mabel.css'

import {
  AccessibilityMatrixView,
  matrixParameters,
  SemanticTokensView,
} from './color-palette.shared'

const meta = preview.meta({
  title: 'Color Palette/Themes/Mabel',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "Alternative theme inspired by Ixia 'Mabel': cerise-rose brand with jade accent. Apply with data-brand='mabel' after importing styles/themes/mabel.css. Primitives are shared with the default theme.",
      },
    },
  },
})

export const SemanticTokens = meta.story({
  render: () => <SemanticTokensView brand="mabel" />,
})

export const AccessibilityMatrix = meta.story({
  parameters: matrixParameters,
  render: () => <AccessibilityMatrixView brand="mabel" />,
})
