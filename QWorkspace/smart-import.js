/* QWorkspace 1.4.10 — explicit, local, read-only scan; append-only import. */
define(['qlik','css!./smart-import.css','./shared-core'],function(qlik,_css,core){
'use strict';
var LIMIT=30, active=false, undoByApp=new Map();
var clone=x=>JSON.parse(JSON.stringify(x)), equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
var props=r=>r&&(r.qProp||r.qProperties||r.result&&r.result.qProp||r.properties||r);
var id=p=>p&&p.qInfo&&p.qInfo.qId||'';
var kind=p=>String(p&&(p.visualization||p.qInfo&&p.qInfo.qType)||'').toLowerCase();
var fields=d=>Array.isArray(d&&d.qFieldDefs)?d.qFieldDefs.filter(x=>typeof x==='string'&&x.trim()):[];
var fieldKey=f=>String(f).trim();
var defKey=d=>d&&d.qLibraryId?'master:'+d.qLibraryId:'fields:'+JSON.stringify(fields(d&&d.qDef).map(fieldKey));
var dimLabel=d=>String(d&&d.qDef&&d.qDef.qFieldLabels&&d.qDef.qFieldLabels[0]||fields(d&&d.qDef)[0]||d&&d.qLibraryId||'Unknown dimension');
function mode(){try{return ['edit','simpleEdit'].includes(qlik.navigation.getMode());}catch(e){return false;}}
function sheetId(){
 try{var s=qlik.navigation.getCurrentSheetId();return typeof s==='string'?s:s&&s.sheetId||'';}
 catch(e){return '';} // A direct master editor can have no current sheet.
}
function sourceId(d){return id(d)||id(d&&d.properties)||id(d&&d.data);}
function panelProps(d){return [d,d&&d.properties,d&&d.data].find(p=>p&&p.qHyperCubeDef&&Array.isArray(p.qHyperCubeDef.qDimensions))||null;}
function needsRepair(d){var p=panelProps(d);return !!(p&&!p.qExtendsId&&!(p.qInfo&&p.qInfo.qType==='masterobject')&&withClientIds([],p.qHyperCubeDef.qDimensions).count);}

function engine(app){var m=app&&app.model;return [m,m&&m.enigmaModel,m&&m.model,app&&app.enigmaModel].find(x=>x&&typeof x.getObject==='function');}
async function object(app,oid){var e=engine(app);if(e){try{var m=await e.getObject(oid);if(m&&typeof m.getProperties==='function')return m;}catch(ignore){}}
 if(typeof app.getObjectProperties==='function'){var w=await app.getObjectProperties(oid);var m=[w,w&&w.enigmaModel,w&&w.model,w&&w.model&&w.model.enigmaModel].find(x=>x&&typeof x.getProperties==='function');if(m)return m;if(w&&w.properties)return {getProperties:async()=>props(await app.getObjectProperties(oid))};}throw Error('Cannot read object '+oid);}
function unwrapTree(r){return r&&(r.propertyTree||r.qPropEntry||r.result&&r.result.qPropEntry||r);}
async function tree(app,oid){var e=engine(app),failure;if(e)try{var m=await e.getObject(oid);if(m&&typeof m.getFullPropertyTree==='function'){var t=unwrapTree(await m.getFullPropertyTree());if(t&&t.qProperty)return t;}}catch(err){failure=err;}
 if(typeof app.getFullPropertyTree==='function'){var t=unwrapTree(await app.getFullPropertyTree(oid));if(t&&t.qProperty)return t;}throw Error('Cannot read property tree '+oid+(failure?' — '+failure.message:''));}
function nonDefault(...values){return values.some(x=>x!=null&&x!==''&&x!=='$');}
function hasState(p){return nonDefault(p&&p.qStateName,p&&p.stateName,p&&p.qHyperCubeDef&&p.qHyperCubeDef.qStateName,p&&p.qListObjectDef&&p.qListObjectDef.qStateName);}
// Sheet cells are grid positions, not guaranteed to be returned in visual order.
function visualCells(cells){
 const valid=c=>c&&c.row!=null&&c.col!=null&&Number.isFinite(+c.row)&&Number.isFinite(+c.col);
 if(!(cells||[]).every(valid))return (cells||[]).slice();
 return (cells||[]).map((cell,i)=>({cell,i})).sort((a,b)=>{
  const x=a.cell||{},y=b.cell||{},valid=c=>c.row!=null&&c.col!=null&&Number.isFinite(+c.row)&&Number.isFinite(+c.col);
  if(!valid(x)||!valid(y))return a.i-b.i;
  return +x.row-+y.row||+x.col-+y.col||a.i-b.i;
 }).map(x=>x.cell);
}
function orderedChildren(t){var p=t.qProperty||{},kids=(t.qChildren||[]).slice();var order=Array.isArray(p.cells)?visualCells(p.cells).map(c=>c&&c.name):Array.isArray(p.children)?p.children.map(c=>typeof c==='string'?c:c&&(c.objectId||c.refId||c.qInfo?.qId||c.qId||c.childId||c.id||c.name)):[];if(!order.length)return kids;return kids.map((k,i)=>({k,i,r:order.indexOf(id(k.qProperty))})).sort((a,b)=>(a.r<0?1e9:a.r)-(b.r<0?1e9:b.r)||a.i-b.i).map(x=>x.k);}
function targetCheck(p,oid,sheet){if(!p||id(p)!==oid||kind(p)!=='qworkspace')throw Error('Select an independent QWorkspace object.');if(p.qExtendsId||p.qInfo.qType==='masterobject')throw Error('Linked Master Visualization: import blocked to protect other sheets. Use an independent QWorkspace object.');if(!sheet||kind(sheet)!=='sheet'||!Array.isArray(sheet.cells)||!sheet.cells.some(c=>c&&c.name===oid))throw Error('QWorkspace must be an independent object on the current sheet.');if(hasState(p)||hasState(sheet))throw Error('Alternate states are not supported by this importer.');if(!p.qHyperCubeDef||!Array.isArray(p.qHyperCubeDef.qDimensions))throw Error('Native dimensions unavailable. No changes made.');return p.qHyperCubeDef.qDimensions;}
async function masterDef(app,mid,cache){if(!cache.has(mid))cache.set(mid,(async()=>{var e=engine(app);if(!e||typeof e.getDimension!=='function')throw Error('Master dimension API unavailable');var m=await e.getDimension(mid),p=typeof m.getProperties==='function'?props(await m.getProperties()):null;if(!p||!p.qDim){var l=await m.getLayout();p=l&&(l.qLayout||l.result&&l.result.qLayout||l);}if(!p||!p.qDim||!fields(p.qDim).length)throw Error('Cannot resolve Master Dimension '+mid);return Object.assign({},p.qDim,{masterTitle:String(p.qMetaDef&&p.qMetaDef.title||p.qMeta&&p.qMeta.title||"").trim()});})());return cache.get(mid);}
async function effective(app,d,cache){return d.qLibraryId?masterDef(app,d.qLibraryId,cache):d.qDef||{};}
function normal(def){return fields(def).length===1&&(!def.qGrouping||def.qGrouping==='N');}
function horizontal(v){
 if(!v)return '';
 if(typeof v==='object')return v.auto===true?'':horizontal(v.horizontal||v.horizontalAlign||v.hAlign||v.align||v.value||v.textAlign);
 const x=String(v).toLowerCase().trim();
 return x==='middle'||x==='centre'?'center':['left','center','right'].includes(x)?x:'';
}
function readAlignment(p,d){
 const l=p.qListObjectDef||{},def=l.qDef||{};
 const groups=[p,l,def,p.layoutOptions,p.presentation,p.style,p.styles,p.options,p.listbox,p.listBox,p.listboxOptions,p.settings].filter(Boolean);
 for(const c of (Array.isArray(p.components)?p.components:[]))groups.push(c,c&&c.content,c&&c.style);
 for(const g of groups.filter(Boolean)){
  const t=horizontal(g.dpTitleAlign||g.titleAlignment||g.headerAlignment||g.titleAlign||g.headerTextAlign||g.titleTextAlign||g.title?.textAlign||g.header?.textAlign||g.header?.alignment||g.title?.alignment);
  const v=horizontal(g.dpValueAlign||g.valueAlignment||g.valuesAlignment||g.valueTextAlign||g.values?.textAlign||g.cell?.textAlign||g.content?.textAlign);
  const both=horizontal(g.textAlign||g.textAlignment||g.horizontalAlignment||g.alignment||g.align);
  if(t&&!d.dpTitleAlign)d.dpTitleAlign=t;
  if(v&&!d.dpValueAlign)d.dpValueAlign=v;
  if(both){if(!d.dpValueAlign)d.dpValueAlign=both;if(!d.dpTitleAlign)d.dpTitleAlign=both;}
 }
}
// A theme can center rendered text without saving an explicit alignment.
// Only inspect a visible, uniquely identified source listbox.
function visibleCenter(pid,key){
 if(!pid||typeof CSS==='undefined'||!CSS.escape||typeof document==='undefined')return false;
 const safe=CSS.escape(pid);
 const roots=document.querySelectorAll('#'+safe+',[data-qid="'+safe+'"],[data-object-id="'+safe+'"],[data-listbox-id="'+safe+'"]');
 if(roots.length!==1)return false;
 const node=roots[0].querySelector(key==='dpTitleAlign'?'.qv-listbox-header .qv-listbox-text,.qv-listbox-header,.qv-object-title-text,[class*="ListboxTitle"],[class*="ListBoxTitle"]':'.qv-listbox li .qv-listbox-text-value,.qv-listbox-text-value,[role="option"] [dir],li .text,[role="option"]');
 if(!node||!node.getClientRects().length)return false;
 const css=getComputedStyle(node);
 return css.textAlign==='center'||(css.display.includes('flex')&&css.flexDirection.startsWith('row')&&css.justifyContent==='center');
}
function convert(p){var l=p.qListObjectDef||{},def=l.qDef||{},d={qDef:{qFieldDefs:fields(def),qFieldLabels:Array.isArray(def.qFieldLabels)?clone(def.qFieldLabels):[]}};
 readAlignment(p,d.qDef);
 // New imports start with titles right-aligned, independently of native pane styling.
 // Values retain source alignment; the preview can still override either setting.
 d.qDef.dpTitleAlign="right";
 if(l.qLibraryId)d.qLibraryId=l.qLibraryId;
 if(!d.qLibraryId){if(def.qLabelExpression)d.qDef.qLabelExpression=clone(def.qLabelExpression);else if(typeof p.title==='string'&&p.title.trim()){if(p.title.trim().charAt(0)==='=')d.qDef.qLabelExpression=p.title;else d.qDef.qFieldLabels=[p.title];}if(Array.isArray(def.qSortCriterias))d.qDef.qSortCriterias=clone(def.qSortCriterias);}
 if(!d.qLibraryId&&!d.qDef.qLabelExpression&&!String(d.qDef.qFieldLabels[0]||'').trim()&&d.qDef.qFieldDefs.length)d.qDef.qFieldLabels=[d.qDef.qFieldDefs[0]];
 return d;}
async function scan(app,sid,oid){var sm=await object(app,sid),sheet=props(await sm.getProperties()),tm=await object(app,oid),target=props(await tm.getProperties()),before=clone(targetCheck(target,oid,sheet));if(typeof tm.applyPatches!=='function')throw Error('Qlik write API unavailable.');var root=await tree(app,sid);if(id(root.qProperty)!==sid)throw Error('Unexpected sheet tree.');var cache=new Map(),seen=new Set(),seenFields=new Set(),rows=[],warnings=[],panes=0,visited=new Set();
 for(var d of before){seen.add(defKey(d));var fd=await effective(app,d,cache);fields(fd).forEach(f=>seenFields.add(fieldKey(f)));}
 // Query only referenced children on the current sheet. Never patch source objects.
 const loaded=new Map(),index=new Map();
 function remember(node){
  if(!node?.qProperty)return;
  const key=id(node.qProperty);
  if(key)index.set(key,node);
  for(const kid of node.qChildren||[])remember(kid);
 }
 remember(root);
 async function readNode(key){
  if(!loaded.has(key))loaded.set(key,(async()=>{
   let node;
   try{node=await tree(app,key);}catch(e){}
   if(id(node?.qProperty)!==key){
    const obj=await object(app,key),property=props(await obj.getProperties());
    if(id(property)!==key)throw Error('Unexpected object ID');
    node={qProperty:property,qChildren:[]};
   }
   return node;
  })());
  return loaded.get(key);
 }
 function container(p){return [kind(p),p.qInfo?.qType,p.type].some(x=>/^(sn)?(layout|tab)?container$/.test(String(x||'').toLowerCase().replace(/[-_ ]/g,'')));}
 function references(p){
  const keys=[];
  for(const list of [p.cells,p.children,p.items,p.objects,p.layout?.items,p.layout?.children,p.layout?.objects,p.container?.children,p.qChildList?.qItems]){
   if(!Array.isArray(list))continue;
   for(const x of visualCells(list)){
    const k=typeof x==='string'?x:x&&(x.objectId||x.refId||x.qInfo?.qId||x.qId||x.childId||x.object?.id||x.object?.qId||x.name&&list===p.cells&&x.name||x.id);
    if(typeof k==='string'&&k&&k!==oid&&k!==sid&&k!==id(p)&&!keys.includes(k))keys.push(k);
   }
  }
  return keys;
 }
 async function expand(node){
  const p=node.qProperty,pid=id(p),kids=(node.qChildren||[]).slice();
  let refs=references(p);
  if(pid&&!kids.length){
   try{
    const full=await readNode(pid);
    kids.push(...(full.qChildren||[]));
    refs=[...new Set(refs.concat(references(full.qProperty)))];
   }catch(e){}
   if(!kids.length)try{
    const m=await object(app,pid);
    if(m.getChildInfos){
     const info=await m.getChildInfos();
     refs=[...new Set(refs.concat(references({children:Array.isArray(info)?info:info?.qInfos||info?.result?.qInfos})))];
    }
    if(!refs.length&&m.getLayout){
     const layout=await m.getLayout();
     refs=references(layout?.qLayout||layout?.result?.qLayout||layout||{});
    }
   }catch(e){if(!refs.length)warnings.push('Cannot list children of '+pid);}
  }
  const found=new Map(kids.map(n=>[id(n.qProperty),n]));
  for(const key of refs){
   if(found.has(key)||visited.has(key))continue;
   try{found.set(key,index.get(key)||await readNode(key));}
   catch(e){warnings.push('Unavailable child '+key+' in '+pid);}
  }
  const result=[];
  for(const child of [...new Set([...refs.map(k=>found.get(k)),...kids])]){
   if(!child)continue;
   const key=id(child.qProperty);
   if(key&&(!kind(child.qProperty)||kind(child.qProperty)==='listbox'&&!child.qProperty.qListObjectDef)){
    try{result.push(await readNode(key));continue;}catch(e){warnings.push('Incomplete child '+key);}
   }
   result.push(child);
  }
  if(!result.length&&!p.qListObjectDef)warnings.push((p.title||pid)+': no child objects exposed by Qlik.');
  return {qProperty:p,qChildren:result};
 }
 async function walk(t,pane,state,depth,inside=false){
  if(!t?.qProperty||depth>20)return;
  let p=t.qProperty,k=kind(p),pid=id(p);
  if(pid&&(pid===sid||pid===oid||visited.has(pid)))return;
  if(pid)visited.add(pid);
  state=state||hasState(p);
  inside=inside||container(p);
  if(p.qExtendsId){
   if(inside){
    try{
     const linked=await readNode(p.qExtendsId);
     if(kind(linked.qProperty)==='filterpane'||container(linked.qProperty)||linked.qProperty.qListObjectDef)
      return await walk(linked,pane,state,depth+1,true);
    }catch(e){warnings.push('Cannot resolve linked source '+pid);}
   }
   if(k==='filterpane'||pane||k==='masterobject'||!k)warnings.push('Linked source '+(p.title||pid)+' skipped (Master visualization).');
   return;
  }
  if(container(p)||k==='filterpane')t=await expand(t);
  if(k==='filterpane'){
   pane={alignment:{},name:String(p.title||('Filter Pane '+(panes+1))),id:pid};
   if(inside)pane.name='Layout / '+pane.name;
   readAlignment(p,pane.alignment);panes++;
  }
  if(inside&&!pane&&p.qListObjectDef&&k==='listbox')pane={alignment:{},name:'Layout / Listbox',id:pid};
 if(pane&&p.qListObjectDef){var d=convert(p);
 for(const k of ['dpTitleAlign','dpValueAlign']){
  if(!d.qDef[k]&&pane.alignment[k])d.qDef[k]=pane.alignment[k];
 }
 const detected={};
 for(const k of ['dpTitleAlign','dpValueAlign'])if(!d.qDef[k]&&visibleCenter(pid,k))detected[k]='center';
 var key=defKey(d),label=String(p.title||'').trim()||dimLabel(d),row={detected,label:label,pane:pane.name,dimension:d,status:'new',reason:'',key:key};try{var fd=await effective(app,d,cache);if(d.qLibraryId)row.label=fd.masterTitle||String(p.title||'').trim()||(String(fd.qFieldLabels&&fd.qFieldLabels[0]||'').trim()||fields(fd)[0]||label);var f=fields(fd)[0];row.field=f||'';if(state){row.status='skipped';row.reason='Alternate state';}else if(!normal(fd)){row.status='skipped';row.reason='Drill-down / cyclic / invalid dimension';}else if(seen.has(key)||seenFields.has(fieldKey(f))){row.status='existing';row.reason='Already present or duplicate in scan';}else{seen.add(key);seenFields.add(fieldKey(f));}}catch(e){row.status='skipped';row.reason=e.message;}rows.push(row);}
 for(const child of orderedChildren(t)){
   try{await walk(child,pane,state,depth+1,inside);}
   catch(err){warnings.push('Cannot inspect '+id(child.qProperty)+': '+err.message);}
  }}
 // Use the current sheet's cells only. Some clients omit individual cells from the tree.
 var kids=orderedChildren(root),byId=new Map(kids.map(t=>[id(t.qProperty),t]));for(var cell of visualCells(sheet.cells)){if(!cell||!cell.name){warnings.push('Unknown sheet cell skipped.');continue;}if(cell.name===oid)continue;try{var t=byId.get(cell.name)||await tree(app,cell.name);await walk(t,null,hasState(sheet),0);}catch(e){warnings.push('Could not inspect '+cell.name+': '+e.message);}}
 return {rows,panes,warnings,before};}
function plan(before,rows,keys){var used=new Set(before.map(defKey)),added=[],lookup=new Map(rows.filter(r=>r.status==='new').map(r=>[r.key,r]));for(var key of keys){var row=lookup.get(key);if(!row||used.has(key))continue;used.add(key);added.push(clone(row.dimension));}if(before.length+added.length>LIMIT)throw Error('Maximum '+LIMIT+' native dimensions. Select fewer fields.');return {added,after:before.concat(added)};}
// Qlik's client-side dimension editor uses qDef.cId. The engine accepts
// dimensions without it, but those entries can be invisible in the editor.
// Only fill missing IDs; preserve all existing IDs and dimension settings.
var importSequence=0;
function withClientIds(before,added){
 var prefix='dp'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)+(++importSequence).toString(36)+'x';
 var used=new Set(before.concat(added).map(d=>d&&d.qDef&&d.qDef.cId).filter(x=>typeof x==='string'&&x.trim())),seq=0,count=0;
 var next=added.map(d=>{if(!d||(!d.qLibraryId&&!fields(d.qDef).length))return d;
  if(d.qDef&&typeof d.qDef.cId==='string'&&d.qDef.cId.trim())return d;
  var cid;do{cid=prefix+(++seq).toString(36);}while(used.has(cid));used.add(cid);count++;
  return Object.assign({},d,{qDef:Object.assign({},d.qDef||{},{cId:cid})});});
 return {next,count};}
async function repair(app,sid,oid){guard(app,sid);var sm=await object(app,sid),sheet=props(await sm.getProperties()),tm=await object(app,oid),raw=props(await tm.getProperties());var before=clone(targetCheck(raw,oid,sheet)),fixed=withClientIds([],before);if(!fixed.count)return 0;await write(app,sid,oid,before,fixed.next);return fixed.count;}
function guard(app,sid){if(!mode()||sheetId()!==sid)throw Error('Sheet or edit mode changed. No changes made.');var now=qlik.currApp();if(now!==app&&!(now&&now.id&&app.id&&now.id===app.id)&&(!engine(app)||engine(now)!==engine(app)))throw Error('Application changed. No changes made.');}
function memory(app){return app.id?String(app.id):engine(app)||app;}
async function write(app,sid,oid,expected,next){guard(app,sid);var sm=await object(app,sid),sheet=props(await sm.getProperties()),tm=await object(app,oid),raw=props(await tm.getProperties());var actual=targetCheck(raw,oid,sheet);if(!equal(actual,expected))throw Error('Dimensions changed since preview. Scan again. No changes made.');if(typeof tm.applyPatches!=='function')throw Error('Qlik write API unavailable.');guard(app,sid);await tm.applyPatches([{qOp:'replace',qPath:'/qHyperCubeDef/qDimensions',qValue:JSON.stringify(next)}],false);var check=props(await tm.getProperties());var actualAfter=check.qHyperCubeDef&&check.qHyperCubeDef.qDimensions;
 if(!Array.isArray(actualAfter)||actualAfter.length!==next.length||!equal(actualAfter.slice(0,Math.min(expected.length,next.length)),next.slice(0,Math.min(expected.length,next.length)))||!equal(actualAfter.map(defKey),next.map(defKey))||next.some((d,i)=>d&&d.qDef&&d.qDef.cId&&(!actualAfter[i].qDef||actualAfter[i].qDef.cId!==d.qDef.cId))){
 // Engines can normalize properties: never guess or auto-rollback an unexpected server result.
 throw Error('Qlik accepted the write but returned different properties. Inspect native dimensions before retrying.');}return clone(actualAfter);}
async function commit(app,sid,oid,preview,keys,choices){guard(app,sid);var fresh=await scan(app,sid,oid);if(!equal(fresh.before,preview.before))throw Error('Existing dimensions changed. Scan again.');var oldPlan=plan(preview.before,preview.rows,keys),newPlan=plan(fresh.before,fresh.rows,keys);// A master ID is stable even if the field behind it was edited after preview.
 const chosen=new Set(keys);
 const resolved=rows=>rows.filter(r=>r.status==='new'&&chosen.has(r.key)).map(r=>[r.key,r.field,r.label]);
 if(!equal(oldPlan.added,newPlan.added)||!equal(resolved(preview.rows),resolved(fresh.rows)))throw Error('Source filters changed. Scan again.');if(!newPlan.added.length)return 0;if(choices)for(const dim of newPlan.added){
 const choice=choices.get(defKey(dim));if(!choice)continue;
 for(const k of ['dpTitleAlign','dpValueAlign']){
  const a=horizontal(choice[k]);if(a)dim.qDef[k]=a;else delete dim.qDef[k];
 }
}
var prepared=withClientIds(fresh.before,newPlan.added);var saved=await write(app,sid,oid,fresh.before,fresh.before.concat(prepared.next));undoByApp.set(memory(app),{sid,oid,before:fresh.before,after:saved,count:newPlan.added.length});return newPlan.added.length;}
async function undo(app,sid,oid){var last=undoByApp.get(memory(app));if(!last||last.sid!==sid||last.oid!==oid)throw Error('No import to undo in this browser session for this object.');await write(app,sid,oid,last.after,last.before);undoByApp.delete(memory(app));return last.count;}
function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function dialog(titleText,detailText){var closeCallback;var previous=document.activeElement,overlay=el('div','dpi-overlay'),box=el('section','dpi-box'),head=el('header','dpi-header'),title=el('div','dpi-title'),close=el('button','dpi-close','×'),body=el('div','dpi-body','Scanning current sheet…'),footer=el('footer','dpi-footer');var closed=false,busy=false;box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',titleText||'Smart Filter Import');close.type='button';close.setAttribute('aria-label','Close');title.append(el('h2','',titleText||'Smart Filter Import'),el('p','',detailText||'Native filters and Layout Containers · Current sheet'));head.append(title,close);box.append(head,body,footer);overlay.append(box);document.body.append(overlay);function dismiss(){if(busy||closed)return;closed=true;if(closeCallback)closeCallback();overlay.remove();document.removeEventListener('keydown',key,true);active=false;if(previous&&previous.isConnected)previous.focus();}function key(e){if(e.key==='Escape'){e.stopPropagation();dismiss();}if(e.key==='Tab'){var nodes=Array.from(box.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),summary'));if(!nodes.length)return;var a=nodes[0],b=nodes[nodes.length-1];if(e.shiftKey&&(document.activeElement===a||!box.contains(document.activeElement))){e.preventDefault();b.focus();}else if(!e.shiftKey&&(document.activeElement===b||!box.contains(document.activeElement))){e.preventDefault();a.focus();}}}close.onclick=dismiss;document.addEventListener('keydown',key,true);close.focus();return {body,footer,dismiss,onClose:fn=>{closeCallback=fn;},closed:()=>closed,setBusy:v=>{busy=v;close.disabled=v;}};}
function btn(text,fn,cls){var b=el('button',cls||'dpi-button',text);b.type='button';b.onclick=fn;return b;}
async function open(data,previous){
 if(active)return;if(!mode()){return core.report('Smart Filter Import','Edit mode is required.');}
 var oid=sourceId(data),sid=sheetId(),app=qlik.currApp();
 if(!oid||!sid||!app){return core.report('Smart Filter Import','Select QWorkspace on the current sheet and reopen its properties.');}
 active=true;var ui=dialog();
 try{
  var result=await scan(app,sid,oid);if(ui.closed())return;
  var body=ui.body;body.replaceChildren();
  var available=result.rows.filter(r=>r.status==='new'),remaining=Math.max(0,LIMIT-result.before.length),others=result.rows.length-available.length;
  var stats=el('div','dpi-stats');
  [[result.panes,'Filter panes'],[result.rows.length,'Dimensions'],[available.length,'New fields'],[remaining,'Free slots']].forEach(function(pair,i){var stat=el('div','dpi-stat'+(i===2?' dpi-stat-new':''));stat.append(el('strong','',String(pair[0])),el('span','',pair[1]));stats.append(stat);});
  var note=el('div','dpi-note');note.append(el('span','dpi-shield','✓'),el('span','','Safe import · Existing fields, native panes and selections stay unchanged.'));
  body.append(stats,note);
  var toolbar=el('div','dpi-toolbar'),all=el('input');all.type='checkbox';var allLabel=el('label','dpi-all');allLabel.append(all,document.createTextNode('Select all new'));
  var showOther=el('input');showOther.type='checkbox';var otherLabel=el('label','dpi-all dpi-show-other');otherLabel.append(showOther,document.createTextNode('Show existing / skipped ('+others+')'));showOther.disabled=!others;
  toolbar.append(allLabel,otherLabel);body.append(toolbar);
  var list=el('div','dpi-list'),checks=[],lines=[];
  const alignments=new Map();
  var ordered=available.concat(result.rows.filter(r=>r.status!=='new'));
  body.append(el('p','dpi-order-hint','Default: screen grid order, then native listbox order. Drag or use ↑ ↓ to adjust before import. Titles default to right. Values use detected alignment. Both can be changed here; Default uses QWorkspace settings.'));
  function rearrange(from,to){if(importBusy||from<0||to<0||from>=checks.length||to>=checks.length||from===to)return;checks.splice(to,0,checks.splice(from,1)[0]);checks.forEach((x,i)=>{list.insertBefore(x.line,lines[0]||empty);x.up.disabled=i===0;x.down.disabled=i===checks.length-1;});update();}
  var dragKey=null,importBusy=false;
  for(const row of ordered){
   var line=el('label','dpi-row '+(row.status==='new'?'dpi-row-new':'dpi-row-other')),check=el('input');check.type='checkbox';check.disabled=row.status!=='new';check.checked=false;
   var desc=el('span','dpi-description'),name=el('strong','',row.label),source=el('small','dpi-source',row.pane);name.dir='auto';desc.append(name);
   var meta=el('div','dpi-meta');meta.append(source);if(row.field&&row.field!==row.label){var field=el('small','dpi-field',row.field);field.dir='auto';meta.append(field);}desc.append(meta);
   if(row.status==='new'){
    const props=row.dimension.qDef,choice={};alignments.set(row.key,choice);
    const a=el('div','dpi-align');
    for(const [key,label] of [['dpTitleAlign','Title'],['dpValueAlign','Values']]){
     const select=el('select');select.setAttribute('aria-label',label+' alignment · '+row.label);
     for(const v of ['','left','center','right'])select.add(new Option(v||'Default',v));
     select.value=choice[key]=props[key]||row.detected?.[key]||'';
     select.onchange=()=>{choice[key]=select.value;};select.onclick=e=>e.stopPropagation();
     a.append(el('span','',label),select);
    }
    desc.append(a);
   }
   var status=el('span','dpi-status '+row.status,row.status==='new'?'New':row.status==='existing'?'Already added':'Skipped');if(row.reason)status.title=row.reason;
   line.append(check,desc,status);if(row.status==='skipped')desc.append(el('small','dpi-skip-reason',row.reason));list.append(line);
   if(!check.disabled){var orderTools=el('span','dpi-order-tools'),up=btn('↑',e=>{e.preventDefault();var i=checks.findIndex(x=>x.row===row);rearrange(i,i-1);}),down=btn('↓',e=>{e.preventDefault();var i=checks.findIndex(x=>x.row===row);rearrange(i,i+1);});up.setAttribute('aria-label','Move up '+row.label);down.setAttribute('aria-label','Move down '+row.label);orderTools.append(up,down);line.append(orderTools);line.draggable=true;line.ondragstart=e=>{dragKey=row.key;e.dataTransfer.setData('text/plain',row.key);e.dataTransfer.effectAllowed='move';};line.ondragover=e=>{if(dragKey)e.preventDefault();};line.ondrop=e=>{e.preventDefault();rearrange(checks.findIndex(x=>x.row.key===dragKey),checks.findIndex(x=>x.row===row));dragKey=null;};line.ondragend=()=>{dragKey=null;};checks.push({check,row,line,up,down});}else lines.push(line);
  }
  var empty=el('div','dpi-empty',result.rows.length?'No new dimensions to import.':'No native Filter Pane dimensions found on this sheet.');list.append(empty);body.append(list);
  function toggleOthers(){lines.forEach(line=>line.hidden=!showOther.checked);empty.hidden=!!available.length||(showOther.checked&&others>0);}
  showOther.onchange=toggleOthers;toggleOthers();
  if(result.warnings.length){var warnings=el('details','dpi-warnings');warnings.append(el('summary','',result.warnings.length+' scan warning(s)'),el('p','dpi-warning',result.warnings.join('\n')));body.append(warnings);}
  var msg=el('p','dpi-message','');msg.setAttribute('role','status');body.append(msg);
  var selected=el('span','dpi-selected',''),cancel=btn('Cancel',ui.dismiss),apply=btn('Import',async()=>{
   var keys=checks.filter(x=>x.check.checked).map(x=>x.row.key);if(!keys.length||keys.length>remaining)return;
   importBusy=true;ui.setBusy(true);apply.disabled=cancel.disabled=true;all.disabled=showOther.disabled=true;checks.forEach(x=>{x.check.disabled=x.up.disabled=x.down.disabled=true;x.line.draggable=false;});msg.textContent='Importing…';
   try{var count=await commit(app,sid,oid,result,keys,alignments);ui.setBusy(false);ui.dismiss();await core.report('Smart Filter Import',count+' dimension(s) imported. Native Filter Panes preserved.\n\nClose and reopen edit mode (or reload the sheet) to refresh the native Dimensions panel.');}
   catch(e){
    msg.textContent=e.message;ui.setBusy(false);cancel.disabled=false;
    var again=btn('Scan again',function(){
      if(sheetId()!==sid||sourceId(data)!==oid||!mode()){msg.textContent='Return to the original sheet and object in edit mode.';return;}
      ui.dismiss();return open(data,new Set(keys));
    });
    ui.footer.append(again);again.focus();
   }
  },'dpi-button dpi-primary');
  function update(){var n=checks.filter(x=>x.check.checked).length;all.checked=n>0&&n===checks.length;all.indeterminate=n>0&&n<checks.length;all.disabled=!checks.length||remaining===0;selected.textContent=n+' selected · '+remaining+' slots available';apply.textContent='Import selected ('+n+')';apply.disabled=!n||n>remaining;msg.textContent=n>remaining?'Maximum '+LIMIT+' dimensions: select at most '+remaining+'.':'';}
  checks.forEach((x,i)=>{x.up.disabled=i===0;x.down.disabled=i===checks.length-1;x.check.checked=previous instanceof Set?previous.has(x.row.key):i<remaining;x.check.onchange=update;});all.onchange=()=>{checks.forEach((x,i)=>x.check.checked=all.checked&&i<remaining);update();};ui.footer.append(selected,cancel,apply);update();
 }catch(e){if(!ui.closed()){ui.body.textContent=e.message;ui.footer.append(btn('Close',ui.dismiss));}}
}
async function undoAction(data){if(active||!mode())return;active=true;try{var app=qlik.currApp(),sid=sheetId(),oid=sourceId(data),last=undoByApp.get(memory(app));if(!last||last.sid!==sid||last.oid!==oid)throw Error('No import to undo for this object in this browser session.');if(!await core.report('Undo last import','Remove the '+last.count+' last imported dimension(s)?\n\nSettings for those imported dimensions may be lost. Existing dimensions and native Filter Panes stay unchanged.','Remove imported'))return;var n=await undo(app,sid,oid);await core.report('Undo last import',n+' imported dimension(s) removed.');}catch(e){await core.report('Undo last import',String(e&&e.message||e));}finally{active=false;}}
async function repairAction(data){if(active||!mode())return;active=true;try{var app=qlik.currApp(),sid=sheetId(),oid=sourceId(data);if(!oid||!sid||!app)throw Error('Select QWorkspace in edit mode.');if(!await core.report('Repair native Dimensions panel','Repair missing client IDs for existing dimensions?\n\nFields, labels, settings, order and selections remain preserved.','Repair IDs'))return;var n=await repair(app,sid,oid);await core.report('Repair native Dimensions panel',n?n+' dimension ID(s) repaired.\n\nExit edit mode, reload the sheet and reopen Dimensions.':'No missing dimension IDs found.');}catch(e){await core.report('Repair native Dimensions panel',String(e&&e.message||e));}finally{active=false;}}
// Explicit conversion only. Patch missing properties, never replace native dimensions.
var migrationLabels={dpPinned:'Pin on sheet',dpCategory:'Category',dpCategoryNew:'New category',dpTooltip:'Tooltip',dpShowCondition:'Show condition',dpDisplay:'Filter display',dpSort:'Sort order'};
function displaySetting(value){
 if(value==null)return '';
 if(typeof value!=='object')return String(value);
 for(var key of ['qStringExpression','qValueExpression','qExpr']){
   if(value[key]!==undefined)return displaySetting(value[key]);
 }
 return JSON.stringify(value);
}
function migrationRows(dimensions,changes){
 return changes.map(function(change){
   return {label:dimLabel(dimensions[change.index]),items:Object.entries(change.values).map(function(entry){
     return [migrationLabels[entry[0]]||entry[0],displaySetting(entry[1])];
   })};
 });
}
function appendReviewRow(body,title,details,state){
 var row=el('section','dpi-review-row'),header=el('div','dpi-review-title'),name=el('strong','',title);
 name.dir='auto';
 header.append(name);
 if(state)header.append(el('span','dpi-status '+(state==='Visible'?'existing':'skipped'),state));
 row.append(header);
 var list=el('dl','dpi-review-details');
 details.forEach(function(pair){
   var value=el('dd','',pair[1]);value.dir='auto';
   list.append(el('dt','',pair[0]),value);
 });
 row.append(list);
 body.append(row);
}
// Only the explicit settings migration can target a master. Import, repair
// and undo always retain targetCheck's independent-object restrictions.
function migrationDims(raw,oid,sheet,master,allowStates){
 if(!master){
  if(!allowStates)return targetCheck(raw,oid,sheet);
  if(!raw||id(raw)!==oid||kind(raw)!=='qworkspace'||raw.qExtendsId)throw Error('Select an independent QWorkspace object.');
  if(!sheet||kind(sheet)!=='sheet'||!Array.isArray(sheet.cells)||!sheet.cells.some(c=>c&&c.name===oid))throw Error('QWorkspace must be on the current sheet.');
  if(!raw.qHyperCubeDef||!Array.isArray(raw.qHyperCubeDef.qDimensions))throw Error('Native dimensions unavailable.');
  return raw.qHyperCubeDef.qDimensions;
 }
 if(!raw||id(raw)!==oid||raw.qInfo.qType!=='masterobject'||raw.qExtendsId||kind(raw)!=='qworkspace')
   throw Error('Expected a QWorkspace master visualization.');
 const dims=raw.qHyperCubeDef&&raw.qHyperCubeDef.qDimensions;
 if(!Array.isArray(dims)||(!allowStates&&hasState(raw)))throw Error('Master dimensions unavailable or alternate state in use.');
 return dims;
}
async function migrationTarget(app,sid,oid,allowStates){
 guard(app,sid);
 const source=await object(app,oid),instance=props(await source.getProperties());
 if(!instance||id(instance)!==oid)throw Error('QWorkspace object unavailable.');
 const linked=!!instance.qExtendsId,master=linked||instance.qInfo.qType==='masterobject';
 const targetId=linked?instance.qExtendsId:oid;
 let sheet=null;
 if(linked||!master){
   if(!sid)throw Error('Select the object on the current sheet.');
   sheet=props(await (await object(app,sid)).getProperties());
   if(id(sheet)!==sid||kind(sheet)!=='sheet'||!Array.isArray(sheet.cells)||!sheet.cells.some(c=>c&&c.name===oid))
     throw Error('The selected object is no longer on this sheet.');
   if(!allowStates&&(hasState(instance)||hasState(sheet)))throw Error('Alternate states are not supported for migration.');
 }
 const model=linked?await object(app,targetId):source;
 const raw=linked?props(await model.getProperties()):instance;
 const dimensions=migrationDims(raw,targetId,sheet,master,allowStates);
 guard(app,sid);
 if(raw.dpMigratedFields!==undefined&&!Array.isArray(raw.dpMigratedFields))throw Error('Invalid migration history.');
 return {model,raw,dimensions,master,targetId,linked};
}
function migrationSnapshot(target,plan){
 return clone({targetId:target.targetId,master:target.master,linked:target.linked,
   dimensions:target.dimensions,changes:plan(target.raw),history:target.raw.dpMigratedFields});
}
async function diagnoseCategories(data,describe){
 if(active||!mode())return;
 active=true;
 try{
   const app=qlik.currApp(),sid=sheetId(),oid=sourceId(data);
   if(!app||!oid)throw Error('Select QWorkspace in edit mode.');
   const model=await object(app,oid),source=props(await model.getProperties());
   if(id(source)!==oid)throw Error('Object changed.');
   const linked=!!source.qExtendsId;
   const master=linked||source.qInfo.qType==='masterobject';
   const raw=linked?props(await (await object(app,source.qExtendsId)).getProperties()):source;
   if(id(raw)!==(source.qExtendsId||oid)||kind(raw)!=='qworkspace')throw Error('QWorkspace object unavailable.');
   const identity=linked?'Linked instance '+oid+' → master '+source.qExtendsId:master?'Master visualization '+oid:'Independent object '+oid;
   const lines=[identity,'Read only · (absent) means missing. "" means explicitly blank.'];
   let layout=null;
   try{
     const reply=await model.getLayout();
     layout=reply&&(reply.qLayout||reply.result&&reply.result.qLayout||reply);
     if(!layout||layout.qInfo&&id(layout)!==oid||!Array.isArray(layout.qHyperCube&&layout.qHyperCube.qDimensionInfo))
       throw Error('qDimensionInfo unavailable');
   }catch(e){layout=null;lines.push('Evaluated values unavailable. Showing saved settings only.');}
   const rows=describe(raw,layout);
   lines.push(...(rows.length?rows:['No dimensions configured.']));
   if(linked&&typeof model.getEffectiveProperties==='function'){
     try{
       const effective=props(await model.getEffectiveProperties());
       if(effective&&effective.qHyperCubeDef){
         const live=describe(Object.assign({},raw,effective,{filterHub:Object.assign({},raw.filterHub,effective.filterHub)}),layout);
         if(!equal(rows,live))lines.push('Effective settings of the linked instance',...live);
       }
     }catch(e){lines.push('Effective instance properties unavailable.');}
   }
   guard(app,sid);
   if(sourceId(data)!==oid)throw Error('Object changed. Reopen the diagnostic.');
   await core.report('Diagnose categories',lines.join('\n\n'));
 }catch(e){await core.report('Diagnose categories',String(e.message||e));}
 finally{active=false;}
}
let currentReview=null;
function closeReview(layout){
 if(currentReview&&currentReview.oid===sourceId(layout))currentReview.dismiss();
}
async function review(data,view,describe){
 if(active||!mode())return;
 var app=qlik.currApp(),sid=sheetId(),oid=sourceId(data);
 if(!app||!oid||(!sid&&view!=='migration'))return core.report('QWorkspace','Select QWorkspace in edit mode.');
 var migration=view==='migration';
 var title=migration?'Preview previous settings':'Filter visibility';
 active=true;
 var ui=dialog(title,migration?'Values proposed for Dimensions':'Current Qlik result for each dimension');
 function sameContext(){
   try{guard(app,sid);return sourceId(data)===oid;}catch(ignore){return false;}
 }
 currentReview={oid,dismiss:ui.dismiss};
 var stopContext=core.watchVisible(function(){
   if(!sameContext())ui.dismiss();
 },350);
 ui.onClose(function(){stopContext();currentReview=null;});
 var sequence=0;
 async function refresh(){
   var revision=++sequence;
   ui.body.replaceChildren(el('p','dpi-note','Reading settings…'));
   ui.footer.replaceChildren(btn('Close',ui.dismiss));
   try{
     if(!sameContext()){ui.dismiss();return;}
     var rows,snapshot;
     if(migration){
       const target=await migrationTarget(app,sid,oid);
       snapshot=migrationSnapshot(target,describe);
       rows=migrationRows(snapshot.dimensions,snapshot.changes);
     }else{
       var tm=await object(app,oid),raw=props(await tm.getProperties());
       if(id(raw)!==oid||kind(raw)!=='qworkspace')throw Error('QWorkspace object unavailable.');
       if(typeof tm.getLayout!=='function')throw Error('The Qlik model did not provide a layout for this object.');
       var response=await tm.getLayout(),layout=response&&(response.qLayout||response.result&&response.result.qLayout||response);
       if(!layout||layout.qInfo&&id(layout)!==oid)throw Error('Layout unavailable. Refresh the diagnostic.');
       if(raw.qExtendsId){
         if(typeof tm.getEffectiveProperties!=='function')throw Error('Effective properties unavailable for this linked instance.');
         var effective=props(await tm.getEffectiveProperties());
         raw=Object.assign({},raw,effective,{filterHub:Object.assign({},raw.filterHub,effective&&effective.filterHub)});
       }
       rows=describe(raw,layout);
     }
     if(ui.closed()||revision!==sequence)return;
     if(!sameContext()){ui.dismiss();return;}
     ui.body.replaceChildren();
     if(migration&&snapshot.master)ui.body.append(el('p','dpi-note','Master '+snapshot.targetId+' · any copy affects ALL linked instances.'));
     if(!rows.length)ui.body.append(el('p','dpi-empty',migration?'No previous settings left to copy.':'No dimensions configured.'));
     if(migration&&rows.length)ui.body.append(el('p','dpi-note',rows.length+' dimension(s) with settings to copy.'));
     rows.forEach(function(row){
       if(migration)appendReviewRow(ui.body,row.label,row.items);
       else appendReviewRow(ui.body,row.label,[['Source',row.source],['Expression',row.expression||'—'],['Result',row.result]],row.state);
     });
     const reportText=rows.map(function(row){
       var details=migration?row.items:[['Source',row.source],['Expression',row.expression||'—'],['Result',row.result]];
       return row.label+'\n'+details.map(pair=>pair.join(' = ')).join('\n');
     }).join('\n\n');
     if(reportText)ui.footer.append(btn('Copy report',async function(){
       try{await navigator.clipboard.writeText(reportText);this.textContent='Copied';}
       catch(e){await core.report(title,reportText);}
     }));
     ui.footer.append(btn('Refresh',refresh));
     if(migration&&rows.length)ui.footer.append(btn('Copy these settings',function(){
       if(!sameContext()){ui.dismiss();return;}
       ui.dismiss();
       return copySettings(data,describe,snapshot);
     },'dpi-button dpi-primary'));
   }catch(error){
     if(ui.closed()||revision!==sequence)return;
     if(!sameContext()){ui.dismiss();return;}
     ui.body.textContent=String(error.message||error);
     ui.footer.append(btn('Retry',refresh));
   }
 }
 await refresh();
}

async function copySettings(data,plan,expected){
 if(active||!mode())return;
 active=true;
 try{
   const app=qlik.currApp(),sid=sheetId(),oid=sourceId(data);
   if(!app||!oid)throw Error('Select QWorkspace in edit mode.');
   const first=migrationSnapshot(await migrationTarget(app,sid,oid),plan);
   if(expected&&!equal(expected,first))throw Error('Settings changed since the preview. Open a new preview.');
   if(!first.changes.length){
     await core.report('Previous settings','No previous settings left to copy.');
     return 0;
   }
   const warning=first.master?'This changes master '+first.targetId+' and ALL its linked instances.\n\n':'';
   const description=warning+'Copy earlier settings into '+first.changes.length+' dimension(s)? Keep current edits and stop reusing old settings for copied fields.\n\n'+
     migrationRows(first.dimensions,first.changes).map(row=>row.label+'\n'+row.items.map(pair=>pair.join(' = ')).join('\n')).join('\n\n');
   if(!await core.report('Copy previous settings to Dimensions',description,first.master?'Update master and ALL instances':'Copy settings'))return 0;
   if(sourceId(data)!==oid)throw Error('Object changed. Reopen the preview.');
   const target=await migrationTarget(app,sid,oid),tm=target.model;
   const fresh=migrationSnapshot(target,plan);
   if(!equal(first,fresh))throw Error('Target, settings or dimensions changed. Reopen the object and try again.');
   const patches=[];
   for(const item of fresh.changes){
     for(const [name,value] of Object.entries(item.values)){
       const def=fresh.dimensions[item.index].qDef;
       if(!/^dp(Category|CategoryNew|Tooltip|ShowCondition|Display|Sort)$/.test(name)||Object.prototype.hasOwnProperty.call(def,name))throw Error('Unexpected dimension property.');
       patches.push({qOp:'add',qPath:'/qHyperCubeDef/qDimensions/'+item.index+'/qDef/'+name,qValue:JSON.stringify(value)});
       def[name]=value;
     }
   }
   // Persist the migration only as part of an explicit, guarded copy. Original overrides remain untouched.
   const migrated=Array.from(new Set((fresh.history||[]).concat(fresh.changes.map(item=>item.key))));
   patches.push({qOp:fresh.history?'replace':'add',qPath:'/dpMigratedFields',qValue:JSON.stringify(migrated)});
   guard(app,sid);
   if(typeof tm.applyPatches!=='function')throw Error('Qlik write API unavailable.');
   await tm.applyPatches(patches,false);
   const saved=props(await tm.getProperties());
   const after={history:saved.dpMigratedFields,dimensions:saved.qHyperCubeDef&&saved.qHyperCubeDef.qDimensions};
   if(!equal(after.history,migrated)||!equal(after.dimensions,fresh.dimensions))throw Error('Qlik returned different properties. Check Dimensions before continuing.');
   return fresh.changes.length;
 }catch(error){await core.report('Previous settings',error.message||String(error));return 0;}
 finally{active=false;}
}
async function manageCategories(data,catalog){
 if(active)return;
 active=true;
 let dlg;
 try{
  const app=qlik.currApp(),sid=sheetId(),oid=sourceId(data);
  guard(app,sid);
  if(!oid)throw Error('Select a QWorkspace object.');
  const tm=await object(app,oid);
  async function read(){
   const p=props(await tm.getProperties());
   if(id(p)!==oid||kind(p)!=='qworkspace')throw Error('QWorkspace object unavailable.');
   if(p.qExtendsId)throw Error('This is a linked master instance. Edit the original Master Visualization to manage categories.');
   return {names:catalog(p),saved:p.dpCategories,mode:p.filterHub?.options?.categoryMode||'auto',master:p.qInfo&&p.qInfo.qType==='masterobject'};
  }
  const first=await read(), names=first.names, old=first.saved||{};
  if(!names.length)throw Error('Assign a category in Dimensions / fx first.');
  let order=Array.from(new Set((Array.isArray(old.order)?old.order:[]).filter(n=>names.includes(n)).concat(names)));
  let manual=!!old.order?.length,drag=-1;
  guard(app,sid);
  dlg=document.createElement('dialog');dlg.className='dp-cat-editor';dlg.dir='ltr';
  dlg.setAttribute('aria-label','Filter categories');
  dlg.innerHTML='<h2>Filter categories</h2><label>Open on launch<select></select></label><p></p><div class="dp-cat-list"></div><footer><button data-reset>Reset order</button><button data-cancel>Cancel</button><button data-save>Save</button></footer>';
  const list=dlg.querySelector('.dp-cat-list'),sel=dlg.querySelector('select');
  sel.add(new Option('Use “Initially” setting',''));
  names.forEach(n=>{const o=new Option(n,n);o.dir='auto';sel.add(o);});
  sel.value=names.includes(old.open)?old.open:'';
  dlg.querySelector('p').textContent=(first.master?'Master Visualization: saved changes affect all linked instances. ':'')+(first.mode==='flat'?'Switch Display categories to Automatic or Collapsible to see groups.':first.mode==='grouped'?'Headings keeps all groups open. Use Collapsible for a single open group.':'Drag or use the arrows to reorder. The selected group opens alone.');
  function move(i,j){
   if(i<0||j<0||i>=order.length||j>=order.length||i===j)return;
   order.splice(j,0,order.splice(i,1)[0]);manual=true;draw();
   list.children[j].querySelector('button:not(:disabled)').focus();
  }
  function draw(){
   list.replaceChildren();
   order.forEach((name,i)=>{
    const row=document.createElement('div');row.draggable=true;
    row.innerHTML='<span aria-hidden="true">⠿</span><bdi></bdi><button>↑</button><button>↓</button>';
    row.querySelector('bdi').textContent=name;
    row.querySelectorAll('button').forEach((b,k)=>{
     const j=i+(k?1:-1);b.disabled=j<0||j>=order.length;
     b.setAttribute('aria-label',(k?'Move down ':'Move up ')+name);b.onclick=()=>move(i,j);
    });
    row.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i));e.dataTransfer.effectAllowed='move';};
    row.ondragover=e=>{if(drag>=0){e.preventDefault();row.classList.add('target');}};
    row.ondragleave=()=>row.classList.remove('target');
    row.ondragend=()=>{drag=-1;list.querySelectorAll('.target').forEach(r=>r.classList.remove('target'));};
    row.ondrop=e=>{e.preventDefault();row.classList.remove('target');move(drag,i);drag=-1;};
    list.append(row);
   });
  }
  draw();
  dlg.querySelector('[data-reset]').onclick=()=>{order=names.slice();manual=false;draw();};
  dlg.querySelector('[data-cancel]').onclick=()=>dlg.close();
  dlg.querySelector('[data-save]').onclick=()=>dlg.close('save');
  document.body.append(dlg);
  await new Promise(resolve=>{dlg.onclose=resolve;dlg.showModal();});
  if(dlg.returnValue!=='save')return;
  const next={order:manual?order:[],open:sel.value};
  if(!equal(first,await read()))throw Error('Categories changed. Reopen the manager.');
  guard(app,sid);
  await tm.applyPatches([{qOp:first.saved===undefined?'add':'replace',qPath:'/dpCategories',qValue:JSON.stringify(next)}],false);
  const result=await read();
  if(!equal(result.saved?.order,next.order)||result.saved?.open!==next.open)throw Error('Could not verify saved categories.');
 }catch(e){if(dlg){dlg.remove();dlg=null;}await core.report('Filter categories',String(e&&e.message||e));}
 finally{if(dlg)dlg.remove();active=false;}
}
// Apply only category edits; preserve every existing sheet override and its order.
function navigationCategoryPlan(rules,changes){
 const next=clone(Array.isArray(rules)?rules:[]);
 for(const [sheetId,group] of changes){
  const row=next.find(r=>r&&r.sheetId===sheetId);
  if(row){if(String(row.group||'')!==group)row.group=group;}
  else if(group)next.push({sheetId,alias:'',group,icon:'auto',hidden:false});
 }
 return next;
}
// Sheet groups are native app objects of type "sheetgroup". Their payload is
// not a stable public schema; accept explicit membership references only.
const nativeGroupFields=['sheetIds','qSheetIds','sheets','qSheets','sheetList','sheetRefs','members','memberIds','items','itemIds','groupItems','sheetGroupItems','groupedObjects','children','childIds','childObjects','qChildren','qChildList','qItems','objects','objectIds','objectList','qObjectList','groupedSheets','groupedSheetIds','qMembers','qSheetList','qSheetRefs','sheetGroupMembers','groupMembers','groupedItems','sheetItems','sheetReferences','qObjects','qObjectIds','qItemIds','sheetOrderList','group','sheetGroup','sheetgroup','data','content','entries','order','sheetOrder','qList','qData'];
const nativeRefFields=['sheetId','qSheetId','id','qId','refId','objectId','itemId','qGenericId','qInfo','qData','qProperty','sheet','object','ref','item','qChildList','value','groupId','sheetGroupId'];
const nativeReverseFields=['sheetGroup','sheetgroup','sheetGroupId','sheetgroupId','group','groupId','qGroupId','groups','groupIds','sheetGroups','sheetGroupIds','parentGroup','parentGroupId','qSheetGroup','qSheetGroupId','sheetGroupRef','groupRef','groupRefId','parentId','qParentId'];
function nativeText(...values){return values.find(v=>typeof v==='string'&&v.trim())?.trim().slice(0,250)||'';}
function nativeNumber(...values){for(const v of values)if(v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v))&&typeof v!=='boolean')return Number(v);return null;}
function nativeRefs(value,known,keys,depth=0,out=new Set(),budget={n:0}){
 if(depth>8||budget.n++>50000||value==null)return out;
 if(typeof value==='string'){if(known.has(value))out.add(value);else if(/^\s*[\[{]/.test(value)){const decoded=nativeNode(value);if(decoded!==value)nativeRefs(decoded,known,keys,depth+1,out,budget);}return out;}
 if(Array.isArray(value)){for(const v of value)nativeRefs(v,known,keys,depth+1,out,budget);return out;}
 if(typeof value!=='object')return out;
 for(const k of Object.keys(value)){
  if(known.has(k))out.add(k);
  if(keys.includes(k))nativeRefs(value[k],known,keys,depth+1,out,budget);
 }
 return out;
}
// Typed sheetgroup objects are dedicated metadata objects. If the known
// membership keys do not resolve, inspect structured references by exact ID
// while excluding descriptive/owner/identity fields (never use title matching).
function nativeGroupExact(value,known,out=new Set(),depth=0,budget={n:0}){
 if(depth>9||budget.n++>50000||value==null)return out;
 value=nativeNode(value);
 if(typeof value==='string'){if(known.has(value))out.add(value);return out;}
 if(typeof value!=='object')return out;
 if(Array.isArray(value)){for(const v of value)nativeGroupExact(v,known,out,depth+1,budget);return out;}
 for(const k of Object.keys(value)){
  if(/^(title|name|description|label|qName|qType|qExtendsId|owner|ownerId|qOwner|createdDate|modifiedDate|privileges|qPrivileges|tags|thumbnail|qId)$/i.test(k))continue;
  if(known.has(k))out.add(k);
  // qInfo.qId is an explicit child reference, not the group object's own ID.
  if(k==='qInfo'){const x=value[k]?.qId;if(depth>0&&known.has(x))out.add(x);continue;}
  nativeGroupExact(value[k],known,out,depth+1,budget);
 }
 return out;
}
function nativeReverseExact(value,known,out=new Set(),depth=0){
 if(depth>5||!value||typeof value!=='object')return out;
 for(const k of Object.keys(value)){
  if(/^(qMetaDef|qMeta|metadata|meta|qData|properties|sheetProperties|layout|data)$/i.test(k))nativeReverseExact(nativeNode(value[k]),known,out,depth+1);
  else if(/group/i.test(k)&&!/(title|name|label|description|color|expression)/i.test(k))for(const id of nativeRefs(value[k],known,nativeRefFields.concat(nativeReverseFields)))out.add(id);
 }
 return out;
}
function nativeMembership(records,sheetRows){
 const known=new Set(sheetRows.map(r=>r.sheetId||r.qInfo?.qId).filter(Boolean)),ranks=new Map(sheetRows.map((r,i)=>[r.sheetId||r.qInfo?.qId,nativeNumber(r.rank,r.qData?.rank,r.qMeta?.rank)??i]));
 const groups=[],byId=new Map();
 records.forEach((record,i)=>{
  const item=record.item||record, p=record.properties||{}, l=record.layout||{}, d=nativeNode(item.qData)||{}, m=nativeNode(item.qMeta)||{};
  const gid=item.qInfo?.qId,type=String(item.qInfo?.qType||'').toLowerCase();
  if(!gid||type!=='sheetgroup'||byId.has(gid))return;
  const name=nativeText(p.qMetaDef?.title,l.qMeta?.title,d.title,m.title,p.title,l.title,d.groupTitle,p.name,l.name,d.name,p.qMetaDef?.name,m.name,p.label,d.label,m.qName,p.qMetaDef?.qName,p.qMetaDef?.label,l.qMeta?.name,p.groupName,l.groupName,d.groupName);
  if(!name)return;
  const rank=nativeNumber(p.rank,l.rank,d.rank,m.rank);
  const members=new Set(),keys=nativeGroupFields.concat(nativeRefFields);
  for(const source of [p,l,d,p.qMetaDef,l.qMeta,m]){
   if(!source||typeof source!=='object')continue;
   for(const k of nativeGroupFields)if(Object.prototype.hasOwnProperty.call(source,k))nativeRefs(source[k],known,keys,0,members);
   // The qData projection may carry references from /qMetaDef.
  }
  if(!members.size)for(const src of [p,l,d,m])nativeGroupExact(src,known,members);
  const g={id:gid,name,rank,index:i,members,explicitMembers:new Set(members)};groups.push(g);byId.set(gid,g);
 });
 const groupIds=new Set(byId.keys());
 // Some releases store the relationship on the sheet instead of on the group.
 for(const row of sheetRows){
  const sid=row.sheetId||row.qInfo?.qId;if(!known.has(sid))continue;
  for(const src of [nativeNode(row.qData),nativeNode(row.qMeta),row.properties,row.properties?.qMetaDef,row.properties?.qMeta]){
   if(!src)continue;
   for(const key of nativeReverseFields){
    for(const value of [src[key],src['meta_'+key]])for(const gid of nativeRefs(value,groupIds,nativeRefFields.concat(nativeReverseFields)))byId.get(gid).members.add(sid);
   }
   for(const gid of nativeReverseExact(src,groupIds))byId.get(gid).members.add(sid);
  }
 }
 // Never assign a sheet to a guessed category when multiple distinct groups claim it.
 const owners=new Map(),conflicts=new Set();
 for(const g of groups)for(const sid of g.members){if(owners.has(sid)&&owners.get(sid)!==g.id)conflicts.add(sid);else owners.set(sid,g.id);}
 const firstRank=g=>Math.min(...Array.from(g.members).map(id=>ranks.get(id)??Infinity));
 groups.sort((a,b)=>(a.rank??firstRank(a))-(b.rank??firstRank(b))||a.index-b.index);
 return {groups:groups.map(g=>({id:g.id,name:g.name,sheetIds:Array.from(g.members).filter(sid=>!conflicts.has(sid)).sort((a,b)=>g.explicitMembers.has(a)&&g.explicitMembers.has(b)?0:g.explicitMembers.has(a)?-1:g.explicitMembers.has(b)?1:(ranks.get(a)??0)-(ranks.get(b)??0))})).filter(g=>g.sheetIds.length),conflicts:conflicts.size,found:groups.length};
}
// QIX GetObjects accepts one named argument, qOptions. Capability wrappers
// may accept the inner object directly. Ask for IDs/meta only: projecting
// dozens of optional, undocumented fields can fail the entire QIX request.
function nativeErrorKind(err){
 const msg=String(err?.message||err?.qMessage||err||'');
 if(/json|parse/i.test(msg))return 'JSON parse error';
 if(/access|denied|permission|forbidden/i.test(msg))return 'Access denied';
 if(/timeout|timed out/i.test(msg))return 'Timeout';
 if(/unsupported|not supported|not available|not a function|method not found/i.test(msg))return 'Unavailable';
 const code=err?.code??err?.qCode;
 return typeof code==='number'?'Qlik error '+code:'Read failed';
}
function nativeListPayload(v){
 if(typeof v==='string'){try{v=JSON.parse(v);}catch(ignore){return null;}}
 if(Array.isArray(v))return v;
 const list=v?.qList??v?.result?.qList??v?.qItems??v?.qAppObjectList?.qItems??v?.qLayout?.qAppObjectList?.qItems;
 return Array.isArray(list)?list:null;
}
function nativeEngineCandidates(app){
 const m=app?.model;
 return Array.from(new Set([m?.enigmaModel,m?.model?.enigmaModel,app?.enigmaModel,m?.model,m].filter(x=>x&&(typeof x.getObjects==='function'||typeof x.createSessionObject==='function'))));
}
async function nativeReadObjects(app,type,_unused={},diagnostic=[]){
 const candidates=nativeEngineCandidates(app);
 if(!candidates.length)throw Error('Native Qlik object API unavailable.');
 const options={qTypes:[type],qIncludeSessionObjects:false,qData:{}};
 let empty=null;
 // Native Enigma uses {qOptions:{...}}; positional wrappers accept options.
 // A valid empty result is not necessarily conclusive on older wrappers.
 for(const e of candidates){
  if(typeof e.getObjects!=='function')continue;
  for(const [tag,arg] of [['GetObjects(named)',{qOptions:options}],['GetObjects(positional)',options]]){
   try{
    const items=nativeListPayload(await e.getObjects(arg));
    if(!items)throw Error('Invalid response');
    diagnostic.push(type+' '+tag+': '+items.length);
    if(items.length)return items;
    empty=items;
   }catch(err){diagnostic.push(type+' '+tag+': '+nativeErrorKind(err));}
  }
 }
 // Fallback session list. No property projections other than title/rank,
 // which the existing Qlik sheet-list API already supports.
 for(const e of candidates){
  if(typeof e.createSessionObject!=='function')continue;
  const destroy=typeof app.destroySessionObject==='function'?id=>app.destroySessionObject(id):typeof e.destroySessionObject==='function'?id=>e.destroySessionObject(id):null;
  if(!destroy)continue;
  const def={qInfo:{qType:'QWorkspaceNativeGroupImport'},qAppObjectListDef:{qType:type,qData:{title:'/qMetaDef/title',rank:'/rank'}}};
  for(const [tag,arg] of [['Session list(positional)',def],['Session list(named)',{qProp:def}]]){
   let model;
   try{
    model=await e.createSessionObject(arg);
    if(!model||typeof model.getLayout!=='function')throw Error('Invalid session model');
    const items=nativeListPayload(await model.getLayout());
    if(!items)throw Error('Invalid native list');
    diagnostic.push(type+' '+tag+': '+items.length);
    if(items.length)return items;
    empty=items;
    break;
   }catch(err){diagnostic.push(type+' '+tag+': '+nativeErrorKind(err));}
   finally{if(model){const mid=core.sessionListId(model);if(mid)try{await destroy(mid);}catch(ignore){}}}
  }
 }
 if(empty)return empty;
 throw Error('Could not read '+type+' list. '+diagnostic.slice(-5).join(' · '));
}
async function nativeObject(app,id){
 // Prefer the real Enigma model, then reuse the extension's existing reader.
 for(const e of nativeEngineCandidates(app)){
  if(typeof e.getObject!=='function')continue;
  for(const arg of [id,{qId:id}]){
   try{const m=await e.getObject(arg);if(m&&(typeof m.getProperties==='function'||typeof m.getLayout==='function'))return m;}catch(ignore){}
  }
 }
 return object(app,id);
}
function nativeNode(v){
 if(typeof v==='string'&&/^\s*[\[{]/.test(v)){try{return JSON.parse(v);}catch(ignore){}}
 return v;
}
function nativeUnwrap(v,kind){
 v=nativeNode(v);
 return nativeNode(kind==='properties'?(v?.qProp??v?.qProperties??v?.result?.qProp??v?.properties??v):(v?.qLayout??v?.result?.qLayout??v));
}
async function nativeReadGroups(app,sheets,diagnostic=[]){
 const allowed=new Set(sheets.map(s=>s.sheetId));
 const items=(await nativeReadObjects(app,'sheetgroup',{},diagnostic)).filter(x=>x?.qInfo?.qId&&String(x.qInfo.qType||'sheetgroup').toLowerCase()==='sheetgroup').map(x=>({...x,qInfo:{...x.qInfo,qType:'sheetgroup'}}));
 if(items.length>500)throw Error('Too many sheet groups. No changes made.');
 if(!items.length)return {groups:[],conflicts:0,found:0,unread:0,diagnostic};
 const records=[],seen=new Set();let unread=0,groupProperties=0,groupLayouts=0;
 for(let i=0;i<items.length;i+=5){
  const batch=items.slice(i,i+5).filter(x=>{if(seen.has(x.qInfo.qId))return false;seen.add(x.qInfo.qId);return true;});
  const part=await Promise.all(batch.map(async item=>{
   const record={item};let model;
   try{model=await nativeObject(app,item.qInfo.qId);}catch(ignore){unread++;return record;}
   if(typeof model.getProperties==='function')try{
    const p=nativeUnwrap(await model.getProperties(),'properties');
    if(p?.qInfo?.qId&&p.qInfo.qId!==item.qInfo.qId)throw Error('Unexpected group ID');
    if(p?.qInfo?.qType&&String(p.qInfo.qType).toLowerCase()!=='sheetgroup')throw Error('Unexpected group type');
    if(p&&typeof p==='object'){record.properties=p;groupProperties++;}
   }catch(ignore){}
   // Some group objects expose membership only in their calculated layout.
   if(!nativeMembership([record],sheets).groups.length&&typeof model.getLayout==='function')try{
    const l=nativeUnwrap(await model.getLayout(),'layout');
    if(l?.qInfo?.qId&&l.qInfo.qId!==item.qInfo.qId)throw Error('Unexpected group ID');
    if(l?.qInfo?.qType&&String(l.qInfo.qType).toLowerCase()!=='sheetgroup')throw Error('Unexpected group type');
    if(l&&typeof l==='object'){record.layout=l;groupLayouts++;}
   }catch(ignore){}
   if(!record.properties&&!record.layout)unread++;
   return record;
  }));
  records.push(...part);
 }
 diagnostic.push('Group properties: '+groupProperties+' · layouts: '+groupLayouts+' · unread: '+unread);
 let enhanced=sheets.map(r=>({...r})),result=nativeMembership(records,enhanced);
 // Reverse membership: read only metadata and, if needed, existing
 // accessible sheet properties in bounded batches, never sheet data.
 if(result.groups.reduce((n,g)=>n+g.sheetIds.length,0)<allowed.size){
  try{
   const sheetObjects=await nativeReadObjects(app,'sheet',{},diagnostic);
   const bySheet=new Map(sheetObjects.filter(r=>String(r?.qInfo?.qType||'sheet').toLowerCase()==='sheet'&&allowed.has(r?.qInfo?.qId)).map(r=>[r.qInfo.qId,r]));
   enhanced=sheets.map(r=>Object.assign({},r,bySheet.get(r.sheetId)||{}));
   result=nativeMembership(records,enhanced);
  }catch(ignore){}
  const assigned=new Set(result.groups.flatMap(g=>g.sheetIds)),todo=enhanced.filter(r=>!assigned.has(r.sheetId));
  // Only resolve unresolved sheets. Limit to 250 per explicit import.
  // Avoid refreshing irrelevant metadata once all native groups resolved.
  if(todo.length&&result.found>0){
   const limited=todo.slice(0,250);let ok=0,failed=0;
   for(let i=0;i<limited.length;i+=5)await Promise.all(limited.slice(i,i+5).map(async row=>{
    try{
     const model=await nativeObject(app,row.sheetId);
     let p;
     if(typeof model.getProperties==='function')try{p=nativeUnwrap(await model.getProperties(),'properties');}catch(ignore){}
     if(p?.qInfo?.qId&&p.qInfo.qId!==row.sheetId)throw Error('Unexpected sheet ID');
     if(p&&typeof p==='object'){row.properties=p;ok++;}
     else if(typeof model.getLayout==='function'){
      const l=nativeUnwrap(await model.getLayout(),'layout');
      if(l?.qInfo?.qId&&l.qInfo.qId!==row.sheetId)throw Error('Unexpected sheet ID');
      if(l&&typeof l==='object'){row.properties=l;ok++;}else failed++;
     }else failed++;
    }catch(ignore){failed++;}
   }));
   diagnostic.push('Unassigned sheet properties: '+ok+' · unread: '+failed+(todo.length>250?' · capped at 250':''));
   result=nativeMembership(records,enhanced);unread+=failed+(todo.length>250?1:0);
  }
 }
 result.listed=records.length;result.unread=unread+Math.max(0,records.length-result.found);result.shape=Array.from(new Set(records.flatMap(r=>Object.keys(r.properties||r.layout||r.item?.qData||{})))).filter(k=>/^[a-zA-Z0-9_]{1,60}$/.test(k)).slice(0,24).join(', ');
 diagnostic.push('Recognized groups: '+result.found+' · matched groups: '+result.groups.length+' · sheet links: '+result.groups.reduce((n,g)=>n+g.sheetIds.length,0)+' · conflicts: '+result.conflicts);
 if(result.shape)diagnostic.push('Group property fields: '+result.shape);
 result.diagnostic=diagnostic;return result;
}
// Replace the accessible portion of the last import only. Unavailable sheets
// cannot be confirmed as removed, so their saved classification is retained.
function nativeMergeSnapshot(saved,discovered,accessible,complete){
 const ids=new Set(accessible),old=Array.isArray(saved)?saved:[],freshIds=new Set(discovered.flatMap(g=>g.sheetIds)),out=discovered.map(g=>({...g,sheetIds:g.sheetIds.slice()}));
 for(const g of old){
  if(!g||!Array.isArray(g.sheetIds))continue;
  const keep=g.sheetIds.filter(id=>!freshIds.has(id)&&(!ids.has(id)||!complete));
  if(!keep.length)continue;
  const target=out.find(x=>x.id===g.id);
  if(target)target.sheetIds=Array.from(new Set(target.sheetIds.concat(keep)));
  else out.push({...g,sheetIds:Array.from(new Set(keep))});
 }
 return out;
}
// Automatic category import: one read per accessible catalog and engine session.
// Never reuse a catalog across sessions. Failed/empty reads are retried after a short TTL.
const nativeAutoCache=new WeakMap(),nativeAutoWrites=new WeakMap();
function nativeSession(app){return engine(app)||app;}
function nativeAutoKey(sheets){return JSON.stringify(sheets.map(s=>s.sheetId).sort());}
function nativeAutoRead(app,sheets){
 const session=nativeSession(app),key=nativeAutoKey(sheets);
 let cache=nativeAutoCache.get(session);
 if(!cache){cache=new Map();nativeAutoCache.set(session,cache);}
 const old=cache.get(key),now=Date.now();
 if(old&&old.expires>now)return old.promise;
 const entry={expires:Infinity};
 entry.promise=Promise.resolve().then(()=>nativeReadGroups(app,sheets)).then(result=>{
  entry.expires=Date.now()+(result.groups.length?120000:30000);return result;
 },()=>{entry.expires=Date.now()+15000;return {groups:[],failed:true};});
 cache.set(key,entry);
 // Keep only recent catalog signatures in this session.
 for(const [k,v] of cache)if(k!==key&&v.expires<=now)cache.delete(k);
 return entry.promise;
}
function nativeAutoMerge(saved,result,sheets,publication){
 if(!result||!result.groups||!result.groups.length)return Array.isArray(saved)?saved:[];
 const complete=publication===false&&result.listed===result.found&&!result.unread&&!result.conflicts;
 return nativeMergeSnapshot(saved,result.groups,sheets.map(s=>s.sheetId),complete);
}
// Only persist on a directly editable QWorkspace object, not in analysis or
// on a linked instance. Read fresh properties and patch only the native snapshot.
async function nativeAutoSave(app,oid,sid,sheets,result,publication,isLive){
 if(!oid||!result?.groups?.length||active||!mode()||!isLive()||publication===true)return false;
 const session=nativeSession(app);let pending=nativeAutoWrites.get(session);
 if(!pending){pending=new Set();nativeAutoWrites.set(session,pending);}
 if(pending.has(oid))return false;
 pending.add(oid);
 try{
  guard(app,sid);
  const model=await object(app,oid),p=props(await model.getProperties());
  if(id(p)!==oid||kind(p)!=='qworkspace'||p.qExtendsId||!p.np||p.np.autoNativeGroups===false||typeof model.applyPatches!=='function')return false;
  const next=nativeAutoMerge(p.np.nativeGroups,result,sheets,publication);
  if(equal(p.np.nativeGroups,next)||active||!isLive())return false;
  guard(app,sid);
  await model.applyPatches([{qOp:p.np.nativeGroups===undefined?'add':'replace',qPath:'/np/nativeGroups',qValue:JSON.stringify(next)}],false);
  return true;
 }catch(ignore){return false;}finally{pending.delete(oid);}
}
async function manageNavigation(data){
 if(active)return;
 active=true;
 let dlg,previous=document.activeElement;
 try{
  const app=qlik.currApp(),sid=sheetId(),oid=sourceId(data);
  guard(app,sid);
  if(!oid)throw Error('Select a QWorkspace object.');
  const tm=await object(app,oid);
  async function read(){
   const p=props(await tm.getProperties());
   if(id(p)!==oid||kind(p)!=='qworkspace')throw Error('QWorkspace object unavailable.');
   if(p.qExtendsId)throw Error('This is a linked master instance. Edit the original Master Visualization to manage navigation.');
   return {rules:p.np&&p.np.rules,order:p.np&&p.np.sheetOrder,sort:p.np&&p.np.sort,nativeGroups:p.np&&p.np.nativeGroups,hasNP:!!p.np,master:p.qInfo&&p.qInfo.qType==='masterobject'};
  }
  const first=await read();
  if(!first.hasNP)throw Error('Navigation settings unavailable.');
  if(typeof tm.applyPatches!=='function')throw Error('Qlik write API unavailable.');
  const all=await core.sheetActions(qlik).scopeSheetList(app), rows=[],seen=new Set();
  const rules=Array.isArray(first.rules)?first.rules:[];
  let imported=clone(Array.isArray(first.nativeGroups)?first.nativeGroups:[]),importIndex=core.nativeGroupIndex(imported),importing=false,importStatus='',nativeDiagnostic=[];
  const inherited=r=>importIndex.get(r.sheetId)?.name||'';
  const category=r=>r.group||(r.groupMode==='none'?'':inherited(r));
  const snapshotChanged=()=>!equal(imported,Array.isArray(first.nativeGroups)?first.nativeGroups:[]);
  const explicit=Array.isArray(first.order)?first.order:[];
  for(const item of all){
   const sheetId=item.qInfo&&item.qInfo.qId;
   if(!sheetId||seen.has(sheetId))continue;seen.add(sheetId);
   const d=item.qData||{},m=item.qMeta||{},r=rules.find(x=>x&&x.sheetId===sheetId)||{};
   const rank=d.rank??m.rank??rows.length;
   rows.push({sheetId,title:String(d.title||m.title||sheetId),alias:r.alias||'',group:String(r.group||''),groupMode:r.groupMode==='none'?'none':'inherit',icon:r.icon||'auto',hidden:!!r.hidden,rank:Number.isFinite(+rank)?+rank:rows.length});
  }
  if(!rows.length)throw Error('No accessible sheets.');
  function rankIn(a,id){const i=a.indexOf(id);return i<0?1e9:i;}
  function orderRows(sort){rows.sort((a,b)=>sort==='alpha'?(a.alias||a.title).localeCompare(b.alias||b.title,undefined,{numeric:true}):sort==='manual'?(rankIn(explicit.length?explicit:rules.filter(Boolean).map(r=>r.sheetId),a.sheetId)-rankIn(explicit.length?explicit:rules.filter(Boolean).map(r=>r.sheetId),b.sheetId)||a.rank-b.rank):a.rank-b.rank);}
  let sort=first.sort||'native';orderRows(sort);
  guard(app,sid);
  const original=new Map(rows.map(r=>[r.sheetId,clone(r)])), selected=new Set(),reset=new Set(),forced=new Set();
  let moved=false,drag=null;
  dlg=document.createElement('dialog');dlg.className='dp-cat-editor dp-nav-editor';dlg.dir='ltr';
  dlg.setAttribute('aria-label','Manage navigation categories');
  dlg.innerHTML='<h2>Navigation manager</h2><p>'+(first.master?'Master Visualization: saved changes affect all linked instances. ':'')+'Manage categories, sheet display and menu order. Uncategorized sheets remain independent.</p><div class="dp-nav-toolbar dp-nav-import"><button type="button" data-native>Import Qlik sheet groups</button><button type="button" data-native-clear>Clear imported groups</button><span data-native-status aria-live="polite"></span><button type="button" data-native-diag hidden>Copy diagnostic</button></div><div class="dp-nav-toolbar"><input type="search" data-search aria-label="Search sheets" placeholder="Search sheets or category…"><label><input type="checkbox" data-all> Select visible</label><span data-count aria-live="polite"></span></div><div class="dp-nav-toolbar"><input data-category list="dp-nav-category-list" aria-label="Category" placeholder="Existing or new category" maxlength="100" dir="auto"><datalist id="dp-nav-category-list"></datalist><button type="button" data-apply>Apply to selected</button><button type="button" data-clear>Remove category</button></div><div class="dp-nav-toolbar"><label for="dp-nav-sort">Menu order</label><select id="dp-nav-sort"><option value="native">Qlik order</option><option value="alpha">Alphabetical</option><option value="manual">Manual (drag or arrows)</option></select><span data-order-hint>Clear search to reorder all sheets.</span></div><div class="dp-nav-table" role="list"></div><footer><span data-summary aria-live="polite"></span><button data-cancel>Cancel</button><button data-save>Save</button></footer>';
  const find=s=>dlg.querySelector(s),list=find('.dp-nav-table'),search=find('[data-search]'),cat=find('[data-category]'),allBox=find('[data-all]'),sortBox=find('select');
  sortBox.value=sort;
  const key=x=>String(x||'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase().trim();
  const settings=r=>[r.alias,r.group,r.groupMode,r.icon,r.hidden];
  function visible(){const q=key(search.value);return rows.filter(r=>key([r.title,r.alias,category(r)].join(' ')).includes(q));}
  function changes(){return rows.filter(r=>reset.has(r.sheetId)||forced.has(r.sheetId)||!equal(settings(r),settings(original.get(r.sheetId))));}
  function orderChanged(){return moved||sort!== (first.sort||'native');}
  function state(){
   const v=visible(),n=v.filter(r=>selected.has(r.sheetId)).length;
   allBox.checked=v.length>0&&n===v.length;allBox.indeterminate=n>0&&n<v.length;
   find('[data-count]').textContent=selected.size+' selected · '+v.length+' visible';
   find('[data-apply]').disabled=!selected.size||!cat.value.trim();
   find('[data-clear]').disabled=!selected.size;
   find('[data-native-diag]').hidden=!nativeDiagnostic.length;find('[data-native-diag]').disabled=importing;find('[data-native]').disabled=importing;find('[data-native-clear]').disabled=importing||!imported.length;
   find('[data-native-status]').textContent=importStatus||(imported.length?imported.length+' imported group(s) · manual categories take priority':'Copy sheet groups from Qlik. Save to keep them after publication.');
   const count=changes().length;
   find('[data-summary]').textContent=count+' sheet(s) changed'+(orderChanged()?' · Order changed':'')+(snapshotChanged()?' · Imported categories changed':'');
   find('[data-save]').disabled=importing||(!count&&!orderChanged()&&!snapshotChanged());
  }
  function move(from,to){if(search.value||from<0||to<0||from>=rows.length||to>=rows.length||from===to)return;rows.splice(to,0,rows.splice(from,1)[0]);sort='manual';sortBox.value=sort;moved=true;draw();const b=list.children[to]?.querySelector('[data-down]:not(:disabled),[data-up]:not(:disabled)');if(b)b.focus();}
  function draw(){
   const options=find('datalist');options.replaceChildren();
   Array.from(new Set(rows.map(category).filter(Boolean))).sort((a,b)=>a.localeCompare(b)).forEach(n=>options.append(new Option(n,n)));
   list.replaceChildren();
   visible().forEach(r=>{
    const i=rows.indexOf(r),row=el('div','dp-nav-row'),check=document.createElement('input');
    row.dataset.sheetId=r.sheetId;
    check.type='checkbox';check.checked=selected.has(r.sheetId);
    check.setAttribute('aria-label','Select '+r.title);
    check.onchange=()=>{if(check.checked)selected.add(r.sheetId);else selected.delete(r.sheetId);state();};
    const label=el('span','dp-nav-title',r.alias||r.title);label.dir='auto';
    if(r.alias&&r.alias!==r.title)label.append(el('small','dp-nav-original',r.title));
    if(r.hidden)label.append(el('small','',' · Hidden'));
    const group=el('span','dp-nav-group',category(r)||'No category');group.dir='auto';if(!r.group&&category(r))group.title='Imported from Qlik';
    const controls=el('span','dp-nav-controls'),up=btn('↑',()=>move(i,i-1)),down=btn('↓',()=>move(i,i+1)),detail=btn('Edit',()=>{details.hidden=!details.hidden;});
    up.dataset.up='';down.dataset.down='';up.disabled=!!search.value||i===0;down.disabled=!!search.value||i===rows.length-1;up.setAttribute('aria-label','Move up '+r.title);down.setAttribute('aria-label','Move down '+r.title);controls.append(up,down,detail);
    const details=el('div','dp-nav-details');details.hidden=true;
    const alias=document.createElement('input');alias.value=r.alias;alias.placeholder=r.title;alias.dir='auto';alias.setAttribute('aria-label','Display name '+r.title);
    const catInput=document.createElement('input');catInput.value=r.group;catInput.setAttribute('list','dp-nav-category-list');catInput.placeholder=r.groupMode==='none'?'No category':inherited(r)||'No category';catInput.dir='auto';catInput.setAttribute('aria-label','Category '+r.title);
    const icon=document.createElement('select');for(const k of ['auto','sheet','home','chart','table','folder','users','money','map','star','info','permit','building','calendar','contract','check','search','clock','settings'])icon.add(new Option(k,k));if(!Array.from(icon.options).some(o=>o.value===r.icon))icon.add(new Option(r.icon,r.icon));icon.value=r.icon;icon.setAttribute('aria-label','Icon '+r.title);
    const hidden=document.createElement('input');hidden.type='checkbox';hidden.checked=r.hidden;
    function change(){reset.delete(r.sheetId);r.alias=alias.value;r.group=catInput.value.trim();r.icon=icon.value;r.hidden=hidden.checked;label.textContent=r.alias||r.title;if(r.alias&&r.alias!==r.title)label.append(el('small','dp-nav-original',r.title));if(r.hidden)label.append(el('small','',' · Hidden'));group.textContent=category(r)||'No category';state();}
    [alias,icon,hidden].forEach(n=>n.onchange=change);alias.oninput=change;catInput.oninput=catInput.onchange=()=>{r.groupMode='inherit';change();};
    function field(name,input){const label=el('label','dp-nav-detail-field');label.append(el('span','',name),input);return label;}
    details.append(field('Display name',alias),field('Category',catInput),field('Icon',icon),field('Hide sheet',hidden));
    if(inherited(r))details.append(btn('Use imported category',()=>{reset.delete(r.sheetId);r.group='';r.groupMode='inherit';draw();}));
    if(rules.some(x=>x&&x.sheetId===r.sheetId)||forced.has(r.sheetId))details.append(btn('Reset override',()=>{forced.delete(r.sheetId);if(rules.some(x=>x&&x.sheetId===r.sheetId))reset.add(r.sheetId);Object.assign(r,{alias:'',group:'',groupMode:'inherit',icon:'auto',hidden:false});draw();}));else details.append(btn('Include as configured',()=>{reset.delete(r.sheetId);forced.add(r.sheetId);draw();}));
    row.append(check,label,group,controls,details);list.append(row);
    row.draggable=!search.value;row.ondragstart=e=>{if(e.target.closest('input,button,select')){e.preventDefault();return;}drag=r.sheetId;e.dataTransfer.setData('text/plain',drag);e.dataTransfer.effectAllowed='move';};row.ondragover=e=>{if(drag){e.preventDefault();row.classList.add('target');}};row.ondragleave=()=>row.classList.remove('target');row.ondrop=e=>{e.preventDefault();row.classList.remove('target');move(rows.findIndex(x=>x.sheetId===drag),i);drag=null;};row.ondragend=()=>{drag=null;list.querySelectorAll('.target').forEach(n=>n.classList.remove('target'));};
   });
   if(!visible().length)list.append(el('p','','No matching sheets'));
   state();
  }
  function assign(group){for(const r of rows)if(selected.has(r.sheetId)){r.group=group;r.groupMode=group?'inherit':'none';reset.delete(r.sheetId);}selected.clear();cat.value='';draw();}
  search.oninput=draw;cat.oninput=state;
  sortBox.onchange=()=>{sort=sortBox.value;if(sort!=='manual')orderRows(sort);else moved=true;draw();};
  allBox.onchange=()=>{for(const r of visible()){if(allBox.checked)selected.add(r.sheetId);else selected.delete(r.sheetId);}draw();};
  find('[data-apply]').onclick=()=>{const group=cat.value.trim().slice(0,100);if(group)assign(group);};
  find('[data-clear]').onclick=()=>assign('');
  find('[data-native]').onclick=async()=>{
   if(importing)return;importing=true;nativeDiagnostic=[];importStatus='Reading native Qlik sheet groups…';state();
   try{
    guard(app,sid);
    const result=await nativeReadGroups(app,rows,nativeDiagnostic);
    if(!dlg.open)return;
    guard(app,sid);
    if(!result.groups.length){importStatus=(result.found||result.listed)?'Groups found, but no accessible sheet memberships could be resolved. Saved categories unchanged.'+(result.shape?' Fields: '+result.shape:''):'No accessible native groups found. Saved categories unchanged.';return;}
    imported=nativeMergeSnapshot(imported,result.groups,rows.map(r=>r.sheetId),result.unread===0&&result.conflicts===0&&result.groups.length===result.found);
    importIndex=core.nativeGroupIndex(imported);
    const count=result.groups.reduce((n,g)=>n+g.sheetIds.length,0);
    importStatus=result.groups.length+' native group(s) · '+count+' sheet(s)'+(result.unread||result.conflicts?' · Some unavailable or ambiguous memberships skipped':'')+' · Review, then Save.';
   }catch(e){if(dlg.open)importStatus='Import failed. Saved categories unchanged. '+(nativeDiagnostic.length?'Use Copy diagnostic.':nativeErrorKind(e));}
   finally{importing=false;if(dlg.open)draw();}
  };
  find('[data-native-diag]').onclick=async()=>{
   const report=['QWorkspace 1.4.10 · Native sheet groups',...nativeDiagnostic].join('\n');
   try{await navigator.clipboard.writeText(report);importStatus='Diagnostic copied.';state();}
   catch(ignore){const box=document.createElement('textarea');box.value=report;box.setAttribute('readonly','');box.style.cssText='position:fixed;inset:12px;max-height:50vh;z-index:10';dlg.append(box);box.focus();box.select();try{if(document.execCommand('copy')){box.remove();importStatus='Diagnostic copied.';state();}else box.addEventListener('blur',()=>box.remove(),{once:true});}catch(e){box.addEventListener('blur',()=>box.remove(),{once:true});}}
  };
  find('[data-native-clear]').onclick=()=>{if(importing)return;imported=[];importIndex=core.nativeGroupIndex(imported);importStatus='Imported groups removed from draft. Manual categories retained. Turn off automatic import to keep the native groups cleared.';draw();};
  find('[data-cancel]').onclick=()=>dlg.close();find('[data-save]').onclick=()=>{if(!importing)dlg.close('save');};
  draw();document.body.append(dlg);
  await new Promise(resolve=>{dlg.onclose=resolve;dlg.showModal();search.focus();});
  if(dlg.returnValue!=='save')return;
  const edits=changes(),saveSnapshot=snapshotChanged();if(!edits.length&&!orderChanged()&&!saveSnapshot)return;
  guard(app,sid);
  const fresh=await read();if(!equal(first,fresh))throw Error('Sheet overrides changed. Reopen the manager.');
  let next=clone(rules).filter(r=>!reset.has(r&&r.sheetId));
  for(const r of edits){if(reset.has(r.sheetId))continue;let target=next.find(x=>x&&x.sheetId===r.sheetId);if(!target){target={sheetId:r.sheetId};next.push(target);}Object.assign(target,{alias:r.alias,group:r.group,icon:r.icon,hidden:r.hidden});if(r.groupMode==='none')target.groupMode='none';else delete target.groupMode;}
  const patches=[];
  if(edits.length)patches.push({qOp:first.rules===undefined?'add':'replace',qPath:'/np/rules',qValue:JSON.stringify(next)});
  if(saveSnapshot)patches.push({qOp:first.nativeGroups===undefined?'add':'replace',qPath:'/np/nativeGroups',qValue:JSON.stringify(imported)});
  const nextOrder=sort==='manual'?rows.map(r=>r.sheetId).concat(explicit.filter(x=>!seen.has(x))):explicit;
  if(orderChanged()){patches.push({qOp:first.sort===undefined?'add':'replace',qPath:'/np/sort',qValue:JSON.stringify(sort)});if(sort==='manual')patches.push({qOp:first.order===undefined?'add':'replace',qPath:'/np/sheetOrder',qValue:JSON.stringify(nextOrder)});}
  guard(app,sid);await tm.applyPatches(patches,false);
  const result=await read();
  if(saveSnapshot&&!equal(result.nativeGroups,imported)||edits.length&&!equal(result.rules,next)||orderChanged()&&(result.sort!==sort||sort==='manual'&&!equal(result.order,nextOrder)))throw Error('Could not verify saved navigation settings. Check settings before retrying.');
 }catch(e){if(dlg){dlg.remove();dlg=null;}await core.report('Navigation manager',String(e&&e.message||e));}
 finally{if(dlg)dlg.remove();active=false;if(previous&&previous.isConnected)previous.focus();}
}

// 1.4.7: editor-owned, wide settings dialog (no modification of Qlik's host CSS).
const studioRoots=new Set(['dp','np','filterHub']);
function studioRef(ref){
 const parts=String(ref||'').split('.');
 return parts.length>=2&&studioRoots.has(parts[0])&&parts.every(x=>/^[a-zA-Z][a-zA-Z0-9_]*$/.test(x)&&!['constructor','prototype','__proto__'].includes(x))?parts:null;
}
function studioGet(p,path){return path.reduce((v,k)=>v&&typeof v==='object'?v[k]:undefined,p);}
function studioSet(p,path,value){for(const k of path.slice(0,-1)){if(!p[k]||typeof p[k]!=='object')p[k]={};p=p[k];}p[path.at(-1)]=value;}
function studioSections(panel){
 const result=[],seen=new Set();
 function groupItems(n,rows,parents){
  if(!n)return;
  if(n.items&&n.type!=='array'){Object.values(n.items).forEach(v=>groupItems(v,rows,parents.concat(n)));return;}
  const path=studioRef(n.ref);
  if(!path||seen.has(n.ref)||n.expression||typeof n.label!=='string'||!['string','boolean','integer','number'].includes(n.type)||n.component==='button'||(n.component==='dropdown'&&!Array.isArray(n.options)))return;
  if(n.component&&!['switch','dropdown','textarea','color-picker','slider','radiobuttons','checkbox'].includes(n.component))return;
  seen.add(n.ref);rows.push({definition:n,path,parents});
 }
 for(const [key,sec] of Object.entries(panel.items||{})){
  if(['studio','dimensions','appearance','deployment'].includes(key))continue;
  const groups=[];
  for(const item of Object.values(sec.items||{})){const rows=[];groupItems(item,rows,[sec]);if(rows.length)groups.push({label:item.label||'Settings',rows});}
  if(groups.length)result.push({label:sec.label||key,groups});
 }
 return result;
}
function studioPin(d){const def=d&&d.qDef||{};return (def.dpPinned!==undefined?def.dpPinned:d&&d.dpPinned)===true;}
function studioPlan(raw,scalarEdits,pinEdits){
 const patches=[],expected=[];
 // Coalesce absent ancestors using the original snapshot, never replace existing siblings.
 const draft=clone(raw),paths=new Map();
 function add(path,value){
  const before=studioGet(raw,path);if(equal(before,value))return;
  let top=path;
  for(let i=1;i<path.length;i++){const v=studioGet(raw,path.slice(0,i));if(v===undefined){top=path.slice(0,i);break;}if(v===null||typeof v!=='object')throw Error('Unexpected setting structure. Reopen the editor.');}
  studioSet(draft,path,value);paths.set('/'+top.join('/'),top);expected.push({path,value});
 }
 for(const [ref,value] of scalarEdits){const path=studioRef(ref);if(!path)throw Error('Invalid settings reference');add(path,value);}
 const dims=raw.qHyperCubeDef&&raw.qHyperCubeDef.qDimensions||[];
 for(const [i,value] of pinEdits){if(!Number.isInteger(i)||!dims[i]||!dims[i].qDef||typeof value!=='boolean')throw Error('Invalid dimension pin');if(studioPin(dims[i])!==value)add(['qHyperCubeDef','qDimensions',String(i),'qDef','dpPinned'],value);}
 for(const [qPath,path] of paths){patches.push({qOp:studioGet(raw,path)===undefined?'add':'replace',qPath,qValue:JSON.stringify(studioGet(draft,path))});}
 return {patches,expected};
}
async function manageSettings(data,panel,pinOnly){
 if(active)return;
 if(!mode()){return core.report('Settings studio','Open edit mode first.');}
 active=true;
 let dlg=null,previous=document.activeElement,busy=false;
 try{
  const app=qlik.currApp(),sid=sheetId(),oid=sourceId(data);
  if(!app||!oid)throw Error('Select QWorkspace in edit mode.');
  const target=await migrationTarget(app,sid,oid,true);
  if(target.linked)throw Error('This is a linked master object. Edit the original Master Visualization to change its settings.');
  const original=clone(target.raw),dims=target.dimensions,scalarEdits=new Map(),pinEdits=new Map();
  const sections=pinOnly?[]:studioSections(panel);
  if(typeof target.model.applyPatches!=='function')throw Error('Qlik write API unavailable.');
  dlg=el('dialog','dp-studio');dlg.setAttribute('aria-label',pinOnly?'Manage pinned filters':'QWorkspace settings studio');dlg.dir='ltr';
  const head=el('header','dp-studio-head'),title=el('div');title.append(el('h2','',pinOnly?'Manage pinned filters · מסננים מוצמדים':'QWorkspace · Settings studio'),el('p','','1.4.10 · Expand sections; the following sections move down.'));
  const quit=btn('×',()=>{if(!busy)dlg.close();});quit.setAttribute('aria-label','Close');head.append(title,quit);
  const body=el('main','dp-studio-body'),foot=el('footer','dp-studio-foot'),status=el('span','dp-studio-status','');status.setAttribute('role','status');
  const cancel=btn('Cancel',()=>{if(!busy)dlg.close();}),save=btn('Save changes',apply,'dpi-button dpi-primary');save.disabled=true;foot.append(status,cancel,save);dlg.append(head,body,foot);
  const draft=clone(original);
  function count(){save.disabled=busy||!(scalarEdits.size+pinEdits.size);status.textContent=(scalarEdits.size+pinEdits.size)+' change(s)';}
  function section(parent,label,open){const details=el('details','dp-studio-section');details.open=!!open;details.append(el('summary','',label));const inner=el('div','dp-studio-inner');details.append(inner);parent.append(details);return {details,inner};}
  const pin=section(body,'Pinned filters · Hybrid mode',true).inner;
  pin.append(el('p','','Choose the dimensions visible on the sheet. Leave others unpinned to keep them in the floating filter center. The order follows native Dimensions.'));
  let layout=null;
  try{const r=await target.model.getLayout();layout=r&&(r.qLayout||r.result&&r.result.qLayout||r);}catch(_){}
  const info=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo||[];
  if(target.master)pin.append(el('p','dp-studio-warning','Master Visualization: saved settings affect its linked instances.'));
  if(!dims.length)pin.append(el('p','','No dimensions configured. Add a native dimension first.'));
  dims.forEach((d,i)=>{
   const row=el('label','dp-studio-pin'),toggle=el('input');toggle.type='checkbox';toggle.checked=studioPin(d);toggle.disabled=!d||!d.qDef;
   const name=el('bdi','',String(info[i]&&info[i].qFallbackTitle||dimLabel(d)));row.append(toggle,name,el('span','','Pin on sheet'));pin.append(row);
   toggle.onchange=()=>{if(toggle.checked===studioPin(d))pinEdits.delete(i);else pinEdits.set(i,toggle.checked);count();};
  });
  const controls=[];
  function updateVisibility(){for(const row of controls){try{row.wrap.hidden=row.parents.concat(row.def).some(p=>typeof p.show==='function'&&!p.show(draft));}catch(_){row.wrap.hidden=false;}}}
  for(const sect of sections){
   const outer=section(body,sect.label,false).inner;
   for(const group of sect.groups){
    const groupBox=section(outer,group.label,false).inner;groupBox.classList.add('dp-studio-grid');
    for(const item of group.rows){
     const def=item.definition,path=item.path,old=studioGet(original,path),initial=old===undefined?def.defaultValue:old;
     // Expression objects or non-scalar persisted values remain in native settings.
     if(initial!==undefined&&initial!==null&&typeof initial==='object')continue;
     const wrap=el('label','dp-studio-control'),label=el('span','',def.label);let control;
     if(def.type==='boolean'){control=el('input');control.type='checkbox';control.checked=initial===true;}
     else if(def.component==='dropdown'||def.component==='radiobuttons'){
      if(!Array.isArray(def.options))continue;control=el('select');
      for(const op of def.options){const option=el('option','',String(op.label||op.value));option.value=String(op.value);control.append(option);}
      control.value=String(initial??'');if(control.value!==String(initial??'')){const option=el('option','',String(initial??''));option.value=String(initial??'');control.append(option);control.value=option.value;}
     }else{control=el(def.component==='textarea'?'textarea':'input');if(control.tagName==='INPUT')control.type=def.type==='integer'||def.type==='number'?'number':'text';control.value=String(initial??'');if(Number.isFinite(def.min))control.min=def.min;if(Number.isFinite(def.max))control.max=def.max;if(def.type==='integer')control.step='1';}
     wrap.append(label,control);groupBox.append(wrap);controls.push({wrap,parents:item.parents,def});
     control.onchange=()=>{
      let value=def.type==='boolean'?control.checked:control.value;
      if(def.type==='integer'||def.type==='number'){
       if(value===''||!Number.isFinite(Number(value))){control.value=String(studioGet(draft,path)??initial??'');return;}
       value=Number(value);if(def.type==='integer')value=Math.round(value);if(Number.isFinite(def.min))value=Math.max(def.min,value);if(Number.isFinite(def.max))value=Math.min(def.max,value);control.value=String(value);
      }else if(Array.isArray(def.options)&&def.component==='dropdown'){const op=def.options.find(o=>String(o.value)===value);if(op)value=op.value;}
      if(equal(initial,value))scalarEdits.delete(def.ref);else scalarEdits.set(def.ref,value);
      studioSet(draft,path,value);updateVisibility();count();
     };
    }
   }
  }
  if(!pinOnly)body.append(el('p','dp-studio-warning','Native dimension fields, expressions, arrays and action buttons stay in their original Qlik settings sections.'));
  updateVisibility();count();
  async function apply(){
   if(busy||!scalarEdits.size&&!pinEdits.size)return;
   busy=true;save.disabled=cancel.disabled=quit.disabled=true;status.textContent='Saving…';
   try{
    const fresh=await migrationTarget(app,sid,oid,true);
    if(fresh.targetId!==target.targetId||fresh.linked||!equal(fresh.dimensions,dims))throw Error('Dimensions changed. Reopen the editor before saving.');
    for(const [ref] of scalarEdits){const path=studioRef(ref);if(!equal(studioGet(original,path),studioGet(fresh.raw,path)))throw Error('A setting changed elsewhere. Reopen the editor.');}
    const plan=studioPlan(fresh.raw,scalarEdits,pinEdits);guard(app,sid);
    if(plan.patches.length)await fresh.model.applyPatches(plan.patches,false);
    const after=props(await fresh.model.getProperties());if(!plan.expected.every(x=>equal(studioGet(after,x.path),x.value)))throw Error('Qlik did not confirm all saved values. Check the original properties before retrying.');
    dlg.close();
   }catch(e){status.textContent=e.message||String(e);busy=false;save.disabled=cancel.disabled=quit.disabled=false;}
  }
  document.body.append(dlg);
  await new Promise(resolve=>{dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault()});dlg.addEventListener('close',resolve,{once:true});dlg.showModal();});
 }catch(e){if(dlg){dlg.remove();dlg=null;}await core.report('Settings studio',String(e&&e.message||e));}
 finally{if(dlg)dlg.remove();active=false;if(previous&&previous.isConnected)previous.focus();}
}
function masterPayload(d,title){
 const def=d&&d.qDef;
 if(!d||d.qLibraryId||!normal(def)||!title.trim())throw Error('Choose one local dimension and enter a name.');
 const qDim={qGrouping:'N',qFieldDefs:fields(def),qFieldLabels:[String(def.qFieldLabels?.[0]||title).trim()||title]};
 if(def.qLabelExpression)qDim.qLabelExpression=clone(def.qLabelExpression);
 return {qInfo:{qType:'dimension'},qDim,qMetaDef:{title:title.trim(),description:'',tags:[]}};
}
function addMaster(data){
 if(active||!mode())return;
 const app=qlik.currApp(),sid=sheetId(),m=app?.model;
 const api=[m?.enigmaModel,app?.enigmaModel,m?.model,m].find(x=>typeof x?.createDimension==='function');
 const row=[data?.item,data?.dimension,data?.data,data].find(d=>d?.qDef||d?.qLibraryId);
 const dims=(row?[row]:panelProps(data)?.qHyperCubeDef.qDimensions||[]).filter(d=>d&&!d.qLibraryId&&normal(d.qDef));
 if(!dims.length||!api)return core.report('Add to master items',!api?'Master dimension API unavailable.':'Select a local dimension with one field or expression. Linked dimensions are already master items.');
 active=true;
 const ui=dialog('Add to master items','Create a reusable dimension. The original filter stays local.');
 ui.body.replaceChildren();
 const box=el('div','dpi-master'),pick=el('select'),name=el('input'),field=el('code'),msg=el('div');
 msg.setAttribute('role','status');name.dir=field.dir='auto';name.maxLength=255;
 pick.setAttribute('aria-label','Dimension');name.setAttribute('aria-label','Master item name');
 pick.add(new Option('Choose a dimension…',''));
 dims.forEach((d,i)=>pick.add(new Option(dimLabel(d),String(i))));
 const cancel=btn('Cancel',ui.dismiss),save=btn('Create',async()=>{
  if(save.disabled||pick.value==='')return;
  const d=dims[+pick.value];let payload;
  try{guard(app,sid);payload=masterPayload(d,name.value);}catch(e){msg.textContent=e.message;return;}
  ui.setBusy(true);save.disabled=cancel.disabled=pick.disabled=name.disabled=true;
  msg.textContent='Creating…';
  try{
   const result=await api.createDimension(payload);
   if(result?.qError||result?.error||result===false)throw Error(result?.error?.message||'Qlik rejected this dimension.');
   msg.textContent='Created · '+payload.qMetaDef.title;
  }catch(e){msg.textContent='Creation could not be confirmed. Check Master items before retrying. '+(e?.message||String(e));}
  ui.setBusy(false);ui.footer.replaceChildren(btn('Close',ui.dismiss));
 },'dpi-button dpi-primary');
 function update(){save.disabled=pick.value===''||!name.value.trim();}
 pick.onchange=()=>{const d=pick.value===''?null:dims[+pick.value];field.textContent=d?fields(d.qDef)[0]:'';name.value=d?dimLabel(d):'';update();};
 name.oninput=update;if(dims.length===1)pick.value='0';pick.onchange();
 if(dims.length>1)box.append(pick);
 box.append(field,el('span','','Master item name'),name,msg);ui.body.append(box);ui.footer.append(cancel,save);
 (dims.length>1?pick:name).focus();
}
return {nativeAutoRead,nativeAutoMerge,nativeAutoSave,nativeAutoKey,addMaster,manageSettings,diagnoseCategories,closeReview,manageCategories,manageNavigation,review:review,copySettings:copySettings,open:open,undo:undoAction,repair:repairAction,needsRepair:needsRepair,_test:{nativeMembership,nativeReadGroups,nativeReadObjects,nativeMergeSnapshot,masterPayload,studioSections,studioPlan,studioPin,visualCells,navigationCategoryPlan,migrationTarget,migrationDims,scan,plan,commit,undo,targetCheck,convert,defKey,orderedChildren,normal,unwrapTree,withClientIds,repair}};
});
