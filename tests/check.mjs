import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../QWorkspace/' + path, import.meta.url), 'utf8');
const manifest = JSON.parse(read('QWorkspace.qext'));
assert.equal(manifest.name, 'QWorkspace');
const modules = { qlik: { Promise }, jquery: {} };
function resolve(key) {
  if (/^(css|text)!/.test(key)) return read(key.split('!./')[1]);
  assert.ok(key in modules, key);
  return modules[key];
}
for (const name of ['shared-core','support-module','navigator-module','filter-module','smart-import',manifest.name]) {
  const code = read(name + '.js');
  runInNewContext(code, {
    define(deps, factory) { modules['./' + name] = factory(...deps.map(resolve)); },
    document: { getElementById: () => true }, URL, setTimeout, clearTimeout, console
  }, { filename: name });
}
const ext = modules['./QWorkspace'];
const { filter, navigator } = ext._test;
const support = modules['./support-module']._test;
const smart = modules['./smart-import']._test;
const p = ext.initialProperties.dp;
for (const key of ['supportOn','shareOn','infoOn','allowReporter','allowSelections','shareMail','showContact','showReload'])
  assert.equal(p[key], false, key);
for (const key of ['supportTo','supportFallback','ownerName','nameVariable','emailVariable','documentation'])
  assert.equal(p[key], '', key);
let reads = 0;
const app = { variable: { getContent: async () => { reads++; return {qContent:{qString:'Sample'}}; } } };
const params = {...p, contactMode:'variables'};
await support.contact(app, params);
assert.equal(reads, 0);
assert.equal((await support.contact(app, {...params, nameVariable:'sample'})).name, 'Sample');
assert.equal(reads, 1);
const origin = 'https://example.invalid';
const urls = support.links(new URL(origin+'/sense/app/demo?extra=omit#fragment'),'demo','test');
assert.equal(urls.sheet,origin+'/sense/app/demo/sheet/test/state/analysis');
assert.equal(support.docs('javascript:void(0)'), '');
assert.equal(navigator.automaticSheetIcon('Home'), 'home');
assert.equal(navigator.automaticSheetIcon('מפה'), 'map');
assert.equal(filter.parsePaste('001\n001',3).values.join(), '001');
assert.equal(filter.formatHebrewDate('2024-02-29'), '29/02/2024');
assert.equal(filter.formatHebrewDate('2023-02-29'), '');
const target = {...ext.initialProperties, qInfo:{qId:'object',qType:manifest.name}};
const sheet = {qInfo:{qType:'sheet'},cells:[{name:'object'}]};
assert.equal(smart.targetCheck(target,'object',sheet).length, 0);
assert.throws(() => smart.targetCheck({...target,qExtendsId:'master'},'object',sheet));
assert.throws(() => smart.targetCheck({...target,visualization:'other'},'object',sheet));
assert.doesNotMatch(read('FilterHub.css'), /@import|url\s*\(/i);
console.log('QWorkspace module checks passed');
