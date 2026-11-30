const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function loadTypeScriptModule(relativePath) {
  const filename = path.join(__dirname, '..', relativePath);
  const source = fs.readFileSync(filename, 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const module = { exports: {} };
  new Function('exports', 'module', 'require', '__filename', '__dirname', output)(module.exports, module, require, filename, path.dirname(filename));
  return module.exports;
}

const search = loadTypeScriptModule('src/utils/search.ts');
const validation = loadTypeScriptModule('src/utils/validation.ts');

test('normaliza acentos, espaços e caixa para busca', () => {
  assert.equal(search.normalizeSearchText('  São José  '), 'sao jose');
});

test('cria termos completos e palavras individuais', () => {
  assert.deepEqual(search.buildSearchTerms('Serra Gaúcha', 'RS').sort(), ['gaucha', 'rs', 'serra', 'serra gaucha'].sort());
});

test('valida e-mail, CNPJ e data básica', () => {
  assert.equal(validation.isValidEmail('viajante@memora.app'), true);
  assert.equal(validation.isValidCnpj('12.345.678/0001-90'), true);
  assert.equal(validation.isValidDate('2026-08-26'), true);
});
