import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: [
      'dist/**/*',
      'fraud-shield/frontend/dist/**/*',
      'node_modules/**/*',
      '**/*.js',
      '**/*.jsx',
      '**/*.ts',
      '**/*.tsx',
    ],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
