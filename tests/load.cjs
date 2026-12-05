// Loads the classic browser scripts into Node for testing.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
globalThis.window = undefined;
const files = ['js/kl.js','js/data/templates.js','js/data/systems.js','js/data/catalog.js','js/data/rules.js','js/data/service.js','js/data/forms.js',
  'js/engine/calc.js','js/engine/design.js','js/engine/boq.js','js/engine/lifecycle.js','js/engine/qa.js','js/engine/qa-plus.js'];
for (const f of files) { const p = path.join(root, f); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f }); }
module.exports = globalThis.KL;
