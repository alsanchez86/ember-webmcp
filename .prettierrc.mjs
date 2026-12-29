export default {
  printWidth: 120,
  tabWidth: 2,
  useTabs: false,
  semi: true,
  singleQuote: true,
  trailingComma: 'es5',
  bracketSameLine: true,
  plugins: ['prettier-plugin-ember-template-tag'],
  overrides: [
    {
      files: ['*.{cjs,cts,js,mjs,mts,ts}'],
      options: {
        singleQuote: true,
      },
    },
    {
      files: ['*.{gjs,gts}'],
      options: {
        singleQuote: true,
        templateSingleQuote: false,
      },
    },
    {
      files: ['*.hbs'],
      options: {
        printWidth: 64,
        singleQuote: false,
      },
    },
  ],
};
