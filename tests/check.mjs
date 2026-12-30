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
for (const name of ['shared-core','support-module','filter-module','smart-import','navigator-module',manifest.name]) {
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

// 1.4.10 regressions (synthetic data only).
assert.equal(manifest.version, '1.4.10');
assert.equal(ext._test.defaults.filtersHeight, 100);
assert.equal(filter.pinRows([{id:'n0',field:'Region',label:'Region',source:'field'}], {}).length, 0);
const pinned = [
  {id:'n0',field:'Region',label:'Region',source:'field',pinned:true},
  {id:'n1',field:'Category',label:'Category',source:'field',pinned:true},
  {id:'n2',field:'Hidden',label:'Hidden',hidden:true,pinned:true},
  {id:'n3',field:'Condition',label:'Condition',conditionHidden:true,pinned:true},
  {id:'n4',field:'Pending',label:'Pending',source:'pending',pinned:true},
  {id:'n5',field:'Other',label:'Other',source:'field',pinned:false},
  {id:'n6',field:'Year',label:'Year',source:'field',pinned:true}
];
const pins = filter.pinRows(pinned, {Region:{count:1,selected:'North',locked:true},Category:{count:3,selected:'A, B, C'}});
assert.equal(pins.map(x=>x.id).join(), 'n0,n1,n6');
assert.equal(pins[0].label, 'Region');
assert.equal(pins[0].value, 'North');
assert.equal(pins[0].locked, true);
assert.equal(pins[1].value, '3');
assert.equal(pins[1].locked, false);
assert.equal(pins[2].value, '');
const fieldEntry={index:0,dimension:{qDef:{qFieldDefs:['Region']}}};
assert.equal(filter.nativeDefaultTitle(fieldEntry,{}),'Region');
assert.equal(filter.nativeDefaultTitle({index:0,dimension:{qLibraryId:'demo',qDef:{qFieldDefs:['Region']}}},{qHyperCube:{qDimensionInfo:[{qFallbackTitle:'Sales region'}]}}),'Sales region');
assert.equal(smart.visualCells([{name:'c',row:2,col:0},{name:'b',row:0,col:2},{name:'a',row:0,col:0}]).map(x=>x.name).join(), 'a,b,c');
assert.equal(smart.visualCells([{name:'a'},{name:'c',row:0,col:0}]).map(x=>x.name).join(), 'a,c');
const routes={supportRoutes:[{topic:'',sheetId:'demo',address:'sheet@example.invalid'},{topic:'Missing data',sheetId:'',address:'topic@example.invalid'},{topic:'Missing data',sheetId:'demo',address:'both@example.invalid'}]};
const baseContact={to:'general@example.invalid'};
assert.equal(support.supportRoute(routes,'demo','Missing data',baseContact).to,'both@example.invalid');
assert.equal(support.supportRoute(routes,'other','Missing data',baseContact).to,'topic@example.invalid');
assert.equal(support.supportRoute(routes,'demo','Other',baseContact).to,'sheet@example.invalid');
assert.equal(support.supportRoute(routes,'other','Other',baseContact).to,'general@example.invalid');
const summary=support.selectionSummary([{qField:'Region',qSelected:'North',qSelectedCount:1},{qField:'Private field',qSelected:'Synthetic',qSelectedCount:1}],false,'[Private field]');
assert.match(summary,/Region/);
assert.doesNotMatch(summary,/Private field|Synthetic/);
assert.match(read('support-module.js'), /if\(preview.hidden\)\{display\(true\)/);
assert.doesNotMatch(read('support-module.js'), /vAppOwnerName|vAppOwnerEmail/);
assert.match(read('navigator-module.js'), /QWorkspace:nav:/);
assert.match(read('QWorkspace.js'), /dp-pins/);
assert.match(read('filter-module.js'), /Pin on sheet/);
assert.doesNotMatch(read('QWorkspace.js'), /DashboardPro|Dashboard Pro/);
for (const path of ['QWorkspace.js','filter-module.js','smart-import.js','navigator-module.js','shared-core.js','support-module.js']) {
  assert.doesNotMatch(read(path), /(?:https?:\/\/)(?!www\.w3\.org\/2000\/svg)/i);
  assert.doesNotMatch(read(path), /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i);
  assert.doesNotMatch(read(path), /DashboardPro|Dashboard Pro/i);
}
console.log('QWorkspace 1.4.10 regression and public-data checks passed');
