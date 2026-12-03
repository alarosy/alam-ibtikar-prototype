import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig(
  { ignores: ['dist', 'node_modules'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, reactHooks.configs.flat.recommended],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
  },
  {
    // Pages and components get their data as props, so they port to Inertia unchanged.
    files: ['src/pages/**', 'src/components/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/mock', '**/mock/**', '**/data/mockSource*', '**/data/DataProvider*'],
              message: 'Pages and components receive data as props. Read data in src/routes/ instead.',
            },
          ],
        },
      ],
    },
  },
)
