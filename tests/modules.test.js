import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const js = new URL('../js/', import.meta.url);
const read = (name) => readFileSync(new URL(name, js), 'utf8');

test('Jeder Import hat seinen Export, sonst startet die App nicht', () => {
  for (const file of readdirSync(js)) {
    for (const [, names, from] of read(file).matchAll(/import \{([^}]+)\} from '\.\/([\w.]+)'/g)) {
      const source = read(from);
      for (const name of names.split(',').map((n) => n.trim().split(' as ')[0]).filter(Boolean)) assert.match(source, new RegExp(`export (async )?(const|let|function) ${name.replaceAll('$', () => '\\$')}(?![\\w$])`), `${file} braucht ${name} aus ${from}`);
    }
  }
});
test('Jeder Knopf hat eine Aktion', () => {
  const app = read('app.js'); const table = app.slice(app.indexOf('const actions = {'), app.indexOf('const SLOW'));
  const used = [...readdirSync(js).map(read), readFileSync(new URL('../index.html', import.meta.url), 'utf8')].join('\n');
  for (const [, act] of used.matchAll(/data-act="([\w-]+)"|(?:rightAct: |\brow\()'[\w-]+'/g)) if (act) assert.ok(table.includes(`'${act}':`) || new RegExp(`[\\s{]${act}[:,]`).test(table), act);
});
