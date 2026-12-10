import preview from '#.storybook/preview'

import '@/styles/themes/viridiflora.css'

import {
  AccessibilityMatrixView,
  matrixParameters,
  SemanticTokensView,
} from './color-palette.shared'

const meta = preview.meta({
  title: 'Color Palette/Themes/Viridiflora',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          "Alternative theme inspired by Ixia viridiflora: jade brand with apricot-coral accent. Apply with data-brand='viridiflora' after importing styles/themes/viridiflora.css. Primitives are shared with the default theme.",
      },
    },
  },
})

export const SemanticTokens = meta.story({
  render: () => <SemanticTokensView brand="viridiflora" />,
})

export const AccessibilityMatrix = meta.story({
  parameters: matrixParameters,
  render: () => <AccessibilityMatrixView brand="viridiflora" />,
})
