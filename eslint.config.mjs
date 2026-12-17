import js from '@eslint/js';

export default [
  { ignores: ['coverage/**', 'node_modules/**'] },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2025,
      sourceType: 'commonjs'
    },
    rules: {
      // possible errors and best practices
      complexity: ['error', 8],
      'default-case': 'error',
      eqeqeq: 'error',
      'guard-for-in': 'error',
      'no-self-compare': 'error',
      'no-throw-literal': 'error',
      'no-void': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'no-unused-vars': ['error', { args: 'after-used', caughtErrors: 'none' }]
    }
  },
  {
    // the tests use node:test and node:assert; long lists of cases are not worth splitting
    files: ['**/*.test.js', 'test/**/*.js'],
    rules: { complexity: 'off' }
  }
];
