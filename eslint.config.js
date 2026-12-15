const tseslint = require('typescript-eslint');

// Formatting is checked separately by `npm run format:check` (prettier).
module.exports = tseslint.config(tseslint.configs.recommended);
