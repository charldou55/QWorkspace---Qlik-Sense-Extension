/* QWorkspace 1.4.10. One native Qlik object: navigation, filters, pinned filters and report actions. */
define(['qlik','./shared-core','./filter-module','./navigator-module','./smart-import','./support-module','css!./QWorkspace.css'],function(qlik,core,filter,nav,smartImport,tools){
'use strict';
var defaults={navigator:'on',filters:'on',arrangement:'vertical',triggerPlacement:'floating',sheetScope:'all',scopeSheetId:'',floatingReference:'header',horizontal:'right',vertical:'top',offsetX:16,offsetY:6,buttonWidth:112,buttonHeight:30,gap:2,drawerMode:'edge',drawerWidth:260,navDrawerWidth:280,sizingProfile:'upgrade',filtersHeightMode:'fit',navigatorHeightMode:'full',filtersHeight:100,navigatorHeight:90,drawerSide:'right',drawerVertical:'top',drawerX:0,drawerY:0,drawerHeight:69,animation:'slide',speed:'normal',motionPolicy:'always',drawerPreset:'classic',navMenuStyle:'refined',buttonPreset:'navy',buttonFontSize:14,buttonIconSize:15};
Object.assign(defaults,tools.defaults);
var states=new WeakMap();
function num(v,d,min,max){v=Number(v);return Number.isFinite(v)?Math.round(Math.max(min,Math.min(max,v))):d;}
function pick(v,vals,d){return vals.indexOf(v)>=0?v:d;}
function config(raw){raw=raw||{};var p=Object.assign({},defaults,raw);p.actionsVisible=tools.toolbar(p);p.sizingProfile=pick(p.sizingProfile,['upgrade','saved'],'upgrade');if(p.sizingProfile==='upgrade'){if(Number(raw.buttonWidth)===98)p.buttonWidth=112;if(Number(raw.buttonHeight)===28)p.buttonHeight=30;if(Number(raw.buttonFontSize)===13)p.buttonFontSize=14;if(raw.drawerMode!=='custom'&&raw.navigatorHeightMode==='fit'&&(raw.navigatorHeight==null||Number(raw.navigatorHeight)===90))p.navigatorHeightMode='full';if(Number(raw.drawerWidth)===308)p.drawerWidth=260;if((raw.navDrawerWidth==null||Number(raw.navDrawerWidth)===0)&&(!raw.drawerWidth||Number(raw.drawerWidth)===308))p.navDrawerWidth=280;else if(raw.navDrawerWidth==null&&raw.drawerWidth!=null&&Number(raw.drawerWidth)!==308)p.navDrawerWidth=0;}
 ['filters','navigator'].forEach(function(k){var m=k+'HeightMode',h=k+'Height';if(!raw[m]&&raw.drawerMode==='custom'){p[m]='fixed';p[h]=raw.drawerHeight||69;}p[m]=pick(p[m],['fit','full','fixed'],defaults[m]);p[h]=num(p[h],defaults[h],15,100);});p.drawerPreset=pick(p.drawerPreset,['classic','minimal','soft','framed','navy'],'classic');p.buttonPreset=pick(p.buttonPreset,['navy','outline','soft','white','minimal','pill'],'navy');p.navMenuStyle=pick(p.navMenuStyle,['refined','classic'],'refined');p.navigator=p.navigator==='off'?'off':'on';p.filters=p.filters==='off'?'off':'on';p.arrangement=pick(p.arrangement,['vertical','horizontal','combined'],'vertical');p.triggerPlacement=pick(p.triggerPlacement,['grid','floating'],'floating');p.sheetScope=pick(p.sheetScope,['all','single','hidden'],'all');p.floatingReference=pick(p.floatingReference,['header','viewport'],'header');p.horizontal=pick(p.horizontal,['left','right'],'right');p.vertical=pick(p.vertical,['top','bottom'],'top');p.drawerMode=pick(p.drawerMode,['edge','custom'],'edge');p.drawerSide=pick(p.drawerSide,['left','right'],'right');p.drawerVertical=pick(p.drawerVertical,['top','bottom'],'top');p.animation=pick(p.animation,['slide','fade','rise','zoom','none'],'slide');p.speed=pick(p.speed,['fast','normal','slow'],'normal');p.motionPolicy=p.motionPolicy==='system'?'system':'always';[['offsetX',0,4000],['offsetY',0,4000],['buttonWidth',44,500],['buttonHeight',24,120],['buttonFontSize',10,24],['buttonIconSize',10,28],['gap',0,50],['drawerWidth',240,1200],['navDrawerWidth',0,1200],['drawerX',0,4000],['drawerY',0,4000],['drawerHeight',15,100]].forEach(function(a){p[a[0]]=num(p[a[0]],defaults[a[0]],a[1],a[2]);});if(p.navDrawerWidth>0)p.navDrawerWidth=Math.max(240,p.navDrawerWidth);return p;}
function editing(){try{return ['edit','simpleEdit'].includes(qlik.navigation.getMode());}catch(e){return false;}}
function current(){try{var s=qlik.navigation.getCurrentSheetId();return String(typeof s==='string'?s:s&&s.sheetId||'');}catch(e){return '';}}
function enabled(p,name){return p[name]!=='off';}
function visible(p){return editing()||p.sheetScope==='all'||(p.sheetScope==='single'&&p.scopeSheetId&&p.scopeSheetId===current());}
// An incoming paint is authoritative, including all removed properties.
// A geometry-only resize cannot safely replace a complete object snapshot.
function mergeLayout(old,incoming,resize){
  if(resize){
    var complete=incoming&&incoming.qInfo&&incoming.qInfo.qId&&incoming.qHyperCube&&
      Array.isArray(incoming.qHyperCube.qDimensionInfo)&&incoming.dp&&incoming.np&&
      incoming.filterHub&&incoming.filterHub.options;
    if(!complete)return old||null;
  }
  return incoming||{};
}
var compactDefaults={filterNameFontSize:15,valuePopupWidthMode:"fit",valuePopupMaxWidth:480,autoTruncatedTooltip:true,showSelectPossible:true,showLockActions:true,clearScope:"all",ignoreFilterDiacritics:true,valuePopupWidth:280,valuePopupHeightMode:'fit',valuePopupMaxHeight:75,valuePopupHeight:75,compactChrome:'compact',tooltipFontSize:13,tooltipMaxWidth:280,filterRowMinHeight:30,valueRowMinHeight:30,panelHeadingSize:15};
var oldSizes={valuePopupWidth:0,valuePopupHeightMode:'legacy',valuePopupHeight:0,compactChrome:'legacy',tooltipFontSize:0,tooltipMaxWidth:0,filterRowMinHeight:32,valueRowMinHeight:36,panelHeadingSize:17};
function effectiveFilterOptions(raw,p){raw=raw||{};var o=Object.assign({},compactDefaults,raw);if(p.sizingProfile==='upgrade'){Object.keys(oldSizes).forEach(function(k){if(raw[k]===oldSizes[k]){if((k==='valuePopupHeightMode'||k==='valuePopupHeight')&&Number(raw.valuePopupHeight)>0)return;if(k==='valuePopupWidth'&&raw.valuePopupPreset&&raw.valuePopupPreset!=='compact')return;o[k]=compactDefaults[k];}});if(!raw.valuePopupHeightMode&&Number(raw.valuePopupHeight)>0)o.valuePopupHeightMode='legacy';}return o;}
function moduleLayouts(l,p){var place=editing()?'grid':p.triggerPlacement,lang=l&&l.np&&l.np.language==='en'?'en':'he',stateName=core.effectiveStateName(l);var common={language:lang,qStateName:stateName,dpCategories:l.dpCategories||{},dpDrawerPreset:p.drawerPreset,sheetScope:p.sheetScope,scopeSheetId:p.scopeSheetId,floatingReference:p.floatingReference,triggerPlacement:place,floatingWidth:p.buttonWidth,floatingHeight:p.buttonHeight,drawerVerticalAnchor:p.drawerVertical,motionSpeed:p.speed,motionPolicy:p.motionPolicy,dpToolbar:Object.assign({},p,{language:lang,qStateName:stateName,filterVisible:editing()||(l.filterHub&&l.filterHub.options||{}).visibility!=='editOnly'})};
 var f=Object.assign({},l,{filterHub:Object.assign({},l.filterHub,{options:Object.assign({},effectiveFilterOptions(l.filterHub&&l.filterHub.options,p),common,{floatingHorizontalAnchor:p.horizontal,floatingVerticalAnchor:p.vertical,floatingHorizontalOffset:p.offsetX,floatingVerticalOffset:p.offsetY,drawerPositionMode:p.drawerMode,drawerSide:p.drawerMode==='edge'?'right':p.drawerSide,drawerHorizontalOffset:p.drawerX,drawerVerticalOffset:p.drawerY,drawerWidth:p.drawerWidth,drawerCustomHeight:p.drawerHeight,dpDrawerHeightMode:p.filtersHeightMode,dpDrawerHeight:p.filtersHeight,drawerEffect:p.animation,buttonSize:'small',buttonTextSize:p.buttonFontSize})})});
 var n=Object.assign({},l,{np:Object.assign({},l.np,common,{mode:'drawer',triggerPreset:'filter',compactFontSize:p.buttonFontSize,compactIconSize:p.buttonIconSize,dpNavMenuStyle:p.navMenuStyle,floatingSide:p.horizontal,floatingVertical:p.vertical,floatingX:p.offsetX,floatingY:p.offsetY,drawerLayout:p.drawerMode==='edge'?'full':'custom',drawerPosition:'fixed',drawerOffset:p.drawerX,topOffset:p.drawerY,side:p.drawerMode==='edge'?'right':p.drawerSide,widthUnit:'px',drawerWidthPx:p.navDrawerWidth||p.drawerWidth,heightUnit:'percent',drawerHeight:p.drawerHeight,dpDrawerHeightMode:p.navigatorHeightMode,dpDrawerHeight:p.navigatorHeight,animation:p.animation,compactWidth:p.buttonWidth,compactHeight:p.buttonHeight,compactRadius:p.arrangement==='combined'?2:(!l.np||l.np.compactRadius==null?7:l.np.compactRadius)})});
 return {filter:f,nav:n};}
function stop(s,name){var child=s[name];if(!child)return;try{if(name==='filter')filter.beforeDestroy.call(s.ctx,[child]);else nav.beforeDestroy.call(s.ctx);}finally{child.remove();s[name]=null;}}
// Only touch the accordion that contains QWorkspace's own section headings.
// Qlik owns this DOM. Fail closed on unknown structures and release on unmount.
var panelUsers=new Set(),panelObserver,frameId,marked=new Map(),knownPanel;
function resetPanel(){
 marked.forEach(function(cls,n){n.classList.remove(cls);});
 marked.clear();knownPanel=null;
}
function locatePanel(){
 var marker='Settings studio / Hybrid filters';
 if(knownPanel&&knownPanel.isConnected&&knownPanel.textContent.includes(marker)&&knownPanel.textContent.includes('03 · Filters'))return knownPanel;
 var hits=document.evaluate("//text()[contains(.,'Settings studio / Hybrid filters')]",document.body,null,XPathResult.ORDERED_NODE_SNAPSHOT_TYPE,null);
 for(var i=0;i<hits.snapshotLength;i++){
  var n=hits.snapshotItem(i).parentElement;
  if(!n||n.closest('script,style,dialog,.dpi-overlay')||!n.getClientRects().length)continue;
  for(;n&&n!==document.body;n=n.parentElement){
   if(n.children.length>=3&&n.textContent.includes('03 · Filters')&&n.textContent.includes('01 · General')&&n.clientWidth<850)return n;
  }
 }
}
function fitPanel(){
 frameId=0;
 if(!editing()){panelUsers.clear();trackPanel(null,false);return;}
 var panel=locatePanel();
 if(!panel){resetPanel();return;}
 var next=new Map();
 next.set(panel,'dp143-accordion');
 for(var group of panel.children){
  if(!group.getClientRects().length||group.hidden)continue;
  next.set(group,'dp143-section');
  for(var box of group.querySelectorAll('div,section,ul,article,ng-transclude,[class*="accordion"]')){
   if(box.closest('[aria-expanded="false"],[role="listbox"],[role="menu"],[role="dialog"],.lui-popover,.lui-listbox,[aria-hidden="true"]')||!box.clientHeight||box.clientWidth<panel.clientWidth*.68)continue;
   var style=getComputedStyle(box);
   if(marked.has(box)||(/auto|scroll/.test(style.overflowY)&&box.scrollHeight>box.clientHeight+1)||
      (style.overflowY==='hidden'&&box.clientHeight>55&&box.scrollHeight>box.clientHeight+3&&box.querySelector('input,button'))){
    next.set(box,'dp143-body');
   }
  }
 }
 marked.forEach(function(c,n){if(next.get(n)!==c)n.classList.remove(c);});
 next.forEach(function(c,n){if(marked.get(n)!==c)n.classList.add(c);});
 marked=next;knownPanel=panel;
}
function schedulePanel(){if(!frameId)frameId=requestAnimationFrame(fitPanel);}
function trackPanel(s,on){
 if(on)panelUsers.add(s);else panelUsers.delete(s);
 if(!panelUsers.size){
  if(panelObserver)panelObserver.disconnect();panelObserver=null;
  if(frameId)cancelAnimationFrame(frameId);frameId=0;resetPanel();return;
 }
 if(!panelObserver){
  panelObserver=new MutationObserver(function(records){
   if(knownPanel&&knownPanel.isConnected&&!records.some(function(r){return knownPanel.contains(r.target);}))return;
   if(!knownPanel&&!records.some(function(r){
    return r.type==='characterData'?r.target.data.includes('Settings studio / Hybrid filters'):
     Array.from(r.addedNodes).some(function(n){return n.textContent&&n.textContent.includes('Settings studio / Hybrid filters');});
   }))return;
   schedulePanel();
  });
  panelObserver.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['aria-expanded','aria-hidden','class']});
 }
 schedulePanel();
}
function dispose(s){if(!s||s.dead)return;s.dead=true;trackPanel(s,false);smartImport.closeReview(s.layout);tools.destroy(s.tools);if(s.observer)s.observer.disconnect();stop(s,'filter');stop(s,'nav');s.frame.remove();if(s.root.__dpState===s)delete s.root.__dpState;if(states.get(s.ctx)===s)states.delete(s.ctx);}
function mount(ctx,root){var shell=document.createElement('div');shell.className='dp-shell';var frame=document.createElement('div'),bar=document.createElement('div');
frame.className='dp-workspace';bar.className='dp-pins';bar.dir='rtl';bar.hidden=true;
bar.setAttribute('role','group');bar.setAttribute('aria-label','מסננים מוצמדים');
frame.append(shell,bar);root.replaceChildren(frame);var s={frame:frame,root:root,shell:shell,ctx:ctx,layout:null,nav:null,filter:null,dead:false};root.__dpState=s;states.set(ctx,s);if(typeof MutationObserver!=='undefined'&&root.isConnected){s.observer=new MutationObserver(function(){if(!root.isConnected||!root.contains(shell))dispose(s);else observe();});function observe(){s.observer.disconnect();for(var par=root;par;par=par.parentNode){s.observer.observe(par,{childList:true});if(par===document.body)break;}}observe();}return s;}
function run(ctx,$element,layout,resize){var root=$element&&$element[0];if(!root)return Promise.resolve();var s=root.__dpState;
 var next=mergeLayout(s&&!s.dead&&s.layout,layout,resize);
 if(!next)return Promise.resolve();
 if(!s||s.dead){var previous=states.get(ctx);if(previous&&!previous.dead)dispose(previous);s=mount(ctx,root);}states.set(ctx,s);s.layout=next;trackPanel(s,editing());
 var p=config(s.layout.dp),l=moduleLayouts(s.layout,p),grid=editing()||p.triggerPlacement==='grid',isHe=l.nav.np.language!=='en',dir=isHe?'rtl':'ltr';s.frame.dir=dir;s.shell.dir=dir;var pinBar=s.frame.querySelector('.dp-pins');if(pinBar){pinBar.dir=dir;pinBar.setAttribute('aria-label',isHe?'מסננים מוצמדים':'Pinned filters');}s.frame.classList.toggle('dp-in-grid',grid);s.shell.className='dp-shell '+(grid?'dp-grid ':'dp-floating ')+(editing()?'dp-editing ':'')+(p.arrangement==='vertical'?'dp-vertical':'dp-horizontal')+(p.arrangement==='combined'?' dp-combined':'');s.shell.style.setProperty('--dp-width',p.buttonWidth+'px');s.shell.style.setProperty('--dp-height',p.buttonHeight+'px');s.shell.style.setProperty('--dp-gap',(p.arrangement==='combined'?0:p.gap)+'px');s.shell.dataset.dpVersion='1.4.10';s.shell.dataset.dpDrawerPreset=p.drawerPreset;
 const activeTools=visible(p)&&tools.actionKeys(p).length;
 if(activeTools){
   tools.sync(s,l.nav.np.dpToolbar,l.nav.np.language!=='en',editing(),current(),ctx);
   l.nav.np.dpOpenAction=function(key,trigger,hints){if(s.tools&&!s.dead&&!editing())tools.modal(s.tools,key,trigger,hints);};
 }else if(s.tools){tools.destroy(s.tools);s.tools=null;}
 var jobs=[];[['nav','navigator',nav],['filter','filters',filter]].forEach(function(a){var name=a[0],active=enabled(p,a[1])&&visible(p);if(!active){stop(s,name);return;}var fresh=!s[name];if(fresh){var el=document.createElement('div');el.className='dp-module dp-'+name;s[name]=el;if(name==='nav')s.shell.prepend(el);else s.shell.append(el);}var host=s[name];try{var result=resize&&!fresh&&name==='filter'?filter.resize.call(ctx,[host],l[name]):a[2].paint.call(name==='nav'?s.ctx:ctx,[host],l[name]);jobs.push(Promise.resolve(result).catch(function(e){console.error('[QWorkspace] Could not render '+name);}));}catch(e){console.error('[QWorkspace] Could not render '+name);}});
 if(s.tools&&s.tools.btn&&grid&&s.shell.lastChild!==s.tools.btn)s.shell.append(s.tools.btn);
 if(!s.nav&&!s.filter&&!activeTools&&editing())s.shell.textContent='QWorkspace · Enable a module in General';else if(s.shell.firstChild&&s.shell.firstChild.nodeType===3)s.shell.firstChild.remove();return Promise.all(jobs).then(function(){});}
function drop(k,label,values){return {ref:'dp.'+k,type:'string',component:'dropdown',label:label,defaultValue:defaults[k],options:values.map(function(x){return {value:x[0],label:x[1]};})};}
function numberProp(k,label,min,max){return {ref:'dp.'+k,type:'integer',label:label,defaultValue:defaults[k],min:min,max:max};}
function section(label,items,show){var s={type:'items',label:label,items:items};if(show)s.show=show;return s;}
function subset(items,exclude){var result={};Object.keys(items).forEach(function(k){if(exclude.indexOf(k)<0)result[k]=items[k];});return result;}
function conditional(prop,key,val){return Object.assign({},prop,{show:function(d){return config(d&&d.dp)[key]===val;}});}
var fi=filter.definition.items,ni=nav.definition.items,showF=function(d){return enabled(config(d&&d.dp),'filters');},showN=function(d){return enabled(config(d&&d.dp),'navigator');};
// Organize by developer task, using Qlik's documented expandable headers.
function selectItems(source,keys){var r={};keys.forEach(function(k){if(!source[k])throw Error('Missing property: '+k);r[k]=source[k];});return r;}
function group(label,items){return {type:'items',label:label,items:items};}
function accordionSection(label,groups,show){var s={component:'expandable-items',label:label,items:groups};if(show)s.show=show;return s;}
function help(label){return {component:'text',label:label};}
function withShow(prop,fn){return Object.assign({},prop,{show:function(d){return fn(d)&&(!prop.show||prop.show(d));}});}
function popupMode(d){return effectiveFilterOptions(d&&d.filterHub&&d.filterHub.options,config(d&&d.dp)).valuePopupHeightMode;}
function floating(d){return config(d&&d.dp).triggerPlacement==='floating';}
function hideIf(source,keys,fn){var r=Object.assign({},source);keys.forEach(function(k){r[k]=withShow(r[k],fn);});return r;}
var fld=fi.perDimension.items,fb=fi.behavior.items,fl=fi.layout.items,ft=fi.typography.items,fs=fi.search.items,ng=ni.general.items,nf=ni.features.items,nd=ni.drawer.items,ns=ni.sizes.items,nc=ni.design.items;
var panel={type:'items',component:'accordion',items:{
 studio:accordionSection('00 · Settings studio / Hybrid filters',{
  quick:group('Quick access',{pinned:{component:'button',label:'Manage pinned filters · מסננים מוצמדים',action:function(data){return smartImport.manageSettings(data,panel,true);}},settings:{component:'button',label:'Open settings studio · הגדרות',action:function(data){return smartImport.manageSettings(data,panel,false);}},help:help('Manage pinned dimensions and extension settings in a large window with one scroll. Native fields, expressions and complex settings remain in the Qlik panel.')})
 }),
 modules:accordionSection('01 · General',{
  modules:group('Modules & language',{navigator:drop('navigator','Navigator',[['on','Enabled'],['off','Disabled']]),filters:drop('filters','FilterHub',[['on','Enabled'],['off','Disabled']]),language:ng.language}),
  visibility:group('Visibility',{scope:drop('sheetScope','Sheet visibility',[['all','All linked sheets'],['single','Only selected sheet'],['hidden','Hidden on all sheets (edit only)']]),scopeId:conditional({ref:'dp.scopeSheetId',type:'string',label:'Selected sheet ID',defaultValue:''},'sheetScope','single'),current:{component:'button',label:'Use current sheet',show:function(d){return config(d&&d.dp).sheetScope==='single';},action:filter.dashboardActions.useCurrent}})
 }),
 dimensions:Object.assign({},fi.dimensions,{label:'02 · Dimensions / fx',items:Object.assign({
   dpMaster:{component:'button',label:'Add to master items',action:smartImport.addMaster,
   show:function(d){var r=d&&d.item||d;return !(r&&r.qLibraryId);}}
 },fi.dimensions.items)}),
 fieldSettings:accordionSection('03 · Filters',{
  visibilityReport:group('Filter visibility',{inspect:{component:'button',label:'Inspect filter conditions',
    action:function(data){return smartImport.review(data,'visibility',filter.visibilityReport);}
  }}),
  smartImport:group('Smart Filter Import',{help:help('Scan native Filter Panes on the current sheet. Import appends dimensions only; linked Master Visualizations are protected.'),scan:{component:'button',label:'Scan current sheet',action:smartImport.open},repair:{component:'button',label:'Repair native Dimensions panel',show:smartImport.needsRepair,action:smartImport.repair},undo:{component:'button',label:'Undo last import (session)',action:smartImport.undo}}),
  copySettings:Object.assign(group('Previous settings',{
    preview:{component:'button',label:'Preview settings to copy',action:function(data){return smartImport.review(data,'migration',filter.inlinePlan);}},
    copy:{component:'button',label:'Copy previous settings to Dimensions',action:function(data){return smartImport.copySettings(data,filter.inlinePlan);}}}),{show:function(data){
    return [data,data&&data.properties,data&&data.data].some(function(props){
      return !!(props&&(props.qExtendsId||filter.inlinePlan(props).length));
    });
  }}),
  categories:group('Categories',Object.assign({
    diagnose:{component:'button',label:'Diagnose categories',action:function(data){
      return smartImport.diagnoseCategories(data,filter.diagnoseCategories);
    }},
    manage:{component:'button',label:'Manage categories',action:function(data){return smartImport.manageCategories(data,filter.categoryNames);}}},selectItems(fld,['categoryMode','categoryDefaultState','categoryTitleAlign','categoryStyle']))),
  selection:group('Selection behavior',selectItems(fb,['visibility','closeOnSelect','paintMultiSelect','allowBulkPaste','showSelectPossible','showLockActions','clearScope'])),
  values:group('Values & calendar',Object.assign({},selectItems(fb,['enableDatePicker']),selectItems(fs,['showExcluded','showSelectedFirst','defaultSort']),{help:help('Selected first overrides sorting. Calendar needs numeric Qlik dates.')})),
  popup:group('Filter values popup',Object.assign({},selectItems(fl,['valuePopupWidthMode','valuePopupWidth','valuePopupHeightMode']),{valuePopupMaxWidth:withShow(fl.valuePopupMaxWidth,function(d){return !(d&&d.filterHub&&d.filterHub.options&&d.filterHub.options.valuePopupWidthMode==='fixed');}),valuePopupHeight:withShow(fl.valuePopupHeight,function(d){return popupMode(d)!=='fit';}),valuePopupMaxHeight:withShow(fl.valuePopupMaxHeight,function(d){return popupMode(d)==='fit';}),compactChrome:fl.compactChrome},{valuePopupPreset:withShow(fl.valuePopupPreset,function(d){return !(Number(effectiveFilterOptions(d&&d.filterHub&&d.filterHub.options,config(d&&d.dp)).valuePopupWidth)>0);})},selectItems(fl,['valuePopupEffect']),{help:help('Only the values of an open field use these settings. For the list of filters, go to 05 · Size & position → Drawer. Width 0 uses a preset.')})),
  tooltip:group('Tooltip',Object.assign({},selectItems(fl,['autoTruncatedTooltip','tooltipPosition','tooltipFontSize','tooltipMaxWidth']),{help:help('0 preserves original styling. Custom font: 10–28 px; max width: 120–800 px.')})),
  search:group('Search',selectItems(fs,['showSearch','ignoreFilterDiacritics','searchMode','searchHelp']))
 },showF),
 navigation:accordionSection('04 · Navigation',{
  sheets:group('Sheets & categories',Object.assign({manageNav:{component:'button',label:'Open navigation manager',action:function(data){return smartImport.manageNavigation(data);}}},selectItems(ng,['sheetVisibilityMode','excludeTitles','showCondition']),{scopeHelp:help('Native Qlik sheet categories are imported automatically; the navigation manager allows manual overrides and refresh. Manage titles, categories, icons, visibility and order. Automatic scope: Work = accessible; Published = official.')})),
  icons:group('Sheet display',hideIf(selectItems(nf,['icons','iconMode','descriptions','numbers','activeCheck']),['iconMode'],function(d){return !d||!d.np||d.np.showIcons!==false;})),
  tools:group('Search & shortcuts',selectItems(nf,['search','ignoreDiacritics','favorites','favoriteStorage','recent','resultCount','sticky'])),
  categories:group('Category behavior',selectItems(nf,['autoNativeGroups','categoryInitialState'])),
  legacyOverrides:section('Linked / master visualization overrides',ni.sheets.items,function(d){return !![d,d&&d.properties,d&&d.data].find(x=>x&&(x.qExtendsId||x.qInfo&&x.qInfo.qType==='masterobject'));}),
  behavior:group('Menu behavior',selectItems(nd,['autoClose','backdrop','shadow']))
 },showN),
 positioning:accordionSection('05 · Size & position',{
  buttons:group('Buttons',{arrangement:drop('arrangement','Button arrangement',[['vertical','Vertical stack'],['horizontal','Horizontal row'],['combined','Combined toolbar']]),width:numberProp('buttonWidth','Button width (px)',44,500),height:numberProp('buttonHeight','Button height (px)',24,120),gap:withShow(numberProp('gap','Gap between buttons (px)',0,50),function(d){return config(d&&d.dp).arrangement!=='combined';}),placement:drop('triggerPlacement','Trigger placement',[['floating','Floating on screen'],['grid','In Qlik sheet grid']])}),
  drawer:group('Drawer',{mode:drop('drawerMode','Drawer positioning',[['edge','Right edge'],['custom','Custom position']]),drawerWidth:numberProp('drawerWidth','Filters / shared drawer width (px)',240,1200),navDrawerWidth:numberProp('navDrawerWidth','Navigator width (px) — 0 = shared',0,1200),drawerSide:conditional(drop('drawerSide','Horizontal anchor',[['right','Right'],['left','Left']]),'drawerMode','custom'),drawerVertical:conditional(drop('drawerVertical','Vertical anchor',[['top','Top'],['bottom','Bottom']]),'drawerMode','custom'),drawerX:conditional(numberProp('drawerX','Horizontal offset (px)',0,4000),'drawerMode','custom'),drawerY:conditional(numberProp('drawerY','Vertical offset (px)',0,4000),'drawerMode','custom'),filtersHeightMode:drop('filtersHeightMode','Filters panel height',[['fit','Smart Fit'],['full','Full available height'],['fixed','Fixed height']]),filtersHeight:withShow(numberProp('filtersHeight','Filters panel height / maximum (%)',15,100),function(d){return config(d&&d.dp).filtersHeightMode!=='full';}),fitHelp:withShow(help('Smart Fit adjusts spacing as categories open and close. Set the maximum to 100% to use all available space.'),function(d){return config(d&&d.dp).filtersHeightMode==='fit';}),navigatorHeightMode:drop('navigatorHeightMode','Navigator height mode',[['fit','Fit content'],['full','Full available height'],['fixed','Fixed height']]),navigatorHeight:withShow(numberProp('navigatorHeight','Navigator height / maximum (%)',15,100),function(d){return config(d&&d.dp).navigatorHeightMode!=='full';}),sizingProfile:drop('sizingProfile','Older objects sizing',[['upgrade','Upgrade old standard sizes'],['saved','Use saved sizes']]),sizingHelp:help('Upgrade maps old standard sizes and the former standard Navigator fit height to current defaults at runtime, without changing stored properties. Choose Use saved sizes to set an old standard value explicitly.')}),

 }),
 appearanceCustom:accordionSection('06 · Styling',{
  filterRows:Object.assign(group('Filter typography & rows',selectItems(ft,['filterNameFontSize','filterTitleAlign','valueTextSize','searchTextSize','helperTextSize','filterRowMinHeight','valueRowMinHeight'])),{show:showF}),
  filterButton:Object.assign(group('Filter button & title',Object.assign({},selectItems(fl,['buttonText','heading','showCount']),selectItems(ft,['panelHeadingSize']))),{show:showF}),
  navButton:Object.assign(group('Navigation button & title',Object.assign({},selectItems(ng,['title']),selectItems(ns,['compactLabel','compactLabelEn','compactShowCount']))),{show:showN}),
  buttonStyle:group('Shared buttons',{preset:drop('buttonPreset','Button style',[['navy','Navy — solid'],['outline','Outline — white & blue'],['soft','Soft blue — light filled'],['white','White — subtle border'],['minimal','Minimal — text & icon'],['pill','Pill — rounded navy']]),fontSize:numberProp('buttonFontSize','Button text size (px)',10,24),iconSize:numberProp('buttonIconSize','Button icon size (px)',10,28),help:help('Applies to both buttons. Size and position: 05 · Position & motion.')}),
  drawerStyle:group('Drawer style',{preset:drop('drawerPreset','Drawer style',[['classic','Classic (original)'],['minimal','Minimal — flat white'],['soft','Soft — rounded & shadow'],['framed','Framed — blue outline'],['navy','Navy — dark header']]),help:help('Frame and header only. Filter and navigation rows keep their own styles.')}),
  navRows:Object.assign(group('Navigation typography & rows',Object.assign({menuStyle:drop('navMenuStyle','Navigation list style',[['refined','Refined (default)'],['classic','Classic list']])},selectItems(nc,['align','font','fontSize','radius','border','gap']),selectItems(ns,['headerHeight','headerFontSize','headerPadding','headerIconSize','headerIcon','itemHeight','contentPadding']),selectItems(ni.sheetDesign.items,['sheetFontSize','sheetWeight','activeWeight']))),{show:showN}),
  filterColors:Object.assign(group('Filter colors',selectItems(ft,['accent','secondary','filterBackground','textColor','mutedColor'])),{show:showF}),
  navColors:Object.assign(group('Navigation colors',Object.assign({},selectItems(nc,['background','textColor','accent','line']),subset(ni.sheetDesign.items,['sheetFontSize','sheetWeight','activeWeight']))),{show:showN})
 }),
 deployment:accordionSection('07 · Deployment',{
  linked:group('Linked sheets',{help:help('Create one Master Visualization. Deployment requires a free Qlik grid cell per sheet.'),deploy:{component:'button',label:'Deploy linked instances',action:filter.dashboardActions.deploy}})
 }),
 advanced:accordionSection('08 · Advanced',{
  legacy:Object.assign(group('Previous settings',{
    usePreviousSettings:{type:'boolean',component:'switch',ref:'filterHub.options.usePreviousSettings',
      label:'Use previous dimension settings',defaultValue:true,options:[{value:true,label:'On'},{value:false,label:'Off'}]},
    help:help('Turn off to ignore old categories, tooltips, visibility conditions, display types and sorting for this object. Values in Dimensions always take priority. Old settings are kept.')
  }),{show:function(data){
    var props=[data,data&&data.properties,data&&data.data].find(function(x){return x&&x.filterHub;});
    return !!(props&&showF(props)&&!props.qExtendsId&&!(props.qInfo&&props.qInfo.qType==='masterobject')&&Array.isArray(props.filterHub.overrides)&&props.filterHub.overrides.length);
  }}),
  anchors:Object.assign(group('Floating button position',{horizontal:withShow(drop('horizontal','Horizontal anchor',[['right','Right'],['left','Left']]),floating),vertical:withShow(drop('vertical','Vertical anchor',[['top','Top'],['bottom','Bottom']]),floating),reference:withShow(drop('floatingReference','Vertical reference',[['header','Below sheet header'],['viewport','Screen edge']]),function(d){return floating(d)&&config(d&&d.dp).vertical==='top';}),x:withShow(numberProp('offsetX','Horizontal offset (px)',0,4000),floating),y:withShow(numberProp('offsetY','Vertical offset (px)',0,4000),floating)}),{show:floating}),
  animation:group('Animation',{animation:drop('animation','Drawer animation',[['slide','Slide from side'],['fade','Fade in'],['rise','Rise up'],['zoom','Subtle zoom'],['none','Instant']]),speed:drop('speed','Animation speed',[['fast','Fast'],['normal','Normal'],['slow','Slow (preview)']]),policy:drop('motionPolicy','Animation policy',[['always','Always animate'],['system','Respect system preference']])}),
  performance:Object.assign(group('Filter performance',selectItems(fs,['bulkLimit','dateScanLimit','pageSize','maxVisible'])),{show:showF})}),
 supportCenter:tools.props.supportCenter,reportInfo:tools.props.reportInfo,sharing:tools.props.sharing,
 appearance:{uses:'settings'}
}};
return {initialProperties:Object.assign({},filter.initialProperties,{dp:Object.assign({},defaults,{sizingProfile:'saved'}),np:Object.assign({},nav.initialProperties.np,{mode:'drawer',headerHeight:44}),filterHub:{overrides:[],options:Object.assign({},compactDefaults)},showTitles:false}),definition:panel,support:{snapshot:false,export:false,exportData:false},paint:function(el,l){return run(this,el,l,false);},resize:function(el,l){return run(this,el,l,true);},beforeDestroy:function(el){dispose(el&&el[0]&&el[0].__dpState||states.get(this));},_test:{defaults:defaults,config:config,mergeLayout:mergeLayout,moduleLayouts:moduleLayouts,effectiveFilterOptions:effectiveFilterOptions,filter:filter.__test,navigator:nav._test,core:core}};
});
