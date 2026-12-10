import preview from '#.storybook/preview'

import '@/styles/themes/maculata.css'

import {
  AccessibilityMatrixView,
  matrixParameters,
  SemanticTokensView,
} from './color-palette.shared'

const meta = preview.meta({
  title: 'Color Palette/Themes/Maculata',
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Default Ixia theme: apricot-coral brand (Ixia maculata) with jade accent. Full rationale: docs/colour-palette.md.',
      },
    },
  },
})

export const SemanticTokens = meta.story({
  render: () => <SemanticTokensView brand="maculata" />,
})

export const AccessibilityMatrix = meta.story({
  parameters: matrixParameters,
  render: () => <AccessibilityMatrixView brand="maculata" />,
})
