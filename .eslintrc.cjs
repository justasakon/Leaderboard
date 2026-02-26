module.exports = {
  root: true,
  env: {
    browser: true,
    es6: true,
    jest: true,
    node: true,
  },
  parser: require.resolve('@babel/eslint-parser'),
  parserOptions: {
    requireConfigFile: false,
    ecmaVersion: 'latest',
    sourceType: 'module',
    babelOptions: {
      presets: ['@babel/preset-env'],
    },
  },
  extends: ['airbnb-base'],
  rules: {
    'no-shadow': 'off',
    'no-param-reassign': 'off',
    'eol-last': 'off',
    'import/extensions': [
      1,
      {
        js: 'always',
        json: 'always',
      },
    ],
  },
  ignorePatterns: ['dist/', 'build/', 'public/bundle.js', 'webpack.config.js', 'babel.config.js'],
};
