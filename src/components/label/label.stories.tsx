import preview from '#.storybook/preview'

import { Label } from './label'

const meta = preview.meta({
  args: {
    htmlFor: 'example-input',
  },
  component: Label,
  parameters: {
    docs: {
      description: {
        component:
          'The Label component is used to provide descriptive text for form elements such as input fields, checkboxes, and radio buttons. It enhances accessibility by linking the label text to the corresponding form control, making it easier for users to understand the purpose of the input. This component supports various styling options to match different design requirements.',
      },
      subtitle: 'A component for displaying text labels associated with form elements.',
    },
  },
  render: (args) => <Label {...args}>Example Input</Label>,
  title: 'Components/Label',
})

export const Default = meta.story()
