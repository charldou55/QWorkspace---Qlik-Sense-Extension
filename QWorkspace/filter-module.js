/* FilterHub 1.4.10 | Qlik Sense Enterprise on Windows / Qlik Cloud
   Self-contained AMD extension; selection operations use documented Qlik APIs.
   No external services. Bilingual Hebrew (RTL) and English (LTR) + Alternate States. */
define(["qlik", "css!./FilterHub.css", "./shared-core"], function (qlik, _css, core) {
  "use strict";

  var VERSION = "1.4.10";
  var COLORS = {
    yellow: "#FFD402", orange: "#FBA61C", red: "#EE1C25", lime: "#BFD630",
    lightGreen: "#71BF44", green: "#00A651", navy: "#124886", sky: "#4AB0E4"
  };
  var defaults = {
    language:"he", qStateName:"$", dpToolbar:null, dpDrawerPreset:"classic", heading: "מרכז מסננים", buttonText: "מסננים", emptyText: "לא נבחרו מסננים",
    display: "compact", panelWidth: 308, panelHeight: 49, panelPreset: "small", density: "compact", radius: 10,
    accent: COLORS.navy, secondary: COLORS.sky, badge: COLORS.green, useBrandColors: true,
    colorMode: "light", showCount: true, showChips: false, showSearch: true, showGroupCounts: true,
    showAllTab: true, showFavorites: true, showValueCounts: true, showExcluded: true, categoryMode: "auto", categoryDefaultState: "expanded", categoryTitleAlign: "center", categoryStyle: "neutral",
    showSelectedFirst: true, openFirst: false, headerStyle: "soft", buttonSize: "medium",
    buttonIcon: "sliders", showLockActions: true, clearScope: "all", confirmClear: false, pageSize: 80,
    maxVisible: 1500, bulkLimit: 100, dateScanLimit: 12000, searchMode: "engine", ignoreFilterDiacritics: true, autoTruncatedTooltip: true, showSelectPossible: true, valuePopupWidthMode: "fit", valuePopupMaxWidth: 480, buttonPosition: "right", groupStyle: "tabs",
    chipLimit: 4, fontSize: 14, showInstructions: true, closeOnSelect: false,
    allowClearField: true, paintMultiSelect: true, allowBulkPaste: true, enableDatePicker: true, showAdvanced: true, defaultSort: "auto", defaultSelection: "multi",
    visibility: "visible", hideSheetInEdit: false, favoriteOnlyOnOpen: false, closeOnEscape: true, drawerSide: "right", drawerHeight: "full", drawerEffect: "slide", motionSpeed: "normal", motionPolicy: "always", valuePopupEffect: "rise", valuePopupPreset: "compact", valuePopupWidth: 280, valuePopupHeight: 75, valuePopupHeightMode:"fit", valuePopupMaxHeight:75, compactChrome:"compact", tooltipFontSize: 13, tooltipMaxWidth: 280, tooltipPosition: "auto", ariaLabel: "פתיחת מסננים",
    sheetScope:"all", scopeSheetId:"", floatingReference:"header", triggerPlacement:"floating", floatingHorizontalAnchor:"right", floatingVerticalAnchor:"top", floatingHorizontalOffset:16, floatingVerticalOffset:36, floatingWidth:98, floatingHeight:28, drawerPositionMode:"edge", drawerVerticalAnchor:"top", drawerHorizontalOffset:0, drawerVerticalOffset:0, drawerWidth:260, drawerCustomHeight:69, dpDrawerHeightMode:"full", dpDrawerHeight:100,
    launcherStyle: "filled", buttonTextSize: 13, panelHeadingSize: 15, filterNameFontSize: 15,
    valueTextSize: 14, searchTextSize: 13, helperTextSize: 12,
    filterRowMinHeight: 30, valueRowMinHeight: 30, filterTitleAlign:"right", valuePopupPlacement:"side",
    filterBackground: "#BAD7E0", textColor: "#17344A", mutedColor: "#486176"
  };
  var CREATE_CATEGORY = "__FILTERHUB_NEW_CATEGORY__";
  var icons = {
    sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="3" fill="currentColor" stroke="white"/><circle cx="16" cy="17" r="3" fill="currentColor" stroke="white"/></svg>',
    filter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16l-6.5 7.5V19l-3 1v-7.5z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6.2"/><path d="m16 16 4.4 4.4"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12 5 5 11-11"/></svg>',
    arrow: '<svg data-fh-arrow="1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m15 6-6 6 6 6"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 2.5 3 6.2 6.8 1-4.9 4.8 1.2 6.7-6.1-3.2-6.1 3.2 1.2-6.7-4.9-4.8 6.8-1z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4M12 14v3"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 7.8-1M12 14v3"/></svg>',
    // Clear is deliberately an eraser, not a generic X (which means close).
    clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="m20 14-7 7H7a2 2 0 0 1-1.4-.6l-3-3a2 2 0 0 1 0-2.8L13.6 3.6a2 2 0 0 1 2.8 0l4 4a2 2 0 0 1 0 2.8L11 21"/><path d="m8 9 7 7"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',     info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
  };
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return {"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[c];
    });
  }
  function cssColor(value, fallback) {
    var s = String(value || "").trim();
    return /^#[0-9a-fA-F]{6}$/.test(s) ? s : fallback;
  }
  function number(value, fallback, min, max) {
    var n = Number(value);
    return isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  }
  function get(obj, key, fallback) {
    return obj && Object.prototype.hasOwnProperty.call(obj,key) && obj[key] !== undefined ? obj[key] : fallback;
  }
  function opts(layout) {
    var source = layout && layout.filterHub && layout.filterHub.options || {};
    var merged = {dpCategories:source.dpCategories||{}};
    Object.keys(defaults).forEach(function(k){ merged[k] = get(source, k, defaults[k]); });
    merged.language = merged.language === "en" ? "en" : "he";
    merged.qStateName = core.effectiveStateName({qStateName: merged.qStateName});
    if (merged.language === "en") {
      if (!source.heading || source.heading === defaults.heading) merged.heading = "Filter Center";
      if (!source.buttonText || source.buttonText === defaults.buttonText) merged.buttonText = "Filters";
      if (!source.ariaLabel || source.ariaLabel === defaults.ariaLabel) merged.ariaLabel = "Open filters";
      if (!Object.prototype.hasOwnProperty.call(source, "filterTitleAlign")) merged.filterTitleAlign = "left";
    }
    merged.accent = cssColor(merged.accent, COLORS.navy);
    merged.secondary = cssColor(merged.secondary, COLORS.sky);
    merged.badge = cssColor(merged.badge, COLORS.green);
    // Human-readable presets replace brittle raw pixel settings in the property panel.
    // The old stored numeric sizes are preserved in the document but ignored by default.
    var sizes = {mini:[270,43], small:[308,49], regular:[365,60], wide:[440,72]};
    var preset=merged.panelPreset in sizes ? merged.panelPreset : "small";
    merged.panelWidth=sizes[preset][0];
    merged.panelHeight=sizes[preset][1];
    // Existing saved drawer geometry remains effective until Positioning is explicitly set.
    var legacyCustom=merged.drawerSide==="left"||["short","medium","tall"].indexOf(merged.drawerHeight)>=0;
    merged.drawerPositionMode=get(source,"drawerPositionMode",legacyCustom?"custom":"edge")==="custom"?"custom":"edge";
    merged.sheetScope=["all","single","hidden"].indexOf(merged.sheetScope)>=0?merged.sheetScope:"all";
    merged.scopeSheetId=String(merged.scopeSheetId||"");
    // Existing absolute coordinates are not silently converted to header-relative coordinates.
    if(!Object.prototype.hasOwnProperty.call(source,"floatingReference")&&Object.prototype.hasOwnProperty.call(source,"floatingVerticalOffset")){
      merged.floatingReference="viewport";
      merged.floatingWidth=get(source,"floatingWidth",0);merged.floatingHeight=get(source,"floatingHeight",0);
    }
    merged.floatingReference=merged.floatingReference==="viewport"?"viewport":"header";
    merged.triggerPlacement=merged.triggerPlacement==="grid"?"grid":"floating";
    ["floatingHorizontalAnchor","drawerSide"].forEach(function(k){merged[k]=merged[k]==="left"?"left":"right";});
    ["floatingVerticalAnchor","drawerVerticalAnchor"].forEach(function(k){merged[k]=merged[k]==="bottom"?"bottom":"top";});
    ["floatingHorizontalOffset","floatingVerticalOffset","drawerHorizontalOffset","drawerVerticalOffset"].forEach(function(k){merged[k]=Math.round(number(merged[k],defaults[k],0,4000));});
    merged.floatingWidth=Math.round(number(merged.floatingWidth,0,0,1000));
    merged.floatingHeight=Math.round(number(merged.floatingHeight,0,0,300));
    merged.drawerWidth=Math.round(number(get(source,"drawerWidth",sizes[preset][0]),308,240,1200));
    merged.panelWidth=merged.drawerWidth;
    merged.drawerCustomHeight=Math.round(number(get(source,"drawerCustomHeight",{short:48,medium:69,tall:84,full:100}[source.drawerHeight]||69),69,15,100));
    if(merged.drawerPositionMode==="edge"){merged.drawerSide="right";merged.drawerHeight="full";}

    merged.fontSize = number(merged.fontSize, 14, 12, 19);
    merged.buttonTextSize = Math.round(number(merged.buttonTextSize, 13, 11, 21));
    merged.panelHeadingSize = Math.round(number(merged.panelHeadingSize, 17, 13, 28));
    // 1.0.15 starts all objects at 15 px. Leave the previous filterLabelSize untouched for rollback.
    var nameSize = merged.filterNameFontSize;
    merged.filterNameFontSize = nameSize == null || String(nameSize).trim() === "" ?
      defaults.filterNameFontSize : Math.round(number(nameSize, defaults.filterNameFontSize, 12, 22));
    merged.valueTextSize = Math.round(number(merged.valueTextSize, 14, 12, 22));
    merged.searchTextSize = Math.round(number(merged.searchTextSize, 13, 12, 20));
    merged.helperTextSize = Math.round(number(merged.helperTextSize, 12, 11, 18));
    merged.filterRowMinHeight = Math.round(number(merged.filterRowMinHeight, 32, 30, 58));
    merged.valueRowMinHeight = Math.round(number(merged.valueRowMinHeight, 36, 30, 60));
    merged.filterBackground = cssColor(merged.filterBackground, "#BAD7E0");
    merged.textColor = cssColor(merged.textColor, "#17344A");
    merged.mutedColor = cssColor(merged.mutedColor, "#486176");
    if (["filled", "outline", "plain"].indexOf(merged.launcherStyle) < 0) merged.launcherStyle = "filled";
    if (["right","center","left"].indexOf(merged.filterTitleAlign)<0) merged.filterTitleAlign="right";
    if (["auto","flat","grouped","collapsible"].indexOf(merged.categoryMode)<0) merged.categoryMode="auto";
    if (["expanded","collapsed"].indexOf(merged.categoryDefaultState)<0) merged.categoryDefaultState="expanded";
    if (["right","center","left"].indexOf(merged.categoryTitleAlign)<0) merged.categoryTitleAlign="center";
    if (["neutral","contrast"].indexOf(merged.categoryStyle)<0) merged.categoryStyle="neutral";
    if (["short","medium","tall","full"].indexOf(merged.drawerHeight)<0) merged.drawerHeight="full";
    if (["slide","fade","rise","zoom","none"].indexOf(merged.drawerEffect)<0) merged.drawerEffect="slide";
    if (["slide","fade","rise","zoom","none"].indexOf(merged.valuePopupEffect)<0) merged.valuePopupEffect="rise";
    if (["fast","normal","slow"].indexOf(merged.motionSpeed)<0) merged.motionSpeed="normal";
    // The hidden legacy switch is intentionally superseded by the explicit policy.
    merged.motionPolicy=merged.motionPolicy==="system"?"system":"always";
    merged.respectReducedMotion=merged.motionPolicy==="system";
    if (["auto","left","right","top","bottom"].indexOf(merged.tooltipPosition)<0) merged.tooltipPosition="auto";
    function autoSize(v,min,max){return Number(v)>0?Math.round(number(v,0,min,max)):0;}
    merged.valuePopupWidth=autoSize(merged.valuePopupWidth,240,1200);
    merged.valuePopupWidthMode=merged.valuePopupWidthMode==='fixed'?'fixed':'fit';
    merged.valuePopupMaxWidth=Math.round(number(merged.valuePopupMaxWidth,480,240,1200));
    merged.valuePopupHeight=autoSize(merged.valuePopupHeight,25,100);
    merged.valuePopupHeightMode=["legacy","fixed","fit"].indexOf(merged.valuePopupHeightMode)>=0?merged.valuePopupHeightMode:"legacy";
    merged.valuePopupMaxHeight=Math.round(number(merged.valuePopupMaxHeight,75,25,100));
    merged.compactChrome=merged.compactChrome==="compact"?"compact":"legacy";
    merged.tooltipFontSize=autoSize(merged.tooltipFontSize,10,28);
    merged.tooltipMaxWidth=autoSize(merged.tooltipMaxWidth,120,800);
    merged.valuePopupPlacement="side"; // all filters use a fixed adjacent panel
    merged.radius = number(merged.radius, 12, 0, 24);
    merged.pageSize = Math.floor(number(merged.pageSize, 80, 20, 300));
    merged.maxVisible = Math.floor(number(merged.maxVisible, 1500, 100, 10000));
    merged.bulkLimit = Math.floor(number(merged.bulkLimit, 100, 10, 200));
    merged.dateScanLimit = Math.floor(number(merged.dateScanLimit, 12000, 1000, 30000));
    if(['visible','configured','all'].indexOf(merged.clearScope)<0)merged.clearScope=defaults.clearScope;
    merged.visibility=merged.visibility==="editOnly"?"editOnly":"visible";
    merged.display = "compact"; // Launcher is always a single button.
    merged.showChips = false;
    merged.density = "compact"; // explicit row heights replace the old spacing preset.
    if (["small","medium","large"].indexOf(merged.buttonSize)<0) merged.buttonSize="medium";
    return merged;
  }
  // Categories belong only to this FilterHub object's dimension settings.
  function resolvedCategory(f) {
    if (!f) return "";
    var raw=String(f.category || "").trim();
    if(raw===CREATE_CATEGORY) return String(f.categoryNew || "").trim().slice(0,100);
    return raw.slice(0,100);
  }
  // Property-panel refs are relative to each native NxDimension. Read evaluated
  // values from qDimensionInfo as well as raw properties from the object.
  var fieldRefs={forceSingle:"dpForceSingle",titleAlign:"dpTitleAlign",valueAlign:"dpValueAlign",pinned:'dpPinned',category:'dpCategory',categoryNew:'dpCategoryNew',description:'dpTooltip',
    showCondition:'dpShowCondition',type:'dpDisplay',sort:'dpSort'};
  function inlineSettings(d){
    var result={};
    [d,d&&d.qDef].forEach(function(def){
      if(!def)return;
      Object.keys(fieldRefs).forEach(function(k){
        var name=fieldRefs[k];
        if(Object.prototype.hasOwnProperty.call(def,name)&&def[name]!==undefined)result[k]=def[name];
      });
    });
    return result;
  }
  function staticInlineSettings(d){
    var values=inlineSettings(d);
    delete values.showCondition;
    return values;
  }
  function combinedSettings(entry,rows,meta,options){
    var old=normalizedFieldSettings(findNativeOverride(rows,entry),options);
    if(entry.migrated)Object.keys(fieldRefs).forEach(function(k){delete old[k];});
    return Object.assign({},old,inlineSettings(entry.dimension),inlineSettings(meta));
  }
  // Only copy properties that have never been edited in the new panel.
  // Read raw expressions, including qStringExpression objects, never evaluated results.
  function inlinePlan(raw){
    var rows=raw&&raw.filterHub&&raw.filterHub.overrides;
    if(!Array.isArray(rows)||!rows.length)return [];
    var plan=[], defaults={pinned:false,category:'',categoryNew:'',description:'',showCondition:'',type:'auto',sort:'auto'};
    nativeDimensionEntries(raw).forEach(function(e){
      var dim=e.dimension;
      if(e.migrated||!dim||!dim.qDef||(!dim.qLibraryId&&!validFieldDefs(dim.qDef.qFieldDefs).length))return;
      var row=normalizedFieldSettings(findNativeOverride(rows,e),raw.filterHub.options);
      var changes={};
      Object.keys(fieldRefs).forEach(function(k){
        var name=fieldRefs[k];
        if(Object.prototype.hasOwnProperty.call(dim.qDef,name)||Object.prototype.hasOwnProperty.call(dim,name))return;
        if(k==='categoryNew'&&String(row.category||'').trim()===CREATE_CATEGORY)return;
        var value=k==='category'?resolvedCategory(row):row[k];
        if(value==null||value===defaults[k]||k==='category'&&value===CREATE_CATEGORY)return;
        changes[name]=value;
      });
      if(Object.keys(changes).length)plan.push({index:e.index,values:changes,key:e.key});
    });
    return plan;
  }
  // Report raw, evaluated and resolved sources separately, including explicit blanks.
  function diagnoseCategories(raw,layout){
    var entries=nativeDimensionEntries(raw),info=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo||[];
    var saved=raw.filterHub&&raw.filterHub.overrides||[],overrides=effectiveOverrides(raw,layout);
    function value(obj,name){
      return obj&&Object.prototype.hasOwnProperty.call(obj,name)?JSON.stringify(obj[name]):'(absent)';
    }
    return entries.map(function(entry){
      var dim=entry.dimension||{},meta=info[entry.index],old=findNativeOverride(saved,entry);
      var combined=combinedSettings(entry,overrides,meta,raw.filterHub&&raw.filterHub.options);
      var origin=inlineSettings(meta).category!==undefined?'qDimensionInfo':
        inlineSettings(dim.qDef).category!==undefined?'qDef':dim.dpCategory!==undefined?'dimension root':
        combined.category!==undefined?'previous settings':'none';
      return [
        (entry.index+1)+'. '+entry.label+'  ['+entry.key+']',
        'qDef.dpCategory = '+value(dim.qDef,'dpCategory'),
        'dimension.dpCategory = '+value(dim,'dpCategory'),
        'previous.category = '+value(old,'category')+' | categoryNew = '+value(old,'categoryNew')+
          (entry.migrated?' (ignored)':''),
        'qDimensionInfo.dpCategory = '+value(meta,'dpCategory')+' | qDef.dpCategory = '+value(meta&&meta.qDef,'dpCategory'),
        'Resolved category = '+JSON.stringify(resolvedCategory(combined))+' | Source = '+origin
      ].join('\n');
    });
  }
  function categoryRows(data) {
    var shapes=[data,data&&data.data,data&&data.layout,data&&data.properties,data&&data.parent,data&&data.root];
    for(var i=0;i<shapes.length;i++){
      var x=shapes[i];
      if(x&&x.qHyperCubeDef&&Array.isArray(x.qHyperCubeDef.qDimensions)){
        return nativeDimensionEntries(x).map(function(e){return combinedSettings(e,x.filterHub&&x.filterHub.overrides);});
      }
      if(x&&x.filterHub&&Array.isArray(x.filterHub.overrides))return x.filterHub.overrides;
      if(x&&Array.isArray(x.overrides))return x.overrides;
    }
    return [];
  }
  var categoryCatalogById=Object.create(null);
  var categoryCatalogNoId=[];
  function rememberCategoryCatalog(raw,id){
    var rows=categoryRows(raw);
    var names=Object.create(null);
    rows.forEach(function(row){var name=resolvedCategory(row);if(name)names[name]=true;});
    var list=Object.keys(names);
    var key=id||(raw&&raw.qInfo&&raw.qInfo.qId);
    if(key){categoryCatalogById[String(key)]=list;}
    else{categoryCatalogNoId=list;}
  }
  function categoryOptions(data){
    var rows=categoryRows(data), names=Object.create(null);
    var keys=Object.keys(categoryCatalogById);
    var key=dimensionCatalogKey(data);
    var cached=key?categoryCatalogById[key]:(keys.length===1?categoryCatalogById[keys[0]]:(keys.length===0?categoryCatalogNoId:[]));
    (cached||[]).forEach(function(name){names[name]=true;});
    rows.forEach(function(f){
      var label=resolvedCategory(f);
      if(label)names[label]=true;
    });
    // When the callback receives only a row, still retain its existing value.
    var current=data && (data.item && !data.filterHub ? data.item : data);
    if(!key&&current&&current.qDef&&current.qDef.cId){
      // A row-only callback may point at either of two objects sharing this cId.
      var owners=Object.keys(nativeCatalogById).filter(function(id){
        return nativeCatalogById[id].some(function(e){return e.dimension&&e.dimension.qDef&&e.dimension.qDef.cId===current.qDef.cId;});
      });
      owners.forEach(function(o){(categoryCatalogById[o]||[]).forEach(function(v){names[v]=true;});});
    }
    var currentName=resolvedCategory(Object.assign({},current,inlineSettings(current)));
    if(currentName)names[currentName]=true;
    var values=Object.keys(names).sort(function(a,b){return a.localeCompare(b,'he');});
    return [{value:"",label:"No category"}].concat(values.map(function(name){
      return {value:name,label:name};
    })).concat([{value:CREATE_CATEGORY,label:"＋ Create new category…"}]);
  }
  // The runtime display list is derived exclusively from native Qlik dimensions.
  // It is never persisted as a separate legacy filter configuration.
  function filters(layout) {
    var list=layout && layout.filterHub && layout.filterHub.filters || [];
    return Array.isArray(list) ? list.filter(function(f){return !!(f&&f.field);}).map(function(f,i){
      return Object.assign({id:"n"+i,source:"field",type:"list",selection:"multi",sort:"auto",category:"",favorite:false,hidden:false,showExcluded:true,maxValues:1500},f);
    }) : [];
  }
  function currentSelections(reply) {
    return (reply && reply.qSelectionObject && reply.qSelectionObject.qSelections || []).map(function (s) {
      return { field: String(s.qField||""), selected: String(s.qSelected || ""), count: Number(s.qSelectedCount || 0), locked: !!s.qLocked, oneOnly:s.qOneAndOnlyOne===true,
        references: (Array.isArray(s.qDimensionReferences)?s.qDimensionReferences:[]).map(function(r){return r&&r.qId;}).filter(Boolean) };
    }).filter(function(s){return s.count>0;});
  }
  // qField is a data-model name, while qFieldDefs may be a bracket-quoted
  // field reference. Do not match display labels or strip parts of expressions.
  function fieldReferenceName(name){
    name=String(name||'');
    var match=/^\[((?:[^\]]|\]\])*)\]$/.exec(name);
    return match?match[1].replace(/\]\]/g,']'):name;
  }
  function dateAlias(f){
    if(f.type!=='date'||f.source!=='expression')return null;
    var simple=/^=\s*(\[(?:[^\]]|\]\])+\])\s*$/.exec(f.field);
    return simple?fieldReferenceName(simple[1]):null;
  }
  function dimensionStateCount(info){
    var c=info&&info.qStateCounts;
    if(!c||typeof c!=='object')return null;
    var keys=['qSelected','qLocked','qSelectedExcluded','qLockedExcluded'];
    if(!keys.some(function(k){return typeof c[k]==='number'&&Number.isFinite(c[k]);}))return null;
    function n(k){return Math.max(0,Number(c[k])||0);}
    return {count:keys.reduce(function(sum,k){return sum+n(k);},0),locked:n('qLocked')+n('qLockedExcluded')>0};
  }
  function selectionStates(layout){
    var infos=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo;
    if(!Array.isArray(infos))return null;
    return infos.map(function(info){
      info=info||{};
      var fields=validFieldDefs(info.qGroupFieldDefs),pos=info.qGroupPos;
      return {libraryId:info.qLibraryId||'', field:fields.length===1?fields[0]:Number.isInteger(pos)?fields[pos]||'':'',state:dimensionStateCount(info)};
    });
  }
  function stateForFilter(f,states){
    var i=/^n(\d+)$/.exec(f.id||''), meta=i&&states&&states[Number(i[1])];
    if(!meta||!meta.state)return null;
    if(meta.libraryId&&f.libraryId!==meta.libraryId)return null;
    if(meta.field&&f.source!=='pending'&&fieldReferenceName(meta.field)!==fieldReferenceName(f.field))return null;
    if(!meta.field&&(!meta.libraryId||meta.libraryId!==f.libraryId))return null;
    return meta.state;
  }
  // Resolve selections by real field first, then explicit master references,
  // and finally the evaluated dimension state already present in the layout.
  // Never infer a selection from possible/alternative values or a shared label.
  function selectionIndex(fs,selections,states){
    var result=Object.create(null),exact=Object.create(null);
    (selections||[]).forEach(function(s){if(s.field&&s.count>0)exact[s.field]=s;});
    fs.forEach(function(f){
      var physical=filterIsPhysical(f),name=fieldReferenceName(f.field),state=stateForFilter(f,states);
      // Treat only a plain =[Field] date or required-field alias as its source. A formula may use several fields.
      var alias=dateAlias(f);
      if(!alias&&f.source==='expression'&&/^=\s*\[(?:[^\]]|\]\])+\]\s*$/.test(f.field)){
        var plainName=fieldReferenceName(f.field.slice(1).trim());
        if(exact[plainName]?.oneOnly)alias=plainName;
      }
      var direct=f.source!=='pending'&&(exact[f.field]||physical&&exact[name]||alias&&exact[alias]);
      var ref=!direct&&f.libraryId&&(selections||[]).find(function(s){return s.count>0&&(s.references||[]).indexOf(f.libraryId)>=0;});
      var selected;
      if(direct){
        var byField=physical||alias===direct.field;
        selected=Object.assign({},direct,{identity:byField?'field:'+direct.field:'expression:'+f.field,clearName:byField?direct.field:null});
      }else if(state&&state.count>0&&(f.libraryId||f.source==='expression')){
        selected={field:f.field,count:state.count,locked:state.locked,identity:physical?'field:'+name:f.source==='pending'?'master:'+f.libraryId:'expression:'+f.field,clearName:physical?name:null};
      }else if(ref&&!state&&(f.source==='pending'||f.source==='expression'||physical&&f.groupFieldCount===1)){
        selected=Object.assign({},ref,{identity:physical?'field:'+name:f.source==='pending'?'master:'+f.libraryId:'expression:'+f.field,clearName:physical&&name===ref.field?ref.field:null});
      }
      if(selected&&f.type==='date'&&(state&&state.locked||alias&&exact[alias]&&exact[alias].locked))selected.locked=true;
      if(selected)result[f.field]=selected;
    });
    return result;
  }
  function selectionIdentity(f,s){return s&&s.identity||f.field;}
  function fieldStates(rows) {
    return rows.map(function(c){return {
      text: c.qText === undefined ? "" : String(c.qText),
      num: c.qNum, element: c.qElemNumber, state: c.qState || "O", isNull: !!c.qIsNull
    };}).filter(function(c){return c.element >= 0;});
  }
  // P1 safety: paste tokens are exact identifiers, not partial Qlik search hits.
  // Never coerce IDs to numbers: "00123" must not become "123".
  function parsePaste(text, limit){
    var entries=String(text||"").replace(/\uFEFF/g,"").split(/[\r\n\t;,]+/).map(function(v){return v.trim();}).filter(Boolean);
    var unique=[], seen=new Set();
    entries.forEach(function(v){if(!seen.has(v)){seen.add(v);unique.push(v);}});
    return {values:unique.slice(0,limit),total:unique.length,overflow:unique.length>limit};
  }
  function exactValueMatch(a,b){return String(a)==String(b);}
  // Numeric Qlik dates are days since 1899-12-30 (UTC). Do not use parseInt:
  // timestamps retain fractional days until the exclusive upper bound check.
  function qlikDateNumber(iso){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||""))return NaN;
    var bits=iso.split('-').map(Number),t=Date.UTC(bits[0],bits[1]-1,bits[2]);
    var d=new Date(t);
    if(d.getUTCFullYear()!==bits[0]||d.getUTCMonth()!==bits[1]-1||d.getUTCDate()!==bits[2])return NaN;
    return Math.round(t/86400000+25569);
  }
  var HEB_MONTHS=["ינואר","פברואר","מרץ","אפריל","מאי","יוני","יולי","אוגוסט","ספטמבר","אוקטובר","נובמבר","דצמבר"];
  var EN_MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
  var HEB_WEEKDAYS=["א׳","ב׳","ג׳","ד׳","ה׳","ו׳","ש׳"];
  var EN_WEEKDAYS=["Su","Mo","Tu","We","Th","Fr","Sa"];
  function isEn(c){return !!(c&&(c.language==="en"||c.options&&c.options.language==="en"));}
  function tr(c,he,en){return isEn(c)?en:he;}
  function isoFromParts(y,m,d){
    var iso=String(y).padStart(4,"0")+"-"+String(m).padStart(2,"0")+"-"+String(d).padStart(2,"0");
    return Number.isFinite(qlikDateNumber(iso))?iso:"";
  }
  function formatHebrewDate(iso){
    if(!Number.isFinite(qlikDateNumber(iso)))return "";
    var p=iso.split("-");return p[2]+"/"+p[1]+"/"+p[0];
  }
  function formatQlikDateSerial(value){
    var n=Number(value);
    if(!Number.isFinite(n)||Math.abs(n-Math.round(n))>1e-7)return "";
    var d=new Date((Math.round(n)-25569)*86400000);
    if(!Number.isFinite(d.getTime()))return "";
    return formatHebrewDate(isoFromParts(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate()));
  }
  function parseHebrewDate(text){
    var m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(text||"").trim());
    return m?isoFromParts(Number(m[3]),Number(m[2]),Number(m[1])):"";
  }
  // Fixed-width DD/MM/YYYY mask, preserving the caret by counting digits.
  // No locale-dependent Date.parse; all calendar selections stay ISO dates.
  function maskDateInput(text){
    var digits=String(text||"").replace(/[^0-9]/g,"").slice(0,8);
    return [digits.slice(0,2),digits.slice(2,4),digits.slice(4,8)].filter(Boolean).join("/");
  }
  function dateCaretPosition(text,count){
    if(count<=0)return 0;
    var seen=0;
    for(var i=0;i<text.length;i++)if(/[0-9]/.test(text[i])&&++seen===count)return i+1;
    return text.length;
  }
  function isoLocalDay(date){return isoFromParts(date.getFullYear(),date.getMonth()+1,date.getDate());}
  function shiftIsoDay(iso,days){
    var p=iso.split("-").map(Number),d=new Date(Date.UTC(p[0],p[1]-1,p[2]+days));
    return isoFromParts(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate());
  }
  function fullYear(y){
    if(!Number.isInteger(y)||y<100||y>9999)return null;
    return {mode:"year",start:isoFromParts(y,1,1),end:isoFromParts(y,12,31)};
  }
  function selectedYear(c){
    var y=Number((c.dateStart||"").slice(0,4)),v=fullYear(y);
    return v&&c.dateStart===v.start&&c.dateEnd===v.end?y:null;
  }
  function dateShortcut(name, now){
    now=now||new Date();
    var today=isoLocalDay(now),y=now.getFullYear(),m=now.getMonth()+1;
    if(name==="thisYear"||name==="previousYear")return fullYear(y-(name==="previousYear"?1:0));
    if(name==="today")return {mode:"single",start:today,end:""};
    if(name==="yesterday")return {mode:"single",start:shiftIsoDay(today,-1),end:""};
    if(name==="last7")return {mode:"range",start:shiftIsoDay(today,-6),end:today};
    if(name==="thisMonth")return {mode:"range",start:isoFromParts(y,m,1),end:today};
    if(name==="previousMonth"){
      var a=new Date(y,m-2,1),b=new Date(y,m-1,0);
      return {mode:"range",start:isoLocalDay(a),end:isoLocalDay(b)};
    }
    return null;
  }
  function monthCalendarHtml(year,month,selectedA,selectedB,view,yearMode,lang){
    var en=lang==='en',months=en?EN_MONTHS:HEB_MONTHS,weekdays=en?EN_WEEKDAYS:HEB_WEEKDAYS,dirAttr=en?'ltr':'rtl';
    view=view==='years'||view==='months'?view:'days';
    var decade=Math.floor(year/10)*10,markedYear=yearMode?selectedYear({dateStart:selectedA,dateEnd:selectedB}):year;
    var title=view==='years'?decade+'–'+Math.min(decade+9,9999):view==='months'?String(year):months[month-1]+' '+year;
    var prevLabel=en?(view==='years'?'Previous decade':view==='months'?'Previous year':'Previous month'):(view==='years'?'העשור הקודם':view==='months'?'השנה הקודמת':'החודש הקודם');
    var nextLabel=en?(view==='years'?'Next decade':view==='months'?'Next year':'Next month'):(view==='years'?'העשור הבא':view==='months'?'השנה הבאה':'החודש הבא');
    var upLabel=en?(view==='months'?'Select year':'Select month'):(view==='months'?'בחירת שנה':'בחירת חודש');
    var prevDisabled=view==='years'?decade<=100:view==='months'?year<=100:year<=100&&month===1;
    var nextDisabled=view==='years'?decade>=9990:view==='months'?year>=9999:year>=9999&&month===12;
    var prevGlyph=en?'&#x2039;':'&#x203A;',nextGlyph=en?'&#x203A;':'&#x2039;';
    var navigation='<div class="fh-calendar-navigation"><button type="button" data-action="calendar-prev" aria-label="'+prevLabel+'"'+(prevDisabled?' disabled':'')+'>'+prevGlyph+'</button>'+
      (view==='years'?'<strong dir="ltr">'+title+'</strong>':'<button type="button" class="fh-calendar-title" data-action="calendar-up" aria-label="'+title+' — '+upLabel+'" title="'+upLabel+'"><span>'+title+'</span><span aria-hidden="true" class="fh-calendar-caret">▾</span></button>')+
      '<button type="button" data-action="calendar-next" aria-label="'+nextLabel+'"'+(nextDisabled?' disabled':'')+'>'+nextGlyph+'</button></div>';
    if(view!=='days'){
      var choices='<div class="fh-calendar-period-grid fh-calendar-'+view+'" role="group" aria-label="'+upLabel+'">';
      var count=view==='years'?10:12;
      for(var k=0;k<count;k++){
        var value=view==='years'?decade+k:k+1,active=view==='years'?value===markedYear:value===month;
        choices+='<button type="button" class="fh-calendar-period'+(active?' is-current':'')+'" data-action="calendar-'+(view==='years'?'year':'month')+'" data-value="'+value+'" aria-pressed="'+String(active)+'">'+(view==='years'?value:months[k])+'</button>';
      }
      return '<div class="fh-calendar" dir="'+dirAttr+'">'+navigation+choices+'</div></div>';
    }
    var first=new Date(Date.UTC(year,month-1,1)),offset=first.getUTCDay(),days=new Date(Date.UTC(year,month,0)).getUTCDate();
    var start=selectedA||"",end=selectedB||"";
    var rows='<div class="fh-calendar-weekdays">'+weekdays.map(function(x){return '<span>'+x+'</span>';}).join("")+'</div><div class="fh-calendar-grid">';
    for(var i=0;i<offset;i++)rows+='<span aria-hidden="true"></span>';
    for(var d=1;d<=days;d++){
      var iso=isoFromParts(year,month,d),picked=iso===start||iso===end,between=!!(start&&end&&iso>=start&&iso<=end);
      rows+='<button type="button" data-action="calendar-day" data-date="'+iso+'" class="fh-calendar-day'+(picked?' is-picked':'')+(between?' in-range':'')+'" aria-label="'+formatHebrewDate(iso)+'" aria-pressed="'+(picked?'true':'false')+'">'+d+'</button>';
    }
    rows+='</div>';
    return '<div class="fh-calendar" dir="'+dirAttr+'">'+navigation+rows+'</div>';
  }
  function resetDateInputs(controller){
    controller.dateStart="";
    controller.dateEnd="";
    controller.dateRawStart=null;
    controller.dateRawEnd=null;
    controller.calendarMonth="";
    controller.calendarView=controller.dateMode==="year"?"years":"days";
    controller.calendarTarget="start";
  }
  function initializeCalendar(controller){
    controller.dateMode="range";
    resetDateInputs(controller);
    controller.dateBusy=false;
    controller.dateShowValues=false;
    controller.appliedDateField=null;
  }
  function isCalendar(controller,f){
    return !!(f&&controller.options.enableDatePicker&&f.type==='date'&&f.source!=='pending');
  }
  function dateSelection(controller,f){
    var selected=controller.selectedByField[f.field];
    if(selected)return selected;
    // An accepted selection can precede the selection-object and hypercube callbacks.
    if(controller.appliedDateField===f.field&&controller.activeId===f.id)
      return {field:f.field,clearName:filterIsPhysical(f)?fieldReferenceName(f.field):null};
    return null;
  }
  function matrixType(f){return !!f&&(f.type==='yearGrid'||f.type==='monthGrid');}
  function requiredField(c,f){
    if(!f)return false;
    if(f.oneOnly||c.selectedByField?.[f.field]?.oneOnly)return true;
    var m=/^=?\s*\[((?:[^\]]|\]\])+)\]\s*$/.exec(f.field);
    var name=m?m[1].replace(/\]\]/g,']'):f.field;
    return (c.selections||[]).some(function(s){return s.oneOnly&&s.field===name;});
  }
  function replaceOnly(c,f){
    return !!f&&(f.forceSingle||requiredField(c,f)||f.selection==='single'||(f.selection==='auto'&&c.options.defaultSelection==='single'));
  }
  function canErase(controller,f,selected){
    return !!(selected&&!requiredField(controller,f)&&controller.options.allowClearField&&!selected.locked&&
      (isCalendar(controller,f)||filterIsPhysical(f)&&selected.clearName));
  }
  function dateResetButton(controller){
    var f=controller.findFilter(controller.activeId),en=isEn(controller);
    var selected=f&&dateSelection(controller,f);
    var disabled=!!controller.clearTask||controller.dateBusy||controller.clearingField===f.field||
      selected&&!canErase(controller,f,selected);
    var label=en?(selected?'Clear selection':controller.dateMode==='year'?'Clear year':controller.dateMode==='range'?'Clear dates':'Clear date'):(selected?'נקה בחירה':controller.dateMode==='year'?'נקה שנה':controller.dateMode==='range'?'נקה תאריכים':'נקה תאריך');
    return '<button type="button" class="fh-date-reset" data-action="date-reset" '+
      (disabled?'disabled ':'')+'>'+label+'</button>';
  }
  function buildDateTools(controller){
    var en=isEn(controller),lang=en?'en':'he';
    var mode=controller.dateMode,isoA=controller.dateStart||"",isoB=mode!=='single'?(controller.dateEnd||""):"";
    var ym=controller.calendarMonth||isoA||isoLocalDay(new Date());
    var p=ym.split("-").map(Number),year=p[0],month=p[1];
    var input=function(role,label,iso,raw){return '<label class="fh-date-field"><span>'+label+'</span><input type="text" inputmode="numeric" maxlength="10" spellcheck="false" autocomplete="off" placeholder="DD/MM/YYYY" dir="ltr" data-role="'+role+'" value="'+escapeHtml(raw==null?formatHebrewDate(iso):raw)+'" aria-label="'+label+' — DD/MM/YYYY" aria-invalid="'+String(raw!=null&&raw.length===10&&!iso)+'"/></label>';};
    var tabDefs=en?[['range','Date range'],['year','Year'],['single','Single day']]:[['range','טווח תאריכים'],['year','שנה'],['single','יום אחד']];
    var tabs=tabDefs.map(function(t){
      return '<button type="button" data-action="date-mode" data-mode="'+t[0]+'" aria-pressed="'+(mode===t[0])+'" class="'+(mode===t[0]?'is-active':'')+'">'+t[1]+'</button>';
    }).join('');
    var fields=mode==='year'?'':'<div class="fh-date-fields">'+input('date-start',mode==='single'?(en?'Date':'תאריך'):(en?'From':'מתאריך'),isoA,controller.dateRawStart)+(mode==='range'?input('date-end',en?'To':'עד תאריך',isoB,controller.dateRawEnd):'')+'</div>';
    var shortcutDefs=en?[['today','Today'],['yesterday','Yesterday'],['last7','Last 7 days'],['thisMonth','This month'],['previousMonth','Last month']]:[['today','היום'],['yesterday','אתמול'],['last7','7 ימים אחרונים'],['thisMonth','החודש'],['previousMonth','החודש הקודם']];
    return '<section class="fh-date-tools" aria-label="'+(en?'Date picker':'בחירת תאריכים')+'"'+(controller.dateBusy?' inert aria-busy="true"':'')+'>'+
      '<div class="fh-date-modes" role="group" aria-label="'+(en?'Selection mode':'אופן הבחירה')+'">'+tabs+'</div>'+fields+
      monthCalendarHtml(year,month,isoA,isoB,controller.calendarView,mode==='year',lang)+
      (mode==='year'?'':'<div class="fh-date-shortcuts">'+shortcutDefs.map(function(t){
        return '<button type="button" data-action="date-shortcut" data-shortcut="'+t[0]+'">'+t[1]+'</button>';
      }).join('')+'</div>')+'</section>';
  }
  function dateFooter(c,message){
    var en=isEn(c),y=new Date().getFullYear(),chosen=c.dateMode==='year'&&selectedYear(c);
    var summary=chosen?'<bdi dir="ltr">'+formatHebrewDate(c.dateStart)+' – '+formatHebrewDate(c.dateEnd)+'</bdi>':(en?'Choose a year':'בחרו שנה');
    var blocked=!!c.clearTask||c.dateBusy||c.pasteBusy||c.searchResetPending||c.loading||!c.session||c.selectionBusy||c.searchRetry||(c.dateMode==='year'&&!chosen);
    var status=c.dateBusy?(en?'Applying selection…':'מחיל בחירה…'):(c.loading||c.searchResetPending)?(en?'Loading values…':'טוען ערכים…'):c.dateMode==='year'?summary:'';
    var quick=(en?[['thisYear','This year',y],['previousYear','Last year',y-1]]:[['thisYear','שנה נוכחית',y],['previousYear','שנה שעברה',y-1]]).map(function(t){
      return '<button type="button" data-action="date-shortcut" data-shortcut="'+t[0]+'" aria-pressed="'+(chosen===t[2])+'"'+(c.dateBusy?' disabled':'')+'>'+t[1]+' <bdi>'+t[2]+'</bdi></button>';
    }).join('');
    return '<footer class="fh-date-controls"><div class="fh-year-links">'+quick+'</div>'+
      (message||(status?'<div class="fh-year-status" role="status">'+status+'</div>':''))+
      (c.searchRetry?'<button type="button" class="fh-load-more" data-action="retry-search">'+(en?'Refresh failed · Retry':'רענון הרשימה נכשל · ניסיון חוזר')+'</button>':'')+
      '<div class="fh-date-footer-actions">'+dateResetButton(c)+'<button type="button" class="fh-date-apply" data-action="apply-date" '+(blocked?'disabled':'')+'>'+(en?'Apply selection':'החל בחירה')+'</button></div></footer>';
  }
  function resolveFilterType(f){return !f||f.type==='auto'?"list":f.type||"list";}
  function dateCandidates(rows,from,to){
    // Qlik numeric DATE = whole serial day; TIMESTAMP = serial day + fraction.
    // A calendar selection includes *every hour* of its final day, up to (but
    // not including) midnight on the following day. Do not round timestamps:
    // that would move afternoon events into the wrong day.
    if(!Number.isFinite(from)||!Number.isFinite(to)||from>to){
      return {error:'טווח התאריכים אינו תקין.',elements:[]};
    }
    if(rows.some(function(v){return !v.isNull&&!Number.isFinite(v.num);})){
      return {error:'השדה אינו שדה תאריך מספרי של Qlik. יש להשתמש בשדה Date או Timestamp.',elements:[]};
    }
    var exclusiveEnd=to+1;
    var selected=rows.filter(function(v){
      return !v.isNull&&v.element>=0&&Number.isFinite(v.num)&&v.num>=from&&v.num<exclusiveEnd;
    }).map(function(v){return v.element;});
    return {elements:Array.from(new Set(selected))};
  }
  function countSelectedValues(selections){return (selections||[]).reduce(function(n,s){return n+(Number(s.count)||0);},0);}
  function filterIsPhysical(f){return !!f && f.source==='field' && f.field.charAt(0)!=='=';}
  function isQlikSelected(state){return ["S","L","XS","XL"].indexOf(state)>=0;}
  function isQlikLocked(state){return state==="L"||state==="XL";}
  function qlikStateClass(state){return ({S:"selected",L:"locked",O:"possible",A:"alternative",X:"excluded",D:"deselected",XS:"excluded-selected",XL:"excluded-locked"})[state]||"possible";}
  function paintCandidates(gesture,rows){
    if(!gesture)return [];
    return rows.filter(function(v){return gesture.elements.has(v.element)&&!isQlikLocked(v.state)&&isQlikSelected(v.state)!==gesture.targetSelected;}).map(function(v){return v.element;});
  }
  // Preserve Qlik dual numbers and explicit user sorting. Only sort a complete
  // text-only calendar when every displayed label maps to a known period.
  var monthNames=new Map();
  ['ינואר january jan janvier janv','פברואר february feb fevrier fevr','מרץ מרס march mar mars','אפריל april apr avril avr','מאי may mai','יוני june jun juin','יולי july jul juillet juil','אוגוסט august aug aout','ספטמבר september sep sept septembre','אוקטובר october oct octobre','נובמבר november nov novembre','דצמבר december dec decembre'].forEach(function(names,i){
    names.split(' ').forEach(function(x){monthNames.set(x,i+1);});
  });
  function sortedPeriods(f,rows){
    if(!matrixType(f)||f.sort&&f.sort!=='auto')return rows;
    var keyed=rows.map(function(v){
      var label=String(v.text).normalize('NFD').replace(/[\u0300-\u036f.'’׳]/g,'').trim().toLowerCase();
      var n=Number.isFinite(v.num)?v.num:/^\d+$/.test(label)?Number(label):f.type==='monthGrid'?monthNames.get(label):NaN;
      return {v:v,n:n};
    });
    return keyed.every(function(x){return Number.isFinite(x.n);})?keyed.sort(function(a,b){return a.n-b.n;}).map(function(x){return x.v;}):rows;
  }
  function safeSortType(filter, opts_) {
    if(matrixType(filter)&&(!filter.sort||filter.sort==='auto'))return 'numericAsc';
    var s = filter.sort === "auto" ? opts_.defaultSort : filter.sort;
    if (s === "auto") s = filter.type === "year" || filter.type === "date" || filter.type === "number" ? "numericDesc" : "alphabetical";
    return s;
  }
  function sortCriteria(filter, options) {
    var sort = safeSortType(filter, options);
    var criteria = {qSortByState: !matrixType(filter)&&options.showSelectedFirst ? 1 : 0};
    if (sort === "numericDesc") { criteria.qSortByNumeric = -1; criteria.qSortByAscii = -1; }
    else if (sort === "numericAsc") {criteria.qSortByNumeric = 1; criteria.qSortByAscii = 1;}
    else if (sort === "alphabeticalDesc") { criteria.qSortByAscii = -1; }
    else if (sort === "load") {criteria.qSortByLoadOrder = 1;}
    else {criteria.qSortByAscii = 1;}
    return criteria;
  }
  function qListDef(filter, options) {
    var def = {
      qDef: {qFieldDefs: [filter.field], qSortCriterias: [sortCriteria(filter,options)]},
      qShowAlternatives: true, qFrequencyMode: "N",
      qInitialDataFetch: [{qTop: 0,qLeft: 0,qHeight: Math.min(options.pageSize,options.maxVisible),qWidth: 1}]
    };
    if (options && options.qStateName && options.qStateName !== "$") def.qStateName = options.qStateName;
    return def;
  }
  // Dates are inferred from actual Engine metadata, never from a field name.
  // A 0/1 field cannot be treated as a calendar merely because its label says Date.
  function inferType(name,info){
    info=info||{};
    var tags=(Array.isArray(info.qTags)?info.qTags:[]).map(function(t){return String(t).toLowerCase().replace(/^\$/,'');});
    var fmt=String(info.qNumFormat&&info.qNumFormat.qType||'').toUpperCase();
    var min=info.qMin,max=info.qMax;
    var binary=Number.isFinite(min)&&Number.isFinite(max)&&min>=0&&max<=1;
    if(binary)return 'list';
    if(tags.indexOf('text')>=0)return 'list';
    if(['D','TS','DATE','TIMESTAMP'].indexOf(fmt)>=0 || tags.indexOf('date')>=0 || tags.indexOf('timestamp')>=0)return 'date';
    var label=String(name||'').toLowerCase();
    if(/(^|[ _])year|שנת|שנה/.test(label))return 'year';
    if(/(^|[ _])(?:amount|sum|total)(?:$|[ _])|סכום|תקציב/.test(label))return 'number';
    return 'list';
  }
  // Keep category/display metadata attached to dimension identities, not list positions.
  // Duplicate definitions receive an occurrence suffix.
  function nativeDimensionIdentity(dim){
    if(dim && dim.qLibraryId)return "master:"+String(dim.qLibraryId);
    var fields=validFieldDefs(dim&&dim.qDef&&dim.qDef.qFieldDefs);
    return "fields:"+JSON.stringify(fields.map(function(f){return String(f).trim();}));
  }
  function previousSettingsDisabled(raw){
    var options=raw&&raw.filterHub&&raw.filterHub.options;
    return !!options&&options.usePreviousSettings===false;
  }
  function nativeDimensionEntries(raw){
    var dims=raw&&raw.qHyperCubeDef&&raw.qHyperCubeDef.qDimensions;
    if(!Array.isArray(dims))return [];
    var seen=Object.create(null);
    return dims.map(function(dim,i){
      var base=nativeDimensionIdentity(dim);
      seen[base]=(seen[base]||0)+1;
      var key=base+(seen[base]>1 ? "#"+seen[base] : "");
      var def=dim&&dim.qDef||{};
      var name=String((def.qFieldLabels||[])[0]||(def.qFieldDefs||[])[0]||(dim&&dim.qLibraryId)||("Dimension "+(i+1)));
      var migrated=previousSettingsDisabled(raw)||Array.isArray(raw.dpMigratedFields)&&raw.dpMigratedFields.indexOf(key)>=0;
      return {key:key,index:i,label:name,dimension:dim,migrated:migrated};
    });
  }
  // The *native Qlik picker* owns qHyperCubeDef.qDimensions.  Keep one
  // customization row per dimension, in the same order, without a second
  // field selector or manual Add button. No dynamic Property Panel dropdown
  // and no nested HyperCube is involved.
  function nativeDefaultTitle(entry,layout){
    var def=entry&&entry.dimension&&entry.dimension.qDef||{};
    var info=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo||[];
    var fallback=String(info[entry.index]&&info[entry.index].qFallbackTitle||'').trim();
    var explicit=String((def.qFieldLabels||[])[0]||'').trim();
    var field=String((def.qFieldDefs||[])[0]||'').trim();
    // qLabelExpression belongs to the native Qlik Label (fx). In that case
    // use its evaluated qFallbackTitle instead of showing the raw expression.
    var hasLabelFx=!!String(def.qLabelExpression&&def.qLabelExpression.qv!==undefined ? def.qLabelExpression.qv : def.qLabelExpression||'').trim();
    var label=(entry.dimension.qLibraryId&&fallback ? fallback : hasLabelFx&&fallback ? fallback : explicit||fallback||field||entry.label||('Dimension '+(entry.index+1)));
    return label.charAt(0)==='=' ? label.slice(1) : label;
  }
  function normalizedFieldSettings(saved,options){
    var next=Object.assign({},saved||{});
    if(next.type==='year'||next.type==='number'){
      next.type='list';
      if(!next.sort||next.sort==='auto'){
        var globalSort=options&&options.defaultSort;
        next.sort=globalSort&&globalSort!=='auto'?globalSort:'numericDesc';
      }
    }
    return next;
  }
  function reconcileFieldSettings(raw,layout){
    if(!raw||!raw.qHyperCubeDef||!Array.isArray(raw.qHyperCubeDef.qDimensions))return null;
    var entries=nativeDimensionEntries(raw);
    var infos=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo;
    if(Array.isArray(infos)&&infos.length!==entries.length)return null;
    if(entries.some(function(e){return !e.dimension||(!e.dimension.qLibraryId&&!validFieldDefs(e.dimension.qDef&&e.dimension.qDef.qFieldDefs).length);}))return null;
    var previous=raw.filterHub&&Array.isArray(raw.filterHub.overrides)?raw.filterHub.overrides:[];
    var used=Object.create(null);
    var next=entries.map(function(entry){
      var matchIndex=-1;
      for(var j=0;j<previous.length;j++){
        if(!used[j]&&previous[j]&&previous[j].dimensionKey===entry.key){matchIndex=j;break;}
      }
      // Existing 1.0.5 rows with a saved dimensionKey keep ALL their options.
      var saved=normalizedFieldSettings(matchIndex>=0?previous[matchIndex]:{},raw.filterHub&&raw.filterHub.options);
      if(matchIndex>=0)used[matchIndex]=true;
      var name=nativeDefaultTitle(entry,layout);
      saved.dimensionKey=entry.key;
      // Qlik native Dimensions > Label is now the *only* label source.
      // Old 1.0.6 override.label values must not silently override it.
      if(Object.prototype.hasOwnProperty.call(saved,"label"))delete saved.label;
      saved.displayTitle=name;
      return saved;
    });
    // Preserve a fully configured field when Qlik momentarily reports an
    // incomplete cube: no patch is generated without a real dimension list.
    var changed=JSON.stringify(previous)!==JSON.stringify(next);
    return {changed:changed,settings:next};
  }
  // The Qlik custom-array Property Panel sometimes supplies only the row to
  // dropdown option callbacks, not the parent GenericObjectProperties.
  // Native dimensions live at /qHyperCubeDef/qDimensions on the parent.
  // Keep a per-object catalog populated by backendApi.getProperties() and
  // (when qInfo.qId is supplied) refresh on demand from the Engine.
  var nativeCatalogById=Object.create(null);
  var nativeCatalogAnonymous=[];
  var nativeCatalogIdCount=0;
  function dimensionCatalogKey(data){
    var shapes=[data,data&&data.data,data&&data.properties,data&&data.layout,
      data&&data.item&&data.item.data,data&&data.parent,data&&data.root];
    for(var i=0;i<shapes.length;i++){
      var v=shapes[i];
      if(v&&v.qInfo&&v.qInfo.qId)return String(v.qInfo.qId);
      if(v&&v.qId&&typeof v.qId==='string')return v.qId;
    }
    return '';
  }
  function rememberNativeCatalog(raw,key){
    if(!raw||!raw.qHyperCubeDef||!Array.isArray(raw.qHyperCubeDef.qDimensions))return [];
    var entries=nativeDimensionEntries(raw);
    var id=key||dimensionCatalogKey(raw);
    if(id){
      if(!Object.prototype.hasOwnProperty.call(nativeCatalogById,id))nativeCatalogIdCount++;
      nativeCatalogById[id]=entries;
    }else if(nativeCatalogIdCount===0){
      nativeCatalogAnonymous=entries;
    }
    return entries;
  }
  function findCatalogInData(data){
    var shapes=[data,data&&data.data,data&&data.layout,data&&data.properties,
      data&&data.item&&data.item.data,data&&data.parent,data&&data.root];
    for(var i=0;i<shapes.length;i++){
      if(shapes[i]&&shapes[i].qHyperCubeDef&&Array.isArray(shapes[i].qHyperCubeDef.qDimensions)){
        return rememberNativeCatalog(shapes[i]);
      }
    }
    return null;
  }
  function nativeOptions(entries,current){
    var rows=[{value:'',label:entries.length?'Choose a native dimension…':'Add a dimension in 01 first, then reopen this list'}];
    entries.forEach(function(entry){
      rows.push({value:entry.key,label:(entry.index+1)+' · '+entry.label});
    });
    if(current&&!rows.some(function(o){return o.value===current;})){
      rows.push({value:current,label:'Previously selected dimension (check 01)'});
    }
    return rows;
  }
  // IMPORTANT: Qlik May 2026 Patch 1 can fail to open a dropdown located
  // inside a custom array when its options() returns a Promise. Qlik supports
  // asynchronous options on ordinary dropdowns, but the custom-array panel is
  // experimental. Never perform an Engine request from this callback.
  // The catalogue is refreshed separately by the normal extension paint path.
  function dimensionOptions(data){
    var current=data&&data.item&&data.item.dimensionKey||data&&data.dimensionKey||'';
    var fromData=findCatalogInData(data);
    if(fromData!==null)return nativeOptions(fromData,current);
    var id=dimensionCatalogKey(data);
    if(id && nativeCatalogById[id])return nativeOptions(nativeCatalogById[id],current);
    var keys=Object.keys(nativeCatalogById);
    if(keys.length===1)return nativeOptions(nativeCatalogById[keys[0]],current);
    if(keys.length===0)return nativeOptions(nativeCatalogAnonymous,current);
    return nativeOptions([],current);
  }
  // Previously saved dimensionIndex assignments remain readable but are no
  // longer offered as a separate configuration control.
  function findNativeOverride(overrides,entry){
    var rows=overrides||[];
    var byIdentity=rows.find(function(x){return x&&x.dimensionKey===entry.key;});
    if(byIdentity)return byIdentity;
    return rows.find(function(x){return x&&!x.dimensionKey&&x.dimensionIndex==='i:'+entry.index;})||{};
  }
  // Never use qFallbackTitle as a selectable field: it can be an arbitrary label.
  function validFieldDefs(fields){
    return Array.isArray(fields)?fields.filter(function(f){return typeof f==='string'&&f.trim();}).map(function(f){return f.trim();}):[];
  }
  function layoutDefinitions(layout){
    var infos=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo;
    return Array.isArray(infos)?infos.map(function(info){
      info=info||{};
      return {qLibraryId:info.qLibraryId||'',qDef:{qFieldDefs:validFieldDefs(info.qGroupFieldDefs)}};
    }):[];
  }
  function dimensionDefinitions(raw,layout){
    var dims=raw&&raw.qHyperCubeDef&&raw.qHyperCubeDef.qDimensions;
    var infos=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo;
    if(!Array.isArray(dims)||Array.isArray(infos)&&dims.length!==infos.length)return layoutDefinitions(layout);
    var fromLayout=layoutDefinitions(layout);
    return dims.map(function(d,i){
      var fallback=fromLayout[i],def=d&&d.qDef||{},fields=validFieldDefs(def.qFieldDefs);
      if(!fallback)return d||{qDef:{qFieldDefs:[]}};
      // The evaluated library ID identifies the actual dimension in use. Do
      // not reuse a stale raw definition when it contradicts the live layout.
      if(fallback.qLibraryId&&fallback.qLibraryId!==(d&&d.qLibraryId||''))return fallback;
      if(!fields.length&&fallback.qDef.qFieldDefs.length)return Object.assign({},d||{}, {qLibraryId:d&&d.qLibraryId||fallback.qLibraryId,qDef:Object.assign({},def,{qFieldDefs:fallback.qDef.qFieldDefs})});
      if(!d)return fallback;
      if(!d.qLibraryId&&fallback.qDef.qFieldDefs.length&&JSON.stringify(fields)!==JSON.stringify(fallback.qDef.qFieldDefs))return fallback;
      return d;
    });
  }
  function filterVisible(f){
    return !!f&&!f.hidden&&!f.conditionHidden;
  }
  function conditionAllows(value){
    // Accept only constant literals from raw expressions. Never execute a formula locally.
    for(var depth=0;depth<4&&value&&typeof value==='object';depth++){
      if(Number.isFinite(value.qNum)||typeof value.qText==='string')break;
      if(value.qStringExpression!==undefined)value=value.qStringExpression;
      else if(value.qValueExpression!==undefined)value=value.qValueExpression;
      else if(value.qExpr!==undefined)value=value.qExpr;
      else break;
    }
    // Some Qlik responses expose a dual rather than a scalar.
    if(value&&typeof value==='object'){
      if(Number.isFinite(value.qNum))value=value.qNum;
      else if(typeof value.qText==='string')value=value.qText;
    }
    if(value===false)return false;
    if(typeof value==='number')return !Number.isFinite(value)||value!==0;
    if(typeof value==='string'){
      var t=value.trim().toLowerCase().replace(/^=\s*/, '');
      if(t==='false')return false;
      if(t&&/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t))return Number(t)!==0;
    }
    return true; // blank, unevaluated or invalid conditions do not hide filters
  }
  function conditionText(value){
    if(value==null)return '';
    if(typeof value!=='object')return String(value);
    if(Number.isFinite(value.qNum))return String(value.qNum);
    if(typeof value.qText==='string')return value.qText;
    for(var key of ['qStringExpression','qValueExpression','qExpr']){
      if(value[key]!==undefined)return conditionText(value[key]);
    }
    return JSON.stringify(value);
  }
  var editingControllers=new Set();
  function conditionPanelLabel(data){
    var defaultLabel='Show condition (fx) — 0 hides the entire filter';
    var row=data&&(data.item||data);
    if(!row||!row.qDef||!isEditing())return defaultLabel;
    var ownerId=dimensionCatalogKey(data);
    var candidates=[];
    editingControllers.forEach(function(controller){
      var raw=controller.nativePropertiesRaw,layout=controller.latestConditionLayout;
      if(!layout||!raw||controller.destroyed||ownerId&&ownerId!==(layout.qInfo&&layout.qInfo.qId))return;
      var dims=raw.qHyperCubeDef&&raw.qHyperCubeDef.qDimensions||[];
      dims.forEach(function(dimension,index){
        if(dimension===row||dimension.qDef===row.qDef||dimension.qDef&&row.qDef.cId&&
          dimension.qDef.cId===row.qDef.cId&&nativeDimensionIdentity(dimension)===nativeDimensionIdentity(row)){
          candidates.push({raw:raw,layout:layout,index:index});
        }
      });
    });
    if(candidates.length!==1)return defaultLabel;
    var match=candidates[0];
    try{
      var selected=visibilityReport(match.raw,match.layout)[match.index];
      return 'Show condition (fx) · '+selected.state+' · '+selected.result+' · '+selected.source;
    }catch(ignore){return defaultLabel;}
  }
  function visibilityReport(raw,layout){
    var infos=layout.qHyperCube&&layout.qHyperCube.qDimensionInfo;
    var entries=nativeDimensionEntries(raw);
    if(!Array.isArray(infos)||infos.length!==entries.length)throw Error('Dimensions are updating. Refresh the diagnostic.');
    var saved=effectiveOverrides(raw,layout);
    var liveRows=layout.filterHub&&layout.filterHub.overrides||[];
    return entries.map(function(entry,index){
      var dim=entry.dimension,info=infos[index]||{};
      var fields=validFieldDefs(dim.qDef&&dim.qDef.qFieldDefs);
      var liveFields=validFieldDefs(info.qGroupFieldDefs);
      if(info.cId&&dim.qDef&&dim.qDef.cId&&info.cId!==dim.qDef.cId||
        info.qLibraryId&&dim.qLibraryId!==info.qLibraryId||
        !dim.qLibraryId&&fields.length&&liveFields.length&&JSON.stringify(fields)!==JSON.stringify(liveFields)){
        throw Error('Dimension order changed. Refresh the diagnostic.');
      }
      var native=inlineSettings(dim).showCondition;
      var evaluated=inlineSettings(info).showCondition;
      var old=entry.migrated?{}:findNativeOverride(saved,entry);
      var oldLive=entry.migrated?undefined:liveRows.find(function(row){return row&&row.dimensionKey===entry.key;});
      var expression=native!==undefined?native:old.showCondition;
      var used=evaluated!==undefined?evaluated:native!==undefined?native:oldLive&&oldLive.showCondition;
      var value=conditionText(used),formula=conditionText(expression);
      var literal=/^=?\s*(?:true|false|[+-]?(?:\d+(?:\.\d*)?|\.\d+))$/i.test(value.trim());
      var origin=native!==undefined?'Dimensions':old.showCondition!==undefined?'Previous settings':evaluated!==undefined?'Qlik layout':'—';
      // Hidden is a separate legacy option and still applies after copying inline settings.
      var hidden=!!findNativeOverride(saved,entry).hidden;
      var result=!value.trim()?(formula.trim()?'Awaiting result':'No condition'):literal?value:'Awaiting result';
      return {label:nativeDefaultTitle(entry,layout),state:hidden?'Hidden by filter setting':conditionAllows(used)?'Visible':'Hidden by condition',
        source:origin,expression:formula,result:result};
    });
  }
  function applyFilterConditions(native,layout){
    var rows=layout&&layout.filterHub&&layout.filterHub.overrides;
    var infos=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo||[];
    var byKey=new Map((Array.isArray(rows)?rows:[]).filter(function(r){return r&&r.dimensionKey;}).map(function(r){return [r.dimensionKey,r];}));
    return native.map(function(f,i){
      var row=f.migrated||previousSettingsDisabled(layout)?undefined:byKey.get(f.dimensionKey);
      var condition=get(inlineSettings(infos[i]),'showCondition',get(f,'inlineCondition',row&&row.showCondition));
      return Object.assign({},f,{conditionHidden:!conditionAllows(condition)});
    });
  }
  function nativeDimensionFilters(raw,layout,overrides){
    var info=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo||[];
    return applyFilterConditions(nativeDimensionEntries(raw).map(function(entry){
      var dim=entry.dimension,i=entry.index,meta=info[i]||{};
      var def=dim&&dim.qDef||{},fields=validFieldDefs(def.qFieldDefs),pos=meta.qGroupPos;
      var field=fields.length===1?fields[0]:Number.isInteger(pos)&&pos>=0&&pos<fields.length?fields[pos]:'';
      var label=String((def.qFieldLabels||[])[0]||meta.qFallbackTitle||field||entry.label).trim();
      var override=combinedSettings(entry,overrides,meta,raw.filterHub&&raw.filterHub.options||layout&&layout.filterHub&&layout.filterHub.options);
      var type=get(override,"type","auto");
      return {
        id:"n"+i,dimensionKey:entry.key,migrated:entry.migrated,inlineCondition:inlineSettings(dim).showCondition,libraryId:dim&&dim.qLibraryId||"",groupFieldCount:fields.length,field:field||'__native_pending_'+i,
        source:!field?'pending':field.charAt(0)==="="?"expression":"field",
        label:nativeDefaultTitle(entry,layout),
        type:type==="auto"?inferType(label+" "+field,meta):type,
        oneOnly:meta.qOneAndOnlyOne===true,forceSingle:override.forceSingle===true,selection:get(override,"selection","multi"),sort:get(override,"sort","auto"),
        titleAlign:alignment(override.titleAlign),valueAlign:alignment(override.valueAlign),pinned:override.pinned===true,favorite:!!override.favorite,hidden:!!override.hidden,category:resolvedCategory(override),
        description:String(override.description||""),showExcluded:override.showExcluded!==false,
        maxValues:override.maxValues!=null?Math.floor(number(override.maxValues,10000,20,10000)):10000
      };
    }),layout);
  }
  function effectiveOverrides(raw,layout){
    var persisted=raw&&raw.filterHub&&raw.filterHub.overrides;
    var evaluated=layout&&layout.filterHub&&layout.filterHub.overrides;
    if(!Array.isArray(persisted)||!persisted.length)return Array.isArray(evaluated)?evaluated:[];
    // Raw properties are authoritative where a saved row exists, including
    // explicit category removal. Keep additional layout-only identities.
    var keys=new Set(persisted.filter(Boolean).map(function(x){return x.dimensionKey;}).filter(Boolean));
    return persisted.concat((Array.isArray(evaluated)?evaluated:[]).filter(function(x){return x&&x.dimensionKey&&!keys.has(x.dimensionKey);}));
  }
  function resolveNativeDimensions(raw,layout,overrides,app,cache){
    var definitions=dimensionDefinitions(raw,layout);
    var normalized=definitions.slice();
    var tasks=definitions.map(function(d,i){
      if(!d||!d.qLibraryId)return Promise.resolve();
      var id=d.qLibraryId;
      // Evaluated qGroupFieldDefs already resolves many master dimensions,
      // including for Analyzer users without access to the master item model.
      var meta=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo&&layout.qHyperCube.qDimensionInfo[i]||{};
      var layoutFields=validFieldDefs(meta.qGroupFieldDefs);
      if(layoutFields.length){normalized[i]=Object.assign({},d,{qDef:Object.assign({},d.qDef||{},{qFieldDefs:layoutFields})});return Promise.resolve();}
      var engineApp=app&&app.model;
      if(!engineApp||typeof engineApp.getDimension!=="function")return Promise.resolve();
      if(!cache[id]){
        cache[id]=Promise.resolve().then(function(){return engineApp.getDimension(id);}).then(function(model){return model.getLayout();}).then(function(reply){return reply&&reply.qLayout||reply&&reply.result&&reply.result.qLayout||reply;}).catch(function(){delete cache[id];return null;});
      }
      return cache[id].then(function(dimensionLayout){
        var modelDef=dimensionLayout&&dimensionLayout.qDim||{};
        if(!validFieldDefs(modelDef.qFieldDefs).length){delete cache[id];return;}
        normalized[i]=Object.assign({},d,{qDef:Object.assign({},modelDef,d.qDef||{},{qFieldDefs:modelDef.qFieldDefs,qFieldLabels:[String(dimensionLayout.qMeta&&dimensionLayout.qMeta.title||modelDef.qFieldLabels&&modelDef.qFieldLabels[0]||'')]})});
      });
    });
    return Promise.all(tasks).then(function(){
      return nativeDimensionFilters({dpMigratedFields:raw&&raw.dpMigratedFields||layout&&layout.dpMigratedFields,qHyperCubeDef:{qDimensions:normalized},filterHub:raw&&raw.filterHub||layout&&layout.filterHub},layout,overrides);
    });
  }
  function provisionalNativeFilters(layout){
    return nativeDimensionFilters({dpMigratedFields:layout&&layout.dpMigratedFields,qHyperCubeDef:{qDimensions:layoutDefinitions(layout)},filterHub:layout&&layout.filterHub},layout,effectiveOverrides(null,layout));
  }
  function unwrapProperties(reply){
    if(reply&&reply.qProp)return reply.qProp;
    if(reply&&reply.result&&reply.result.qProp)return reply.result.qProp;
    if(reply&&reply.qProperties)return reply.qProperties;
    if(reply&&reply.result&&reply.result.qProperties)return reply.result.qProperties;
    return reply;
  }
  // Keep known dimensions while refreshing. When the live layout changes,
  // only retain cached definitions if their identities can be verified.
  var motionOptionKeys=["language","qStateName","valuePopupWidthMode","valuePopupMaxWidth","autoTruncatedTooltip","showSelectPossible","ignoreFilterDiacritics","searchMode","sheetScope","scopeSheetId","floatingReference","drawerEffect","valuePopupEffect","motionSpeed","motionPolicy","drawerHeight","drawerSide","visibility","tooltipPosition","valuePopupPreset","valuePopupWidth","valuePopupHeight","valuePopupHeightMode","valuePopupMaxHeight","compactChrome","tooltipFontSize","tooltipMaxWidth","triggerPlacement","floatingHorizontalAnchor","floatingVerticalAnchor","floatingHorizontalOffset","floatingVerticalOffset","floatingWidth","floatingHeight","drawerPositionMode","drawerVerticalAnchor","drawerHorizontalOffset","drawerVerticalOffset","drawerWidth","drawerCustomHeight","dpDrawerHeightMode","dpDrawerHeight","panelPreset","buttonSize"];
  function viewOptions(layout,ctl){
    var incoming=layout&&layout.filterHub&&layout.filterHub.options;
    var result=Object.assign({},incoming||ctl&&ctl.lastViewOptions||{});
    motionOptionKeys.forEach(function(k){
      if(!Object.prototype.hasOwnProperty.call(result,k)){
        var known=ctl&&ctl.lastViewOptions,raw=ctl&&ctl.nativePropertiesRaw&&ctl.nativePropertiesRaw.filterHub&&ctl.nativePropertiesRaw.filterHub.options;
        if(known&&Object.prototype.hasOwnProperty.call(known,k))result[k]=known[k];
        else if(raw&&Object.prototype.hasOwnProperty.call(raw,k))result[k]=raw[k];
      }
    });
    if(ctl)ctl.lastViewOptions=Object.assign({},result);
    return result;
  }
  function nativeViewLayout(layout,ctl){
    var infos=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo;
    var previous=ctl&&ctl.nativeResolvedFilters||[];
    var native=previous;
    if(Array.isArray(infos)){
      if(!infos.length)native=[];
      else if(!previous.length||infos.length!==previous.length)native=provisionalNativeFilters(layout);
      else {
        var live=provisionalNativeFilters(layout);
        var hasChanged=live.some(function(f,i){
          if(f.source==='pending')return false;
          var prior=previous[i];
          return prior.field!==f.field||(f.libraryId?prior.libraryId!==f.libraryId:!prior.libraryId&&prior.dimensionKey!==f.dimensionKey);
        });
        if(hasChanged)native=live;
      }
    }
    return {filterHub:{filters:applyFilterConditions(native,layout),options:viewOptions(layout,ctl)},dimensionSelectionStates:selectionStates(layout)};
  }
  function panelSize(preset){
    return ({mini:[270,43],small:[308,49],regular:[365,60],wide:[440,72]})[preset]||[308,49];
  }
  function icon(name) {return icons[name] || icons.filter;}
  function elHTML(html) {var el=document.createElement("div");el.innerHTML=html;return el.firstElementChild;}

  function Controller(root, app, layout) {
    this.root=root;
    this.app=app;
    this.open=false;
    this.activeId=null;
    this.fieldSearch="";
    this.activeOnly=false;
    this.categoryCollapsed=Object.create(null);
    this.valueSearch="";
    this.values=[];
    this.total=0;
    this.hasMore=false;
    this.loading=false;
    this.error="";
    this.searchEngineFailed=false;
    this.session=null;
    this.sessionId=null;
    this.generation=0;
    this.pageLoading=false;
    this.selections=[];
    this.masterDimensionCache={};
    this.nativeResolvedFilters=[];
    this.nativeLoadError='';
    this.nativePending=false;
    this.nativeLayoutSig="";
    this.nativeOverridesSig="";
    this.nativeLastRead=0;
    this.nativePropertiesRaw=null;
    this.selectedByField=Object.create(null);
    this.dimensionSelectionStates=layout&&layout.dimensionSelectionStates||null;
    this.selectionModel=null;
    this.paintGesture=null;
    this.selectionBusy=false;
    this.pasteOpen=false;
    this.pasteInput="";
    this.pastePreview=null;
    this.pasteBusy=false;
    initializeCalendar(this);
    this.suppressClickElem=null;
    this.destroyed=false;
    this.timer=null;
    this.visibilityTimer=null;
    this.hiddenForViewer=false;
    this.options=opts(layout);
    this.stateName=this.options.qStateName||"$";
    this.selectionSubGen=0;
    this.lastViewOptions=Object.assign({},layout&&layout.filterHub&&layout.filterHub.options||{});
    this.filters=filters(layout);
    this.selectedByField=selectionIndex(this.filters,this.selections,this.dimensionSelectionStates);
    this.init();
  }
  Controller.prototype.init=function(){
    var self=this;
    this.root.classList.add("fh-host");
    this.root.setAttribute("data-fh-version",VERSION);
    this.renderShell();
    this.boundLocalClick=function(e){self.handleClick(e);};
    this.boundLocalInput=function(e){self.handleInput(e);};
    this.boundLocalFocus=function(e){
      var role=e.target&&e.target.getAttribute("data-role");
      if(role==='date-start'||role==='date-end')self.calendarTarget=role==='date-end'?'end':'edit-start';
    };
    this.boundLocalKey=function(e){self.handleKeydown(e);};
    this.localEvents={click:this.boundLocalClick,input:this.boundLocalInput,focusin:this.boundLocalFocus,keydown:this.boundLocalKey};
    [this.root,this.portal].forEach(function(host){Object.keys(self.localEvents).forEach(function(k){host.addEventListener(k,self.localEvents[k]);});});
    // Delegate to the stable root: Qlik repaints replace individual rows.
    this.boundTooltipOver=function(e){
      if(e.pointerType==="touch")return;
      if(self.fieldTip.contains(e.target)){self.cancelFieldTipHide();return;}
      var anchor=e.target.closest&&e.target.closest('[data-fh-tooltip],[data-fh-auto-tip]');
      if(anchor&&self.ownsNode(anchor))self.showFieldTooltip(anchor);
    };
    this.boundTooltipOut=function(e){
      if(!self.fieldTipAnchor)return;
      var related=e.relatedTarget;
      if(related&&(self.fieldTipAnchor.contains(related)||self.fieldTip.contains(related)))return;
      self.scheduleFieldTipHide();
    };
    this.boundTooltipFocus=function(e){
      var anchor=e.target.closest&&e.target.closest('[data-fh-tooltip],[data-fh-auto-tip]');
      if(anchor&&self.ownsNode(anchor)&&e.target.matches(':focus-visible'))self.showFieldTooltip(anchor);
    };
    this.boundTooltipBlur=function(e){if(self.fieldTipAnchor&&self.fieldTipAnchor.contains(e.target))self.hideFieldTooltip();};
    this.tipEvents={pointerover:this.boundTooltipOver,pointerout:this.boundTooltipOut,focusin:this.boundTooltipFocus,focusout:this.boundTooltipBlur};
    [this.root,this.portal].forEach(function(host){Object.keys(self.tipEvents).forEach(function(k){host.addEventListener(k,self.tipEvents[k]);});});
    this.syncVisibility();
    this.boundPeerDrawer=function(e){
      if(e.detail&&e.detail.owner!==self&&self.dialog&&!self.dialog.hidden)self.closeModal(true);
    };
    document.addEventListener("qlik-pro:drawer-open-v1",this.boundPeerDrawer);
    this.boundPaintStart=function(e){self.handlePaintStart(e);};
    this.boundPaintMove=function(e){self.handlePaintMove(e);};
    this.boundPaintEnd=function(e){self.handlePaintEnd(e);};
    this.valuePopup.addEventListener("pointerdown",this.boundPaintStart);
    this.valuePopup.addEventListener("pointerover",this.boundPaintMove);
    this.valuePopup.addEventListener("pointermove",this.boundPaintMove);
    document.addEventListener("pointerup",this.boundPaintEnd,true);
    document.addEventListener("pointercancel",this.boundPaintEnd,true);
    // Event delegation covers both the grid root and the owned body portal.
    this.boundOutside=function(e){
      if(!self.open) return;
      if(!self.fieldTip.contains(e.target))self.hideFieldTooltip();
      var inRoot=self.ownsNode(e.target)||!!(e.target.closest&&e.target.closest(".dp-pins")&&self.root.closest(".dp-workspace")===e.target.closest(".dp-workspace")),inDrawer=self.dialog.contains(e.target),inValuePopup=self.valuePopup.contains(e.target);
      if(!inRoot&&!inDrawer&&!inValuePopup){self.closeModal();return;}
      // Closing the popup redraws the drawer. Keep the pressed eraser mounted until click.
      if(self.activeId&&inDrawer&&!e.target.closest('[data-action="choose-filter"],[data-action="clear-field"],[data-action="clear-all"]'))
        self.closeValuePopup();
    };
    this.boundKeys=function(e){
      if(e.key!=="Escape" || !self.open) return;
      if(self.fieldTipAnchor){e.preventDefault();e.stopImmediatePropagation();self.hideFieldTooltip();return;}
      if(!self.options.closeOnEscape)return;
      e.preventDefault();e.stopImmediatePropagation();
      if(self.activeId)self.closeValuePopup();else self.closeModal();
    };
    this.boundReposition=function(e){
      if(e&&e.target&&e.target.nodeType&&self.fieldTip.contains(e.target))return;
      self.hideFieldTooltip();
      // Scrolling the list or the adjacent popup cannot change the fixed panel's height.
      if(e&&e.type==="scroll"&&e.target&&e.target.nodeType&&self.portal&&self.portal.contains(e.target))return;
      self.positionTrigger();
      if(self.open){self.positionPopover();self.positionValuePopup();}
    };
    document.addEventListener("pointerdown",this.boundOutside,true);
    document.addEventListener("keydown",this.boundKeys,true);
    this.unwatchViewport=core.watchViewport(this.boundReposition);
    // Qlik normally calls beforeDestroy. Also dispose detached sheet objects.
    if(typeof MutationObserver!=="undefined"&&document.body&&this.root.isConnected){
      function observeAncestors(){self.detachObserver.disconnect();for(var parent=self.root.parentNode;parent;parent=parent.parentNode){self.detachObserver.observe(parent,{childList:true});if(parent===document.body)break;}}
      this.detachObserver=new MutationObserver(function(){if(!self.root.isConnected&&!self.destroyed){self.destroy();if(self.root.__filterHubController===self)delete self.root.__filterHubController;}else if(!self.destroyed)observeAncestors();});
      observeAncestors();
    }
    this.subscribeSelections();
  };
  Controller.prototype.subscribeSelections=function(){
    var self=this,state=this.stateName||"$",subGen=++this.selectionSubGen;
    this.dpSelectionsReady=false;
    this.dpLockState=null;
    if(this.selectionModel){
      core.releaseListModel(this.app,this.selectionModel);
      this.selectionModel=null;
    }
    function onReply(reply){
      if(self.destroyed||subGen!==self.selectionSubGen) return;
      var next=currentSelections(reply);
      if(self.selections.length&&!next.length)self.dimensionSelectionStates=null;
      else if(self.dimensionSelectionStates){
        var nextFields=new Set(next.map(function(s){return s.field;}));
        self.dimensionSelectionStates=self.dimensionSelectionStates.map(function(meta){
          if(!meta||!meta.field)return meta;
          var matching=self.filters.find(function(f){return f.field===meta.field;});
          var name=matching&&dateAlias(matching)||fieldReferenceName(meta.field);
          var removed=self.selections.some(function(s){return (s.field===meta.field||s.field===name)&&!nextFields.has(s.field);});
          return removed?Object.assign({},meta,{state:null}):meta;
        });
      }
      var previous=self.selectedByField;
      self.selections=next;self.dpSelectionsReady=true;
      self.dpLockState=state==="$"||typeof self.app.createGenericObject==="function"?state:null;
      self.selectedByField=selectionIndex(self.filters,next,self.dimensionSelectionStates);
      syncCalendarSelection(self,previous);
      var active=self.findFilter(self.activeId);
      if(self.open&&active&&!isCalendar(self,active)&&(
        !!previous[active.field]?.oneOnly!==!!self.selectedByField[active.field]?.oneOnly||
        !!previous[active.field]?.locked!==!!self.selectedByField[active.field]?.locked))self.renderContent();
      self.renderCompact();
      if(self.open) {self.renderGroupNav();self.updateHeader();if(self.activeId)self.positionValuePopup();}
    }
    try {
      var task=(state!=="$"&&typeof this.app.createGenericObject==="function")?
        this.app.createGenericObject({qInfo:{qType:"SelectionObject"},qSelectionObjectDef:{qStateName:state}},onReply):
        this.app.getList("SelectionObject",onReply);
      Promise.resolve(task).then(function(model){
        if(self.destroyed||subGen!==self.selectionSubGen){core.releaseListModel(self.app,model);return;}
        self.selectionModel=model;
      }).catch(function(){});
    } catch(e){this.setError(tr(this,"לא ניתן לטעון את מצב הבחירות מ־Qlik.","Could not load Qlik selection state."));}
  };
  Controller.prototype.update=function(layout){
    var oldActive=this.findFilter(this.activeId), oldList=oldActive?JSON.stringify(qListDef(oldActive,this.options)):null;
    var oldSignature = JSON.stringify(this.filters);
    var oldSearchMode=this.options.searchMode;
    var oldOptions = JSON.stringify(this.options);
    var previousIndex=this.selectedByField;
    var oldSelected=JSON.stringify(previousIndex);
    var oldState=this.stateName||"$";
    this.options=opts(layout);
    this.stateName=this.options.qStateName||"$";
    if(this.stateName!==oldState){this.selections=[];this.subscribeSelections();}
    this.filters=filters(layout);
    if(layout&&Array.isArray(layout.dimensionSelectionStates))this.dimensionSelectionStates=layout.dimensionSelectionStates;
    this.selectedByField=selectionIndex(this.filters,this.selections,this.dimensionSelectionStates);
    var selectionChanged=oldSelected!==JSON.stringify(this.selectedByField);
    if(selectionChanged)syncCalendarSelection(this,previousIndex);
    this.applyTheme();
    this.syncVisibility();
    if(this.hiddenForViewer)return;
    if(oldSignature!==JSON.stringify(this.filters)||oldOptions!==JSON.stringify(this.options)){
      var active=this.findFilter(this.activeId);
      if(!active){if(this.activeId)this.closeValuePopup();else this.releaseList();}
      var needsList=active&&(oldSearchMode!==this.options.searchMode||oldList!==JSON.stringify(qListDef(active,this.options))||!oldActive||oldActive.field!==active.field||oldActive.source!==active.source);
      this.renderCompact();
      if(this.open){
        this.renderModal();
        this.positionPopover();
        if(active){
          if(needsList){this.activeId=null;this.activate(active.id);}
          else {this.hasMore=this.rawOffset<this.total&&this.values.length<this.currentValueLimit();this.renderContent();this.positionValuePopup();}
        }
      }
    } else {this.renderCompact(); if(this.open){if(selectionChanged)this.renderGroupNav();this.updateHeader();}}
  };
  // Navigation mode is a client-side state, not a user permission or Engine query.
  // Only edit-only objects monitor mode changes that do not trigger paint/resize.
  function isEditing(){
    try{
      var mode=qlik.navigation&&typeof qlik.navigation.getMode==="function"&&qlik.navigation.getMode();
      return mode==="edit"||mode==="simpleEdit";
    }catch(ignore){return false;}
  }
  Controller.prototype.refreshVisibility=function(){
    if(this.destroyed)return;
    var editing=isEditing();
    if(editing&&this.options.dpToolbar&&this.open)this.closeModal(true);
    var hidden=!scopeVisible(this.options,scopeCurrentSheet(),editing)||(this.options.visibility==="editOnly"&&!editing);
    if(hidden===this.hiddenForViewer)return;
    this.hiddenForViewer=hidden;
    this.root.classList.toggle("fh-viewer-hidden",hidden);
    if(this.portal)this.portal.classList.toggle("fh-viewer-hidden",hidden);
    if(hidden){
      this.renderPins();
      if(this.timer){clearTimeout(this.timer);this.timer=null;}
      // Hide top-layer popovers explicitly; cancel animations and release the active list.
      this.closeModal(true);
    }else this.renderCompact();
  };
  Controller.prototype.syncVisibility=function(){
    this.refreshVisibility();
    if(this.options.visibility==="editOnly"||this.options.sheetScope!=="all"){
      if(this.visibilityTimer===null){
        var self=this;
        this.visibilityTimer=core.watchVisible(function(){self.refreshVisibility();},400);
      }
    }else if(this.visibilityTimer!==null){
      this.visibilityTimer();this.visibilityTimer=null;
    }
  };
  Controller.prototype.findFilter=function(id){return this.filters.find(function(f){return f.id===id&&filterVisible(f);});};
  Controller.prototype.selectedValueCount=function(){
    var self=this, seen=new Set();
    return this.filters.reduce(function(sum,f){
      var item=self.selectedByField[f.field];
      var key=selectionIdentity(f,item);
      if(!filterVisible(f)||!item||seen.has(key))return sum;
      seen.add(key);return sum+(Number(item.count)||0);
    },0);
  };
  Controller.prototype.selectedCount=function(includeHidden){
    // A field may be configured more than once. The counter reports distinct
    // active, visible filter fields, not repeated configuration rows.
    var self=this,seen=new Set();
    return this.filters.reduce(function(n,f){
      var item=self.selectedByField[f.field],key=selectionIdentity(f,item);
      if((includeHidden!==true&&!filterVisible(f))||!item||seen.has(key))return n;
      seen.add(key);return n+1;
    },0);
  };
  Controller.prototype.applyTheme=function(){
    var o=this.options,dir=o.language==="en"?"ltr":"rtl";
    [this.root,this.portal,this.compact,this.dialog,this.valuePopup,this.fieldTip].forEach(function(n){if(n)n.setAttribute("dir",dir);});
    this.root.style.setProperty("--fh-primary",o.accent);
    this.root.style.setProperty("--fh-secondary",o.secondary);
    this.root.style.setProperty("--fh-badge",o.badge);
    this.root.style.setProperty("--fh-radius",o.radius+"px");
    this.root.style.setProperty("--fh-font-size",o.fontSize+"px");
    this.root.style.setProperty("--fh-button-text-size",o.buttonTextSize+"px");
    this.root.style.setProperty("--fh-heading-font-size",o.panelHeadingSize+"px");
    this.root.style.setProperty("--fh-filter-font-size",o.filterNameFontSize+"px");
    this.root.style.setProperty("--fh-tooltip-font-size",(o.tooltipFontSize||o.filterNameFontSize)+"px");
    this.root.style.setProperty("--fh-tooltip-max-width",(o.tooltipMaxWidth||340)+"px");
    this.root.style.setProperty("--fh-value-font-size",o.valueTextSize+"px");
    this.root.style.setProperty("--fh-search-font-size",o.searchTextSize+"px");
    this.root.style.setProperty("--fh-help-font-size",o.helperTextSize+"px");
    this.root.style.setProperty("--fh-filter-min-height",o.filterRowMinHeight+"px");
    this.root.style.setProperty("--fh-filter-align",o.filterTitleAlign);
    this.root.style.setProperty("--fh-category-title-align",o.categoryTitleAlign);
    this.root.style.setProperty("--fh-value-min-height",o.valueRowMinHeight+"px");
    this.root.style.setProperty("--fh-filter-background",o.filterBackground);
    this.root.style.setProperty("--fh-readable-text",o.textColor);
    this.root.style.setProperty("--fh-readable-muted",o.mutedColor);
    this.root.style.setProperty("--fh-dialog-width",o.panelWidth+"px");
    this.root.style.setProperty("--fh-dialog-height",o.panelHeight+"dvh");
    this.root.classList.toggle("fh-dark",o.colorMode==="dark");
    this.root.classList.toggle("fh-condensed",o.density==="compact");
    if(this.dialog){
      core.applyDrawerStyle(this.dialog,o.dpDrawerPreset,o.drawerPositionMode==="edge"?"right":o.drawerSide,true);
      this.dialog.style.setProperty("--fh-primary",o.accent);
      this.dialog.style.setProperty("--fh-secondary",o.secondary);
      this.dialog.style.setProperty("--fh-badge",o.badge);
      this.dialog.style.setProperty("--fh-radius",o.radius+"px");
      this.dialog.style.setProperty("--fh-font-size",o.fontSize+"px");
      this.dialog.classList.toggle("fh-dark",o.colorMode==="dark");
      this.dialog.classList.toggle("fh-compact-chrome",o.compactChrome==="compact");
      this.dialog.classList.toggle("fh-condensed",o.density==="compact");
      this.dialog.classList.toggle("fh-size-mini",o.panelPreset==="mini");
      this.dialog.style.setProperty("--fh-popover-height",o.panelHeight+"dvh");
      this.dialog.style.setProperty("--fh-filter-align",o.filterTitleAlign);
      this.dialog.style.setProperty("--fh-category-title-align",o.categoryTitleAlign);
      this.dialog.setAttribute("data-category-style",o.categoryStyle);
      this.dialog.setAttribute("data-fh-motion",o.drawerEffect);
      this.dialog.setAttribute("data-fh-speed",o.motionSpeed);
      this.dialog.setAttribute("data-fh-motion-policy",o.motionPolicy);
      this.dialog.style.setProperty("--fh-popover-width",o.panelWidth+"px");
    }
    if(this.valuePopup){
      this.valuePopup.style.setProperty("--fh-filter-align",o.filterTitleAlign);
      this.valuePopup.classList.toggle("fh-compact-chrome",o.compactChrome==="compact");
      this.valuePopup.setAttribute("data-fh-motion",o.valuePopupEffect);
      this.valuePopup.setAttribute("data-fh-speed",o.motionSpeed);
      this.valuePopup.setAttribute("data-fh-motion-policy",o.motionPolicy);
    }
    // Body portal has the same scoped theme, including per-instance colors.
    if(this.portal){
      for(var i=0;i<this.root.style.length;i++){
        var key=this.root.style[i];if(key.indexOf("--fh-")===0)this.portal.style.setProperty(key,this.root.style.getPropertyValue(key));
      }
      this.portal.classList.toggle("fh-dark",o.colorMode==="dark");
      this.portal.classList.toggle("fh-condensed",o.density==="compact");
    }
  };
  Controller.prototype.ownsNode=function(node){return !!node&&(this.root.contains(node)||!!this.portal&&this.portal.contains(node));};
  Controller.prototype.renderShell=function(){
    this.root.innerHTML='';
    this.portal=document.createElement("div");
    this.portal.className="fh-host fh-body-portal";
    this.portal.setAttribute("data-fh-version",VERSION);
    this.portal.setAttribute("dir","rtl");
    document.body.appendChild(this.portal);
    this.placeholder=document.createElement("div");
    this.placeholder.className="fh-position-placeholder";
    this.placeholder.textContent="QWorkspace · Filters";
    this.placeholder.hidden=true;
    this.root.appendChild(this.placeholder);
    this.compact=document.createElement("div");
    this.compact.className="fh-compact";this.compact.setAttribute("dir","rtl");
    this.root.appendChild(this.compact);
    this.dialog=document.createElement("section");
    this.dialog.className="fh-popover fh-floating-host fh-slide-drawer";
    this.dialog.setAttribute("popover", "manual");
    this.dialog.setAttribute("role","dialog");
    this.dialog.setAttribute("aria-modal","false");
    this.dialog.setAttribute("aria-label","מרכז המסננים");
    this.dialog.setAttribute("dir","rtl");
    this.dialog.hidden=true;
    // Independent non-modal value popup, mounted in the body portal.
    this.valuePopup=document.createElement("section");
    this.valuePopup.className="fh-value-popover";
    this.valuePopup.setAttribute("popover","manual");
    this.valuePopup.setAttribute("role","dialog");
    this.valuePopup.setAttribute("aria-modal","false");
    this.valuePopup.setAttribute("aria-label","בחירת ערכי מסנן");
    this.valuePopup.setAttribute("dir","rtl");
    this.valuePopup.hidden=true;
    this.portal.appendChild(this.valuePopup);
    // Popover promotes the body-mounted panel above other screen controls.
    this.portal.appendChild(this.dialog);
    this.fieldTip=document.createElement('div');
    this.fieldTip.className='fh-field-tooltip';
    this.fieldTip.setAttribute('role','tooltip');
    this.fieldTip.setAttribute('popover','manual');
    this.fieldTip.setAttribute('dir','rtl');
    this.fieldTip.hidden=true;
    this.fieldTipAnchor=null;this.fieldTipTimer=null;
    this.portal.appendChild(this.fieldTip);
    this.applyTheme();this.renderCompact();
  };
  Controller.prototype.cancelFieldTipHide=function(){
    if(this.fieldTipTimer!==null){clearTimeout(this.fieldTipTimer);this.fieldTipTimer=null;}
  };
  Controller.prototype.scheduleFieldTipHide=function(){
    this.cancelFieldTipHide();var self=this;
    this.fieldTipTimer=setTimeout(function(){self.hideFieldTooltip();},180);
  };
  Controller.prototype.hideFieldTooltip=function(){
    this.cancelFieldTipHide();this.fieldTipAnchor=null;
    var tip=this.fieldTip;if(!tip)return;
    if(typeof tip.hidePopover==='function'){try{if(tip.matches(':popover-open'))tip.hidePopover();}catch(ignore){}}
    tip.hidden=true;tip.textContent='';tip.removeAttribute("data-fh-tooltip-placement");
  };
  Controller.prototype.showFieldTooltip=function(anchor){
    if(!this.open||this.hiddenForViewer||this.destroyed||!anchor||!anchor.isConnected)return;
    var text=anchor.getAttribute('data-fh-tooltip');
    if(!text&&this.options.autoTruncatedTooltip!==false){
      var label=anchor.querySelector('.fh-nav-label,.fh-value-text')||anchor;
      text=truncatedText(label);
    }
    if(!text||!text.trim())return;
    this.cancelFieldTipHide();
    if(this.fieldTipAnchor===anchor&&!this.fieldTip.hidden)return;
    this.hideFieldTooltip();
    var tip=this.fieldTip;if(!tip)return;
    this.fieldTipAnchor=anchor;tip.textContent=text;tip.hidden=false;
    tip.style.left='8px';tip.style.top='8px';
    if(typeof tip.showPopover==='function'){try{tip.showPopover();}catch(ignore){}}
    var r=anchor.getBoundingClientRect();
    var panel=anchor.closest('.fh-slide-drawer,.fh-value-popover');
    var g=tooltipGeometry(r,panel?panel.getBoundingClientRect():r,tip.offsetWidth,tip.offsetHeight,window.innerWidth,window.innerHeight,this.options.tooltipPosition);
    tip.style.left=g.left+'px';tip.style.top=g.top+'px';
    tip.setAttribute('data-fh-tooltip-placement',g.placement);
  };
  // Physical left/right (also in RTL). Side placements sit outside the panel;
  // vertical placements attach to the hovered field. Fall back only when needed.
  function tooltipGeometry(r,p,w,h,vw,vh,preferred){
    var gap=6,margin=8;
    var maxX=Math.max(margin,vw-w-margin),maxY=Math.max(margin,vh-h-margin);
    function clamp(v,lo,hi){return Math.max(lo,Math.min(v,hi));}
    var alignedX=clamp(r.right-w,margin,maxX);
    var alignedY=clamp(r.top,margin,maxY);
    var candidates={
      left:{left:p.left-gap-w,top:alignedY,space:p.left-margin-gap,need:w},
      right:{left:p.right+gap,top:alignedY,space:vw-margin-p.right-gap,need:w},
      top:{left:alignedX,top:r.top-gap-h,space:r.top-margin-gap,need:h},
      bottom:{left:alignedX,top:r.bottom+gap,space:vh-margin-r.bottom-gap,need:h}
    };
    var order={auto:['left','right','bottom','top'],left:['left','right','bottom','top'],right:['right','left','bottom','top'],top:['top','bottom','left','right'],bottom:['bottom','top','left','right']}[preferred]||['left','right','bottom','top'];
    var placement=order.find(function(k){return candidates[k].space>=candidates[k].need;});
    if(!placement){
      // On very small screens choose the candidate with least overflow.
      placement=order.reduce(function(best,k){return candidates[k].space-candidates[k].need>candidates[best].space-candidates[best].need?k:best;},order[0]);
    }
    var c=candidates[placement];
    return {left:clamp(c.left,margin,maxX),top:clamp(c.top,margin,maxY),placement:placement};
  }
  // App scope uses native Qlik linked master visualizations, not a persistent
  // DOM overlay left alive after the source sheet has been destroyed.
  var scopeHeaderBottom=core.scopeHeaderBottom,scopeVerticalOffset=core.scopeVerticalOffset;
  var {
    scopeCondition,
    scopeCurrentSheet,
    scopeDeploy,
    scopeDeployAction,
    scopeFreeCell,
    scopeGridScan,
    scopeObject,
    scopeSheetList,
    scopeUseCurrent,
    scopeVisible
  }=core.sheetActions(qlik);
  var anchoredGeometry=core.anchoredGeometry;
  Controller.prototype.positionTrigger=function(){
    if(!this.compact||!this.portal)return;
    var o=this.options,floating=o.triggerPlacement==="floating",parent=floating?this.portal:this.root;
    if(this.compact.parentNode!==parent)parent.appendChild(this.compact);
    this.compact.classList.toggle("fh-trigger-floating",floating);
    this.placeholder.hidden=!floating||!isEditing();
    this.root.classList.toggle("fh-floating-grid",floating);
    var button=this.compact.querySelector(".fh-launch");
    if(!button)return;
    if(o.dpToolbar){core.applyButtonStyle(button,o.dpToolbar);var editOnly=isEditing();button.tabIndex=editOnly?-1:0;if(editOnly)button.setAttribute("aria-disabled","true");else button.removeAttribute("aria-disabled");}
    if(!floating){["left","top","width"].forEach(function(k){this.compact.style.removeProperty(k);},this);["width","height","min-height"].forEach(function(k){button.style.removeProperty(k);});return;}
    var vw=window.innerWidth,vh=window.innerHeight;
    if(o.dpToolbar){var dp=core.toolbarGeometry(o.dpToolbar,"filter",vw,vh,document);this.compact.classList.toggle("dp-combined",o.dpToolbar.arrangement==="combined");["width","height","min-height"].forEach(function(k){button.style.setProperty(k,(k==="width"?dp.width:dp.height)+"px","important");});this.compact.style.left=dp.left+"px";this.compact.style.top=dp.top+"px";this.compact.style.width=dp.width+"px";return;}
    // 0 keeps the existing compact design; explicit dimensions are independent of grid size.
    if(o.floatingWidth>0)button.style.setProperty("width",Math.min(Math.max(44,o.floatingWidth),vw)+"px","important");
    else button.style.removeProperty("width");
    if(o.floatingHeight>0){var h=Math.min(Math.max(24,o.floatingHeight),vh);button.style.setProperty("height",h+"px","important");button.style.setProperty("min-height",h+"px","important");}
    else {button.style.removeProperty("height");button.style.removeProperty("min-height");}
    this.compact.style.removeProperty("width");
    var r=button.getBoundingClientRect();
    var g=anchoredGeometry(vw,vh,r.width,r.height,o.floatingHorizontalAnchor,o.floatingVerticalAnchor,o.floatingHorizontalOffset,scopeVerticalOffset(o,o.floatingVerticalAnchor,o.floatingVerticalOffset,document,vh));
    this.compact.style.left=g.left+"px";this.compact.style.top=g.top+"px";
    this.compact.style.width=g.width+"px";
  };
  // Measure without a scrollbar first. Otherwise the scrollbar can wrap a label,
  // add a line and keep itself visible even when the full width would suffice.
  function fitFilterRows(dialog){
    var list=dialog.querySelector(".fh-group-list");
    dialog.removeAttribute("data-fh-spacing");
    if(!list)return;
    var previous=list.scrollTop;
    dialog.classList.add("fh-measuring");
    try{
      if(!list.clientHeight||list.scrollHeight<=list.clientHeight)return;
      dialog.setAttribute("data-fh-spacing","compact");
      if(list.scrollHeight<=list.clientHeight)return;
      dialog.setAttribute("data-fh-spacing","tight");
      // Keep comfortable spacing on long lists that need to scroll either way.
      if(list.scrollHeight>list.clientHeight)dialog.setAttribute("data-fh-spacing","compact");
    }finally{
      dialog.classList.remove("fh-measuring");
      if(previous)list.scrollTop=previous;
    }
  }
  Controller.prototype.positionPopover=function(){
    if(!this.open||!this.dialog)return;
    var o=this.options,vw=window.innerWidth,vh=window.innerHeight;
    var edge=o.drawerPositionMode==="edge",side=edge?"right":o.drawerSide;
    var mode=o.dpDrawerHeightMode,fit=mode==="fit",anchor=edge?"top":o.drawerVerticalAnchor,x=edge?0:o.drawerHorizontalOffset,y=edge?0:o.drawerVerticalOffset;
    var cap=mode==="full"?vh:Math.round(vh*(o.dpDrawerHeight||100)/100);
    cap=Math.min(cap,Math.max(1,vh-Math.min(y,vh-1)));
    var full=mode==="full"&&y===0;
    var g=anchoredGeometry(vw,vh,o.drawerWidth,cap,side,anchor,x,y);
    this.dialog.classList.toggle("fh-slide-left",side==="left");
    this.dialog.classList.toggle("fh-full-height",full);
    ["left","top","width","height"].forEach(function(k){this.dialog.style[k]=g[k]+"px";},this);
    this.dialog.classList.toggle("fh-drawer-fit",fit);
    if(fit){
      this.dialog.style.height="auto";
      this.dialog.style.setProperty("max-height",g.height+"px","important");
      var frame=window.getComputedStyle(this.dialog);
      var borders=(parseFloat(frame.borderTopWidth)||0)+(parseFloat(frame.borderBottomWidth)||0);
      this.dialog.style.setProperty("--fh-drawer-cap",Math.max(1,g.height-borders)+"px");
      fitFilterRows(this.dialog);
      var actual=this.dialog.offsetHeight;
      if(actual>0){
        g=anchoredGeometry(vw,vh,o.drawerWidth,actual,side,anchor,x,y);
        this.dialog.style.top=g.top+"px";
      }
    }else{
      this.dialog.removeAttribute("data-fh-spacing");
      this.dialog.style.removeProperty("max-height");
      this.dialog.style.removeProperty("--fh-drawer-cap");
    }
    this.drawerGeometry=g;
  };
  // One stable adjacent location for every field, independent of row or scroll.
  function valuePopupGeometry(panel,vw,vh,side,preset,full,customWidth,customHeight,compact){
    var preferred=customWidth||({mini:300,compact:340,comfortable:375}[preset]||340);
    var gap=compact?6:9,margin=10;
    // A short, bottom-anchored drawer must not reduce the adjacent popup to its header.
    var y=full?0:Math.max(0,Math.min(panel.top,Math.max(0,vh-320-margin)));
    var room=side==='right'?panel.left-gap-margin:vw-margin-panel.right-gap;
    // Shrink modestly to preserve both panels; on very narrow screens overlap
    // the drawer instead of clipping the popup outside the viewport.
    var w=Math.min(preferred,Math.max(1,vw-2*margin));
    if(room>=260)w=Math.min(w,room);
    var x=side==='right'?panel.left-w-gap:panel.right+gap;
    if(room<260)x=side==='right'?panel.right-w:panel.left;
    x=Math.max(margin,Math.min(x,vw-w-margin));
    var h=full?Math.max(1,vh):Math.max(1,Math.min(740,vh-y-margin));
    if(customHeight){
      h=Math.max(1,Math.min(vh,Math.round(vh*customHeight/100)));
      y=Math.max(0,Math.min(panel.top,vh-h));
    }
    return {left:x,top:y,width:w,height:h};
  }
  function adaptivePopupWidth(base,maxWidth,texts,font,measure){
    var maximum=Math.max(base,maxWidth),width=base;
    (texts||[]).forEach(function(t){width=Math.max(width,Math.min(maximum,Math.ceil(measure(String(t),font)+76)));});
    return width;
  }
  Controller.prototype.popupContentWidth=function(){
    var o=this.options,base=o.valuePopupWidth||({mini:300,compact:340,comfortable:375}[o.valuePopupPreset]||340);
    if(o.valuePopupWidthMode!=='fit'||!this.valuePopup)return o.valuePopupWidth;
    var nodes=this.valuePopup.querySelectorAll('.fh-value-text,.fh-value-popup-header strong');
    if(!nodes.length)return base;
    var ctx=this.popupMeasureContext;
    if(!ctx){try{ctx=this.popupMeasureContext=document.createElement('canvas').getContext('2d');}catch(e){return base;}}
    if(!ctx)return base;
    var maximum=Math.max(base,o.valuePopupMaxWidth||480),width=base,fonts={};
    for(var i=0;i<nodes.length&&width<maximum;i++){
      var node=nodes[i],key=node.classList.contains('fh-value-text')?'value':'heading',font=fonts[key];
      if(!font){var css=window.getComputedStyle(node);font=fonts[key]=css.fontWeight+' '+css.fontSize+' '+css.fontFamily;}
      width=adaptivePopupWidth(width,maximum,[node.textContent],font,function(t,f){if(ctx.font!==f)ctx.font=f;return ctx.measureText(t).width;});
    }
    return width;
  };
  Controller.prototype.positionValuePopup=function(){
    if(!this.open||!this.activeId||!this.valuePopup||!this.dialog)return;
    var panel=this.drawerGeometry||this.dialog.getBoundingClientRect();
    var full=this.dialog.classList.contains("fh-full-height");
    var side=this.options.drawerPositionMode!=="edge"&&this.options.drawerSide==="left"?"left":"right";
    var o=this.options,fit=o.valuePopupHeightMode==="fit",height=o.valuePopupHeightMode==="fixed"?(o.valuePopupHeight||75):o.valuePopupHeight;
    this.valuePopup.classList.toggle("fh-fit-content",fit);
    this.valuePopup.classList.toggle("fh-full-height",!fit&&(full||height>0));
    this.valuePopup.classList.toggle("fh-popup-from-left",side==="left");
    var g=valuePopupGeometry(panel,window.innerWidth,window.innerHeight,side,o.valuePopupPreset,full,this.popupContentWidth(),fit?o.valuePopupMaxHeight:height,o.compactChrome==="compact");
    this.valuePopup.classList.toggle("fh-short-panel",g.height<350);
    Object.keys(g).forEach(function(k){this.valuePopup.style[k]=g[k]+'px';},this);
    if(fit){this.valuePopup.style.height="auto";this.valuePopup.style.setProperty("max-height",g.height+"px","important");}
    else this.valuePopup.style.removeProperty("max-height");
  };
  // Qlik themes can declare transform/opacity with !important, which outranks
  // CSS keyframes AND WAAPI. Drive only these two properties with temporary
  // inline important declarations, restoring their previous values on stop.
  var stopOpeningMotion=core.stopOpeningMotion;
  function playOpeningMotion(el,effect,side,speed,popup,reduced,reverse,done){return core.playOpeningMotion(el,effect,side,speed,popup,reduced,reverse,done,"fh");}
  Controller.prototype.showValuePopup=function(){
    this.hideFieldTooltip();
    if(this.hiddenForViewer||!this.activeId||!this.valuePopup)return;
    this.valuePopup.hidden=false;
    this.positionValuePopup();
    if(typeof this.valuePopup.showPopover==="function"){
      try{if(!this.valuePopup.matches(":popover-open"))this.valuePopup.showPopover();}catch(e){}
    }
    this.positionValuePopup();
    playOpeningMotion(this.valuePopup,this.options.valuePopupEffect,this.options.drawerPositionMode==="edge"?"right":this.options.drawerSide,this.options.motionSpeed,true,this.options.respectReducedMotion);
  };
  Controller.prototype.closeValuePopup=function(){
    this.hideFieldTooltip();
    if(this.valuePopup){
      stopOpeningMotion(this.valuePopup);
      if(typeof this.valuePopup.hidePopover==="function"){
        try{if(this.valuePopup.matches(":popover-open"))this.valuePopup.hidePopover();}catch(e){}
      }
      this.valuePopup.hidden=true;
      this.valuePopup.innerHTML="";
    }
    this.paintGesture=null;
    this.activeId=null;this.renderPins();this.valueSearch="";this.error="";
    this.pasteOpen=false;this.pasteInput="";this.pastePreview=null;this.pasteBusy=false;
    initializeCalendar(this);
    this.releaseList();
    if(this.open)this.renderGroupNav();
  };
  // Shortcuts use the same filter identity, selection snapshot and list as the drawer.
  function pinRows(filters,index){
    return filters.filter(function(f){return f.pinned && filterVisible(f) && f.source!=='pending';}).map(function(f){
      var state=index[f.field], count=state&&state.count||0;
      var value=count===1&&state.selected?state.selected:count?String(count):'';
      return {titleAlign:f.titleAlign,valueAlign:f.valueAlign,id:f.id,label:f.label,value:value,locked:!!(state&&state.locked)};
    });
  }
  Controller.prototype.openPin=function(id){
    if(this.destroyed||isEditing())return;
    this.refreshVisibility();
    var f=this.findFilter(id);
    if(this.hiddenForViewer||!f||!f.pinned||f.source==='pending')return;
    if(!this.open)this.openModal();
    if(!this.open)return;
    this.fieldSearch='';this.activeOnly=false;this.pendingCategory='';
    var search=this.dialog.querySelector('[data-role="filter-search"]');
    if(search)search.value='';
    this.categoryCollapsed[String(f.category||'').trim()||'כללי']=false;
    this.activate(id);
    var row=this.dialog.querySelector('[data-action="choose-filter"].is-active');
    if(row)row.scrollIntoView({block:'nearest',inline:'nearest'});
    var focus=this.valuePopup.querySelector('input:not([disabled]):not([type="hidden"]),button:not([disabled])');
    if(this.activeId===id&&focus)focus.focus({preventScroll:true});
  };
  Controller.prototype.renderPins=function(){
    var self=this, frame=this.root.closest('.dp-workspace');
    if(!frame)return;
    var bar=frame.querySelector('.dp-pins');
    if(!bar)return;
    var editing=isEditing();
    var rows=this.destroyed||this.hiddenForViewer?[]:pinRows(this.filters,this.selectedByField||{});
    frame.classList.toggle('dp-hybrid',!!rows.length);
    bar.hidden=!rows.length;
    if(!rows.length){bar.replaceChildren();return;}
    bar.style.setProperty('--dp-pin-accent',this.options.accent);
    rows.forEach(function(r,i){
      var button=bar.children[i];
      if(!button){
        button=document.createElement('button');button.type='button';
        button.setAttribute('aria-haspopup','dialog');
        button.append(document.createElement('span'),document.createElement('b'));
        button.onclick=function(){self.openPin(button.dataset.id);};
        bar.append(button);
      }
      button.dataset.id=r.id;
      button.firstChild.style.flex=r.titleAlign?'1 1 auto':'';
      button.firstChild.style.textAlign=alignment(r.titleAlign);
      button.lastChild.style.textAlign=alignment(r.valueAlign);
      button.disabled=editing;
      button.classList.toggle('dp-selected',!!r.value);
      button.setAttribute('aria-expanded',String(self.open&&self.activeId===r.id));
      var value=(r.locked?'🔒 ':'')+r.value;
      button.title=r.label+(value?' · '+value:'');
      button.setAttribute('aria-label',button.title);
      if(button.firstChild.textContent!==r.label)button.firstChild.textContent=r.label;
      if(button.lastChild.textContent!==value)button.lastChild.textContent=value;
      button.lastChild.hidden=!value;
    });
    while(bar.children.length>rows.length)bar.lastChild.remove();
  };
  Controller.prototype.renderCompact=function(){
    this.renderPins();
    if(!this.compact) return;
    if(this.hiddenForViewer){this.compact.innerHTML="";return;}
    var o=this.options,count=this.selectedCount();
    this.compact.className="fh-compact fh-display-compact fh-button-"+o.buttonSize+" fh-launcher-"+o.launcherStyle;
    this.compact.innerHTML='<button type="button" class="fh-launch" data-qlik-pro-trigger="filter" data-action="open" aria-haspopup="dialog" aria-expanded="'+String(this.open)+'" aria-label="'+escapeHtml(o.ariaLabel)+'">'+icon(o.buttonIcon)+
      '<span>'+escapeHtml(o.buttonText)+'</span>'+(o.showCount?'<b class="fh-count">'+count+'</b>':"")+'</button>';
    this.positionTrigger();
  };
  Controller.prototype.openModal=function(){
    if(this.options.dpToolbar&&isEditing())return;
    this.refreshVisibility();
    if(this.destroyed||this.hiddenForViewer)return;
    document.dispatchEvent(new CustomEvent("qlik-pro:drawer-open-v1",{detail:{owner:this,extension:"FilterHub"}}));
    stopOpeningMotion(this.dialog);this.dialog.classList.remove("fh-closing");
    if(!this.filters.length)this.error="יש להוסיף שדות סינון בהגדרות האובייקט.";
    this.open=true;this.drawerMessage=this.filters.length?'':this.error;
    if(this.options.dpToolbar){var self=this;if(this.dpEditTimer)this.dpEditTimer();this.dpEditTimer=core.watchVisible(function(){if(isEditing())self.closeModal(true);},250);}
    this.fieldSearch="";this.activeOnly=false;this.activeId=null;
    this.pendingCategory=this.options.dpCategories.open||"";
    if(this.pendingCategory)this.categoryCollapsed=Object.create(null);
    this.dialog.hidden=false;
    this.renderModal();this.renderCompact();
    if(typeof this.dialog.showPopover === "function") {
      try {if(!this.dialog.matches(":popover-open"))this.dialog.showPopover();}
      catch(e){ /* graceful fallback for older embedded browsers */ }
    }

    this.positionPopover();
    if(document.fonts&&document.fonts.addEventListener)
      document.fonts.addEventListener("loadingdone",this.boundReposition);
    var input=this.dialog.querySelector('[data-role="filter-search"]');
    if(input)input.focus({preventScroll:true});
    playOpeningMotion(this.dialog,this.options.drawerEffect,this.options.drawerPositionMode==="edge"?"right":this.options.drawerSide,this.options.motionSpeed,false,this.options.respectReducedMotion);
  };
  Controller.prototype.closeModal=function(immediate){
    if(document.fonts&&document.fonts.removeEventListener)
      document.fonts.removeEventListener("loadingdone",this.boundReposition);
    if(this.dpEditTimer!=null){this.dpEditTimer();this.dpEditTimer=null;}
    this.hideFieldTooltip();
    if(this.activeId)this.closeValuePopup();
    var wasOpen=this.open, self=this;
    this.open=false;this.activeId=null;this.releaseList();this.renderCompact();
    if(!this.dialog)return;
    var el=this.dialog;
    function hide(){
      if(self.open)return;
      if(typeof el.hidePopover === "function"){try{if(el.matches(":popover-open"))el.hidePopover();}catch(e){}}
      el.hidden=true;el.classList.remove("fh-closing");
    }
    if(immediate||this.destroyed||this.hiddenForViewer){stopOpeningMotion(el);hide();return;}
    if(!wasOpen)return;
    el.classList.add("fh-closing");
    playOpeningMotion(el,this.options.drawerEffect,this.options.drawerPositionMode==="edge"?"right":this.options.drawerSide,this.options.motionSpeed,false,this.options.respectReducedMotion,true,hide);
  };
  function lockActionAvailable(c,unlock){
    var method=unlock?"unlockAll":"lockAll";
    return !!(c.options.showLockActions!==false&&c.dpLockState===(c.stateName||"$")&&c.dpSelectionsReady&&
      c.app&&typeof c.app[method]==="function"&&!c.destroyed&&!c.clearTask&&!c.selectionBusy&&!c.pasteBusy&&!c.dateBusy&&
      (c.selections||[]).some(function(x){return x.count>0&&!!x.locked===unlock;}));
  }
  function lockActions(c){
    if(c.options.showLockActions===false)return "";
    var scope=tr(c,"כל הבחירות במצב הבחירה הנוכחי","All selections in the current selection state");
    function button(unlock){
      var label=unlock?tr(c,"בטל נעילת בחירות","Unlock selections"):tr(c,"נעל בחירות","Lock selections");
      var visibleLabel=unlock?tr(c,"בטל נעילה","Unlock selections"):label;
      var enabled=lockActionAvailable(c,unlock);
      return '<button type="button" class="fh-lock-action" data-action="'+(unlock?"unlock-selections":"lock-selections")+'" title="'+escapeHtml(label+" · "+scope)+'" aria-label="'+escapeHtml(label+" · "+scope)+'"'+(enabled?"":" disabled")+'>'+icon(unlock?"unlock":"lock")+'<span>'+visibleLabel+'</span></button>';
    }
    return '<div class="fh-lock-actions" role="group" aria-label="'+tr(c,"נעילת בחירות","Selection locking")+'">'+button(false)+button(true)+'</div>';
  }
  Controller.prototype.updateLockActions=function(){
    if(!this.dialog)return;
    var lock=this.dialog.querySelector('[data-action="lock-selections"]'),unlock=this.dialog.querySelector('[data-action="unlock-selections"]');
    if(lock)lock.disabled=!lockActionAvailable(this,false);
    if(unlock)unlock.disabled=!lockActionAvailable(this,true);
  };
  Controller.prototype.renderModal=function(){
    this.hideFieldTooltip();
    var o=this.options;
    // One compact header: title, visible active-field count, clear action,
    // and close. No redundant chips above search and no Done/footer action.
    this.dialog.innerHTML='<div class="fh-layout">'+
      '<header class="fh-header"><div class="fh-header-copy"><h2 title="'+escapeHtml(o.heading)+'">'+escapeHtml(o.heading)+'</h2><span class="fh-header-sub" data-role="selection-count" aria-live="polite"></span></div>'+
      '<div class="fh-header-actions"><button type="button" class="fh-clear-all fh-header-clear" data-action="clear-all" title="ניקוי בחירות" aria-label="ניקוי בחירות">'+icon("clear")+'<span class="fh-clear-label">ניקוי בחירות</span></button>'+
      '<button type="button" class="fh-icon-button fh-header-close" data-action="close" title="סגירה" aria-label="סגירה">'+icon("close")+'</button></div></header>'+
      '<div class="fh-drawer-alert" data-role="drawer-alert" role="alert" hidden><span></span><button type="button" data-action="dismiss-alert" aria-label="סגירת הודעה">×</button></div>'+
      '<div class="fh-main"><aside class="fh-sidebar"><div class="fh-sidebar-top">'+
      (o.showSearch?'<div class="fh-search fh-search-filter">'+icon("search")+'<input data-role="filter-search" type="search" autocomplete="off" placeholder="'+tr(this,'חיפוש מסנן...','Search filters…')+'" aria-label="'+tr(this,'חיפוש מסנן','Search filters')+'" value="'+escapeHtml(this.fieldSearch)+'"/><button type="button" class="fh-search-clear" data-action="clear-filter-search" aria-label="'+tr(this,'ניקוי חיפוש','Clear search')+'" title="'+tr(this,'ניקוי חיפוש','Clear search')+'"'+(this.fieldSearch?'':' hidden')+'>×</button></div>':'')+
      '</div><button type="button" class="fh-active-only" data-action="active-only" aria-pressed="'+String(this.activeOnly)+'">'+(this.activeOnly?'✓ ':'')+tr(this,'בחירות פעילות בלבד','Active selections only')+'</button>'+lockActions(this)+'<div data-role="groups" class="fh-group-list"></div></aside></div></div>';
    core.applyDrawerStyle(this.dialog,o.dpDrawerPreset,o.drawerPositionMode==="edge"?"right":o.drawerSide,true);
    // The caller positions the complete drawer after rendering the header and alert.
    this.renderGroupNav(true);this.updateHeader();this.drawerAlert(this.drawerMessage,true);
  };
  Controller.prototype.updateHeader=function(){
    var n=this.dialog && this.dialog.querySelector('[data-role="selection-count"]');
    var count=this.selectedCount(),hidden=this.selectedCount(true)-count;
    var en=isEn(this);
    if(n){
      n.textContent=(en?(count+' active'):(count===1?'1 פעיל':count+' פעילים'))+(hidden?' · '+hidden+(en?' hidden':' מוסתרים'):'');
      n.title=(en?(count===1?'1 active filter':count+' active filters'):(count===1?'1 פעיל':count+' מסננים פעילים'))+' · '+this.selectedValueCount()+(en?' values selected':' ערכים נבחרו')+(hidden?' · '+hidden+(en?' hidden filters with selections':' מסננים מוסתרים עם בחירה'):'');
      n.classList.toggle('fh-count-empty',count===0&&!hidden);
    }
    var clear=this.dialog && this.dialog.querySelector('[data-action="clear-all"]');
    var scope=this.options.clearScope;
    var self=this;
    var available=scope==='all'?this.selections.some(function(s){return !s.locked&&!s.oneOnly;}):
      this.filters.some(function(f){
        if(scope!=='configured'&&!filterVisible(f))return false;
        var item=self.selectedByField[f.field];
        return !!(item&&!item.locked&&!requiredField(self,f));
      });
    if(clear){
      clear.title=en?(scope==='all'?'Clear all application selections':scope==='configured'?'Clear all configured filters, including hidden':'Clear visible filters only'):(scope==='all'?'ניקוי כל הבחירות ביישום':scope==='configured'?'ניקוי כל המסננים, כולל מוסתרים':'ניקוי מסננים גלויים בלבד');
      clear.setAttribute('aria-label',clear.title);
      clear.disabled=!available||!!this.clearTask;clear.setAttribute('aria-disabled',String(clear.disabled));
    }
    var closeBtn=this.dialog && this.dialog.querySelector('[data-action="close"]');
    if(closeBtn){var closeLbl=en?'Close':'סגירה';closeBtn.title=closeLbl;closeBtn.setAttribute('aria-label',closeLbl);}
    this.updatePossibleButton();
    this.updateLockActions();
  };
  function categoryNames(raw){
    var options=raw.filterHub&&raw.filterHub.options||{};
    var rows=options.usePreviousSettings===false?[]:effectiveOverrides(raw,null);
    var entries=nativeDimensionEntries(raw).map(function(e){return resolvedCategory(combinedSettings(e,rows,null,options));});
    var names=new Set(entries.filter(Boolean));
    if(names.size&&entries.includes(""))names.add("כללי");
    return Array.from(names);
  }
  function buildCategoryView(fs, mode, collapsed, activeSelections, query, defaultState, settings){
    // Category grouping changes only presentation, never the Qlik field or
    // selection state. Empty categories are collected under "כללי" at the end.
    var hasCategory=fs.some(function(f){return !!String(f.category||"").trim();});
    if(mode==="flat" || (mode==="auto" && !hasCategory))return {grouped:false,items:fs};
    var sorted=[], byCategory=new Map(), uncategorized=[];
    fs.forEach(function(f){
      var name=String(f.category||"").trim();
      if(!name){uncategorized.push(f);return;}
      if(!byCategory.has(name)){var row={name:name,items:[]};byCategory.set(name,row);sorted.push(row);}
      byCategory.get(name).items.push(f);
    });
    if(uncategorized.length){
      if(byCategory.has("כללי"))byCategory.get("כללי").items.push(...uncategorized);
      else sorted.push({name:"כללי",items:uncategorized});
    }
    if(settings&&Array.isArray(settings.order)&&settings.order.length){
      var rank=new Map(settings.order.map((name,i)=>[name,i]));
      var index=g=>rank.has(g.name)?rank.get(g.name):settings.order.length;
      sorted.sort((a,b)=>index(a)-index(b));
    }
    sorted.forEach(function(g){g.items=g.items.map(function(f,i){return {f:f,i:i};})
      .sort(function(a,b){return Number(!!b.f.favorite)-Number(!!a.f.favorite)||a.i-b.i;})
      .map(function(x){return x.f;});});
    var canCollapse=mode!=="grouped";
    var matched=String(query||"").trim().toLocaleLowerCase();
    return {grouped:true,collapsible:canCollapse,groups:sorted.map(function(g){
      var seen=new Set();
      var count=g.items.reduce(function(n,f){var item=activeSelections[f.field],key=selectionIdentity(f,item);if(!item||seen.has(key))return n;seen.add(key);return n+1;},0);
      var isCollapsed=canCollapse && !matched && (Object.prototype.hasOwnProperty.call(collapsed,g.name)
        ? !!collapsed[g.name] : defaultState==="collapsed");
      return {name:g.name,items:g.items,active:count,collapsed:isCollapsed};
    })};
  }
  function searchText(value,fold){
    var t=String(value==null?'':value).normalize(fold?'NFD':'NFC').toLocaleLowerCase();
    return fold?t.replace(/\p{M}/gu,''):t;
  }
  Controller.prototype.renderGroupNav=function(deferSize){
    var slot=this.dialog && this.dialog.querySelector('[data-role="groups"]');if(!slot)return;
    if(this.fieldTipAnchor&&slot.contains(this.fieldTipAnchor))this.hideFieldTooltip();
    // Exclude the whole row before search, favorites, active counts and category grouping.
    var self=this,fs=this.filters.filter(filterVisible);
    var fold=this.options.ignoreFilterDiacritics!==false,text=searchText(this.fieldSearch.trim(),fold);
    if(text)fs=fs.filter(function(f){return searchText(f.label+" "+f.field+" "+(f.category||""),fold).indexOf(text)>=0;});
    if(this.activeOnly)fs=fs.filter(function(f){return !!self.selectedByField[f.field];});
    if(this.options.favoriteOnlyOnOpen && !this.activeId)fs=fs.filter(function(f){return f.favorite;});
    // Favorites remain first *within each category*, preserving category order.
    // Keep the developer-defined order. Favorites in groups are sorted per group.
    fs=fs.slice();
    var build=()=>buildCategoryView(fs,this.options.categoryMode,this.categoryCollapsed,this.selectedByField,this.fieldSearch,this.options.categoryDefaultState,this.options.dpCategories);
    var view=build(),focusIndex=-1;
    if(this.pendingCategory&&view.grouped&&view.collapsible&&fs.length&&!text&&!this.activeOnly){
      focusIndex=view.groups.findIndex(g=>g.name===this.pendingCategory);
      if(focusIndex<0)focusIndex=0;
      view.groups.forEach((g,i)=>{this.categoryCollapsed[g.name]=i!==focusIndex;});
      view=build();
      if(!this.nativePending)this.pendingCategory="";
    }
    var en=isEn(this);
    if(!fs.length){
      var msg=this.nativeLoadError || (this.nativePending ? (en?'Loading fields from Qlik model…':'טוען שדות ממודל Qlik…') : (en?'No matching filters found.':'לא נמצאו מסננים מתאימים.'));
      slot.innerHTML='<div class="fh-no-filters">'+escapeHtml(msg)+'</div>';
    }
    else if(!view.grouped)slot.innerHTML=fs.map(function(f){return self.filterNavItem(f);}).join("");
    else slot.innerHTML=view.groups.map(function(g){
      var dispName=(en&&g.name==='כללי')?'General':g.name;
      var title='<span class="fh-category-title-wrap"><span class="fh-category-eyebrow">'+(en?'Group':'קבוצה')+'</span><span class="fh-category-title">'+escapeHtml(dispName)+'</span></span>';
      var status='<span class="fh-category-count" aria-label="'+g.items.length+(en?' filters':' מסננים')+'">'+g.items.length+'</span>'+
        (g.active?'<span class="fh-category-active">'+g.active+(en?' active':' פעילים')+'</span>':'');
      var head=view.collapsible?
        '<button type="button" data-action="toggle-category" data-category="'+escapeHtml(g.name)+'" aria-expanded="'+String(!g.collapsed)+'" class="fh-category-heading" title="'+escapeHtml(g.name)+'"><span class="fh-category-chevron">'+icon(g.collapsed?'arrow':'down')+'</span>'+title+'<span class="fh-category-meta">'+status+'</span></button>':
        '<div class="fh-category-heading is-static"><span class="fh-category-chevron is-placeholder" aria-hidden="true"></span>'+title+'<span class="fh-category-meta">'+status+'</span></div>';
      return '<section class="fh-category" aria-label="'+escapeHtml(g.name)+'">'+head+
        (g.collapsed?'':'<div class="fh-category-items">'+g.items.map(function(f){return self.filterNavItem(f);}).join("")+'</div>')+'</section>';
    }).join("");
    if(focusIndex>=0){
      var targetGroup=slot.children[focusIndex];
      var alignGroup=function(){
        if(slot.children[focusIndex]===targetGroup)
          slot.scrollTop+=targetGroup.getBoundingClientRect().top-slot.getBoundingClientRect().top;
      };
      alignGroup();
      if(typeof requestAnimationFrame==="function")requestAnimationFrame(alignGroup);
    }
    var activeButton=this.dialog.querySelector('[data-action="active-only"]');
    if(activeButton){activeButton.setAttribute('aria-pressed',String(this.activeOnly));activeButton.textContent=(this.activeOnly?'✓ ':'')+tr(this,'בחירות פעילות בלבד','Active selections only');}
    if(!deferSize&&this.open&&this.options.dpDrawerHeightMode==="fit"){this.positionPopover();if(this.activeId)this.positionValuePopup();}
  };
  // Plain text only; preserve internal newlines and blank lines.
  function truncatedText(el){return el&&el.clientWidth>0&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)?String(el.textContent||'').trim():'';}
  function fieldTooltip(f){
    var description=String(f&&f.description||"").replace(/\r\n?/g,'\n').trim();
    return {description:description};
  }
  function fieldTooltipAttributes(t){
    // Empty native title suppresses inherited browser tooltips; the custom surface handles formatting.
    return ' title="" data-fh-auto-tip="1"'+(t.description?' data-fh-tooltip="'+escapeHtml(t.description)+'" aria-description="'+escapeHtml(t.description)+'"':'');
  }
  function fieldTooltipIcon(t,standalone){
    return t.description?'<span class="fh-field-info" aria-hidden="true"'+(standalone?fieldTooltipAttributes(t):'')+'>'+icon("info")+'</span>':'';
  }
  Controller.prototype.filterNavItem=function(f){
    var selected=this.selectedByField[f.field], active=this.activeId===f.id;
    var tooltip=fieldTooltip(f);
    var clearable=canErase(this,f,selected);
    return '<div class="fh-nav-row'+(selected?' has-selection':'')+'">'+
      '<button class="fh-nav-item'+(active?' is-active':'')+(selected?' has-selection':'')+'" type="button" aria-haspopup="dialog" aria-expanded="'+String(active)+'" data-action="choose-filter" data-id="'+escapeHtml(f.id)+'"'+fieldTooltipAttributes(tooltip)+'>'+
      '<span class="fh-nav-label"'+alignAttr(f.titleAlign)+'>'+escapeHtml(f.label)+'</span>'+fieldTooltipIcon(tooltip)+
      (selected?'<span class="fh-nav-selected" aria-label="'+selected.count+tr(this,' ערכים נבחרו',' selected')+'">'+(selected.locked?'<span class="fh-nav-lock" title="'+tr(this,'בחירה נעולה','Locked selection')+'" aria-label="'+tr(this,'בחירה נעולה','Locked selection')+'">'+icon("lock")+'</span>':'')+selected.count+tr(this,' נבחרו',' selected')+'</span>':'')+
      '<span class="fh-nav-chevron">'+icon(active?"down":"arrow")+'</span></button>'+
      (clearable?'<button type="button" class="fh-nav-clear" data-action="clear-field" data-field="'+escapeHtml(f.field)+'" aria-label="'+tr(this,'ניקוי בחירות: ','Clear selections: ')+escapeHtml(f.label)+'" title="'+tr(this,'ניקוי בחירות: ','Clear selections: ')+escapeHtml(f.label)+'">'+icon("clear")+'</button>':'')+
      '</div>';
  };
  Controller.prototype.renderContent=function(){
    var slot=this.valuePopup;if(!slot)return;
    if(this.fieldTipAnchor&&slot.contains(this.fieldTipAnchor))this.hideFieldTooltip();
    var f=this.findFilter(this.activeId),o=this.options;
    if(!f){slot.innerHTML="";return;}
    var active=isCalendar(this,f)?dateSelection(this,f):this.selectedByField[f.field];
    var message=this.error?'<div class="fh-error" data-role="list-error" role="alert">'+escapeHtml(this.error)+'</div>':'';
    var isDate=o.enableDatePicker && resolveFilterType(f)==='date';
    var valueListVisible=!isDate||this.dateShowValues;
    slot.classList.toggle('fh-calendar-open',!valueListVisible);
    var en=isEn(this);
    var excludedNote='<span class="fh-state-legend" aria-label="'+(en?'Selection states':'מקרא מצבי בחירה')+'"><span><i class="fh-dot fh-dot-selected"></i>'+(en?'Selected':'נבחר')+'</span><span><i class="fh-dot fh-dot-possible"></i>'+(en?'Possible':'אפשרי')+'</span>'+(o.showExcluded?'<span><i class="fh-dot fh-dot-excluded"></i>'+(en?'Excluded':'לא אפשרי')+'</span>':'')+'</span>';
    var tooltip=fieldTooltip(f);
    slot.innerHTML='<header class="fh-value-popup-header"><strong'+alignAttr(f.titleAlign)+fieldTooltipAttributes(tooltip)+(tooltip.description||o.autoTruncatedTooltip?' tabindex="0"':'')+'>'+escapeHtml(f.label)+'</strong><div class="fh-value-popup-actions">'+fieldTooltipIcon(tooltip,true)+
      (canErase(this,f,active)?popupEraseButton(f,en):'')+
      '<button type="button" class="fh-icon-button" data-action="close-values" aria-label="'+(en?'Close values':'סגירת ערכים')+'">'+icon("close")+'</button></div></header>'+
      (isDate?'<div class="fh-date-view-tabs" role="group" aria-label="'+(en?'Date view':'תצוגת תאריכים')+'"><button type="button" data-action="date-view" data-view="calendar" aria-pressed="'+String(!this.dateShowValues)+'">'+(en?'Calendar':'לוח שנה')+'</button><button type="button" data-action="date-view" data-view="values" aria-pressed="'+String(this.dateShowValues)+'">'+(en?'Value list':'רשימת ערכים')+'</button></div>':'')+
      '<div class="fh-value-popup-body '+(isDate&&!valueListVisible?'fh-calendar-view':'fh-list-view')+'">'+
      (valueListVisible?'<div class="fh-search fh-value-search">'+icon("search")+'<input type="search" data-role="value-search" '+(this.pasteBusy||this.dateBusy?'disabled':'')+' autocomplete="off" placeholder="'+(en?'Search values…':'חיפוש ערך...')+'" aria-label="'+(en?'Search values':'חיפוש ערכים')+'" value="'+escapeHtml(this.valueSearch)+'"/><button type="button" class="fh-search-clear" data-action="clear-value-search" aria-label="'+(en?'Clear search':'ניקוי חיפוש')+'" title="'+(en?'Clear search':'ניקוי חיפוש')+'"'+(this.valueSearch?'':' hidden')+'>×</button></div>':'')+
      (isDate&&!valueListVisible?buildDateTools(this):'')+
      (valueListVisible&&!replaceOnly(this,f)&&o.allowBulkPaste?'<div class="fh-bulk"><button type="button" class="fh-bulk-toggle" data-action="paste-toggle" aria-expanded="'+String(this.pasteOpen)+'">'+icon("menu")+(en?'Paste value list':'הדבקת רשימת ערכים')+'</button>'+(this.pasteOpen?'<div class="fh-bulk-content"><label for="fh-bulk-textarea">'+(en?'Paste values from Excel or text — one per line':'הדביקו ערכים מאקסל או מטקסט — שורה לכל ערך')+'</label><textarea id="fh-bulk-textarea" data-role="paste-input" rows="3" placeholder="A-1001&#10;A-1002">'+escapeHtml(this.pasteInput)+'</textarea><div class="fh-bulk-actions"><button type="button" data-action="paste-check" '+(this.pasteBusy||this.dateBusy?'disabled':'')+'>'+(en?'Verify values':'בדיקת ערכים')+'</button><button type="button" class="fh-bulk-apply" data-action="paste-apply" '+(!this.pastePreview||!this.pastePreview.matched.length||this.pastePreview.unresolved.length||this.pasteBusy?'disabled':'')+'>'+(en?'Select matched':'בחר ערכים שנמצאו')+'</button></div><div data-role="paste-preview" aria-live="polite"></div></div>':'')+'</div>':'')+
      (valueListVisible&&!replaceOnly(this,f)&&o.showSelectPossible?'<button type="button" class="fh-select-possible" data-action="select-possible" disabled>'+(en?'Select all possible values':'בחר את כל הערכים האפשריים')+'</button>':'')+
      (valueListVisible?'<div class="fh-local-search-note" data-role="local-search-note" hidden></div>':'')+
      (valueListVisible?'<div class="fh-value-meta" data-role="value-count">'+(this.loading?(en?'Loading values…':'טוען ערכים…'):this.total+(en?' values':' ערכים'))+'</div>':'')+(valueListVisible?message:'')+
      (valueListVisible?'<div class="fh-values-area" data-role="values-area"></div>':'')+'</div>'+
      (valueListVisible?'<footer class="fh-value-popup-footer"><span>'+excludedNote+'</span><span class="fh-pagination-note" data-role="pagination-note"></span></footer>':dateFooter(this,message));
    if(!valueListVisible){
      this.positionValuePopup();
      slot.scrollTop=this.error&&slot.classList.contains('fh-short-panel')?slot.scrollHeight:0;
    }
    if(valueListVisible){this.renderValues();this.renderPastePreview();}
  };
  Controller.prototype.refreshDateFooter=function(){
    var footer=this.valuePopup&&this.valuePopup.querySelector('.fh-date-controls');
    if(footer&&this.findFilter(this.activeId)){
      footer.outerHTML=dateFooter(this,this.error?'<div class="fh-error" role="alert">'+escapeHtml(this.error)+'</div>':'');
    }
  };
  Controller.prototype.renderValues=function(){
    if(this.valuePopup&&this.valuePopup.classList.contains('fh-calendar-open')){this.refreshDateFooter();return;}
    var slot=this.valuePopup && this.valuePopup.querySelector('[data-role="values-area"]');if(!slot)return;
    var f=this.findFilter(this.activeId);if(!f)return;
    if(this.fieldTipAnchor&&slot.contains(this.fieldTipAnchor))this.hideFieldTooltip();
    this.updatePossibleButton();
    var noteEl=this.valuePopup.querySelector('[data-role="local-search-note"]');
    if(noteEl){
      var localMode=this.searchEngineFailed||this.options.searchMode==='local'||this.options.searchMode==='folded';
      var local=!!this.valueSearch&&localMode;
      var capped=this.values.length>=this.currentValueLimit()&&this.rawOffset<this.total;
      noteEl.hidden=!local&&!capped;
      noteEl.classList.toggle('fh-limit-note',capped);
      noteEl.textContent=capped?(isEn(this)?'Display limit reached ('+this.currentValueLimit()+'). '+(localMode?'Search applies to loaded values only.':'Use search to narrow the list.'):'הגעתם למגבלת התצוגה ('+this.currentValueLimit()+'). '+(localMode?'החיפוש מתבצע בערכים שנטענו בלבד.':'צמצמו את הרשימה בעזרת חיפוש.')):
        local?(isEn(this)?'Searching loaded values only ('+this.values.length+' of '+this.total+')'+(this.options.searchMode==='folded'?' · ignoring accents / nikud':''):'חיפוש בערכים שנטענו בלבד ('+this.values.length+' מתוך '+this.total+')'+(this.options.searchMode==='folded'?' · ללא ניקוד וסימנים דיאקריטיים':'')):'';
    }
    if(this.searchRetry||this.searchResetPending||this.pasteBusy){
      var meta=this.valuePopup.querySelector('[data-role="value-count"]');
      var pagination=this.valuePopup.querySelector('[data-role="pagination-note"]');
      if(meta)meta.textContent='';
      if(pagination)pagination.textContent='';
      if(noteEl)noteEl.hidden=true;
      slot.innerHTML=this.searchRetry?
        '<div class="fh-empty-values" role="alert">'+tr(this,'עדכון הרשימה נכשל','Failed to refresh list')+'</div><button type="button" class="fh-load-more" data-action="retry-search">'+tr(this,'ניסיון חוזר','Retry')+'</button>':
        '<div class="fh-loading" role="status">'+tr(this,'מעדכן ערכים…','Updating values…')+'</div>';
      return;
    }
    var more=this.hasMore?'<button type="button" class="fh-load-more" data-action="load-more"'+(this.pageLoading?' disabled':'')+'>'+(this.pageLoading?tr(this,'טוען…','Loading…'):tr(this,'הצג עוד ערכים','Load more values'))+'</button>':'';
    var visible=this.values.slice(0,this.currentValueLimit());
    if((this.searchEngineFailed||this.options.searchMode==="folded"||this.options.searchMode==="local")&&this.valueSearch) {
      var fold=this.options.searchMode==="folded",needle=searchText(this.valueSearch,fold);visible=visible.filter(function(v){return searchText(v.text,fold).indexOf(needle)>=0;});
    }
    if(!this.options.showExcluded||!f.showExcluded)visible=visible.filter(function(v){return v.state!=="X"&&v.state!=="XS"&&v.state!=="XL";});
    var en=isEn(this);
    if(this.loading&&visible.length===0){slot.innerHTML='<div class="fh-loading"><span class="fh-loader"></span>'+(en?'Loading values from Qlik…':'טוען ערכים מ־Qlik…')+'</div>';return;}
    var count=this.valuePopup.querySelector('[data-role="value-count"]');
    var note=this.valuePopup.querySelector('[data-role="pagination-note"]');
    if(count)count.textContent=en?(this.total+" values in field"):(this.total+" ערכים בשדה");
    if(note)note.textContent=en?("Showing "+visible.length+" of "+this.total):("מוצגים "+visible.length+" מתוך "+this.total);
    if(!visible.length){slot.innerHTML='<div class="fh-empty-values">'+(this.error?(en?"Could not load data":"לא ניתן לטעון נתונים"):this.hasMore?(en?"No matches in loaded values. Load more to continue.":"לא נמצאו התאמות בערכים שנטענו. אפשר לטעון עוד."):(en?"No values to display":"לא נמצאו ערכים להצגה"))+'</div>'+more;if(this.open&&!this.valuePopup.hidden)this.positionValuePopup();return;}
    var self=this, isDateFilter=this.options.enableDatePicker&&resolveFilterType(f)==='date';
    if(!this.hasMore)visible=sortedPeriods(f,visible);
    var matrixMode=matrixType(f),single=replaceOnly(this,f);
    var fieldLocked=!!this.selectedByField?.[f.field]?.locked||this.values.some(function(v){return isQlikLocked(v.state);});
    var content=visible.map(function(v){
      // The Qlik dual's numeric day value drives the display, not a browser locale.
      var displayValue=isDateFilter&&!v.isNull?formatQlikDateSerial(v.num)||v.text:v.text;
      var selected=isQlikSelected(v.state);
      var excluded=v.state==="X"||v.state==="XS"||v.state==="XL";
      var locked=isQlikLocked(v.state);
      var state='fh-state-'+qlikStateClass(v.state)+(selected?' is-selected':'')+(excluded?' is-excluded':'')+(locked?' is-locked':'');
      var checked=selected?' aria-checked="true"':' aria-checked="false"';
      var emptyTxt=en?"(Empty)":"(ריק)";
      var stateHelp=en?(locked?' (locked)':excluded?' (excluded)':v.state==='A'?' (alternative)':v.state==='D'?' (deselected)':''):(locked?' נעול':excluded?' לא אפשרי':v.state==='A'?' חלופי':v.state==='D'?' לא נבחר':'');
      if(matrixMode){
        var caption=v.isNull?emptyTxt:displayValue;
        return '<button type="button" class="fh-calendar-period '+state+'" data-action="select-value" data-qlik-state="'+escapeHtml(v.state)+'" data-elem="'+v.element+'" aria-pressed="'+selected+'"'+(fieldLocked?' disabled':'')+' title="'+escapeHtml(caption)+stateHelp+'"><bdi>'+escapeHtml(caption)+'</bdi>'+(locked?' 🔒':'')+'</button>';
      }
      return '<button type="button" class="fh-value '+state+'" data-action="select-value" data-qlik-state="'+escapeHtml(v.state)+'" data-elem="'+v.element+'" role="'+(single?'radio':'checkbox')+'"'+checked+(fieldLocked?' disabled aria-disabled="true"':'')+(self.options.autoTruncatedTooltip?' data-fh-auto-tip="1" title=""':' title="'+escapeHtml(v.isNull?emptyTxt:displayValue)+stateHelp+'"')+'>'+ '<span class="fh-value-check">'+(selected?icon("check"):"")+'</span><span class="fh-value-text"'+alignAttr(f.valueAlign)+'>'+escapeHtml(v.isNull?emptyTxt:displayValue)+'</span>'+(locked?'<span class="fh-locked-label" aria-label="'+(en?"Locked":"נעול")+'">🔒</span>':'')+'</button>';
    }).join("");
    if(matrixMode)slot.innerHTML='<div class="fh-calendar-period-grid fh-direct-grid '+(f.type==='yearGrid'?'fh-calendar-years':'fh-calendar-months')+'" role="group" aria-label="'+escapeHtml(f.label)+'">'+content+'</div>'+more;
    else slot.innerHTML='<div role="'+(single?'radiogroup':'group')+'" class="fh-value-grid'+(f.type==='buttons'||f.type==='boolean'?' fh-values-pills':'')+'">'+content+'</div>'+more;
    if(this.open&&!this.valuePopup.hidden)this.positionValuePopup();
  };
  Controller.prototype.renderPastePreview=function(){
    var el=this.valuePopup&&this.valuePopup.querySelector('[data-role="paste-preview"]');if(!el)return;
    var p=this.pastePreview,en=isEn(this);
    if(this.pasteBusy){el.innerHTML='<span class="fh-loading-inline">'+(en?'Checking exact matches in Qlik…':'בודק התאמות מדויקות ב־Qlik…')+'</span>';return;}
    if(!p){el.textContent=en?'Values are verified before selection.':'הנתונים לא ייבחרו לפני בדיקה.';return;}
    el.innerHTML='<p class="fh-bulk-result">'+(en?('Matched '+p.matched.length+' · Not found '+p.notFound.length+' · Unverified '+p.unresolved.length):('נמצאו '+p.matched.length+' · לא נמצאו '+p.notFound.length+' · לא אומתו '+p.unresolved.length))+'</p>'+
      (p.notFound.length?'<details><summary>'+(en?'Values not found':'ערכים שלא נמצאו')+'</summary><div>'+escapeHtml(p.notFound.join(', '))+'</div></details>':'')+
      (p.unresolved.length?'<p class="fh-error">'+(en?'Some values could not be verified. Fix before selecting: ':'חלק מהערכים לא אומתו. לא תתבצע בחירה עד לתיקון: ')+escapeHtml(p.unresolved.join(', '))+'</p>':'');
  };
  // Read a bounded result page, with explicit failure instead of silently
  // treating an incomplete search page as "not found".
  Controller.prototype.readListPage=function(model,top,count){
    return Promise.resolve(model.getListObjectData('/qListObjectDef',[{qTop:top,qLeft:0,qHeight:count,qWidth:1}])).then(function(pages){
      return fieldStates((pages||[]).reduce(function(a,page){return a.concat(page.qMatrix||[]);},[]).map(function(r){return r[0]||{};}));
    });
  };
  Controller.prototype.readAllListRows=function(model,cardinality,limit,valid){
    if(cardinality>limit)return Promise.reject(new Error('TOO_MANY_DISTINCT_VALUES'));
    var rows=[],offset=0,take=4000;
    function next(){
      if(valid&&!valid())throw Error('STALE');
      if(offset>=cardinality)return Promise.resolve(rows);
      return Promise.resolve(model.getListObjectData('/qListObjectDef',[{qTop:offset,qLeft:0,qHeight:Math.min(take,cardinality-offset),qWidth:1}])).then(function(pages){
        var matrix=(pages||[]).reduce(function(all,page){return all.concat(page.qMatrix||[]);},[]);
        if(!matrix.length||matrix.length>Math.min(take,cardinality-offset))throw Error('INCOMPLETE_QIX_PAGE');
        var expectedTop=offset;
        for(var page of pages){
          if(page.qArea&&page.qArea.qTop!=null&&page.qArea.qTop!==expectedTop)throw Error('INCOMPLETE_QIX_PAGE');
          expectedTop+=page.qMatrix.length;
        }
        offset+=matrix.length;
        rows=rows.concat(fieldStates(matrix.map(function(row){return row[0]||{};})));
        return next();
      });
    }
    return next();
  };
  Controller.prototype.verifyPaste=async function(){
    var self=this,model=this.session,stamp=this.generation,fieldId=this.activeId;
    if(!model||!this.findFilter(fieldId)||listBlocked(this)||this.selectionBusy)return;
    var text=this.pasteInput,parsed=parsePaste(text,this.options.bulkLimit);
    this.pastePreview=null;
    if(parsed.overflow){this.setError('אפשר להדביק עד '+this.options.bulkLimit+' ערכים בכל בדיקה.');return;}
    if(!parsed.values.length){this.setError('יש להדביק לפחות ערך אחד.');return;}
    var revision=this.pasteRevision=(this.pasteRevision||0)+1;
    var preview={matched:[],notFound:[],unresolved:[],text:text,revision:revision,stamp:stamp,fieldId:fieldId};
    var restore=false,resetFailed=false;
    function valid(){
      return currentSession(self,model,stamp)&&self.activeId===fieldId&&
        self.pasteRevision===revision&&self.pasteInput===text;
    }
    function match(rows,tokens,partial){
      var wanted=new Set(tokens),index=new Map();
      rows.forEach(function(v){
        if(v.isNull||!wanted.has(v.text)||v.element<0||!Number.isInteger(v.element))return;
        if(!index.has(v.text))index.set(v.text,new Set());
        index.get(v.text).add(v.element);
      });
      tokens.forEach(function(term){
        var ids=index.get(term);
        if(!partial&&ids&&ids.size===1)preview.matched.push({token:term,element:ids.values().next().value});
        else if(partial||ids)preview.unresolved.push(term);
        else preview.notFound.push(term);
      });
    }
    function checkReply(reply){
      if(reply===false||reply&&reply.qSuccess===false)throw Error('Qlik search refused');
    }
    invalidatePage(this);
    this.pasteBusy=true;this.error='';this.renderContent();
    try{
      if(this.valueSearch&&this.options.searchMode==='engine'){
        resetFailed=true;
        checkReply(await model.abortListObjectSearch('/qListObjectDef'));
        resetFailed=false;
        if(!currentSession(self,model,stamp))return;
        this.valueSearch='';this.searchEngineFailed=false;
      }
      if(!valid())return;
      var layout=await model.getLayout();
      if(!valid())return;
      var list=layout.qListObject,n=Number(list.qSize.qcy);
      if(!Number.isInteger(n)||n<0)throw Error('Invalid field size');
      if(!this.valueSearch&&list.qDataPages)this.consumeList(list,true);
      // Prefer one bounded exact scan to hundreds of searches for a pasted column.
      if((n<=4000||n<=12000&&parsed.values.length>=10)&&typeof model.getListObjectData==='function'){
        var rows=await this.readAllListRows(model,n,12000,valid);
        if(!valid())return;
        match(rows,parsed.values,false);
      }else{
        for(var term of parsed.values){
          if(!valid())return;
          if(typeof model.searchListObjectFor!=='function'||typeof model.abortListObjectSearch!=='function'){
            preview.unresolved.push(term);continue;
          }
          try{
            restore=true;
            checkReply(await model.searchListObjectFor('/qListObjectDef',term));
            if(!valid())return;
            var found=(await model.getLayout()).qListObject;
            if(!valid())return;
            var card=Number(found.qSize.qcy);
            if(!Number.isInteger(card)||card<0)throw Error('Invalid search size');
            var first=fieldStates((found.qDataPages||[]).flatMap(function(p){return (p.qMatrix||[]).map(function(r){return r[0]||{};});}));
            if(first.length===card)match(first,[term],false);
            else if(card>1000||typeof model.getListObjectData!=='function')match(first,[term],true);
            else match(await this.readAllListRows(model,card,1000,valid),[term],false);
          }catch(e){preview.unresolved.push(term);}
        }
      }
    }catch(e){
      preview.matched=[];preview.notFound=[];preview.unresolved=parsed.values;
    }finally{
      if(restore&&currentSession(self,model,stamp)){
        try{
          checkReply(await model.abortListObjectSearch('/qListObjectDef'));
          if(currentSession(self,model,stamp)){
            var original=await model.getLayout();
            if(currentSession(self,model,stamp)&&original.qListObject)this.consumeList(original.qListObject,true);
          }
        }catch(e){resetFailed=true;}
      }
      if(currentSession(self,model,stamp)){
        this.pasteBusy=false;
        if(resetFailed){this.searchRetry=true;this.valueSearch='';}
        this.pastePreview=valid()&&!resetFailed?preview:null;
        this.renderContent();
      }
    }
  };
  Controller.prototype.applyPaste=function(){
    var p=this.pastePreview,model=this.session,self=this,stamp=this.generation;
    if(replaceOnly(this,this.findFilter(this.activeId))||!p||!p.matched.length||p.unresolved.length||listBlocked(this)||this.selectionBusy||!model||
      p.revision!==this.pasteRevision||p.text!==this.pasteInput||p.stamp!==stamp||p.fieldId!==this.activeId||
      !this.findFilter(this.activeId))return;
    var elements=Array.from(new Set(p.matched.map(function(r){return r.element;})));
    var search=self.searchRevision;
    function valid(){return currentSession(self,model,stamp)&&search===self.searchRevision;}
    this.selectionBusy=true;
    return Promise.resolve().then(function(){
      if(valid()&&p.revision===self.pasteRevision&&self.pasteInput===p.text)
        return model.selectListObjectValues('/qListObjectDef',elements,false);
    }).then(function(r){
      if(!valid())return;
      if(r===false||r&&r.qSuccess===false){self.setError('לא ניתן לבחור את הערכים. ייתכן שהשדה נעול.');return;}
      if(p.revision!==self.pasteRevision||self.pasteInput!==p.text)return;
      self.pasteOpen=false;self.pastePreview=null;self.pasteInput='';
      self.error='';
      return Promise.resolve(model.getLayout()).then(function(layout){
        if(valid()&&layout&&layout.qListObject)self.consumeList(layout.qListObject,true);
        if(valid())self.renderContent();
      });
    }).catch(function(){if(valid())self.setError('בחירת הרשימה נכשלה.');}).then(function(){if(currentSession(self,model,stamp)){self.selectionBusy=false;self.updatePossibleButton();}});
  };
  Controller.prototype.setDateMode=function(mode){
    if(this.dateBusy||['range','single','year'].indexOf(mode)<0||mode===this.dateMode)return;
    var previous=this.dateMode;
    this.dateMode=mode;if(this.session)this.error="";
    this.calendarView=mode==='year'?'years':'days';
    // Merely visiting the year grid preserves the previous draft.
    if(mode==='single'){
      if(previous==='year'&&selectedYear(this)){this.dateStart="";this.dateRawStart=null;}
      this.dateEnd="";this.dateRawEnd=null;
    }
    this.calendarTarget=mode==='range'&&this.dateStart&&!this.dateEnd?'end':'start';
    this.calendarMonth=this.dateStart||this.calendarMonth;
    this.repaintDate('[data-mode="'+mode+'"]');
  };
  Controller.prototype.repaintDate=function(selector,preserveScroll){
    var offset=preserveScroll&&this.valuePopup?this.valuePopup.scrollTop:0;
    this.renderContent();
    if(offset&&this.valuePopup)this.valuePopup.scrollTop=offset;
    var el=this.valuePopup&&this.valuePopup.querySelector(selector);
    if(el&&el.focus)el.focus({preventScroll:true});
  };
  Controller.prototype.setCalendarDate=function(iso){
    if(this.dateMode==='year'||this.dateBusy)return;
    if(!Number.isFinite(qlikDateNumber(iso)))return;
    if(this.session)this.error="";
    if(this.dateMode==='range'&&this.calendarTarget==='end'){
      if(this.dateStart&&iso<this.dateStart){this.dateEnd=this.dateStart;this.dateStart=iso;this.dateRawStart=null;}
      else this.dateEnd=iso;
      this.dateRawEnd=null;this.calendarTarget=this.dateStart?'start':'edit-start';
    }else{
      this.dateStart=iso;this.dateRawStart=null;
      if(this.dateMode==='single'||this.calendarTarget!=='edit-start'){this.dateEnd="";this.dateRawEnd=null;}
      this.calendarTarget=this.dateMode==='range'&&!this.dateEnd?'end':'start';
    }
    this.calendarMonth=iso;this.calendarView="days";
    this.repaintDate('[data-date="'+iso+'"]',true);
  };
  // Calendar-only repaint: never replace the focused date input while typing.
  Controller.prototype.renderCalendar=function(focusSelector){
    var node=this.valuePopup&&this.valuePopup.querySelector('.fh-calendar');if(!node)return;
    var p=(this.calendarMonth||this.dateStart||isoLocalDay(new Date())).split('-').map(Number);
    node.outerHTML=monthCalendarHtml(p[0],p[1],this.dateStart,this.dateMode!=='single'?this.dateEnd:'',this.calendarView,this.dateMode==='year',isEn(this)?'en':'he');
    if(focusSelector){var focus=this.valuePopup.querySelector(focusSelector);if(focus&&!focus.disabled)focus.focus({preventScroll:true});}
  };
  Controller.prototype.moveCalendar=function(delta){
    var p=(this.calendarMonth||this.dateStart||isoLocalDay(new Date())).split('-').map(Number);
    var step=this.calendarView==='years'?120:this.calendarView==='months'?12:1;
    var index=Math.max(1200,Math.min(9999*12+11,p[0]*12+p[1]-1+delta*step));
    this.calendarMonth=isoFromParts(Math.floor(index/12),index%12+1,1);
    this.renderCalendar('[data-action="calendar-'+(delta<0?'prev':'next')+'"]');
  };
  Controller.prototype.calendarUp=function(){
    if(this.calendarView==='years')return;
    this.calendarView=this.calendarView==='months'?'years':'months';
    this.renderCalendar('.fh-calendar-period.is-current');
  };
  Controller.prototype.chooseCalendarPeriod=function(kind,value){
    var p=(this.calendarMonth||this.dateStart||isoLocalDay(new Date())).split('-').map(Number);
    if(!Number.isInteger(value)||this.dateBusy)return;
    if(this.dateMode==='year'){
      if(kind==='year')this.setDatePeriod(fullYear(value),'[data-action="calendar-year"][data-value="'+value+'"]');
      return;
    }
    if(kind==='year'&&value>=100&&value<=9999){p[0]=value;this.calendarView='months';}
    else if(kind==='month'&&value>=1&&value<=12){p[1]=value;this.calendarView='days';}
    else return;
    this.calendarMonth=isoFromParts(p[0],p[1],1);
    this.renderCalendar(this.calendarView==='months'?'.fh-calendar-period.is-current':'[data-action="calendar-up"]');
  };
  Controller.prototype.selectDateShortcut=function(name){
    this.setDatePeriod(dateShortcut(name,new Date()),'[data-shortcut="'+name+'"]');
  };
  Controller.prototype.setDatePeriod=function(v,focus){
    if(!v||this.dateBusy)return;
    if(this.session)this.error="";
    this.dateMode=v.mode;this.dateStart=v.start;this.dateEnd=v.end;
    this.dateRawStart=null;this.dateRawEnd=null;this.calendarMonth=v.start;
    this.calendarView=v.mode==='year'?'years':'days';
    this.calendarTarget='start';this.repaintDate(focus);
    if(this.valuePopup&&this.valuePopup.classList.contains('fh-short-panel')&&v.mode==='year'){
      this.valuePopup.scrollTop=this.valuePopup.scrollHeight;
    }
  };
  Controller.prototype.applyDate=function(){
    if(this.dateBusy)return;
    if(this.dateMode==='year'&&!selectedYear(this)){this.setError('בחרו שנה');return;}
    var f=this.findFilter(this.activeId),model=this.session,self=this,stamp=this.generation;
    if(!model||!f||listBlocked(this)||this.selectionBusy)return;
    if(this.selectedByField[f.field]&&this.selectedByField[f.field].locked){
      this.setError('לא ניתן לשנות בחירה בשדה נעול.');return;
    }
    var start=qlikDateNumber(this.dateStart),end=this.dateMode==='single'?start:qlikDateNumber(this.dateEnd);
    if(!Number.isFinite(start)||!Number.isFinite(end)||start>end){this.setError('יש לבחור תאריך התחלה וסיום תקינים.');return;}
    if(end-start>1096){this.setError('טווח התאריכים מוגבל ל־3 שנים בכל בחירה.');return;}
    var query=this.searchRevision,mode=this.dateMode,fieldId=this.activeId,resetting=false;
    function valid(){
      return currentSession(self,model,stamp)&&self.searchRevision===query&&self.activeId===fieldId&&
        self.findFilter(fieldId)&&self.dateMode===mode&&qlikDateNumber(self.dateStart)===start&&
        (mode==='single'||qlikDateNumber(self.dateEnd)===end);
    }
    invalidatePage(this);this.pastePreview=null;this.dateBusy=true;this.error='';this.renderContent();
    return Promise.resolve().then(async function(){
      if(!valid())throw Error('STALE');
      if(self.valueSearch&&self.options.searchMode==='engine'){
        resetting=true;
        var response=await model.abortListObjectSearch('/qListObjectDef');
        if(response===false||response&&response.qSuccess===false)throw Error('Reset refused');
      }
      if(!currentSession(self,model,stamp)||self.searchRevision!==query)throw Error('STALE');
      var fresh=await model.getLayout();
      if(!currentSession(self,model,stamp)||self.searchRevision!==query)throw Error('STALE');
      if(!fresh||!fresh.qListObject)throw Error('Missing list');
      if(resetting){
        self.valueSearch='';self.searchEngineFailed=false;self.consumeList(fresh.qListObject,true);
        resetting=false;
      }
      return fresh;
    }).then(function(layout){
      var count=Number(layout&&layout.qListObject&&layout.qListObject.qSize&&layout.qListObject.qSize.qcy||0);
      return self.readAllListRows(model,count,self.options.dateScanLimit,valid);
    }).then(function(rows){
      if(!valid())return;
      var result=dateCandidates(rows,start,end);
      if(result.error){self.setError(result.error);return;}
      if(!result.elements.length){self.setError('לא נמצאו תאריכים בטווח שנבחר.');return;}
      if(result.elements.length>4000){self.setError('נמצאו יותר מ־4000 ערכי תאריך. יש לצמצם את הטווח.');return;}
      return Promise.resolve(model.selectListObjectValues('/qListObjectDef',result.elements,false)).then(function(result){
        if(!currentSession(self,model,stamp)||self.searchRevision!==query)return;
        if(result===false||result&&result.qSuccess===false){self.setError('בחירת התאריך נכשלה: ייתכן שהשדה נעול.');return;}
        self.appliedDateField=self.selectedByField[f.field]?null:f.field;
        return Promise.resolve(model.getLayout()).then(function(layout){
          if(currentSession(self,model,stamp)&&self.searchRevision===query&&layout&&layout.qListObject)self.consumeList(layout.qListObject,true);
        });
      });
    }).catch(function(e){
      if(!currentSession(self,model,stamp)||self.searchRevision!==query)return;
      if(resetting){self.searchRetry=true;self.valueSearch='';}
      if(!valid())return;
      var msg=e&&e.message==='TOO_MANY_DISTINCT_VALUES'?'יש יותר מדי תאריכים ייחודיים. השתמשו בחיפוש או במסנן נוסף.':'לא ניתן להשלים את בחירת התאריכים.';
      self.setError(msg);
    }).then(function(){if(currentSession(self,model,stamp)){self.dateBusy=false;self.renderContent();}});
  };
  Controller.prototype.drawerAlert=function(message,deferSize){
    this.drawerMessage=message||'';
    var box=this.dialog&&this.dialog.querySelector('[data-role="drawer-alert"]');
    if(!box)return;
    box.hidden=!this.drawerMessage;
    box.querySelector('span').textContent=this.drawerMessage;
    if(!deferSize&&this.open&&this.options.dpDrawerHeightMode==='fit'){this.positionPopover();if(this.activeId)this.positionValuePopup();}
  };
  Controller.prototype.setError=function(msg){
    this.error=String(msg||'');
    if(this.open){if(this.activeId)this.renderContent();else this.drawerAlert(this.error);}
  };
  // One generation per filter, one revision per query and one per result set.
  // The engine may deliver replies after a new popup or a new query has opened.
  function currentSession(c,model,stamp){
    return !c.destroyed&&c.session===model&&c.generation===stamp;
  }
  function invalidatePage(c){
    c.pageRevision=(c.pageRevision||0)+1;
    c.pageLoading=false;
    c.paintGesture=null;
  }
  function newSearch(c){
    invalidatePage(c);
    if(c.timer){clearTimeout(c.timer);c.timer=null;}
    c.searchRevision=(c.searchRevision||0)+1;
    c.searchResetPending=true;
    c.searchRetry=false;
    c.pastePreview=null;
    var apply=c.valuePopup&&c.valuePopup.querySelector('[data-action="paste-apply"]');
    if(apply)apply.disabled=true;
    var summary=c.valuePopup&&c.valuePopup.querySelector('[data-role="paste-preview"]');
    if(summary)summary.textContent='יש לבדוק מחדש את הרשימה לפני בחירה.';
    c.pasteRevision=(c.pasteRevision||0)+1;
    c.updatePossibleButton();
    c.renderValues();
    return c.searchRevision;
  }
  function listBlocked(c){
    return c.loading||c.searchResetPending||c.searchRetry||c.pasteBusy||c.dateBusy||!!c.clearTask;
  }
  Controller.prototype.releaseList=function(){
    this.generation++;
    this.selectionBusy=false;this.searchRetry=false;this.pasteBusy=false;
    this.pastePreview=null;this.paintGesture=null;
    if(this.timer){clearTimeout(this.timer);this.timer=null;}
    this.dateBusy=false;this.searchResetPending=false;
    this.pageLoading=false;
    this.values=[];this.total=0;this.hasMore=false;
    var model=this.session;
    this.session=null;this.sessionId=null;this.sessionField=null;this.rawOffset=0;
    core.releaseListModel(this.app,model);
  };
  Controller.prototype.activate=function(id){
    if(this.hiddenForViewer)return;
    var filter=this.findFilter(id);if(!filter)return;
    // Clicking the same blue filter row closes its small value popup.
    if(this.activeId===id){this.closeValuePopup();return;}
    this.releaseList();
    this.drawerAlert('');
    this.activeId=id;this.renderPins();this.valueSearch="";this.error="";this.loading=true;this.searchEngineFailed=false;
    this.pasteOpen=false;this.pasteInput="";this.pastePreview=null;this.pasteBusy=false;
    initializeCalendar(this);
    if(filter.source==="pending"){
      this.loading=false;
      this.error=this.nativeLoadError||"הגדרות השדה עדיין נטענות ממודל Qlik. נסה שוב בעוד רגע.";
      this.renderGroupNav();this.renderContent();this.showValuePopup();return;
    }
    if(filter.source==="expression" && filter.field.charAt(0)!=="="){
      this.loading=false;this.error="ביטוי מחושב חייב להתחיל בסימן = (לדוגמה: =Year([תאריך])).";
      this.renderGroupNav();this.renderContent();this.showValuePopup();return;
    }
    this.renderGroupNav();this.renderContent();this.showValuePopup();
    var self=this,stamp=this.generation;
    try {
      Promise.resolve(this.app.createList(qListDef(filter,this.options),function(reply){
        if(self.destroyed||stamp!==self.generation)return;
        if((!self.session||!self.searchResetPending)&&!self.searchRetry&&!self.pasteBusy)
          self.consumeList(reply && reply.qListObject, true);
      })).then(function(model){
        if(self.destroyed||stamp!==self.generation){
          core.releaseListModel(self.app,model);
          return;
        }
        self.session=model;
        self.sessionId=core.sessionListId(model);
        self.sessionField=filter.field;
        self.updatePossibleButton();
        if(self.valueSearch||self.searchResetPending)self.searchValue(self.valueSearch);
      }).catch(function(){if(stamp!==self.generation)return;self.loading=false;self.setError("טעינת הערכים נכשלה. בדקו ששם השדה מוגדר במודל הנתונים.");});
    } catch(err){this.loading=false;this.setError("לא ניתן לפתוח את השדה. בדקו את שמו בהגדרות.");}
  };
  Controller.prototype.consumeList=function(list,reset){
    if(!list)return;
    var matrix=(list.qDataPages||[]).reduce(function(all,page){return all.concat(page.qMatrix||[]);},[]);
    var rows=fieldStates(matrix.map(function(row){return row[0]||{};}));
    if(reset){invalidatePage(this);this.values=rows;}
    else this.values=this.values.concat(rows);
    // qTop counts raw matrix rows, including nonselectable Qlik elements.
    this.rawOffset=(reset?0:(this.rawOffset||0))+matrix.length;
    this.total=Number(list.qSize&&list.qSize.qcy!=null?list.qSize.qcy:this.rawOffset);
    this.hasMore=this.rawOffset<this.total&&this.values.length<this.currentValueLimit();
    this.loading=false;
    this.error="";
    if(this.open&&this.activeId){
      var oldError=this.valuePopup&&this.valuePopup.querySelector('[data-role="list-error"]');
      if(oldError)oldError.remove();
      this.renderValues();
    }
  };
  Controller.prototype.currentValueLimit=function(){return this.options.maxVisible;};
  Controller.prototype.loadMore=function(){
    var self=this,model=this.session;
    if(!model||this.pageLoading||!this.hasMore||listBlocked(this))return;
    var stamp=this.generation,top=this.rawOffset,rev=this.pageRevision;
    var pageSize=Math.min(this.options.pageSize,this.total-top,this.currentValueLimit()-this.values.length);
    if(!Number.isInteger(top)||!(pageSize>0))return;
    function currentPage(){return currentSession(self,model,stamp)&&self.pageRevision===rev&&self.rawOffset===top;}
    this.pageLoading=true;this.renderValues();
    return Promise.resolve().then(function(){
      if(currentPage())return model.getListObjectData('/qListObjectDef',[{qTop:top,qLeft:0,qHeight:pageSize,qWidth:1}]);
    }).then(function(pages){
      if(!currentPage())return;
      var rows=[];
      for(var page of pages||[]){
        if(page.qArea&&page.qArea.qTop!=null&&page.qArea.qTop!==top+rows.length)throw Error('Unexpected page');
        if(!Array.isArray(page.qMatrix))throw Error('Missing rows');
        rows=rows.concat(page.qMatrix);
      }
      if(!rows.length||rows.length>pageSize)throw Error('Unexpected page size');
      var incoming=fieldStates(rows.map(function(row){return row[0]||{};}));
      self.values=self.values.concat(incoming);
      self.rawOffset=top+rows.length;
      self.hasMore=self.rawOffset<self.total&&self.values.length<self.currentValueLimit();
      self.pageLoading=false;
      if(self.error){self.error='';self.renderContent();}else self.renderValues();
    }).catch(function(){if(!currentPage())return;self.pageLoading=false;self.setError("טעינת ערכים נוספים נכשלה. לחצו על הצג עוד ערכים כדי לנסות שוב.");});
  };
  Controller.prototype.searchValue=function(text){
    var self=this,model=this.session,stamp=this.generation;
    this.valueSearch=text;
    var rev=newSearch(this);
    if(!model)return;
    function current(){return currentSession(self,model,stamp)&&rev===self.searchRevision;}
    function finish(){
      self.searchResetPending=false;self.searchRetry=false;self.loading=false;
      self.searchEngineFailed=false;
    }
    if(this.options.searchMode==='local'||this.options.searchMode==='folded'||typeof model.searchListObjectFor!=='function'&&text.trim()){
      finish();this.searchEngineFailed=!!text.trim();this.renderValues();return;
    }
    var clearing=!text.trim();
    this.loading=true;
    return Promise.resolve().then(function(){
      if(!current())return;
      if(clearing){
        if(typeof model.abortListObjectSearch==='function')return model.abortListObjectSearch('/qListObjectDef');
        if(typeof model.searchListObjectFor!=='function')return;
        throw Error('Search reset unavailable');
      }
      return model.searchListObjectFor('/qListObjectDef',text);
    }).then(function(result){
      if(!current())return;
      if(result===false||result&&result.qSuccess===false)throw Error('Search refused');
      return model.getLayout();
    }).then(function(layout){
      if(!current())return;
      if(!layout||!layout.qListObject)throw Error('Missing search results');
      finish();self.consumeList(layout.qListObject,true);
    }).catch(function(){
      if(!current())return;
      finish();self.searchRetry=true;self.renderValues();self.updatePossibleButton();
    });
  };
  // Native-like mouse paint: accumulate every row crossed, send one Engine
  // selection request on pointerup. This avoids updating Qlik on each hover.
  Controller.prototype.handlePaintStart=function(e){
    if(listBlocked(this)||!this.options.paintMultiSelect||!this.activeId||!this.session||this.selectionBusy||e.pointerType==="touch"||e.button!==0)return;
    var row=e.target.closest('[data-action="select-value"]');
    if(!row||!this.valuePopup.contains(row)||row.disabled)return;
    var filter=this.findFilter(this.activeId);
    if(!filter)return;
    var elem=Number(row.getAttribute('data-elem'));
    var first=this.values.find(function(v){return v.element===elem;});
    if(!first||isQlikLocked(first.state))return;
    var mode=filter.selection==='auto'?this.options.defaultSelection:filter.selection;
    // Single-select fields keep familiar click behavior, never paint multiple.
    if(mode==='single'||replaceOnly(this,filter)||matrixType(filter))return;
    this.paintGesture={pointerId:e.pointerId,fieldId:this.activeId,elements:new Set([elem]),targetSelected:!isQlikSelected(first.state),lastRow:row};
    e.preventDefault();
    this.updatePaintPreview();
  };
  Controller.prototype.handlePaintMove=function(e){
    var gesture=this.paintGesture;
    if(!gesture||gesture.pointerId!==e.pointerId||!this.activeId||this.activeId!==gesture.fieldId)return;
    var t=document.elementFromPoint(e.clientX,e.clientY);
    var row=(t&&t.closest('[data-action="select-value"]')) || e.target.closest('[data-action="select-value"]');
    if(!row||!this.valuePopup.contains(row)||row.disabled)return;
    var old=gesture.lastRow;
    var current=Number(row.getAttribute('data-elem'));
    if(!Number.isInteger(current))return;
    if(old && old!==row){
      // A fast pointer can skip intermediate pointerover events. Include all
      // visible rows between its previous and current position.
      var list=Array.from(this.valuePopup.querySelectorAll('.fh-value[data-elem]'));
      var from=list.indexOf(old),to=list.indexOf(row);
      if(from>=0&&to>=0){for(var i=Math.min(from,to);i<=Math.max(from,to);i++){
        if(!list[i].disabled)gesture.elements.add(Number(list[i].getAttribute('data-elem')));
      }}
    }
    gesture.elements.add(current);gesture.lastRow=row;
    this.updatePaintPreview();
  };
  Controller.prototype.updatePaintPreview=function(){
    var gesture=this.paintGesture;if(!gesture)return;
    this.valuePopup.querySelectorAll('.fh-value[data-elem]').forEach(function(row){
      var marked=gesture.elements.has(Number(row.getAttribute('data-elem')));
      row.classList.toggle('fh-paint-add',marked&&gesture.targetSelected);
      row.classList.toggle('fh-paint-remove',marked&&!gesture.targetSelected);
    });
  };
  Controller.prototype.handlePaintEnd=function(e){
    var gesture=this.paintGesture;
    if(!gesture||gesture.pointerId!==e.pointerId)return;
    this.paintGesture=null;
    this.valuePopup.querySelectorAll('.fh-paint-add,.fh-paint-remove').forEach(function(row){row.classList.remove('fh-paint-add','fh-paint-remove');});
    if(e.type==='pointercancel'||listBlocked(this))return;
    var elem=gesture.lastRow&&Number(gesture.lastRow.getAttribute('data-elem'));
    this.suppressClickElem=Number.isInteger(elem)?elem:null;
    var self=this;
    setTimeout(function(){self.suppressClickElem=null;},0);
    this.commitPaint(gesture);
  };
  Controller.prototype.commitPaint=function(gesture){
    var elems=paintCandidates(gesture,this.values);
    if(replaceOnly(this,this.findFilter(this.activeId))||listBlocked(this)||!elems.length||!this.session||this.selectionBusy||gesture.fieldId!==this.activeId)return;
    var self=this,model=this.session,stamp=this.generation,rev=this.searchRevision;
    this.selectionBusy=true;
    return Promise.resolve().then(function(){
      if(currentSession(self,model,stamp)&&rev===self.searchRevision)return model.selectListObjectValues('/qListObjectDef',elems,true);
    }).then(function(reply){
      if(!currentSession(self,model,stamp)||rev!==self.searchRevision)return;
      if(reply===false||reply&&reply.qSuccess===false)self.setError('לא ניתן לבחור את הערכים. ייתכן שהשדה נעול.');
      else if(self.options.closeOnSelect)self.closeValuePopup();
      else if(model.getLayout) return Promise.resolve(model.getLayout()).then(function(layout){
        if(rev===self.searchRevision&&stamp===self.generation&&layout&&layout.qListObject)self.consumeList(layout.qListObject,true);
      });
    }).catch(function(){if(rev===self.searchRevision&&stamp===self.generation)self.setError('בחירת הערכים נכשלה.');}).then(function(){if(currentSession(self,model,stamp)){self.selectionBusy=false;self.updatePossibleButton();}});
  };
  Controller.prototype.canSelectPossible=function(){
    var f=this.findFilter(this.activeId),model=this.session,selected=f&&this.selectedByField[f.field];
    return !!(!this.clearTask&&this.options.showSelectPossible&&f&&f.source!=='pending'&&!replaceOnly(this,f)&&model&&typeof model.selectListObjectPossible==='function'&&!this.loading&&!this.selectionBusy&&!this.pasteBusy&&!this.dateBusy&&!this.valueSearch&&!this.searchResetPending&&!this.searchRetry&&!(selected&&selected.locked));
  };
  Controller.prototype.updatePossibleButton=function(){
    var button=this.valuePopup&&this.valuePopup.querySelector('[data-action="select-possible"]');
    if(button)button.disabled=!this.canSelectPossible();
    else this.refreshDateFooter();
    this.updateLockActions();
  };
  Controller.prototype.selectPossible=function(){
    if(!this.canSelectPossible())return Promise.resolve(false);
    var self=this,model=this.session,stamp=this.generation;var search=self.searchRevision;
    function valid(){return currentSession(self,model,stamp)&&search===self.searchRevision;}
    this.selectionBusy=true;this.updatePossibleButton();
    return Promise.resolve().then(function(){if(!valid())return false;return model.selectListObjectPossible('/qListObjectDef',false);}).then(function(reply){
      if(!valid())return false;
      if(reply===false||reply&&reply.qSuccess===false)throw Error('Selection refused');
      if(self.options.closeOnSelect)self.closeValuePopup();
      else if(typeof model.getLayout==='function')return Promise.resolve(model.getLayout()).then(function(layout){if(valid()&&layout&&layout.qListObject)self.consumeList(layout.qListObject,true);return true;});
      return true;
    }).catch(function(){if(valid())self.setError('לא ניתן לבחור את הערכים האפשריים. ייתכן שהשדה נעול.');return false;}).then(function(ok){if(currentSession(self,model,stamp)){self.selectionBusy=false;self.updatePossibleButton();}return ok;});
  };
  Controller.prototype.selectValue=function(elem){
    var filter=this.findFilter(this.activeId),self=this;
    if(!filter||!this.session||this.selectionBusy||listBlocked(this)||!Number.isInteger(elem)||elem<0)return;
    var toggle=!replaceOnly(this,filter);
    var current=this.selectedByField?.[filter.field];
    if(current?.locked||this.values.some(function(v){return isQlikLocked(v.state)||(!toggle&&v.element===elem&&isQlikSelected(v.state));}))return;
    var model=this.session,stamp=this.generation,rev=this.searchRevision;
    function valid(){return currentSession(self,model,stamp)&&self.searchRevision===rev;}
    this.selectionBusy=true;this.updatePossibleButton();
    return Promise.resolve().then(function(){
      if(valid())return model.selectListObjectValues("/qListObjectDef",[elem],toggle);
    }).then(function(reply){
      if(!valid())return;
      if(reply===false||reply&&reply.qSuccess===false) self.setError("לא ניתן לבחור את הערך. ייתכן שהשדה נעול.");
      else if(self.options.closeOnSelect)self.closeValuePopup();
    }).catch(function(){if(valid())self.setError("בחירת הערך נכשלה. נסו שוב.");})
      .then(function(){if(currentSession(self,model,stamp)){self.selectionBusy=false;self.updatePossibleButton();}});
  };
  function syncCalendarSelection(controller,previous){
    if(!controller.open||!controller.activeId)return;
    var f=controller.findFilter(controller.activeId);
    if(!isCalendar(controller,f))return;
    var old=previous[f.field],selected=controller.selectedByField[f.field];
    if(!old&&!selected)return;
    controller.appliedDateField=null;
    if(old&&!selected&&!controller.dateBusy)resetDateInputs(controller);
    if(!!old!==!!selected||old&&selected&&old.locked!==selected.locked){
      // Keep a search or pasted list in place while editing values.
      if(!controller.dateShowValues)controller.renderContent();
      else controller.refreshDateHeader(f,selected);
    }
  }
  Controller.prototype.refreshDateHeader=function(f,selected){
    var actions=this.valuePopup&&this.valuePopup.querySelector('.fh-value-popup-actions');
    if(!actions)return;
    var clear=actions.querySelector('[data-action="clear-field"]');
    if(clear)clear.remove();
    if(canErase(this,f,selected)){
      var close=actions.querySelector('[data-action="close-values"]');
      if(close)close.insertAdjacentHTML('beforebegin',popupEraseButton(f));
    }
  };
  function popupEraseButton(f,en){
    var lbl=en?'Clear field selections':'ניקוי בחירות בשדה';
    return '<button type="button" class="fh-icon-button" data-action="clear-field" data-field="'+escapeHtml(f.field)+'" title="'+lbl+'" aria-label="'+lbl+'">'+icon("clear")+'</button>';
  }
  function stateFieldHandle(app,name,stateName){
    return stateName&&stateName!=='$'?app.field(name,stateName):app.field(name);
  }
  function clearStateAll(app,stateName){
    return stateName&&stateName!=='$'?app.clearAll(false,stateName):app.clearAll();
  }
  function checkClearResult(result){
    if(result===false||result&&result.qSuccess===false)throw Error('Clear refused');
  }
  async function clearDateSelection(controller,f,selection){
    var stamp=controller.generation;
    var current=controller.findFilter(controller.activeId);
    var active=current&&current.field===f.field;
    var model=active&&controller.session;
    var temporary=null;
    if(controller.destroyed||selection.locked||controller.clearingField)return false;
    if(active&&(controller.selectionBusy||controller.dateBusy||controller.pasteBusy))return false;
    controller.clearingField=f.field;
    if(active)controller.selectionBusy=true;
    try{
      if(selection.clearName&&(filterIsPhysical(f)||selection.clearName===dateAlias(f))){
        checkClearResult(await stateFieldHandle(controller.app,selection.clearName,controller.stateName).clear());
      }else{
        // Resolve a calculated date through the same one-dimensional Qlik list as selection.
        if(!model||typeof model.clearSelections!=='function'){
          temporary=await controller.app.createList(qListDef(f,controller.options),function(){});
          model=temporary;
        }
        if(!model||typeof model.clearSelections!=='function')throw Error('Date list unavailable');
        if(controller.destroyed||controller.generation!==stamp)return false;
        var latest=controller.selectedByField[f.field];
        if(latest&&latest.locked)return false;
        checkClearResult(await model.clearSelections('/qListObjectDef',[0]));
      }
      if(controller.destroyed||controller.generation!==stamp)return true;
      // Only retire the exact selection snapshot cleared by this request.
      if(controller.selectedByField[f.field]===selection){
        delete controller.selectedByField[f.field];
        controller.renderCompact();
        if(controller.open){controller.renderGroupNav();controller.updateHeader();}
      }
      if(active){
        resetDateInputs(controller);
        controller.appliedDateField=null;
        controller.error='';
      }
      return true;
    }catch(error){
      if(!controller.destroyed&&controller.generation===stamp)
        controller.setError('ניקוי בחירת התאריך נכשל. בדקו אם השדה נעול.');
      return false;
    }finally{
      var id=temporary&&(temporary.id||temporary.qInfo&&temporary.qInfo.qId||temporary.layout&&temporary.layout.qInfo&&temporary.layout.qInfo.qId);
      if(id)try{await controller.app.destroySessionObject(id);}catch(ignore){}
      controller.clearingField=null;
      if(active&&!controller.destroyed&&controller.generation===stamp){
        controller.selectionBusy=false;
        controller.renderContent();
        controller.updatePossibleButton();
      }
    }
  }
  // Serialize clears. Two clicks must not run two overlapping chains on the same fields.
  function runClear(c,key,operation,onError){
    if(c.clearTask)return key===c.clearKey?c.clearTask:Promise.resolve(false);
    if(c.destroyed||c.dateBusy||c.pasteBusy||c.selectionBusy)return Promise.resolve(false);
    c.drawerAlert('');
    c.clearKey=key;
    var stamp=c.generation;
    c.clearTask=Promise.resolve().then(function(){
      if(c.destroyed||stamp!==c.generation)return false;
      return operation();
    }).catch(function(){
      if(!c.destroyed&&stamp===c.generation){if(onError)onError();else c.setError('ניקוי הבחירות נכשל.');}
      return false;
    }).finally(function(){
      c.clearTask=null;c.clearKey=null;
      if(!c.destroyed&&c.open)c.updateHeader();
    });
    if(c.open)c.updateHeader();
    return c.clearTask;
  }
  Controller.prototype.setSelectionLocks=function(unlock){
    var self=this,state=this.stateName||"$",app=this.app;
    if(!lockActionAvailable(this,unlock))return Promise.resolve(false);
    return runClear(this,unlock?"unlock-selections":"lock-selections",async function(){
      if(self.app!==app||(self.stateName||"$")!==state)return false;
      var result=await app[unlock?"unlockAll":"lockAll"](state);
      if(result===false||result&&result.qSuccess===false)throw Error("Lock operation refused");
      // The live Qlik selection object is authoritative. Do not simulate locks.
      return true;
    },function(){
      self.drawerAlert(unlock?tr(self,"ביטול הנעילה נכשל. נסו שוב.","Could not unlock selections. Try again."):
        tr(self,"נעילת הבחירות נכשלה. נסו שוב.","Could not lock selections. Try again."));
    });
  };
  Controller.prototype.clearField=function(field){
    return runClear(this,'field:'+field,()=>this.clearOne(field));
  };
  Controller.prototype.clearOne=function(field){
    var configured=this.filters.find(function(f){return f.field===field&&filterVisible(f);});
    if(requiredField(this,configured))return Promise.resolve(false);
    if(isCalendar(this,configured)){
      var dateItem=dateSelection(this,configured);
      if(!canErase(this,configured,dateItem))return Promise.resolve(false);
      return clearDateSelection(this,configured,dateItem);
    }
    if(!filterIsPhysical(configured)){
      this.setError("ניקוי ישיר אינו זמין לממד מחושב. יש לנקות את שדה המקור ב־Qlik.");return Promise.resolve(false);
    }
    var selected=this.selectedByField[field];
    if(selected&&selected.locked){this.setError("לא ניתן לנקות שדה נעול.");return Promise.resolve(false);}
    if(!selected||!selected.clearName)return Promise.resolve(false);
    return Promise.resolve(stateFieldHandle(this.app,selected.clearName,this.stateName).clear()).then(function(result){checkClearResult(result);return true;});
  };
  Controller.prototype.clearAll=function(){
    return runClear(this,'scope',()=>this.clearScopeFields());
  };
  Controller.prototype.clearScopeFields=function(){
    var origin=this.generation;
    var o=this.options,self=this;
    // Clear immediately by design. Older saved confirmClear=true is intentionally ignored.
    if(o.clearScope==="all"){
      var stamp=this.generation,active=this.findFilter(this.activeId);
      var resetActive=isCalendar(this,active)&&canErase(this,active,dateSelection(this,active));
      try{return Promise.resolve(clearStateAll(this.app,this.stateName)).then(function(result){
        checkClearResult(result);
        if(resetActive&&!self.destroyed&&stamp===self.generation){
          resetDateInputs(self);self.appliedDateField=null;self.renderContent();
        }
        return true;
      });}
      catch(e){self.setError("ניקוי הבחירות נכשל.");return Promise.resolve(false);}
    }
    var fields=[],locked=0,computed=0;
    var seen=new Set();
    this.filters.forEach(function(f){
      if(o.clearScope!=='configured'&&!filterVisible(f))return;
      var item=self.selectedByField[f.field],key=selectionIdentity(f,item);
      if(!item||seen.has(key))return;seen.add(key);
      if(requiredField(self,f))return;
      if(item.locked){locked++;return;}
      if(isCalendar(self,f))fields.push({date:f,selection:item});
      else if(filterIsPhysical(f)&&item.clearName)fields.push({name:item.clearName});
      else computed++;
    });
    var successes=0,failures=0,chain=Promise.resolve();
    fields.forEach(function(item){
      chain=chain.then(async function(){
        if(self.destroyed)return;
        try{
          if(item.date){
            if(!await clearDateSelection(self,item.date,item.selection)){failures++;return;}
          }else checkClearResult(await stateFieldHandle(self.app,item.name,self.stateName).clear());
          successes++;
        }catch(error){failures++;}
      });
    });
    return chain.then(function(){
      if(self.destroyed||self.generation!==origin)return false;
      if(locked||computed||failures)self.setError((successes===0?'לא נוקו שדות. ':successes===1?'נוקה שדה אחד. ':'נוקו '+successes+' שדות. ')+(locked?'נעולים: '+locked+'. ':'')+(computed?'ממדים מחושבים לא נוקו: '+computed+'. ':'')+(failures?'שגיאות: '+failures+'.':''));
      return !locked&&!computed&&!failures;
    });
  };
  Controller.prototype.handleClick=function(e){
    if(this.options.dpToolbar&&isEditing()){if(this.open)this.closeModal(true);return;}
    this.refreshVisibility();
    if(this.hiddenForViewer)return;
    if(e.target && e.target.getAttribute && e.target.getAttribute('data-role')==='date-start')this.calendarTarget='edit-start';
    if(e.target && e.target.getAttribute && e.target.getAttribute('data-role')==='date-end')this.calendarTarget='end';
    var target=e.target.closest("[data-action]");if(!target||!this.ownsNode(target))return;
    var a=target.getAttribute("data-action");
    if((this.dateBusy||this.pasteBusy)&&/^(calendar-|date-|apply-date)/.test(a))return;
    if(a==="dismiss-alert"){this.drawerAlert("");return;}
    if(a==="open"){if(this.open)this.closeModal();else this.openModal();}
    else if(a==="close")this.closeModal();
    else if(a==="close-values")this.closeValuePopup();
    else if(a==="choose-filter")this.activate(target.getAttribute("data-id"));
    else if(a==="lock-selections"||a==="unlock-selections"){if(!target.disabled)this.setSelectionLocks(a==="unlock-selections");}
    else if(a==="active-only"){this.activeOnly=!this.activeOnly;this.renderGroupNav();}
    else if(a==="toggle-category"){
      this.pendingCategory="";
      var key=target.getAttribute("data-category");
      var was=Object.prototype.hasOwnProperty.call(this.categoryCollapsed,key)?this.categoryCollapsed[key]:this.options.categoryDefaultState==="collapsed";
      this.categoryCollapsed[key]=!was;
      if(this.activeId)this.closeValuePopup();
      this.renderGroupNav();
    }
    else if(a==="select-possible")this.selectPossible();
    else if(a==="select-value"){
      var element=parseInt(target.getAttribute("data-elem"),10);
      if(this.suppressClickElem===element){this.suppressClickElem=null;return;}
      if(!this.paintGesture)this.selectValue(element);
    }
    else if(a==="paste-toggle"){
      this.pasteRevision=(this.pasteRevision||0)+1;this.pasteOpen=!this.pasteOpen;this.pastePreview=null;this.renderContent();
    }
    else if(a==="paste-check")this.verifyPaste();
    else if(a==="paste-apply")this.applyPaste();
    else if(a==="date-mode")this.setDateMode(target.getAttribute('data-mode'));
    else if(a==="calendar-day")this.setCalendarDate(target.getAttribute('data-date'));
    else if(a==="calendar-up")this.calendarUp();
    else if(a==="calendar-year")this.chooseCalendarPeriod('year',Number(target.getAttribute('data-value')));
    else if(a==="calendar-month")this.chooseCalendarPeriod('month',Number(target.getAttribute('data-value')));
    else if(a==="calendar-prev")this.moveCalendar(-1);
    else if(a==="calendar-next")this.moveCalendar(1);
    else if(a==="date-shortcut")this.selectDateShortcut(target.getAttribute('data-shortcut'));
    else if(a==="date-view"){
      this.dateShowValues=target.getAttribute('data-view')==='values';
      this.renderContent();
    }
    else if(a==="date-reset"){
      var dateFilter=this.findFilter(this.activeId);
      if(!isCalendar(this,dateFilter)||this.selectionBusy||this.dateBusy)return;
      if(dateSelection(this,dateFilter))return this.clearField(dateFilter.field);
      resetDateInputs(this);this.error='';this.renderContent();
    }
    else if(a==="apply-date")this.applyDate();
    else if(a==="retry-search")this.searchValue(this.valueSearch);
    else if(a==="load-more")this.loadMore();
    else if(a==="clear-filter-search"){
      this.fieldSearch="";
      var fsInput=this.dialog&&this.dialog.querySelector('[data-role="filter-search"]');
      if(fsInput){fsInput.value="";fsInput.focus();}
      target.hidden=true;
      if(this.activeId)this.closeValuePopup();
      this.renderGroupNav();
    }
    else if(a==="clear-value-search"){
      var vsInput=this.valuePopup&&this.valuePopup.querySelector('[data-role="value-search"]');
      if(vsInput){vsInput.value="";vsInput.focus();}
      target.hidden=true;
      if(this.timer){clearTimeout(this.timer);this.timer=null;}
      this.searchValue("");
    }
    else if(a==="clear-field")return this.clearField(target.getAttribute("data-field"));
    else if(a==="clear-all")this.clearAll();
  };
  Controller.prototype.handleInput=function(e){
    var role=e.target && e.target.getAttribute("data-role"),self=this;
    if(role==="filter-search"){
      this.fieldSearch=e.target.value;
      var fsClear=e.target.parentNode&&e.target.parentNode.querySelector('[data-action="clear-filter-search"]');
      if(fsClear)fsClear.hidden=!this.fieldSearch;
      if(this.activeId)this.closeValuePopup();this.renderGroupNav();
    }else if(role==="paste-input"){
      this.pasteRevision=(this.pasteRevision||0)+1;this.pasteInput=e.target.value;this.pastePreview=null;
      var btn=this.valuePopup.querySelector('[data-action="paste-apply"]');if(btn)btn.disabled=true;
      var pre=this.valuePopup.querySelector('[data-role="paste-preview"]');if(pre)pre.textContent='יש לבדוק מחדש את הרשימה לפני בחירה.';
    }else if(role==="date-start"||role==="date-end"){
      var input=e.target,raw=input.value,pos=input.selectionStart;
      var digitsBefore=raw.slice(0,pos==null?raw.length:pos).replace(/[^0-9]/g,"").length;
      var pasted=e.inputType==='insertFromPaste'?parseHebrewDate(raw):'';
      var formatted=pasted?formatHebrewDate(pasted):maskDateInput(raw);
      if(pasted)digitsBefore=8;
      if(raw!==formatted){input.value=formatted;var caret=dateCaretPosition(formatted,digitsBefore);input.setSelectionRange(caret,caret);}
      var iso=parseHebrewDate(formatted),isEnd=role==='date-end';
      if(isEnd){this.dateRawEnd=formatted;this.dateEnd=iso;this.calendarTarget=iso?(this.dateStart?'start':'edit-start'):'end';}
      else{this.dateRawStart=formatted;this.dateStart=iso;this.calendarTarget=iso&&this.dateMode==='range'?'end':'start';}
      input.setAttribute('aria-invalid',String(formatted.length===10&&!iso));
      if(iso){this.calendarMonth=iso;this.calendarView='days';}
      this.renderCalendar();
      if(this.error&&this.session){this.error='';this.refreshDateFooter();}
    }else if(role==="value-search"){
      this.valueSearch=e.target.value;
      var vsClear=e.target.parentNode&&e.target.parentNode.querySelector('[data-action="clear-value-search"]');
      if(vsClear)vsClear.hidden=!this.valueSearch;
      var rev=newSearch(this),stamp=this.generation;
      this.timer=setTimeout(function(){
        if(!self.destroyed&&self.generation===stamp&&self.searchRevision===rev)self.searchValue(self.valueSearch);
      },240);
    }
  };
  Controller.prototype.handleKeydown=function(e){
    var input=e.target,role=input&&input.getAttribute&&input.getAttribute('data-role');
    if((role==='date-start'||role==='date-end')&&input.selectionStart===input.selectionEnd&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      var pos=input.selectionStart;
      if(e.key==='Backspace'&&pos>0&&input.value[pos-1]==='/')input.setSelectionRange(pos-1,pos-1);
      if(e.key==='Delete'&&input.value[pos]==='/')input.setSelectionRange(pos+1,pos+1);
      return;
    }
    var tile=input.closest&&input.closest('.fh-direct-grid button');
    if(tile&&this.valuePopup?.contains(tile)&&/^Arrow(Left|Right|Up|Down)$/.test(e.key)){
      var grid=tile.parentElement,tiles=Array.from(grid.children),idx=tiles.indexOf(tile);
      var style=getComputedStyle(grid),cols=style.gridTemplateColumns.split(' ').length;
      var delta=e.key==='ArrowDown'?cols:e.key==='ArrowUp'?-cols:(e.key==='ArrowRight'?1:-1)*(style.direction==='rtl'?-1:1);
      e.preventDefault();
      var dest=idx+delta;
      while(tiles[dest]?.disabled)dest+=delta;
      if(tiles[dest])tiles[dest].focus();
      else if(e.key==='ArrowUp')this.valuePopup.querySelector('[data-role="value-search"]')?.focus();
      return;
    }
    if(e.key==='ArrowDown'||e.key==='ArrowUp'||e.key==='Home'||e.key==='End'){
      if(this.valuePopup&&!this.valuePopup.hidden&&this.valuePopup.contains(input)){
        var vSearch=this.valuePopup.querySelector('[data-role="value-search"]');
        var vRows=Array.from(this.valuePopup.querySelectorAll('[data-action="select-value"]:not(:disabled)')).filter(function(n){return n.offsetParent!==null||n.getClientRects().length>0;});
        if(!vRows.length)return;
        if(input===vSearch){if(e.key==='ArrowDown'){e.preventDefault();vRows[0].focus();}return;}
        var vIdx=vRows.indexOf(input.closest&&input.closest('[data-action="select-value"]')||input);
        if(vIdx>=0){
          e.preventDefault();
          if(e.key==='Home')vRows[0].focus();
          else if(e.key==='End')vRows[vRows.length-1].focus();
          else if(e.key==='ArrowDown')vRows[Math.min(vRows.length-1,vIdx+1)].focus();
          else if(e.key==='ArrowUp'){if(vIdx===0&&vSearch)vSearch.focus();else vRows[Math.max(0,vIdx-1)].focus();}
        }
        return;
      }
      if(this.dialog&&!this.dialog.hidden&&this.dialog.contains(input)){
        var fSearch=this.dialog.querySelector('[data-role="filter-search"]');
        var fRows=Array.from(this.dialog.querySelectorAll('[data-action="toggle-category"],[data-action="choose-filter"]')).filter(function(n){return n.offsetParent!==null||n.getClientRects().length>0;});
        if(!fRows.length)return;
        if(input===fSearch){if(e.key==='ArrowDown'){e.preventDefault();fRows[0].focus();}return;}
        var fIdx=fRows.indexOf(input.closest&&input.closest('[data-action="toggle-category"],[data-action="choose-filter"]')||input);
        if(fIdx>=0){
          e.preventDefault();
          if(e.key==='Home')fRows[0].focus();
          else if(e.key==='End')fRows[fRows.length-1].focus();
          else if(e.key==='ArrowDown')fRows[Math.min(fRows.length-1,fIdx+1)].focus();
          else if(e.key==='ArrowUp'){if(fIdx===0&&fSearch)fSearch.focus();else fRows[Math.max(0,fIdx-1)].focus();}
        }
      }
    }
  };
  function cancelPropertyRefresh(controller){
    if(controller.propertyRefreshTimer!=null)clearTimeout(controller.propertyRefreshTimer);
    controller.propertyRefreshTimer=null;
  }
  Controller.prototype.destroy=function(){
    editingControllers.delete(this);
    cancelPropertyRefresh(this);
    if(this.destroyed)return;
    this.destroyed=true;this.paintGesture=null;if(this.timer)clearTimeout(this.timer);
    if(this.detachObserver){this.detachObserver.disconnect();this.detachObserver=null;}
    if(this.visibilityTimer!==null){this.visibilityTimer();this.visibilityTimer=null;}
    this.root.classList.remove("fh-viewer-hidden");
    this.closeModal();
    var self=this;
    [this.root,this.portal].forEach(function(host){if(!host)return;[self.localEvents,self.tipEvents].forEach(function(events){Object.keys(events||{}).forEach(function(k){host.removeEventListener(k,events[k]);});});});
    document.removeEventListener("pointerup",this.boundPaintEnd,true);
    document.removeEventListener("pointercancel",this.boundPaintEnd,true);
    document.removeEventListener("qlik-pro:drawer-open-v1",this.boundPeerDrawer);
    document.removeEventListener("pointerdown",this.boundOutside,true);
    document.removeEventListener("keydown",this.boundKeys,true);
    if(this.unwatchViewport){this.unwatchViewport();this.unwatchViewport=null;}
    if(this.dialog && this.dialog.parentNode)this.dialog.parentNode.removeChild(this.dialog);
    if(this.valuePopup && this.valuePopup.parentNode)this.valuePopup.parentNode.removeChild(this.valuePopup);
    core.releaseListModel(this.app,this.selectionModel);this.selectionModel=null;
    if(this.portal)this.portal.remove();
    this.root.classList.remove("fh-floating-grid","fh-host","fh-dark","fh-condensed");
    this.root.innerHTML="";
  };
  function str(ref,label,def){return {ref:ref,type:"string",label:label,defaultValue:def===undefined?"":def};}
  function expr(ref,label,def){return {ref:ref,type:"string",label:label,expression:"optional",defaultValue:def===undefined?"":def};}
  function bool(ref,label,def){return {ref:ref,type:"boolean",component:"switch",label:label,defaultValue:!!def};}
  function num(ref,label,def,min,max){return {ref:ref,type:"integer",label:label,defaultValue:def,min:min,max:max};}
  function drop(ref,label,choices,def){return {ref:ref,type:"string",component:"dropdown",label:label,options:choices.map(function(x){return {value:x[0],label:x[1]};}),defaultValue:def};}
  function items(obj){return {type:"items",items:obj};}
  function explanation(label){return {component:"text",label:label};}
  function alignment(a){return ["left","center","right"].includes(a)?a:"";}
  function alignAttr(a){return alignment(a)?' style="--fh-filter-align:'+a+';text-align:'+a+'!important"':'';}
  function dimensionItems(){
    var controls={
        type:drop("type","Filter display",[["auto","Automatic (Qlik metadata)"],["list","Standard list"],["yearGrid","Year matrix · מטריצת שנים"],["monthGrid","Month matrix · מטריצת חודשים"],["date","Date picker"]],"auto"),
        forceSingle:bool("forceSingle","Replace selection on click",false),
        titleAlign:drop("titleAlign","Title alignment",[["inherit","Global setting"],["left","Left"],["center","Center"],["right","Right"]],"inherit"),
        valueAlign:drop("valueAlign","Values alignment",[["inherit","Automatic"],["left","Left"],["center","Center"],["right","Right"]],"inherit"),
        pinned:bool("pinned","Pin on sheet · הצמדה לגיליון",false),
        category:{ref:"category",type:"string",component:"dropdown",label:"Category (optional)",defaultValue:"",options:categoryOptions},
        categoryNew:{ref:"categoryNew",type:"string",label:"New category",defaultValue:"",show:function(row){return inlineSettings(row&&row.item||row).category===CREATE_CATEGORY;}},
        description:{ref:"description",type:"string",component:"textarea",label:"Tooltip (optional)",defaultValue:""},
        showCondition:Object.assign(expr("showCondition","Show condition (fx) — 0 hides the entire filter",""),{label:conditionPanelLabel}),

        sort:drop("sort","Sort values",[["auto","Automatic (default sort)"],["alphabetical","A–Z"],["alphabeticalDesc","Z–A"],["numericDesc","Newest / highest first"],["numericAsc","Oldest / lowest first"],["load","Load order"]],"auto")
    };
    var result={};
    Object.keys(controls).forEach(function(k){
      var name=fieldRefs[k];
      result[name]=Object.assign({},controls[k],{ref:'qDef.'+name});
    });
    return result;
  }
  var pp={type:"items",component:"accordion",items:{
    dimensions:{
      uses:"dimensions",label:"01 · Native dimensions / fx",min:0,max:30,items:dimensionItems()
    },
    perDimension:{type:"items",label:"02 · Field settings",items:{
      categoryMode:drop("filterHub.options.categoryMode","Display categories",[["auto","Automatic"],["flat","No groups"],["grouped","Headings"],["collapsible","Collapsible"]],"auto"),
      categoryDefaultState:drop("filterHub.options.categoryDefaultState","Initially",[["expanded","Expanded"],["collapsed","Collapsed"]],"expanded"),
      categoryTitleAlign:drop("filterHub.options.categoryTitleAlign","Heading alignment",[["center","Center"],["right","Right"],["left","Left"]],"center"),
      categoryStyle:drop("filterHub.options.categoryStyle","Heading style",[["neutral","Light"],["contrast","Dark"]],"neutral")
    }},
    behavior:Object.assign({label:"03 · Behavior"},items({
      visibility:drop("filterHub.options.visibility","Visibility",[["visible","Visible"],["editOnly","Hidden in analysis (edit only)"]],"visible"),
      visibilityHelp:explanation("Edit only: hides the filter button and panels in analysis mode."),
      closeOnSelect:bool("filterHub.options.closeOnSelect","Close after selection",false),
      showLockActions:bool("filterHub.options.showLockActions","Show lock / unlock selection buttons",true),
      paintMultiSelect:bool("filterHub.options.paintMultiSelect","Mouse drag selection",true),
      allowBulkPaste:bool("filterHub.options.allowBulkPaste","Paste multiple values",true),
      showSelectPossible:bool("filterHub.options.showSelectPossible","Select all possible values",true),
      enableDatePicker:bool("filterHub.options.enableDatePicker","Show calendar for date filters",true),
      dateHelp:explanation("Calendar uses numeric Qlik dates/timestamps. Disable to use lists only."),
      // No auto-open option: the filter list is always collapsed initially.

      clearScope:drop("filterHub.options.clearScope","Clear selections",[["visible","Visible filters only"],["configured","All configured filters (including hidden)"],["all","Entire application"]],defaults.clearScope),
    })),
    layout:Object.assign({label:"04 · Layout"},items({
      heading:str("filterHub.options.heading","Drawer heading","מרכז מסננים"),
      buttonText:str("filterHub.options.buttonText","Launcher label","מסננים"),
      launcherStyle:drop("filterHub.options.launcherStyle","Launcher style",[["filled","Navy button"],["outline","Outlined button"],["plain","Text & icon only (minimal)"]],"filled"),
      buttonSize:drop("filterHub.options.buttonSize","Launcher size",[["small","Small (28 px)"],["medium","Medium (36 px)"],["large","Large (46 px)"]],"medium"),
      launcherHelp:explanation("Grid mode: resize the Qlik object if needed."),
      showCount:bool("filterHub.options.showCount","Show active count",true),
      drawerEffect:drop("filterHub.options.drawerEffect","Drawer animation",[["slide","Slide from side"],["fade","Fade in"],["rise","Rise up"],["zoom","Subtle zoom"],["none","Instant"]],"slide"),
      valuePopupEffect:drop("filterHub.options.valuePopupEffect","Value popup opening effect",[["slide","Slide from drawer"],["fade","Fade in"],["rise","Rise up"],["zoom","Subtle zoom"],["none","Instant"]],"rise"),
      motionSpeed:drop("filterHub.options.motionSpeed","Animation speed",[["fast","Fast"],["normal","Normal"],["slow","Slow (preview)"]],"normal"),
      motionPolicy:drop("filterHub.options.motionPolicy","Animation policy",[["always","Always animate"],["system","Respect system preference"]],"always"),
      motionHelp:explanation("Example: Slide + Normal. Applies on open and close."),
      valuePopupPreset:drop("filterHub.options.valuePopupPreset","Value popup size",[["mini","Extra compact"],["compact","Compact (recommended)"],["comfortable","Comfortable"]],"compact"),
      popupHelp:explanation("Values open beside the drawer, aligned at the top."),
      valuePopupWidthMode:drop("filterHub.options.valuePopupWidthMode","Popup width mode",[["fit","Fit values (automatic)"],["fixed","Fixed width"]],"fit"),
      valuePopupWidth:num("filterHub.options.valuePopupWidth","Popup width / minimum (px) — 0 = preset",280,0,1200),
      valuePopupMaxWidth:num("filterHub.options.valuePopupMaxWidth","Maximum adaptive width (px)",480,240,1200),
      valuePopupHeight:num("filterHub.options.valuePopupHeight","Popup height (%) — 0 = original / 75 in fixed mode",75,0,100),
      valuePopupHeightMode:drop("filterHub.options.valuePopupHeightMode","Values popup height mode",[["fit","Fit content (automatic)"],["fixed","Fixed height"],["legacy","Original sizing"]],"fit"),
      valuePopupMaxHeight:num("filterHub.options.valuePopupMaxHeight","Maximum values popup height (%)",75,25,100),
      compactChrome:drop("filterHub.options.compactChrome","Filter panel spacing",[["compact","Compact"],["legacy","Original"]],"compact"),
      autoTruncatedTooltip:bool("filterHub.options.autoTruncatedTooltip","Tooltip for truncated text",true),
      tooltipFontSize:num("filterHub.options.tooltipFontSize","Tooltip font size (px) — 0 = automatic",13,0,28),
      tooltipMaxWidth:num("filterHub.options.tooltipMaxWidth","Tooltip max width (px) — 0 = automatic",280,0,800),
      tooltipPosition:drop("filterHub.options.tooltipPosition","Tooltip position",[["auto","Automatic"],["left","Left"],["right","Right"],["top","Above field"],["bottom","Below field"]],"auto"),
      tooltipHelp:explanation("Example: Below field. Moves if space is limited."),

    })),
    positioning:Object.assign({label:"05 · Positioning"},items({
      sheetScope:drop("filterHub.options.sheetScope","Sheet visibility",[["all","All linked sheets"],["single","Only selected sheet"],["hidden","Hidden on all sheets (edit only)"]],"all"),
      scopeSheetId:Object.assign(str("filterHub.options.scopeSheetId","Selected sheet ID",""),{show:function(d){return d.filterHub&&d.filterHub.options&&d.filterHub.options.sheetScope==="single";}}),
      useCurrentSheet:{component:"button",label:"Use current sheet",show:function(d){return d.filterHub&&d.filterHub.options&&d.filterHub.options.sheetScope==="single";},action:scopeUseCurrent("FilterHub","/filterHub/options")},
      scopeHelp:explanation("Use a Master visualization for one shared configuration. Link instances on all sheets."),
      deployLinked:{component:"button",label:"Deploy linked instances",action:scopeDeployAction("FilterHub")},
      triggerPlacement:drop("filterHub.options.triggerPlacement","Trigger placement",[["grid","In Qlik sheet grid"],["floating","Floating on screen"]],"floating"),
      floatingHorizontalAnchor:drop("filterHub.options.floatingHorizontalAnchor","Floating horizontal anchor",[["right","Right"],["left","Left"]],"right"),
      floatingVerticalAnchor:drop("filterHub.options.floatingVerticalAnchor","Floating vertical anchor",[["top","Top"],["bottom","Bottom"]],"top"),
      floatingHorizontalOffset:num("filterHub.options.floatingHorizontalOffset","Floating horizontal offset (px)",16,0,4000),
      floatingReference:drop("filterHub.options.floatingReference","Floating vertical reference",[["header","Below sheet header"],["viewport","Screen edge"]],"header"),
      floatingVerticalOffset:num("filterHub.options.floatingVerticalOffset","Floating vertical offset (px)",36,0,4000),
      floatingWidth:num("filterHub.options.floatingWidth","Floating width (px)",98,0,1000),
      floatingHeight:num("filterHub.options.floatingHeight","Floating height (px)",28,0,300),
      triggerHelp:explanation("Below header: top offset from header bottom. 0 width/height = auto size."),
      drawerPositionMode:drop("filterHub.options.drawerPositionMode","Drawer positioning",[["edge","Full height — right edge"],["custom","Custom position & height"]],"edge"),
      drawerWidth:num("filterHub.options.drawerWidth","Drawer width (px)",308,240,1200),
      drawerSide:drop("filterHub.options.drawerSide","Custom drawer horizontal anchor",[["right","Right"],["left","Left"]],"right"),
      drawerVerticalAnchor:drop("filterHub.options.drawerVerticalAnchor","Custom drawer vertical anchor",[["top","Top"],["bottom","Bottom"]],"top"),
      drawerHorizontalOffset:num("filterHub.options.drawerHorizontalOffset","Custom drawer horizontal offset (px)",0,0,4000),
      drawerVerticalOffset:num("filterHub.options.drawerVerticalOffset","Custom drawer vertical offset (px)",0,0,4000),
      drawerCustomHeight:num("filterHub.options.drawerCustomHeight","Custom drawer height (%)",69,15,100),
      drawerHelp:explanation("Drawer is independent of the trigger. Opening it closes Navigator Pro, if installed.")
    })),
    typography:Object.assign({label:"06 · Typography & colors"},items({
      buttonTextSize:num("filterHub.options.buttonTextSize","Launcher font size (px)",13,11,21),
      panelHeadingSize:num("filterHub.options.panelHeadingSize","Drawer heading font size (px)",15,13,28),
      filterNameFontSize:num("filterHub.options.filterNameFontSize","Filter name font size (px)",defaults.filterNameFontSize,12,22),
      filterTitleAlign:drop("filterHub.options.filterTitleAlign","Filter title alignment",[["right","Right (RTL default)"],["center","Centered"],["left","Left"]],"right"),
      valueTextSize:num("filterHub.options.valueTextSize","Value font size (px)",14,12,22),
      searchTextSize:num("filterHub.options.searchTextSize","Search text font size (px)",13,12,20),
      helperTextSize:num("filterHub.options.helperTextSize","Secondary text (px)",12,11,18),
      filterRowMinHeight:num("filterHub.options.filterRowMinHeight","Filter row height (px)",30,30,58),
      valueRowMinHeight:num("filterHub.options.valueRowMinHeight","Value row height (px)",30,30,60),
      accent:str("filterHub.options.accent","Primary / launcher color (HEX)",COLORS.navy),
      secondary:str("filterHub.options.secondary","Accent / focus color (HEX)",COLORS.sky),
      filterBackground:str("filterHub.options.filterBackground","Filter row background (HEX)","#BAD7E0"),
      textColor:str("filterHub.options.textColor","Main text color (HEX)","#17344A"),
      mutedColor:str("filterHub.options.mutedColor","Secondary text color (HEX)","#486176"),

    })),
    search:Object.assign({label:"07 · Search & performance"},items({
      bulkLimit:num("filterHub.options.bulkLimit","Paste limit",100,10,200),
      dateScanLimit:num("filterHub.options.dateScanLimit","Date scan limit",12000,1000,30000),
      searchMode:drop("filterHub.options.searchMode","Value search",[["engine","Qlik Engine search (recommended)"],["local","Loaded values — accents preserved"],["folded","Loaded values — ignore accents / nikud"]],"engine"),
      ignoreFilterDiacritics:bool("filterHub.options.ignoreFilterDiacritics","Ignore accents / nikud in filter names",true),
      searchHelp:explanation("Engine searches all values. Both local modes search loaded values only; use Load more for additional values."),
      showSearch:bool("filterHub.options.showSearch","Search filter names",true),
      pageSize:num("filterHub.options.pageSize","Page size",80,20,300),
      maxVisible:num("filterHub.options.maxVisible","Visible values limit",1500,100,10000),
      showExcluded:bool("filterHub.options.showExcluded","Show excluded values",true),
      showSelectedFirst:bool("filterHub.options.showSelectedFirst","Selected first",true),
      sortHelp:explanation("Selected first takes priority over value sorting. Field sort overrides the default."),
      defaultSort:drop("filterHub.options.defaultSort","Default sort",[["auto","Auto by field type"],["alphabetical","A–Z"],["alphabeticalDesc","Z–A"],["numericDesc","Newest / highest first"],["numericAsc","Oldest / lowest first"]],"auto")
    })),
    // Reuse Qlik Sense's native Appearance > General controls, notably Show titles.
    // This was missing because a custom property-panel definition overrides
    // Qlik's default panel. Kept as an official component (no DOM/CSS hacks).
    appearance:{uses:"settings"}
  }};
  return {
    initialProperties:{version:1.0,showTitles:false,showDetails:false,disableNavMenu:true,selectionMode:"QUICK",
      qHyperCubeDef:{qDimensions:[],qMeasures:[],qInitialDataFetch:[{qLeft:0,qTop:0,qWidth:1,qHeight:1}]},
      filterHub:{overrides:[],options:{clearScope:defaults.clearScope}}},
    definition:pp,
    inlinePlan:inlinePlan,
    diagnoseCategories:diagnoseCategories,
    visibilityReport:visibilityReport,
    dashboardActions:{deploy:scopeDeployAction("QWorkspace"),useCurrent:scopeUseCurrent("QWorkspace","/dp")},
    support:{snapshot:false,export:false,exportData:false},
    paint:function extensionPaint($element,layout){
      var node=$element[0];
      if(!node)return Promise.resolve();
      var ctl=node.__filterHubController;
      if(!ctl){
        ctl=new Controller(node,qlik.currApp(this),nativeViewLayout(layout,null));
        node.__filterHubController=ctl;
      }else{
        // Preserve native definitions when repaint receives only an evaluated layout.
        ctl.update(nativeViewLayout(layout,ctl));
      }
      var info=layout&&layout.qHyperCube&&layout.qHyperCube.qDimensionInfo||[];
      ctl.nativePending=info.length>0 && ctl.nativeResolvedFilters.length!==info.length;
      // Selection-only repaints and Qlik resizes do not re-read
      // an entire 30-dimension property document from the Engine.
      var viewSignature=JSON.stringify(info.map(function(x){
        return [x&&x.qFallbackTitle||"",x&&x.qGroupFieldDefs||[],x&&x.qLibraryId||"",x&&x.qGroupPos,x&&x.qTags||[],x&&x.qNumFormat&&x.qNumFormat.qType||"",x&&x.cId,staticInlineSettings(x)];
      }));
      ctl.latestConditionLayout=layout;
      var overrideSignature=String(previousSettingsDisabled(layout))+JSON.stringify(layout&&layout.dpMigratedFields||[])+JSON.stringify((layout&&layout.filterHub&&layout.filterHub.overrides||[]).map(function(row){var copy=Object.assign({},row);delete copy.showCondition;return copy;}));
      var now=Date.now();
      // Some clients only expose changed custom dimension properties in getProperties.
      var editor=false;
      editor=isEditing();
      if(editor)editingControllers.add(ctl);else editingControllers.delete(ctl);
      // Evaluated conditions are applied above on every paint. A final edit-mode
      // read also picks up custom qDef properties omitted from some layouts.
      var objectId=layout&&layout.qInfo&&layout.qInfo.qId||'';
      var masterId=layout&&layout.qExtendsId||'';
      var key=JSON.stringify([objectId,masterId,viewSignature,overrideSignature,editor]);
      var refreshDelay=250;
      var unchanged=ctl.propertyReadKey===key;
      var extension=this;
      function scheduleEditRead(){
        if(ctl.propertyRefreshTimer!=null)return;
        ctl.propertyRefreshTimer=setTimeout(function(){
          ctl.propertyRefreshTimer=null;
          if(ctl.destroyed||node.__filterHubController!==ctl||ctl.propertyReadKey!==key)return;
          var mode=qlik.navigation.getMode();
          if(mode!=='edit'&&mode!=='simpleEdit')return;
          if(ctl.propertyReadInFlight){
            ctl.refreshAfterRead=true;
            return;
          }
          ctl.forcePropertyRead=true;
          extensionPaint.call(extension,$element,ctl.latestConditionLayout);
        },refreshDelay);
      }
      if(unchanged&&ctl.propertyReadInFlight){
        if(editor)ctl.refreshAfterRead=true;
        return ctl.propertyReadInFlight;
      }
      var expired=now-ctl.nativeLastRead>(editor?refreshDelay:30000);
      if(unchanged&&ctl.nativePropertiesRaw&&!ctl.forcePropertyRead&&!expired&&!ctl.retryPropertyRead){
        if(editor)scheduleEditRead();
        return Promise.resolve();
      }
      cancelPropertyRefresh(ctl);
      ctl.forcePropertyRead=false;
      ctl.refreshAfterRead=false;
      ctl.retryPropertyRead=false;
      ctl.propertyReadKey=key;
      var request=(ctl.rawRequest||0)+1;ctl.rawRequest=request;
      var backend=this.backendApi;
      var read=Promise.resolve().then(function(){return backend&&typeof backend.getProperties==="function"?backend.getProperties():null;}).catch(function(error){
        if(ctl.rawRequest===request)ctl.retryPropertyRead=true;
        console.warn('[QWorkspace] Using evaluated layout.');
        return null;
      }).then(function(reply){
        if(ctl.destroyed||ctl.rawRequest!==request)return;
        var raw=unwrapProperties(reply);
        if(!raw){
          ctl.retryPropertyRead=true;
          raw=ctl.nativePropertiesRaw&&ctl.lastObjectId===objectId&&ctl.lastMasterId===masterId?ctl.nativePropertiesRaw:{};
        }
        var dims=raw.qHyperCubeDef&&raw.qHyperCubeDef.qDimensions;
        var id=layout&&layout.qInfo&&layout.qInfo.qId;
        if((raw.qExtendsId||layout&&layout.qExtendsId||info.length&&(!Array.isArray(dims)||dims.length!==info.length))&&id&&ctl.app&&ctl.app.model&&typeof ctl.app.model.getObject==='function'){
          return Promise.resolve().then(function(){return ctl.app.model.getObject(id);}).then(function(model){
            return model&&typeof model.getEffectiveProperties==='function'?model.getEffectiveProperties():null;
          }).then(function(effective){
            var prop=unwrapProperties(effective);
            if(prop&&prop.qHyperCubeDef&&Array.isArray(prop.qHyperCubeDef.qDimensions)&&prop.qHyperCubeDef.qDimensions.length===info.length){
              return {raw:Object.assign({},raw,prop,{filterHub:Object.assign({},raw.filterHub||{},prop.filterHub||{})}),readOnly:true};
            }
            return {raw:raw,readOnly:true};
          }).catch(function(){return {raw:raw,readOnly:true};});
        }
        return {raw:raw,readOnly:!!(raw.qExtendsId||layout&&layout.qExtendsId)};
      }).then(function(result){
        if(!result||ctl.destroyed||ctl.rawRequest!==request)return;
        var raw=result.raw;
        rememberNativeCatalog(raw,layout&&layout.qInfo&&layout.qInfo.qId);
        // Legacy settings remain a read-only fallback. Painting never writes properties.
        rememberCategoryCatalog(raw,layout&&layout.qInfo&&layout.qInfo.qId);
        return resolveNativeDimensions(raw,layout,effectiveOverrides(raw,layout),ctl.app,ctl.masterDimensionCache).then(function(native){
          if(ctl.destroyed||ctl.rawRequest!==request)return;
          var unresolved=native.filter(function(f){return f.source==='pending';});
          if(unresolved.length&&typeof console!=="undefined"&&console.warn)console.warn('[QWorkspace] Some dimensions are unavailable.');
          ctl.nativeResolvedFilters=native;
          ctl.nativePropertiesRaw=raw;
          ctl.lastObjectId=objectId;
          ctl.lastMasterId=masterId;
          if(result.readOnly&&raw.filterHub&&raw.filterHub.options){
            // Effective master properties, with evaluated layout properties winning.
            ctl.lastViewOptions=Object.assign({},ctl.lastViewOptions||{},raw.filterHub.options,layout&&layout.filterHub&&layout.filterHub.options||{});
          }
          ctl.nativeLayoutSig=viewSignature;
          ctl.nativeOverridesSig=overrideSignature;
          ctl.nativeLastRead=Date.now();
          ctl.nativePending=false;
          ctl.nativeLoadError=unresolved.length?'לא ניתן לטעון שדה זה. בדקו את הגדרת הממד ב־Qlik.':'';
          ctl.update({filterHub:{filters:applyFilterConditions(native,ctl.latestConditionLayout||layout),options:viewOptions(null,ctl)}});
        });
      }).catch(function(error){
        if(ctl.destroyed||ctl.rawRequest!==request)return;
        ctl.nativePending=false;
        ctl.retryPropertyRead=true;
        ctl.nativeLoadError='קריאת הגדרות השדות נכשלה. ראה Console לפרטים.';
        if(typeof console!=="undefined"&&console.warn)console.warn('[QWorkspace] Cannot resolve native dimensions.');
        if(ctl.open)ctl.renderGroupNav();
      }).finally(function(){
        if(ctl.rawRequest!==request)return;
        ctl.propertyReadInFlight=null;
        if(!ctl.destroyed&&editor&&ctl.refreshAfterRead)scheduleEditRead();
      });
      ctl.propertyReadInFlight=read;
      return read;
    },
    resize:function($element,layout){
      var node=$element[0],ctl=node&&node.__filterHubController;
      if(ctl){
        if(layout&&layout.qHyperCube)ctl.latestConditionLayout=layout;
        ctl.update(nativeViewLayout(layout,ctl));
      }
    },
    beforeDestroy:function($element){
      var node=$element[0];if(node&&node.__filterHubController){node.__filterHubController.destroy();delete node.__filterHubController;}
    },
    categoryNames:categoryNames,
    __test:{lockActionAvailable:lockActionAvailable,lockActions:lockActions,pinRows:pinRows,conditionAllows:conditionAllows,applyFilterConditions:applyFilterConditions,searchText:searchText,truncatedText:truncatedText,adaptivePopupWidth:adaptivePopupWidth,scopeVisible:scopeVisible,scopeHeaderBottom:scopeHeaderBottom,scopeVerticalOffset:scopeVerticalOffset,scopeFreeCell:scopeFreeCell,scopeGridScan:scopeGridScan,scopeDeploy:scopeDeploy,scopeObject:scopeObject,scopeCondition:scopeCondition,scopeSheetList:scopeSheetList,anchoredGeometry:anchoredGeometry,selectionIndex:selectionIndex,selectionStates:selectionStates,fieldReferenceName:fieldReferenceName,dimensionStateCount:dimensionStateCount,tooltipGeometry:tooltipGeometry,viewOptions:viewOptions,fieldTooltip:fieldTooltip,nativePickerMode:true,productionCandidate:true,nativeDimensionIdentity:nativeDimensionIdentity,nativeDimensionEntries:nativeDimensionEntries,nativeDefaultTitle:nativeDefaultTitle,reconcileFieldSettings:reconcileFieldSettings,dimensionOptions:dimensionOptions,rememberNativeCatalog:rememberNativeCatalog,dimensionCatalogKey:dimensionCatalogKey,findNativeOverride:findNativeOverride,provisionalNativeFilters:provisionalNativeFilters,nativeViewLayout:nativeViewLayout,unwrapProperties:unwrapProperties,parsePaste:parsePaste,exactValueMatch:exactValueMatch,qlikDateNumber:qlikDateNumber,formatHebrewDate:formatHebrewDate,formatQlikDateSerial:formatQlikDateSerial,parseHebrewDate:parseHebrewDate,maskDateInput:maskDateInput,dateCaretPosition:dateCaretPosition,dateShortcut:dateShortcut,monthCalendarHtml:monthCalendarHtml,buildDateTools:buildDateTools,dateCandidates:dateCandidates,countSelectedValues:countSelectedValues,filterIsPhysical:filterIsPhysical,resolveFilterType:resolveFilterType,isQlikSelected:isQlikSelected,isQlikLocked:isQlikLocked,qlikStateClass:qlikStateClass,paintCandidates:paintCandidates,escapeHtml:escapeHtml,sortCriteria:sortCriteria,qListDef:qListDef,fieldStates:fieldStates,currentSelections:currentSelections,opts:opts,Controller:Controller,colors:COLORS,nativeDimensionFilters:nativeDimensionFilters,effectiveOverrides:effectiveOverrides,dimensionDefinitions:dimensionDefinitions,inferType:inferType,valuePopupGeometry:valuePopupGeometry,panelSize:panelSize,resolveNativeDimensions:resolveNativeDimensions,buildCategoryView:buildCategoryView,categoryOptions:categoryOptions,categoryRows:categoryRows,rememberCategoryCatalog:rememberCategoryCatalog,resolvedCategory:resolvedCategory,CREATE_CATEGORY:CREATE_CATEGORY}
  };
});
