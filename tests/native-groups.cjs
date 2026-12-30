const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const mods={qlik:{navigation:{getCurrentSheetId:()=>'',getMode:()=> 'analysis'}}};
global.document={getElementById:()=>null,createElement:()=>({}),head:{appendChild(){}}};let name;
global.define=(keys,fn)=>mods[name]=fn(...keys.map(k=>mods[k]));
for(const mod of ['shared-core','support-module','smart-import','navigator-module']){name='./'+mod;vm.runInThisContext(fs.readFileSync('QWorkspace/'+mod+'.js','utf8'),{filename:mod});}
const si=mods['./smart-import']._test,nav=mods['./navigator-module']._test;
const rows=Array.from({length:6},(_,i)=>({sheetId:'s'+i,rank:i}));
const group=(id,title,props={},layout)=>({item:{qInfo:{qId:id,qType:'sheetgroup'},qMeta:{title}},properties:props,layout});
(async()=>{
 const record=[group('g1','Customers',{rank:2,sheets:[{sheetId:'s1'},'s0','unknown']}),
 group('g2','Campaigns',{rank:1}, {qChildList:{qItems:[{qInfo:{qId:'s2'}}]}}),
 group('g3','Quality',{rank:3}),group('empty','Empty',{sheetIds:['missing']})];
 rows[3].qData={sheetGroupId:'g3'};
 const got=si.nativeMembership(record,rows);
 assert.deepEqual(got.groups,[{id:'g2',name:'Campaigns',sheetIds:['s2']},{id:'g1',name:'Customers',sheetIds:['s1','s0']},{id:'g3',name:'Quality',sheetIds:['s3']}]);
 const unknown=si.nativeMembership([group('g-new','Native unknown',{newMemberPayload:{orderedEntries:[{qInfo:{qId:'s5'}},{sheetReference:'s4'}]},title:'s3',owner:{id:'s2'}})],rows);
 assert.deepEqual(unknown.groups,[{id:'g-new',name:'Native unknown',sheetIds:['s5','s4']}]);
 const conflict=si.nativeMembership([...record,group('g4','Other',{sheets:['s0']})],rows);
 assert.equal(conflict.conflicts,1);assert(!conflict.groups.some(g=>g.sheetIds.includes('s0')));
 const old=[{id:'g1',name:'old',sheetIds:['s0','unavailable']},{id:'g5',name:'manual snapshot',sheetIds:['s2','s4']}];
 assert.deepEqual(si.nativeMergeSnapshot(old,got.groups,rows.map(r=>r.sheetId),true)[1].sheetIds,['s1','s0','unavailable']);
 const partial=si.nativeMergeSnapshot(old,got.groups,rows.map(r=>r.sheetId),false);
 assert.equal(partial.flatMap(g=>g.sheetIds).filter(s=>s==='s2').length,1);
 assert(partial.some(g=>g.sheetIds.includes('s4')));
 const sheets=rows.map((r,i)=>({id:r.sheetId,title:'Sheet '+i,description:'',rank:i,index:i,showCondition:i!==3,published:true,approved:true}));
 const rules=[{sheetId:'s0',group:'Manual',alias:'Custom',icon:'star'},{sheetId:'s1',groupMode:'none'},{sheetId:'s4',hidden:true}];
 const p=nav.config({nativeGroups:got.groups,rules});
 const built=nav.build(sheets,p);
 assert.deepEqual(built.map(r=>r.id),['s2','s0','s1','s5']);
 assert.equal(built.find(r=>r.id==='s0').group,'Manual');assert.equal(built.find(r=>r.id==='s1').group,'');
 assert.equal(built.find(r=>r.id==='s2').group,'Campaigns');assert.equal(built.find(r=>r.id==='s0').label,'Custom');
 assert.deepEqual(nav.build(sheets,nav.config({...p,sort:'manual',sheetOrder:['s5','s0','s1','s2']})).map(r=>r.id),['s5','s0','s1','s2']);
 assert.equal(nav.build(sheets,nav.config({...p,sheetVisibilityMode:'configured'})).length,2);
 // Reproduce the real Enigma error when qOptions is not wrapped.
 let queries=[],destroyed=[],readIds=[];
 const groupApi={getObjects:async (arg)=>{
  if(!arg.qOptions)throw Error('JSON parse error');
  const opts=arg.qOptions;queries.push(opts);
  assert.deepEqual(opts.qData,{});assert.equal(opts.qIncludeSessionObjects,false);
  return opts.qTypes[0]==='sheetgroup'?record.map(r=>r.item):[{qInfo:{qId:'s3',qType:'sheet'},qData:{sheetGroupId:'g3'}}];
 },getObject:async id=>{
  if(typeof id==='object')id=id.qId;
  readIds.push(id);const r=record.find(x=>x.item.qInfo.qId===id);
  return {getProperties:async()=>r?r.properties:{qInfo:{qId:id,qType:'sheet'}},getLayout:async()=>r?.layout};
 }};
 const app={model:{enigmaModel:groupApi}};
 const diag=[];assert.deepEqual((await si.nativeReadGroups(app,rows,diag)).groups,got.groups);
 assert.deepEqual(queries.map(q=>q.qTypes[0]),['sheetgroup','sheet']);
 assert(diag.some(x=>x.includes('GetObjects(named): 4')));
 assert(readIds.includes('g1'));assert(readIds.includes('s4'));assert(!readIds.includes('s0'));
 // Compatibility wrapper: named fails, positional succeeds.
 let positionalCalls=0;const pos={model:{getObjects:async arg=>{positionalCalls++;if(!arg.qTypes)throw Error('JSON parse error');return record.map(r=>r.item);}}};
 assert.equal((await si.nativeReadObjects(pos,'sheetgroup',{})).length,4);assert.equal(positionalCalls,2);
 // Both GetObjects forms rejected; transient list succeeds and is destroyed.
 const fallback={model:{getObjects:async()=>{throw Error('JSON parse error')},createSessionObject:async def=>{assert(def.qAppObjectListDef);return {id:'temporary',getLayout:async()=>({qAppObjectList:{qItems:record.map(r=>r.item)}})};}},destroySessionObject:async id=>destroyed.push(id)};
 const d2=[];assert.equal((await si.nativeReadObjects(fallback,'sheetgroup',{},d2)).length,4);assert.deepEqual(destroyed,['temporary']);assert(d2.some(x=>x.includes('JSON parse error')));
 // Native named session-list fallback and engine-level cleanup.
 const namedSession={model:{createSessionObject:async arg=>{if(!arg.qProp)throw Error('JSON parse error');return {id:'temp2',getLayout:async()=>({qLayout:{qAppObjectList:{qItems:record.map(r=>r.item)}}})}},destroySessionObject:async id=>destroyed.push(id)}};
 assert.equal((await si.nativeReadObjects(namedSession,'sheetgroup',{})).length,4);assert.deepEqual(destroyed,['temporary','temp2']);
 // Real relationship might live only in sheet properties. Verify exact membership.
 const reverseGroup=group('reverse','Reverse',{rank:0});
 const reverseApp={model:{getObjects:async arg=>arg.qOptions.qTypes[0]==='sheetgroup'?[reverseGroup.item]:[],getObject:async id=>({getProperties:async()=>id==='reverse'?reverseGroup.properties:{qInfo:{qId:id,qType:'sheet'},qMetaDef:{sheetGroupId:id==='s4'?'reverse':'other'}}})}};
 const rev=await si.nativeReadGroups(reverseApp,rows.map(({sheetId,rank})=>({sheetId,rank})));
 assert.deepEqual(rev.groups,[{id:'reverse',name:'Reverse',sheetIds:['s4']}]);
 // Error trace sanitized (no raw URLs/host/user information).
 const errors=[];await assert.rejects(si.nativeReadObjects({model:{getObjects:async()=>{throw Error('JSON parse error at private URL')}}},'sheetgroup',{},errors),/JSON parse error/);
 assert(!errors.join(' ').includes('private URL'));
 const auto=mods['./smart-import'];
 assert.equal(nav.config({collapseGroups:false,expandActiveGroup:true}).categoryInitialState,'collapsed');
 assert.equal(nav.config({}).collapseGroups,true);
 assert.equal(nav.config({}).expandActiveGroup,false);
 assert.equal(nav.config({categoryInitialState:'active'}).expandActiveGroup,true);
 assert.equal(nav.config({categoryInitialState:'expanded'}).collapseGroups,false);
 assert.equal(nav.config({autoNativeGroups:false}).autoNativeGroups,false);
 const beforeReads=queries.length;
 const [a,b]=await Promise.all([auto.nativeAutoRead(app,rows),auto.nativeAutoRead(app,rows.slice().reverse())]);
 assert.equal(a,b);assert.deepEqual(a.groups,got.groups);assert.equal(queries.length,beforeReads+2);
 await auto.nativeAutoRead(app,rows);assert.equal(queries.length,beforeReads+2);
 const other={model:{enigmaModel:{...groupApi}}};await auto.nativeAutoRead(other,rows);assert.equal(queries.length,beforeReads+4);
 assert.deepEqual(auto.nativeAutoMerge(old,{groups:[],failed:true},rows,false),old);
 assert(auto.nativeAutoMerge(old,{...got,listed:got.found,unread:0},rows,true).some(g=>g.sheetIds.includes('s4')));
 let nWrites=0,kind='QWorkspace',linked=false,disabled=false,mode='analysis';
 const editApp={id:'edit',model:{getObject:async()=>({getProperties:async()=>({qInfo:{qId:'dp',qType:kind},qExtendsId:linked?'master':'',np:{autoNativeGroups:!disabled,nativeGroups:old,rules}}),applyPatches:async patches=>{assert.equal(patches.length,1);assert.equal(patches[0].qPath,'/np/nativeGroups');nWrites++;}})}};
 mods.qlik.currApp=()=>editApp;mods.qlik.navigation.getMode=()=>mode;
 assert.equal(await auto.nativeAutoSave(editApp,'dp','',rows,a,false,()=>true),false);
 mode='edit';assert.equal(await auto.nativeAutoSave(editApp,'dp','',rows,a,true,()=>true),false);
 linked=true;assert.equal(await auto.nativeAutoSave(editApp,'dp','',rows,a,false,()=>true),false);
 linked=false;disabled=true;assert.equal(await auto.nativeAutoSave(editApp,'dp','',rows,a,false,()=>true),false);
 disabled=false;assert.equal(await auto.nativeAutoSave(editApp,'dp','',rows,a,false,()=>false),false);
 assert.equal(await auto.nativeAutoSave(editApp,'dp','',rows,a,false,()=>true),true);assert.equal(nWrites,1);
 console.log('PASS automatic categories: session cache, legacy defaults, partial/failure fallback, safe edit-only snapshot and opt-out.');
 console.log('PASS native named/positional GetObjects, JSON parse regression, session fallbacks and cleanup, reverse sheet properties, diagnostics, native grouping and visibility.');
})().catch(e=>{console.error(e);process.exitCode=1;});
