const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm');
const calls=[],app={id:'test',model:{createDimension:async d=>{calls.push(d);return {id:'new'}}}},mods={qlik:{currApp:()=>app,navigation:{getMode:()=>'edit',getCurrentSheetId:()=>'s'}}};
let key;
class Element{
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent='';this.value='';this.classList=new Set();this.classList.remove=this.classList.delete;}
 append(...kids){this.children.push(...kids)}
 appendChild(k){this.append(k)}
 add(k){this.append(k)}
 replaceChildren(...kids){this.children=kids}
 remove(){document.body.children=document.body.children.filter(c=>c!==this)}
 setAttribute(k,v){this[k]=v}
 focus(){}
 querySelectorAll(){return this.children.flatMap(x=>[x,...x.querySelectorAll()])}
}
global.window=global;global.document={createTextNode:t=>new Element('text'),body:new Element('body'),head:new Element('head'),createElement:t=>new Element(t),getElementById:()=>null,addEventListener(){},removeEventListener(){}};
global.Option=class extends Element{constructor(t,v){super('option');this.textContent=t;this.value=v}};
global.define=(keys,f)=>mods[key]=f(...keys.map(k=>mods[k]));
for(const name of ['shared-core','support-module','filter-module','smart-import','navigator-module','QWorkspace']){
 key='./'+name;
 vm.runInThisContext(fs.readFileSync('QWorkspace/'+name+'.js','utf8').replace('return {initialProperties:Object.assign({},filter.initialProperties','window.fit=fitPanel;window.reset=resetPanel;return {initialProperties:Object.assign({},filter.initialProperties'),{filename:name});
}
(async()=>{
 const si=mods['./smart-import'],fi=mods['./filter-module'],items=mods['./QWorkspace'].definition.items.dimensions.items;
 assert.equal(items.dpTitleAlign.ref,'qDef.dpTitleAlign');assert.equal(items.dpValueAlign.ref,'qDef.dpValueAlign');
 const d=si._test.convert({title:'Region',textAlign:'center',qListObjectDef:{qDef:{qFieldDefs:['=[Region]']}}});
 assert.equal(d.qDef.dpValueAlign,'center');assert.equal(d.qDef.dpTitleAlign,'right');
 assert.equal(si._test.convert({qListObjectDef:{qDef:{qFieldDefs:['A']}}}).qDef.dpTitleAlign,'right');
 const left=si._test.convert({titleAlignment:'left',valueAlignment:'center',qListObjectDef:{qDef:{qFieldDefs:['A']}}});
 assert.equal(left.qDef.dpTitleAlign,'right');assert.equal(left.qDef.dpValueAlign,'center');
 assert(!items.dpMaster.show({qLibraryId:'abc'}));
 assert.throws(()=>si._test.masterPayload({...d,qLibraryId:'a'},'Foo'));
 assert.throws(()=>si._test.masterPayload(d,' '));
 const f=fi.__test.nativeDimensionFilters({qHyperCubeDef:{qDimensions:[d]}},{},[])[0];
 assert.equal(f.titleAlign,'right');assert.equal(f.valueAlign,'center');
 console.log('PASS alignment and property controls');
 const find=txt=>document.body.querySelectorAll().find(x=>x.textContent===txt);
 items.dpMaster.action({item:d});
 const save=find('Create');await Promise.all([save.onclick(),save.onclick()]);assert.equal(calls.length,1);
 assert.equal(calls[0].qDim.qFieldDefs[0],'=[Region]');assert.equal(calls[0].qMetaDef.title,'Region');assert(!d.qLibraryId);
 find('Close').onclick();console.log('PASS master item and double click');
 const sheet={qInfo:{qId:'s',qType:'sheet'},cells:[{name:'dp'},{name:'pane'}]},dp={qInfo:{qId:'dp',qType:'QWorkspace'},qHyperCubeDef:{qDimensions:[{qDef:{qFieldDefs:['B'],cId:'b',dpTitleAlign:'left',dpValueAlign:'center'}}]}};
 const root={qProperty:sheet,qChildren:[{qProperty:{qInfo:{qId:'pane',qType:'filterpane'}},qChildren:[{qProperty:{qInfo:{qId:'L',qType:'listbox'},titleAlignment:'center',valueAlignment:'left',qListObjectDef:{qDef:{qFieldDefs:['A']}}}}]}]};
 app.model.getObject=async id=>({getProperties:async()=>structuredClone(id==='dp'?dp:sheet),getFullPropertyTree:async()=>root,applyPatches:async patches=>dp.qHyperCubeDef.qDimensions=JSON.parse(patches[0].qValue)});
 const preview=await si._test.scan(app,'s','dp'),k=preview.rows[0].key;
 assert.equal(preview.rows[0].dimension.qDef.dpTitleAlign,'right');
 await si._test.commit(app,'s','dp',preview,[k],new Map([[k,{dpTitleAlign:'center',dpValueAlign:'left'}]]));
 const a=dp.qHyperCubeDef.qDimensions;assert.equal(a.length,2);assert.equal(a[0].qDef.cId,'b');assert.equal(a[0].qDef.dpTitleAlign,'left');assert.equal(a[0].qDef.dpValueAlign,'center');assert.equal(a[1].qDef.dpTitleAlign,'center');assert.equal(a[1].qDef.dpValueAlign,'left');
 await si._test.undo(app,'s','dp');assert.equal(dp.qHyperCubeDef.qDimensions.length,1);
 console.log('PASS import, preservation, override, undo');
 await si.open(dp);
 const options=document.body.querySelectorAll().filter(x=>x.tag==='select');
 if(!options.length)console.log(document.body.querySelectorAll().map(x=>x.textContent));
 assert.equal(options.length,2);assert.equal(options[0].value,'right');assert.equal(options[1].value,'left');
 options[1].value='right';options[1].onchange();
 find('Cancel').onclick();
 assert.equal(dp.qHyperCubeDef.qDimensions.length,1);
 console.log('PASS preview and cancellation');
 // Import through the actual preview without touching title selection.
 await si.open(dp);
 const importButton=find('Import selected (1)');
 assert.equal(document.body.querySelectorAll().filter(x=>x.tag==='select')[0].value,'right');
 // Avoid awaiting the simulated report dialog before inspecting the engine write.
 importButton.onclick();
 await new Promise(r=>setTimeout(r,10));
 assert.equal(dp.qHyperCubeDef.qDimensions[1].qDef.dpTitleAlign,'right');assert.equal(dp.qHyperCubeDef.qDimensions[1].qDef.dpValueAlign,'left');
 assert.deepEqual(dp.qHyperCubeDef.qDimensions[0],{qDef:{qFieldDefs:['B'],cId:'b',dpTitleAlign:'left',dpValueAlign:'center'}});
 assert.equal(fi.__test.nativeDimensionFilters(dp,{},[])[1].titleAlign,'right');
 const reportClose=find('OK')||find('Close'); if(reportClose?.onclick)reportClose.onclick();
 await si._test.undo(app,'s','dp');
 console.log('PASS default preview import persists right; original dimension unchanged');
 const fallback=await si._test.scan(app,'s','dp');
 await si._test.commit(app,'s','dp',fallback,[k],new Map([[k,{dpTitleAlign:'',dpValueAlign:'left'}]]));
 assert.equal(dp.qHyperCubeDef.qDimensions[1].qDef.dpTitleAlign,undefined);
 await si._test.undo(app,'s','dp');
 console.log('PASS explicit Default override still inherits settings');

 const api=fi.__test,ctl=Object.create(api.Controller.prototype),actions=[];
 const yr=api.nativeDimensionFilters({qHyperCubeDef:{qDimensions:[{qDef:{qFieldDefs:['=[שנה]'],dpDisplay:'yearGrid'}}]}},{},[])[0];
 assert.equal(yr.type,'yearGrid');
 const sels=api.currentSelections({qSelectionObject:{qSelections:[{qField:'שנה',qSelected:'2025',qSelectedCount:1,qOneAndOnlyOne:true}]}});
 const slot={};
 Object.assign(ctl,{filters:[yr],activeId:yr.id,selections:sels,selectedByField:api.selectionIndex([yr],sels),session:{selectListObjectValues:async(...args)=>{actions.push(args);return {qSuccess:true}}},generation:1,searchRevision:1,options:{maxVisible:100,showExcluded:true,showSelectedFirst:true,paintMultiSelect:true},values:[{text:'2025',num:2025,element:7,state:'S'},{text:'2023',num:2023,element:26,state:'A'}],updatePossibleButton(){},valuePopup:{classList:{contains:()=>false},querySelector:q=>q.includes('values-area')?slot:null}});
 ctl.renderValues();assert(slot.innerHTML.includes('fh-calendar-years'));assert(slot.innerHTML.indexOf('2023')<slot.innerHTML.indexOf('2025'));assert(slot.innerHTML.includes('aria-pressed="true"'));
 assert.equal(api.sortCriteria(yr,ctl.options).qSortByState,0);
 await ctl.selectValue(26);assert.deepEqual(actions,[['/qListObjectDef',[26],false]]);
 await ctl.selectValue(7);assert.equal(actions.length,1);
 yr.type='list';yr.field='שנה';ctl.selectedByField=api.selectionIndex([yr],sels);
 await ctl.selectValue(26);assert.equal(actions[1][2],false);assert.equal(await ctl.clearOne(yr.field),false);
 ctl.selectedByField[yr.field].locked=true;await ctl.selectValue(26);assert.equal(actions.length,2);
 ctl.selections=[];ctl.selectedByField={};await ctl.selectValue(26);assert.equal(actions[2][2],true);
 yr.forceSingle=true;await ctl.selectValue(26);assert.equal(actions[3][2],false);
 yr.type='monthGrid';ctl.values=[{text:'דצמבר',element:8,state:'A'},{text:'ינואר',element:91,state:'S'}];ctl.renderValues();
 assert(slot.innerHTML.includes('fh-calendar-months'));assert(slot.innerHTML.indexOf('ינואר')<slot.innerHTML.indexOf('דצמבר'));
 console.log('PASS required year, alias, locks, ordinary multi-select, manual replacement and year/month grids');
 const node=(qId,qType,props={},qChildren=[])=>({qProperty:{qInfo:{qId,qType},...props},qChildren});
 const layoutBox=node('C','sn-layout-container',{children:[{refId:'P'},'C','broken','M','P','sub']});
 const nested={s:node('s','sheet',{cells:[{name:'dp'},{name:'C'}]},[layoutBox]),dp:{qProperty:dp},C:layoutBox,
 P:node('P','filterpane',{cells:[{name:'yearL'}]}),yearL:node('yearL','listbox',{qListObjectDef:{qDef:{qFieldDefs:['שנה']}}}),
 M:node('M','masterobject',{qExtendsId:'masterP'}),masterP:node('masterP','masterobject',{visualization:'filterpane'},[node('mo','listbox',{qListObjectDef:{qDef:{qFieldDefs:['חודש']}}})]),
 sub:node('sub','layoutContainer')};
 nested.alt=node('alt','filterpane',{qStateName:'other'},[node('al','listbox',{qListObjectDef:{qDef:{qFieldDefs:['ALT']}}})]);
 app.model.getObject=async key=>({getProperties:async()=>nested[key].qProperty,getFullPropertyTree:async()=>nested[key],getChildInfos:async()=>({qInfos:key==='sub'?[{qId:'alt'},{qId:'C'}]:[]}),applyPatches:async()=>{throw Error('unexpected write')}});
 const cr=await si._test.scan(app,'s','dp');
 assert.deepEqual(cr.rows.map(r=>[r.field,r.status]),[['שנה','new'],['חודש','new'],['ALT','skipped']]);assert(cr.warnings.some(x=>x.includes('broken')));
 console.log('PASS layout references, nested child infos, master pane, duplicates, cycles, missing child and alternate state');
 // Native lock/unlock use the authoritative Qlik state and do not clear values.
 const lockCalls=[],alerts=[],lockCtl=Object.create(api.Controller.prototype);
 const lockedSelections=api.currentSelections({qSelectionObject:{qSelections:[{qField:'שנה',qSelected:'2025',qSelectedCount:1,qLocked:true}]}});
 const unlockedSelections=api.currentSelections({qSelectionObject:{qSelections:[{qField:'שנה',qSelected:'2025',qSelectedCount:1,qLocked:false}]}});
 let settle;
 const lockApp={lockAll:state=>{lockCalls.push(['lock',state]);return new Promise(r=>{settle=r;});},unlockAll:async state=>{lockCalls.push(['unlock',state]);return true;}};
 Object.assign(lockCtl,{app:lockApp,stateName:'Compare',dpLockState:'Compare',dpSelectionsReady:true,options:{showLockActions:true},selections:unlockedSelections,open:true,generation:1,drawerAlert:m=>alerts.push(m),updateHeader(){},selectedByField:{},filters:[]});
 assert(api.lockActionAvailable(lockCtl,false));assert(!api.lockActionAvailable(lockCtl,true));
 assert(api.lockActions(lockCtl).includes('בטל נעילת בחירות'));
 const pending=lockCtl.setSelectionLocks(false);
 assert.equal(await lockCtl.setSelectionLocks(false),false);
 assert.equal(await lockCtl.setSelectionLocks(true),false);
 assert.equal(await lockCtl.clearField('שנה'),false);
 await Promise.resolve();assert.deepEqual(lockCalls,[['lock','Compare']]);settle(true);
 assert.equal(await pending,true);
 assert.equal(lockCtl.selections[0].locked,false); // no optimistic update
 lockCtl.selections=lockedSelections;
 assert(!api.lockActionAvailable(lockCtl,false));assert(api.lockActionAvailable(lockCtl,true));
 assert.equal(await lockCtl.setSelectionLocks(true),true);assert.deepEqual(lockCalls,[['lock','Compare'],['unlock','Compare']]);
 assert.equal(lockCtl.selections[0].selected,'2025');
 lockCtl.app.unlockAll=async()=>({qSuccess:false});assert.equal(await lockCtl.setSelectionLocks(true),false);assert(alerts.at(-1).includes('נכשל'));
 lockCtl.stateName='$';assert(!api.lockActionAvailable(lockCtl,true));
 lockCtl.dpLockState='$';assert(api.lockActionAvailable(lockCtl,true));
 lockCtl.options.showLockActions=false;assert.equal(api.lockActions(lockCtl),'');assert.equal(await lockCtl.setSelectionLocks(true),false);
 lockCtl.options.showLockActions=true;lockCtl.selections=[];assert(!api.lockActionAvailable(lockCtl,false));assert(!api.lockActionAvailable(lockCtl,true));
 lockCtl.dpSelectionsReady=false;lockCtl.selections=lockedSelections;assert(!api.lockActionAvailable(lockCtl,true));
 const dpLockProp=mods['./QWorkspace'].definition.items.fieldSettings.items.selection.items.showLockActions;
 assert.equal(dpLockProp.ref,'filterHub.options.showLockActions');assert.equal(dpLockProp.defaultValue,true);
 console.log('PASS native lock/unlock, alternate state, simultaneous operations, engine refusal, visibility and setting');
 const ext=mods['./QWorkspace'];
 const clearProp=ext.definition.items.fieldSettings.items.selection.items.clearScope;
 assert.equal(clearProp.ref,'filterHub.options.clearScope');
 assert.equal(clearProp.defaultValue,'all');
 assert.equal(ext.initialProperties.filterHub.options.clearScope,'all');
 assert.equal(fi.initialProperties.filterHub.options.clearScope,'all');
 assert.equal(ext._test.effectiveFilterOptions({},{}).clearScope,'all');
 for(const scope of ['visible','configured','all']){
   assert.equal(ext._test.effectiveFilterOptions({clearScope:scope},{}).clearScope,scope);
   assert.equal(api.opts({filterHub:{options:{clearScope:scope}}}).clearScope,scope);
 }
 assert.equal(api.opts({}).clearScope,'all');
 assert.equal(api.opts({filterHub:{options:{clearScope:'invalid'}}}).clearScope,'all');
 const clearCalls=[],clearCtl=Object.create(api.Controller.prototype);
 Object.assign(clearCtl,{app:{clearAll:async(...args)=>{clearCalls.push(args);return {qSuccess:true};}},options:api.opts({}),stateName:'$',generation:1,filters:[],activeId:null,selections:[],selectedByField:{},drawerAlert(){},updateHeader(){},open:true});
 assert.equal(await clearCtl.clearAll(),true);
 assert.deepEqual(clearCalls,[[]]);
 clearCtl.stateName='Compare';
 assert.equal(await clearCtl.clearAll(),true);
 assert.deepEqual(clearCalls,[[],[false,'Compare']]);
 clearCtl.options=api.opts({filterHub:{options:{clearScope:'visible'}}});
 assert.equal(await clearCtl.clearAll(),true);assert.equal(clearCalls.length,2);
 clearCtl.options=api.opts({filterHub:{options:{clearScope:'configured'}}});
 assert.equal(await clearCtl.clearAll(),true);assert.equal(clearCalls.length,2);
 console.log('PASS Entire application default, preserved explicit scopes, native clear and alternate state');

 const panel=new Element(),group=new Element(),box=new Element();panel.append(group,group,group);group.append(box);
 Object.assign(panel,{clientWidth:248,textContent:'00 · Settings studio / Hybrid filters 01 · General 03 · Filters',closest:()=>null,getClientRects:()=>[1]});
 group.getClientRects=()=>[1];Object.assign(box,{clientHeight:200,scrollHeight:700,clientWidth:228,closest:()=>null});
 global.XPathResult={};global.getComputedStyle=()=>({overflowY:'auto'});document.evaluate=()=>({snapshotLength:1,snapshotItem:()=>({parentElement:panel})});
 fit();assert(panel.classList.has('dp143-accordion'));assert(box.classList.has('dp143-body'));reset();assert(!panel.classList.size&&!box.classList.size);
 console.log('PASS scoped accordion class attachment and removal');
})().catch(e=>{console.error(e);process.exitCode=1});
