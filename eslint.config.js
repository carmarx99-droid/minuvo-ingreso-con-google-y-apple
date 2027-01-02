import js from '@eslint/js';
import hooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['.claude', 'redes', 'dist', 'dist-tienda', 'web/dist', 'android', 'ios', 'node_modules', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...ts.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'react-hooks': hooks },
    rules: {
      ...hooks.configs.recommended.rules,
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-console': 'error',
    },
  },
  { files: ['web/demo.js', 'web/vida.js', 'web/jardin.js', 'web/pila.js', 'web/moneda.js', 'src/legal/fill.js'], ...ts.configs.disableTypeChecked },
  { files: ['scripts/**', 'e2e/**', 'web/capturas.ts', '*.config.*'], languageOptions: { globals: globals.node } },
  {
    // Las reglas de dominio son puras: mismo dato de entrada, mismo resultado.
    files: ['src/domain/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['react*', '../*'], message: 'El dominio no importa interfaz, datos ni configuración.' }] }],
      'no-restricted-globals': ['error', 'window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch', 'crypto'],
      'no-restricted-syntax': ['error',
        { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message: 'Recibe la fecha como parámetro.' },
        { selector: "MemberExpression[object.name='Date'][property.name='now']", message: 'Recibe la fecha como parámetro.' },
        { selector: "MemberExpression[object.name='Math'][property.name='random']", message: 'El dominio no usa azar.' },
      ],
    },
  },
);
