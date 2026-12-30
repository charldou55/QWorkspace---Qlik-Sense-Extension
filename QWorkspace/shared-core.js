define([],function(){
"use strict";
  function anchoredGeometry(vw,vh,width,height,hAnchor,vAnchor,x,y){
    var w=Math.min(Math.max(1,width),Math.max(1,vw)),h=Math.min(Math.max(1,height),Math.max(1,vh));
    var dx=Math.min(Math.max(0,x),Math.max(0,vw-w)),dy=Math.min(Math.max(0,y),Math.max(0,vh-h));
    var left=hAnchor==="right"?vw-w-dx:dx,top=vAnchor==="bottom"?vh-h-dy:dy;
    return {left:left,top:top,width:w,height:h,right:left+w,bottom:top+h};
  }
  var headerCache={doc:null,vh:0,value:0,ts:0};
  function invalidateHeaderCache(){headerCache.ts=0;}
  function effectiveStateName(layout){
    var raw=(layout&&layout.qHyperCube&&layout.qHyperCube.qStateName)||(layout&&layout.qListObject&&layout.qListObject.qStateName)||(layout&&layout.qStateName)||"";
    var s=String(raw).trim();
    return (!s||s==="$")?"$":s;
  }
  function scopeHeaderBottom(doc,vh){
    // Client DOM selectors are best effort. Never assume they exist in a mashup.
    if(!doc||!doc.querySelectorAll)return Math.min(90,vh);
    var isLiveDoc=typeof document!=="undefined"&&doc===document;
    var now=typeof performance!=="undefined"&&typeof performance.now==="function"?performance.now():Date.now();
    if(isLiveDoc&&headerCache.doc===doc&&headerCache.vh===vh&&headerCache.ts>0&&now-headerCache.ts<32)return headerCache.value;
    var selectors=['.qv-panel-sheet .sheet-title-container','.sheet-title-container','#qv-toolbar','.qv-panel-current-selections','.qv-toolbar'];
    var bottom=0;
    selectors.forEach(function(selector){
      Array.from(doc.querySelectorAll(selector)).forEach(function(n){
        var r=n.getBoundingClientRect();
        if(r.width>0&&r.height>0&&r.top>=-1&&r.bottom>0&&r.bottom<=Math.min(300,vh*.6))bottom=Math.max(bottom,r.bottom);
      });
    });
    var computed=bottom||Math.min(90,vh);
    if(isLiveDoc)headerCache={doc:doc,vh:vh,value:computed,ts:now};
    return computed;
  }
  var viewportSubs=new Set(),viewportRaf=0,viewportBound=false,viewportLastEvent=null;
  function flushViewport(){
    viewportRaf=0;
    invalidateHeaderCache();
    var ev=viewportLastEvent;viewportLastEvent=null;
    Array.from(viewportSubs).forEach(function(fn){try{fn(ev);}catch(ignore){}});
  }
  function onViewportEvent(e){
    if(e&&e.type==="resize")invalidateHeaderCache();
    if(e&&e.type==="scroll"&&e.target&&e.target.nodeType===1&&e.target.closest&&
      e.target.closest(".np-overlay,.fh-body-portal,dialog.dps-dialog,dialog.dp-report,dialog.dp-studio,dialog.dp-cat-editor,.dpi-overlay,.dp-pins"))return;
    viewportLastEvent=e||null;
    if(!viewportRaf){
      if(typeof window!=="undefined"&&typeof window.requestAnimationFrame==="function"){
        viewportRaf=window.requestAnimationFrame(flushViewport);
      }else flushViewport();
    }
  }
  function watchViewport(fn){
    if(typeof fn!=="function")return function(){};
    viewportSubs.add(fn);
    if(!viewportBound&&typeof window!=="undefined"&&typeof window.addEventListener==="function"){
      viewportBound=true;
      window.addEventListener("resize",onViewportEvent,{passive:true});
      window.addEventListener("scroll",onViewportEvent,{capture:true,passive:true});
    }
    var active=true;
    return function(){
      if(!active)return;active=false;
      viewportSubs.delete(fn);
      if(!viewportSubs.size&&viewportBound&&typeof window!=="undefined"){
        viewportBound=false;
        if(viewportRaf&&typeof window.cancelAnimationFrame==="function"){window.cancelAnimationFrame(viewportRaf);viewportRaf=0;}
        window.removeEventListener("resize",onViewportEvent);
        window.removeEventListener("scroll",onViewportEvent,true);
      }
    };
  }
  function scopeVerticalOffset(p,anchor,offset,doc,vh){
    return p.floatingReference==='header'&&anchor==='top'?scopeHeaderBottom(doc,vh)+offset:offset;
  }
  function stopOpeningMotion(el){
    if(el&&el.__dpOpeningMotion)el.__dpOpeningMotion.cancel();
  }
  function playOpeningMotion(el,effect,side,speed,isPopup,respectReducedMotion,reverse,onFinish,prefix){
    prefix=prefix||"fh";
    if(!el)return;
    stopOpeningMotion(el);
    el.setAttribute("data-"+prefix+"-motion-applied",effect);
    el.setAttribute("data-"+prefix+"-motion-status","instant");
    el.setAttribute("data-"+prefix+"-motion-frames","0");
    // Prevent old extension styles / host transitions competing with this motion.
    el.style.setProperty("animation","none","important");
    el.style.setProperty("transition","none","important");
    if(effect==="none"){if(onFinish)onFinish();return;}
    if(respectReducedMotion&&typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      el.setAttribute("data-"+prefix+"-motion-status","reduced-motion");if(onFinish)onFinish();return;
    }
    if(typeof window.requestAnimationFrame!=="function"){el.setAttribute("data-"+prefix+"-motion-status","unsupported");if(onFinish)onFinish();return;}
    var sign=side==="left"?-1:1;
    var duration=typeof speed==="number"?Math.max(0,speed):(isPopup?{fast:180,normal:300,slow:700}:{fast:200,normal:350,slow:800})[speed]||350;
    if(!duration){if(onFinish)onFinish();return;}
    var width=el.offsetWidth||308;
    var distance=isPopup?Math.min(100,width):side==="left"?(parseFloat(el.style.left)||0)+width+16:Math.max(width,window.innerWidth-(parseFloat(el.style.left)||0))+16;
    var saved=["transform","opacity"].map(function(k){return [k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)];});
    var handle=0,first=null,frames=0,done=false;
    var motion={cancel:function(){finish("cancelled");}};
    function finish(status){
      if(done)return;done=true;
      if(handle)window.cancelAnimationFrame(handle);
      saved.forEach(function(x){if(x[1])el.style.setProperty(x[0],x[1],x[2]);else el.style.removeProperty(x[0]);});
      if(el.__dpOpeningMotion===motion)el.__dpOpeningMotion=null;
      el.setAttribute("data-"+prefix+"-motion-status",status);
      if(status==="completed"&&onFinish)onFinish();
    }
    function draw(p){
      var eased=reverse?1-p*p*p:1-Math.pow(1-p,3),rest=1-eased,transform="none",opacity=1;
      if(effect==="slide")transform="translateX("+(sign*distance*rest)+"px)";
      else if(effect==="fade")opacity=eased;
      else if(effect==="rise"){transform="translateY("+(64*rest)+"px)";opacity=0.25+0.75*eased;}
      else if(effect==="zoom"){transform="scale("+(1-0.22*rest)+")";opacity=0.35+0.65*eased;}
      el.style.setProperty("transform",transform,"important");
      el.style.setProperty("opacity",String(opacity),"important");
      el.setAttribute("data-"+prefix+"-motion-frames",String(++frames));
    }
    function step(t){
      if(done)return;
      if(el.hidden||!el.isConnected){finish("cancelled");return;}
      if(first===null)first=t;
      var p=Math.min(1,Math.max(0,(t-first)/duration));
      draw(p);
      if(p===1)finish("completed");else handle=window.requestAnimationFrame(step);
    }
    el.__dpOpeningMotion=motion;
    el.setAttribute("data-"+prefix+"-motion-status","running");
    draw(0);handle=window.requestAnimationFrame(step);
  }

function toolbarGeometry(p,which,vw,vh,doc){
 const names=[];
 if(p.navigator!=='off')names.push('nav');
 if(p.filters!=='off'&&p.filterVisible!==false)names.push('filter');
 if(p.actionsVisible)names.push('actions');
 const count=Math.max(1,names.length),vertical=p.arrangement==='vertical',index=Math.max(0,names.indexOf(which));
 const gap=count===1||p.arrangement==='combined'?0:Math.min(p.gap||0,Math.max(0,Math.floor(((vertical?vh:vw)-count)/(count-1))));
 const spaces=(count-1)*gap;
 const w=Math.max(1,Math.min(p.buttonWidth,Math.floor((vw-(vertical?0:spaces))/(vertical?1:count))));
 const h=Math.max(1,Math.min(p.buttonHeight,Math.floor((vh-(vertical?spaces:0))/(vertical?count:1))));
 const totalW=vertical?w:count*w+spaces,totalH=vertical?count*h+spaces:h;
 const g=anchoredGeometry(vw,vh,totalW,totalH,p.horizontal,p.vertical,p.offsetX,scopeVerticalOffset(p,p.vertical,p.offsetY,doc,vh));
 var left=g.left+(vertical?0:(p.horizontal==='right'?count-1-index:index)*(w+gap)),top=g.top+(vertical?index*(h+gap):0);
 return {left:left,top:top,width:w,height:h};
}
// Drawer shell only: apply inline important styles, independent of CSS asset order.
var drawerPresets={minimal:{line:'#DCE4EA',width:1,radius:0,shadow:'none',header:'#FFFFFF',heading:'#124886'},soft:{line:'#C4DCE9',width:1,radius:12,shadow:'0 12px 36px rgba(18,72,134,.20)',header:'#EAF5FA',heading:'#124886'},framed:{line:'#6E9CB9',width:2,radius:4,shadow:'0 4px 18px rgba(18,72,134,.12)',header:'#DCEEF5',heading:'#124886'},navy:{line:'#124886',width:1,radius:0,shadow:'0 8px 26px rgba(18,72,134,.19)',header:'#124886',heading:'#FFFFFF'}};
var frameOriginal=new WeakMap(),frameApplied=new WeakMap();
function restoreFrame(el){if(!el)return;var old=frameOriginal.get(el);if(!old)return;Object.keys(old).forEach(function(k){var v=old[k];if(v[0])el.style.setProperty(k,v[0],v[1]);else el.style.removeProperty(k);});frameOriginal.delete(el);}
function setFrame(el,props){if(!el)return;var old={};Object.keys(props).forEach(function(k){old[k]=[el.style.getPropertyValue(k),el.style.getPropertyPriority(k)];el.style.setProperty(k,props[k],'important');});frameOriginal.set(el,old);}
function applyDrawerStyle(drawer,preset,side,shadow){
 if(!drawer)return;
 var style=drawerPresets[preset],head=drawer.querySelector('.fh-header,.np-head'),titles=drawer.querySelectorAll('.fh-header h2,.np-head .np-title,.np-head .np-menu-icon,.np-head .np-close');
 var previous=frameApplied.get(drawer), key=[style?preset:'classic',side,shadow===false].join('|');
 if(previous&&previous.key===key&&previous.head===head&&previous.titles.length===titles.length&&previous.titles.every(function(n,i){return n===titles[i];}))return;
 frameApplied.set(drawer,{key:key,head:head,titles:Array.from(titles)});
 restoreFrame(drawer);restoreFrame(head);Array.from(titles).forEach(restoreFrame);
 drawer.setAttribute('data-dp-drawer-preset',style?preset:'classic');drawer.setAttribute('data-dp-version','1.4.10');
 if(!style){drawer.setAttribute('data-dp-style-status','classic');return;}
 var b=style.width+'px',r=style.radius+'px',props={'box-sizing':'border-box','box-shadow':shadow===false?'none':style.shadow};
 ['top','right','bottom','left'].forEach(function(s){props['border-'+s+'-width']=b;props['border-'+s+'-style']='solid';props['border-'+s+'-color']=style.line;});
 ['top-left','top-right','bottom-left','bottom-right'].forEach(function(c){props['border-'+c+'-radius']=c.endsWith(side==='left'?'left':'right')?'0px':r;});
 setFrame(drawer,props);
 if(head)setFrame(head,{'background-color':style.header,'background-image':'none','border-bottom-color':style.line});
 Array.from(titles).forEach(function(n){setFrame(n,{color:style.heading});});
 drawer.setAttribute('data-dp-style-status',head?'applied-inline':'frame-only');
}
// Shared trigger presets. Scoped to each trigger; never changes drawer contents.
var buttonPresets={
 navy:{bg:'#124886',fg:'#FFFFFF',line:'#124886',badge:'#3970A6',badgeText:'#FFFFFF',radius:6,shadow:'none'},
 outline:{bg:'#FFFFFF',fg:'#124886',line:'#124886',badge:'#E6F0F8',badgeText:'#124886',radius:6,shadow:'none'},
 soft:{bg:'#DCEEF5',fg:'#17344A',line:'#A8C9DA',badge:'#B9D8E7',badgeText:'#17344A',radius:6,shadow:'none'},
 white:{bg:'#FFFFFF',fg:'#17344A',line:'#C9D5DD',badge:'#E9EFF4',badgeText:'#17344A',radius:6,shadow:'0 1px 3px rgba(23,52,74,.12)'},
 minimal:{bg:'transparent',fg:'#124886',line:'transparent',badge:'#E6F0F8',badgeText:'#124886',radius:4,shadow:'none'},
 pill:{bg:'#124886',fg:'#FFFFFF',line:'#124886',badge:'#3970A6',badgeText:'#FFFFFF',radius:999,shadow:'none'}
};
function applyButtonStyle(button,p){
 if(!button||!p)return;
 var key=Object.prototype.hasOwnProperty.call(buttonPresets,p.buttonPreset)?p.buttonPreset:'navy',s=buttonPresets[key],font=p.buttonFontSize||13,icon=p.buttonIconSize||15;
 function apply(el,props){if(!el)return;Object.keys(props).forEach(function(k){el.style.setProperty(k,String(props[k]),'important');});}
 apply(button,{'box-sizing':'border-box','background-color':s.bg,'background-image':'none','color':s.fg,'border':'1px solid '+s.line,'border-radius':(p.arrangement==='combined'?2:s.radius)+'px','box-shadow':s.shadow,'font-family':'Assistant, "FH Assistant Local", "Segoe UI", "Noto Sans Hebrew", "Arial Hebrew", Arial, sans-serif','font-size':font+'px','font-weight':'700','line-height':'1.15','padding':'0 6px','gap':'4px','display':'flex','align-items':'center','justify-content':'center','overflow':'hidden','text-shadow':'none'});
 var label=button.querySelector('.np-trigger-label')||button.querySelector('span:not(.np-menu-icon):not(.np-count)');
 apply(label,{'flex':'1 1 auto','min-width':'0','text-align':'center','white-space':'nowrap','overflow':'hidden','text-overflow':'ellipsis','color':s.fg});
 var glyph=button.querySelector('.np-menu-icon')||button.querySelector('svg');
 apply(glyph,{'width':icon+'px','height':icon+'px','font-size':icon+'px','line-height':'1','flex':'0 0 auto','color':s.fg});
 var count=button.querySelector('.fh-count,.np-count');
 apply(count,{'background-color':s.badge,'color':s.badgeText,'font-size':Math.max(10,font-2)+'px','font-weight':'700','border-radius':'999px','min-width':'18px','height':'18px','min-height':'18px','padding':'0 4px','margin':'0','line-height':'1','display':'flex','align-items':'center','justify-content':'center','flex':'0 0 auto'});
 button.setAttribute('data-dp-button-preset',key);button.setAttribute('data-dp-version','1.4.10');
}
// Shared, non-blocking report. The only affirmative path is the explicit action.
function report(title,text,action){
  return new Promise(function(resolve){
    var dlg=document.createElement('dialog'),previous=document.activeElement;
    var done=false;
    function node(tag,label){
      var n=document.createElement(tag);
      if(label!==undefined)n.textContent=label;
      return n;
    }
    function finish(ok){
      if(done)return;
      done=true;
      if(dlg.open)dlg.close();
      dlg.remove();
      if(previous&&previous.isConnected&&previous.focus)previous.focus({preventScroll:true});
      resolve(ok===true);
    }
    dlg.className='dp-report';dlg.dir=/[\u0590-\u05FF]/.test(String(title||''))?'rtl':'ltr';dlg.setAttribute('aria-label',title);
    var view=node('textarea'),bar=node('footer'),status=node('span');
    view.readOnly=true;view.value=String(text);view.dir='auto';view.setAttribute('aria-label',title);
    status.setAttribute('role','status');
    var copy=node('button','Copy report'),cancel=node('button',action?'Cancel':'Close');
    copy.type=cancel.type='button';cancel.autofocus=true;
    copy.onclick=async function(){
      try{await navigator.clipboard.writeText(view.value);status.textContent='Copied';}
      catch(e){
        view.focus();view.select();
        try{if(document.execCommand('copy')){status.textContent='Copied';return;}}catch(ignore){}
        status.textContent='Press Ctrl+C';
      }
    };
    cancel.onclick=function(){finish(false);};
    bar.append(copy,status,cancel);
    if(action){
      var accept=node('button',action);accept.type='button';accept.className='dp-report-accept';
      accept.onclick=function(){finish(true);};
      bar.append(accept);
    }
    dlg.oncancel=function(e){e.preventDefault();finish(false);};
    dlg.onclose=function(){finish(false);};
    dlg.append(node('h2',title),view,bar);document.body.append(dlg);
    try{dlg.showModal();cancel.focus();view.scrollTop=0;}catch(e){finish(false);}
  });
}
// No interval runs in a background tab. The disposer is idempotent.
function watchVisible(fn,delay){
  var timer=null,closed=false;
  function pause(){if(timer!==null){window.clearInterval(timer);timer=null;}}
  function sync(){
    pause();
    if(closed||document.hidden)return;
    timer=window.setInterval(fn,delay);
  }
  function change(){sync();if(!closed&&!document.hidden)fn();}
  document.addEventListener('visibilitychange',change);
  sync();
  return function(){closed=true;pause();document.removeEventListener('visibilitychange',change);};
}
var sheetActionsByClient=new WeakMap();
function sheetActions(qlik){
  if(sheetActionsByClient.has(qlik))return sheetActionsByClient.get(qlik);
  function scopeCurrentSheet(){
    try{var id=qlik.navigation.getCurrentSheetId();return String(typeof id==='string'?id:(id&&id.sheetId)||'');}catch(e){return '';}
  }
  function scopeIsEditing(){try{var m=qlik.navigation.getMode();return m==='edit'||m==='simpleEdit';}catch(e){return false;}}
  function scopeVisible(p,sheetId,editing){
    if(editing)return true;
    if(p.sheetScope==='hidden')return false;
    if(p.sheetScope==='single')return !!p.scopeSheetId&&String(p.scopeSheetId)===String(sheetId);
    return true;
  }
  function scopeProps(reply){return reply&&reply.qProp||reply&&reply.qProperties||reply;}
  function scopeId(reply){return reply&&(reply.id||reply.qInfo&&reply.qInfo.qId||reply.qReturn&&reply.qReturn.qGenericId||reply.qGenericId)||'';}
  function scopeKind(prop){return String(prop&&prop.visualization||prop&&prop.qInfo&&prop.qInfo.qType||'').toLowerCase();}
  function scopeClone(value){return JSON.parse(JSON.stringify(value));}
  // Qlik's sheet list returns the evaluated showCondition. Never evaluate Qlik expressions in JavaScript.
  function scopeCondition(value){
    if(value===undefined||value===null||value==='')return true;
    if(typeof value==='object'){
      if(Object.prototype.hasOwnProperty.call(value,'qNum'))return scopeCondition(value.qNum);
      if(Object.prototype.hasOwnProperty.call(value,'qValueExpression'))return scopeCondition(value.qValueExpression);
      if(Object.prototype.hasOwnProperty.call(value,'qStringExpression'))return scopeCondition(value.qStringExpression);
      if(Object.prototype.hasOwnProperty.call(value,'qExpr'))return scopeCondition(value.qExpr);
      return null;
    }
    if(typeof value==='boolean')return value;
    if(typeof value==='number')return Number.isFinite(value)?value!==0:null;
    var text=String(value).trim();if(!text)return true;
    if(text.charAt(0)==='=')text=text.slice(1).trim();
    if(/^false$/i.test(text))return false;if(/^true$/i.test(text))return true;
    if(/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text))return Number(text)!==0;
    return null;
  }
  function scopeSheetCondition(item){var d=item&&item.qData||{};return scopeCondition(d.showCondition);}
  function scopeSourceId(data){
    return data&&data.qInfo&&data.qInfo.qId||data&&data.properties&&data.properties.qInfo&&data.properties.qInfo.qId||data&&data.data&&data.data.qInfo&&data.data.qInfo.qId||'';
  }
  function scopeEngine(app){
    var m=app&&app.model;return [m,m&&m.enigmaModel,m&&m.model,app&&app.enigmaModel].find(function(x){return x&&typeof x.getObject==='function';});
  }
  async function scopeObject(app,id){
    if(!app||!id)throw Error('Missing Qlik app or object ID.');
    var engine=scopeEngine(app),failure;
    if(engine)try{var raw=await engine.getObject(id);if(raw&&typeof raw.getProperties==='function')return raw;}catch(e){failure=e;}
    if(typeof app.getObjectProperties==='function'){
      var wrapper=await app.getObjectProperties(id);
      var models=[wrapper,wrapper&&wrapper.enigmaModel,wrapper&&wrapper.model,wrapper&&wrapper.model&&wrapper.model.enigmaModel];
      var full=models.find(function(x){return x&&typeof x.getProperties==='function'&&typeof x.applyPatches==='function'&&typeof x.createChild==='function'&&typeof x.destroyChild==='function';});
      if(full)return full;
      var reader=models.find(function(x){return x&&typeof x.getProperties==='function';});
      if(reader)return reader;
      if(wrapper&&wrapper.properties){
        // Capability API can return a read-only wrapper. Do not fabricate write methods.
        var safe={getProperties:async function(){var latest=await app.getObjectProperties(id);if(!latest||!latest.properties)throw Error('Object properties unavailable: '+id);return latest.properties;}};
        ['applyPatches','createChild','destroyChild'].forEach(function(k){if(typeof wrapper[k]==='function')safe[k]=wrapper[k].bind(wrapper);});
        return safe;
      }
    }
    throw Error('Object properties unavailable: '+id+(failure?' ('+String(failure.message||failure)+')':''));
  }
  async function scopeMaster(app,data,kind){
    var id=scopeSourceId(data);
    if(!id)throw Error('Source object ID unavailable. Select the linked master instance on the sheet and reopen its properties.');
    if(!app)throw Error('Current Qlik app unavailable.');
    var object=await scopeObject(app,id),raw=scopeProps(await object.getProperties());
    var masterId=raw&&raw.qExtendsId||((raw&&raw.qInfo&&raw.qInfo.qType==='masterobject')?id:'');
    if(!masterId)throw Error('First save this object as a Master visualization and place its linked instance on a sheet.');
    var master=await scopeObject(app,masterId),p=scopeProps(await master.getProperties());
    if(!p||!p.qInfo||p.qInfo.qType!=='masterobject'||scopeKind(p)!==kind.toLowerCase())throw Error('The linked master is not a '+kind+' visualization.');
    return {id:masterId,model:master,props:p};
  }
  // A slot is only accepted when the sheet has a recognized rectangular grid.
  // Existing cells are never moved, overwritten or resized.
  // Recognize both native percentage bounds and normalized legacy bounds.
  // Reserve both representations, including on vertically extended sheets.
  function scopeGridScan(p){
    function fail(reason){return {slot:null,reason:reason};}
    if(!p||!Array.isArray(p.cells)||!Number.isInteger(p.columns)||!Number.isInteger(p.rows)||p.columns<1||p.rows<1||p.columns>100||p.rows>200)return fail('Unsupported grid dimensions');
    if(p.layoutOptions&&String(p.layoutOptions.sheetMode||'').toUpperCase()==='CUSTOM')return fail('Custom layout: add linked master manually');
    // Ignore floating point noise only. 0.01 grid units hides real overlaps on mixed-precision sheets.
    var c=p.columns,r=p.rows,E=1e-9,used=new Set();
    var med=function(a){return a.sort(function(x,y){return x-y;})[a.length>>1];};
    var B=p.cells.filter(function(a){return a&&a.bounds&&a.bounds.width>0&&a.bounds.height>0;});
    var cw=B.length?med(B.map(function(a){return a.bounds.width/a.colspan;})):100/c;
    var rh=B.length?med(B.map(function(a){return a.bounds.height/a.rowspan;})):100/r;
    function mark(x0,y0,x1,y1){
      for(var y=Math.max(0,y0);y<Math.min(r,y1);y++)
        for(var x=Math.max(0,x0);x<Math.min(c,x1);x++)used.add(y*c+x);
    }
    for(var i=0;i<p.cells.length;i++){
      var a=p.cells[i];
      if(!a||![a.col,a.row,a.colspan,a.rowspan].every(Number.isInteger)||a.colspan<1||a.rowspan<1)return fail('Invalid grid coordinates: cell '+(i+1));
      mark(a.col,a.row,a.col+a.colspan,a.row+a.rowspan);
      var b=a.bounds;
      if(b){
        if(![b.x,b.y,b.width,b.height].every(Number.isFinite))return fail('Unknown bounds format: cell '+(i+1));
        mark(Math.floor(b.x/cw+E),Math.floor(b.y/rh+E),Math.ceil((b.x+b.width)/cw-E),Math.ceil((b.y+b.height)/rh-E));
      }
    }
    for(var row=0;row<r;row++)for(var col=c-1;col>=0;col--)if(!used.has(row*c+col))
      return {slot:{col:col,row:row,colspan:1,rowspan:1,bounds:{x:col*cw,y:row*rh,width:cw,height:rh}},reason:'',free:c*r-used.size};
    return fail('Grid full: '+used.size+'/'+(c*r)+' cells occupied');
  }
  function scopeFreeCell(p){return scopeGridScan(p).slot;}
  async function scopeSheetList(app){
    var engine=scopeEngine(app),model,items;
    if(engine&&typeof engine.createSessionObject==='function'&&typeof app.destroySessionObject==='function'){
      try{
        model=await engine.createSessionObject({qInfo:{qType:'QlikProSheetScopeList'},qAppObjectListDef:{qType:'sheet',qData:{title:'/qMetaDef/title',rank:'/rank',showCondition:'/showCondition'}}});
        var l=await model.getLayout();items=l&&l.qAppObjectList&&l.qAppObjectList.qItems;
        if(Array.isArray(items))return items;
      }catch(e){if(typeof app.getList!=='function')throw e;}
      finally{var mid=scopeId(model);if(mid)try{await app.destroySessionObject(mid);}catch(e){}}
    }
    if(typeof app.getList!=='function')throw Error('Sheet list API unavailable.');
    // Capability API fallback: read one snapshot, then destroy its session object.
    var resolveReply,rejectReply,finished=false;
    var reply=new Promise(function(resolve,reject){resolveReply=resolve;rejectReply=reject;});
    var timer=setTimeout(function(){finished=true;rejectReply(Error('Sheet list did not respond.'));},12000);
    try{
      var pending=Promise.resolve(app.getList('sheet',function(l){if(finished)return;var list=l&&l.qAppObjectList&&l.qAppObjectList.qItems;if(Array.isArray(list)){finished=true;resolveReply(list);}else{finished=true;rejectReply(Error('Invalid sheet list.'));}}));
      pending.catch(function(e){if(!finished){finished=true;rejectReply(e);}});
      pending.then(function(m){var id=scopeId(m);return reply.catch(function(){}).then(function(){if(id&&typeof app.destroySessionObject==='function')return app.destroySessionObject(id);});}).catch(function(){});
      return await reply;
    }finally{finished=true;clearTimeout(timer);}
  }
  async function scopeInspectSheet(app,item,master,kind){
    var id=item&&item.qInfo&&item.qInfo.qId,title=item&&item.qData&&item.qData.title||item&&item.qMeta&&item.qMeta.title||id;
    if(!id)return {title:title||'Unknown sheet',status:'skipped',reason:'No sheet ID'};
    try{
      var m=await scopeObject(app,id),p=scopeProps(await m.getProperties());
      if(!p||!p.qInfo||p.qInfo.qType!=='sheet'||!Array.isArray(p.cells))return {id:id,title:title,status:'skipped',reason:'Unknown sheet layout'};
      // Read linked IDs even for published sheets, so a linked existing instance is recognized.
      async function inspectCell(cell){
        function skip(reason){return {id:id,title:title,status:'skipped',reason:reason};}
        if(!cell||typeof cell.name!=='string'||!cell.name)return skip('Unknown cell format');
        try{
          var child=await scopeObject(app,cell.name),cp=scopeProps(await child.getProperties());
          if(!cp||!cp.qInfo)return skip('Unreadable existing object');
          if(cp.qExtendsId===master.id)return {id:id,title:title,status:'linked',cell:cell,child:cp};
          if(scopeKind(cp)===kind.toLowerCase()||String(cell.type||'').toLowerCase()===kind.toLowerCase())
            return skip('Another instance already exists; link or replace it manually');
          if(cp.qExtendsId){
            var other=await scopeObject(app,cp.qExtendsId),op=scopeProps(await other.getProperties());
            if(!op||!op.qInfo)return skip('Unreadable linked object');
            if(scopeKind(op)===kind.toLowerCase())return skip('Another master instance already exists');
          }
          return null;
        }catch(e){return skip(String(e&&e.message||e));}
      }
      // Wait for every read in the batch, even if one failed. Preserve sheet order.
      for(var offset=0;offset<p.cells.length;offset+=6){
        var batch=await Promise.all(p.cells.slice(offset,offset+6).map(inspectCell));
        var decision=batch.find(Boolean);
        if(decision)return decision;
      }
      var visibility=scopeSheetCondition(item);
      if(visibility!==true)return {id:id,title:title,status:'skipped',reason:visibility===false?'Hidden by Qlik show condition':'Show condition not evaluated'};
      var meta=item.qMeta||{};
      if(meta.published===true||Array.isArray(meta.privileges)&&!meta.privileges.some(function(x){return String(x).toLowerCase()==='update';}))return {id:id,title:title,status:'skipped',reason:'Published or no update privilege'};
      var scan=scopeGridScan(p),slot=scan.slot;
      if(!slot||typeof m.createChild!=='function'||typeof m.applyPatches!=='function'||typeof m.destroyChild!=='function')return {id:id,title:title,status:'skipped',reason:!slot?scan.reason:'Engine write methods unavailable; add the linked master manually'};
      return {id:id,title:title,status:'ready',slot:slot,cellSnapshot:JSON.stringify(p.cells)};
    }catch(e){return {id:id,title:title,status:'skipped',reason:String(e&&e.message||e)};}
  }
  async function scopeDeploy(app,data,kind,confirmFn){
    if(!scopeIsEditing())throw Error('Open the unpublished app in edit mode.');
    var sourceSheet=scopeCurrentSheet();
    function stillEditing(){
      var current=qlik.currApp();
      return scopeIsEditing()&&scopeCurrentSheet()===sourceSheet&&(app===current||app.id&&current&&app.id===current.id);
    }
    var master=await scopeMaster(app,data,kind),items=await scopeSheetList(app),report=[];
    for(var item of items)report.push(await scopeInspectSheet(app,item,master,kind));
    var sample=report.find(function(x){return x.status==='linked'&&x.child&&x.child.qInfo&&x.child.qExtendsId===master.id;});
    if(!sample||typeof sample.cell.type!=='string'||!sample.cell.type)throw Error('Place the native linked master visualization on one sheet first.');
    var ready=report.filter(function(x){return x.status==='ready';});
    var lines=report.map(function(x){return x.status.toUpperCase()+' — '+x.title+(x.reason?' ('+x.reason+')':'');});
    if(!ready.length||!(await confirmFn('Deploy '+kind+' linked to master '+master.id+' on '+ready.length+' sheet(s)?\n\n'+lines.join('\n')+'\n\nOnly empty cells are used. Existing charts are never moved or replaced.')))return report;
    if(!scopeIsEditing())throw Error('Edit mode ended.');
    var verified=await scopeMaster(app,data,kind);
    if(verified.id!==master.id)throw Error('Master changed. Reopen the preview.');
    for(var target of ready){
      if(!stillEditing()){target.status='skipped';target.reason='Sheet, app or edit mode changed';continue;}
      // Recheck every target immediately before writing; avoid stale previews.
      var again=await scopeInspectSheet(app,items.find(function(i){return i.qInfo.qId===target.id;}),master,kind);
      if(again.status!=='ready'){Object.assign(target,again);continue;}
      var childId='',sheet=null;
      try{
        sheet=await scopeObject(app,target.id);var before=scopeProps(await sheet.getProperties()),slot=scopeFreeCell(before);
        if(!stillEditing()||!slot||JSON.stringify(before.cells)!==again.cellSnapshot||again.cellSnapshot!==target.cellSnapshot||JSON.stringify(slot)!==JSON.stringify(target.slot))throw Error('Sheet changed since inspection; retry after checking it.');
        // Copy the actual native linked-object type from a verified source instance.
        var prototype={qInfo:{qType:sample.child.qInfo.qType,qId:''},qExtendsId:master.id};
        if(sample.child.visualization)prototype.visualization=sample.child.visualization;
        var child=await sheet.createChild(prototype);childId=scopeId(child);
        if(!childId&&child&&typeof child.getProperties==='function'){var childProp=scopeProps(await child.getProperties());childId=childProp&&childProp.qInfo&&childProp.qInfo.qId||'';}
        if(!childId)throw Error('Engine did not return a child ID; inspect the sheet before retrying.');
        var created=scopeProps(await (await scopeObject(app,childId)).getProperties());
        if(!created||created.qExtendsId!==master.id)throw Error('The new child is not linked to the master.');
        var latest=scopeProps(await sheet.getProperties());
        if(!stillEditing()||JSON.stringify(latest.cells)!==JSON.stringify(before.cells)||JSON.stringify(scopeFreeCell(latest))!==JSON.stringify(slot))throw Error('Sheet layout changed during deployment; stopped.');
        var cell=Object.assign({name:childId,type:sample.cell.type},slot);
        if(!sample.cell.bounds&&!latest.cells.some(function(c){return !!c.bounds;}))delete cell.bounds;
        await sheet.applyPatches([{qOp:'replace',qPath:'/cells',qValue:JSON.stringify(latest.cells.concat(cell))}],false);
        var after=scopeProps(await sheet.getProperties());
        if(!after.cells.some(function(c){return c.name===childId;}))throw Error('Sheet did not retain the new cell.');
        target.status='installed';delete target.reason;
      }catch(e){
        target.status='failed';target.reason=String(e&&e.message||e);
        // Only destroy an unplaced child created by this operation. Never remove a chart.
        if(childId&&sheet)try{var now=scopeProps(await sheet.getProperties());if(Array.isArray(now.cells)&&!now.cells.some(function(c){return c.name===childId;}))await sheet.destroyChild(childId);}catch(cleanup){target.reason+='; inspect child '+childId+' (cleanup unconfirmed)';}
      }
    }
    return report;
  }
  function scopeDeployAction(kind){return async function(data){
    if(!scopeIsEditing())return report('Deployment','Edit mode is required.');
    if(scopeDeployAction.busy)return;
    scopeDeployAction.busy=true;
    try{
      var cancelled=false;
      var rows=await scopeDeploy(qlik.currApp(),data,kind,async function(message){
        var confirmed=await report('Preview deployment',message,'Deploy linked instances');
        cancelled=!confirmed;return confirmed;
      });
      if(!cancelled)await report('Deployment report',rows.map(function(r){
        return r.status.toUpperCase()+' — '+r.title+(r.reason?' ('+r.reason+')':'');
      }).join('\n'));
    }catch(e){await report('Deployment stopped',String(e&&e.message||e));}
    finally{scopeDeployAction.busy=false;}
  };}
  function scopeUseCurrent(kind,containerPath){return function(data){
    if(!scopeIsEditing())return;
    var id=scopeCurrentSheet();if(!id){return report('Sheet visibility','Current sheet ID unavailable.');}
    var app=qlik.currApp(),objectId=scopeSourceId(data);
    if(!objectId||!app){return report('Sheet visibility','Object unavailable; copy the current sheet ID: '+id);return;}
    return (async function(){
      var model=await scopeObject(app,objectId),raw=scopeProps(await model.getProperties());
      if(raw.qExtendsId||raw.qInfo&&raw.qInfo.qType==='masterobject'){
        var expectedMaster=raw.qExtendsId||objectId;
        if(!await report('Change sheet visibility','Apply the current sheet setting to master '+expectedMaster+' and all its linked instances?','Apply to master'))return;
        var master=await scopeMaster(app,data,kind);
        if(master.id!==expectedMaster)throw Error('Linked master changed. Reopen the object.');
        model=master.model;raw=master.props;
      }
      if(scopeCurrentSheet()!==id||qlik.currApp()!==app&&!(app.id&&qlik.currApp()&&qlik.currApp().id===app.id))throw Error('Sheet or app changed.');
      if(!scopeIsEditing()||scopeKind(raw)!==kind.toLowerCase()||typeof model.applyPatches!=='function')throw Error('Editable object unavailable.');
      var parent=containerPath==='/dp'?raw.dp:containerPath==='/np'?raw.np:raw.filterHub&&raw.filterHub.options;
      if(!parent||typeof parent!=='object')throw Error('Settings unavailable.');
      await model.applyPatches([{qOp:Object.prototype.hasOwnProperty.call(parent,'scopeSheetId')?'replace':'add',qPath:containerPath+'/scopeSheetId',qValue:JSON.stringify(id)}],false);
      return report('Sheet visibility','Selected sheet: '+id+'\nSet Sheet visibility to Only selected sheet.');
    })().catch(function(e){return report('Sheet visibility',String(e&&e.message||e)+'\nCopy current sheet ID manually: '+id);});
  };}
  var actions={scopeCondition, scopeCurrentSheet, scopeDeploy, scopeDeployAction, scopeFreeCell, scopeGridScan, scopeInspectSheet, scopeIsEditing, scopeObject, scopeSheetCondition, scopeSheetList, scopeUseCurrent, scopeVisible};
  sheetActionsByClient.set(qlik,actions);
  return actions;
}
// Only for transient lists created by this instance. Never release a sheet or master.
function sessionListId(model){
  return model&&(model.id||(model.qInfo&&model.qInfo.qId)||(model.layout&&model.layout.qInfo&&model.layout.qInfo.qId))||null;
}
// Imported sheet groups are an independent snapshot; no Engine calls in the drawer.
function nativeGroupIndex(groups){
 var result=new Map(),conflicts=new Set();
 (Array.isArray(groups)?groups:[]).slice(0,500).forEach(function(group,order){
  if(!group||typeof group.name!=='string'||!group.name.trim()||!Array.isArray(group.sheetIds))return;
  var name=group.name.trim().slice(0,250);
  group.sheetIds.slice(0,10000).forEach(function(id,memberOrder){
   if(typeof id!=='string'||!id||conflicts.has(id))return;
   if(result.has(id)){if(result.get(id).name!==name){result.delete(id);conflicts.add(id);}return;}
   result.set(id,{name:name,order:order,memberOrder:memberOrder});
  });
 });
 return result;
}
function releaseListModel(app,model){
  var id=sessionListId(model);
  if(!id||!app||typeof app.destroySessionObject!=='function')return;
  try{Promise.resolve(app.destroySessionObject(id)).catch(function(){});}catch(ignore){}
}
return {report:report,watchVisible:watchVisible,watchViewport:watchViewport,invalidateHeaderCache:invalidateHeaderCache,effectiveStateName:effectiveStateName,sessionListId:sessionListId,releaseListModel:releaseListModel,nativeGroupIndex:nativeGroupIndex,sheetActions:sheetActions,applyButtonStyle:applyButtonStyle,applyDrawerStyle:applyDrawerStyle,toolbarGeometry:toolbarGeometry,anchoredGeometry:anchoredGeometry,scopeHeaderBottom:scopeHeaderBottom,scopeVerticalOffset:scopeVerticalOffset,stopOpeningMotion:stopOpeningMotion,playOpeningMotion:playOpeningMotion};
});
