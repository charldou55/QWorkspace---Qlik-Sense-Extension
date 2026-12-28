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
for(const name of ['shared-core','support-module','filter-module','navigator-module','smart-import','QWorkspace']){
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

 const panel=new Element(),group=new Element(),box=new Element();panel.append(group,group,group);group.append(box);
 Object.assign(panel,{clientWidth:248,textContent:'00 · Settings studio / Hybrid filters 01 · General 03 · Filters',closest:()=>null,getClientRects:()=>[1]});
 group.getClientRects=()=>[1];Object.assign(box,{clientHeight:200,scrollHeight:700,clientWidth:228,closest:()=>null});
 global.XPathResult={};global.getComputedStyle=()=>({overflowY:'auto'});document.evaluate=()=>({snapshotLength:1,snapshotItem:()=>({parentElement:panel})});
 fit();assert(panel.classList.has('dp143-accordion'));assert(box.classList.has('dp143-body'));reset();assert(!panel.classList.size&&!box.classList.size);
 console.log('PASS scoped accordion class attachment and removal');
})().catch(e=>{console.error(e);process.exitCode=1});
