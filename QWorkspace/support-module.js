// QWorkspace 1.3.3. UI and context are scoped to one QWorkspace object.
// Read only. No repository queries, application patches or external requests.
define(['qlik','./shared-core','css!./support.css'],function(qlik,core){
'use strict';
const defaults={
  supportOn:false,infoOn:false,shareOn:false,actionButton:false,
  contactMode:'manual',supportTo:'',supportFallback:'',ownerName:'',nameVariable:'',emailVariable:'',
  categories:'',subjectPattern:'[Qlik] {category}',intro:'',
  allowSelections:false,allowReporter:false,showContact:false,
  reportDescription:'',documentation:'',showReload:false,shareMail:false
};
function flag(k,label){
  return {ref:'dp.'+k,label,type:'boolean',component:'switch',defaultValue:defaults[k],
    options:[{value:true,label:'On'},{value:false,label:'Off'}]};
}
function field(k,label,expr){
  const f={ref:'dp.'+k,label,type:'string',defaultValue:defaults[k]};
  if(expr)f.expression='optional';
  return f;
}
function enabled(d,k){return !!(d&&d.dp&&d.dp[k]===true);}
function group(label,items,show){return {type:'items',label,items,show:show||function(){return true;}};}
function section(label,items){return {component:'expandable-items',label,items};}
const props={
  supportCenter:section('09 · Support',{
    general:group('Support & access',{
      enable:flag('supportOn','Report an issue · דיווח על תקלה'),
      launcher:flag('actionButton','Extra toolbar button · כפתור נוסף'),
      note:{component:'text',label:'Enabled actions appear below the sheet list. A toolbar button appears automatically when Navigation is off.'}
    }),
    contact:group('Contact · איש קשר',{
      mode:{type:'string',ref:'dp.contactMode',label:'Contact source',component:'dropdown',defaultValue:'manual',
        options:[{value:'manual',label:'Manual / expression'},{value:'variables',label:'App variables + manual override'}]},
      name:field('ownerName','Responsible team or name · אחראי',true),
      address:field('supportTo','Support address (priority) · דוא״ל',true),
      fallback:field('supportFallback','BI fallback address · כתובת חלופית',true),
      nameSource:field('nameVariable','Optional name variable (variable mode)'),
      emailSource:field('emailVariable','Optional email variable (variable mode)'),
      tip:{component:'text',label:'Enter variable names only in variable mode. Leave addresses empty for copy only.'}
    },d=>enabled(d,'supportOn')||enabled(d,'infoOn')),
    form:group('Report form · טופס פנייה',{
      topics:field('categories','Categories separated by | (empty = defaults)'),
      subject:field('subjectPattern','Subject · {app} {sheet} {category}'),
      intro:field('intro','Message introduction (optional)'),
      user:flag('allowReporter','Offer to include login · שם משתמש'),
      selections:flag('allowSelections','Allow opt-in selection summary · בחירות')
    },d=>enabled(d,'supportOn'))
  }),
  reportInfo:section('10 · Report information',{
    info:group('Report · מידע על הדוח',{
      enable:flag('infoOn','Show report information · מידע על הדוח'),
      description:field('reportDescription','Description · תיאור',true),
      docs:field('documentation','Documentation URL (HTTPS) · תיעוד',true),
      owner:flag('showContact','Show contact from 09 · הצגת איש קשר'),
      reload:flag('showReload','Last reload · טעינה אחרונה')
    })
  }),
  sharing:section('11 · Sharing',{
    links:group('Links · שיתוף',{
      enable:flag('shareOn','Copy report and sheet links · העתקת קישורים'),
      email:flag('shareMail','Share by email · שיתוף בדוא״ל'),
      note:{component:'text',label:'Links exclude selections and URL parameters. Recipients need existing access.'}
    })
  })
};
function clean(s,n=200){return String(s==null?'':s).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,n);}
function email(v){
  if(/[\r\n]/.test(String(v||'')))return '';
  const a=String(v||'').trim();
  return a.length<=254&&/^[a-z0-9_+\-]+(?:\.[a-z0-9_+\-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(a)?a:'';
}
function docs(v){
  try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch(_){return '';}
}
function choices(p,he){
  const a=String(p.categories||'').split('|').map(s=>clean(s,64)).filter(Boolean);
  return a.length?Array.from(new Set(a)).slice(0,30):he?
    ['נתונים שגויים','נתונים חסרים','בעיית הרשאות','הדוח איטי','תקלה בתצוגה','בקשה לשיפור','שאלה מקצועית','אחר']:
    ['Incorrect data','Missing data','Access problem','Slow report','Display issue','Improvement request','Business question','Other'];
}
function encode(s){return encodeURIComponent(String(s).replace(/[\uD800-\uDFFF]/gu,'�'));}
function links(loc,id,sid){
  const match=loc.pathname.match(/^(.*?)\/sense\/app\/([^/]+)/i);
  if(!match||!/^https?:\/\//i.test(loc.origin))return {};
  let appId=id;
  if(!appId)try{appId=decodeURIComponent(match[2]);}catch(_){return {};}
  if(!appId||/^\.{1,2}$/.test(appId))return {};
  const base=loc.origin+match[1]+'/sense/app/'+encode(appId);
  return {app:base+'/overview',sheet:sid&&!/^\.{1,2}$/.test(sid)?base+'/sheet/'+encode(sid)+'/state/analysis':''};
}
function mail(to,subject,body){
  if(to&&!email(to))return '';
  const url='mailto:'+to+'?subject='+encode(clean(subject,180))+'&body='+encode(body.replace(/\r?\n/g,'\r\n'));
  return url.length<=1900?url:'';
}
function read(run,timeout=2600){
  return new Promise(resolve=>{
    let done=false;
    const timer=setTimeout(()=>end(null),timeout);
    function end(r){if(done)return;done=true;clearTimeout(timer);resolve(r);}
    try{const task=run(end);if(task&&typeof task.then==='function')Promise.resolve(task).then(end,()=>end(null));}
    catch(_){end(null);}
  });
}
async function variable(app,k){
  const v=await read(()=>app.variable.getContent(k));
  const str=v&&v.qContent&&v.qContent.qString;
  return str&&str!=='-'?String(str).trim():'';
}
async function contact(app,p){
  const name=clean(p.ownerName),address=email(p.supportTo),auto=p.contactMode==='variables';
  const nameKey=clean(p.nameVariable),emailKey=clean(p.emailVariable);
  const [owner,to]=await Promise.all([auto&&!name&&nameKey?variable(app,nameKey):'',auto&&!address&&emailKey?variable(app,emailKey):'']);
  return {name:name||clean(owner),to:address||email(to)||email(p.supportFallback),fallback:!address&&!email(to)&&!!email(p.supportFallback)};
}
async function reporter(){
  const r=await read(cb=>qlik.getGlobal().getAuthenticatedUser(cb));
  const s=String(r&&r.qReturn||''),u=/UserId\s*=\s*([^;]+)/i.exec(s);
  return u?clean(u[1].trim().split(/[\\/]/).pop()):'';
}
function metadata(r){
  const l=r&&(r.qLayout||r)||{};
  return {title:clean(l.qTitle||l.qMeta&&l.qMeta.title),time:l.qLastReloadTime||''};
}
function timestamp(time,he){
  const date=new Date(time);
  return !time||!Number.isFinite(date.getTime())||date.getFullYear()<1900?'':date.toLocaleString(he?'he-IL':'en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
}
async function details(app,sid,hints){
  const [layout,sheet]=await Promise.all([
    hints.title&&hints.time?null:read(cb=>app.getAppLayout(cb)),
    hints.sheet||!sid?null:read(async()=>{
      if(app.getObjectProperties){
        const r=await app.getObjectProperties(sid),v=r&&(r.properties||r);
        return v&&(v.qMetaDef&&v.qMetaDef.title||v.title);
      }
      const obj=await app.model.getObject(sid),r=await obj.getLayout(),l=r.qLayout||r;
      return l.qMeta&&l.qMeta.title;
    })
  ]);
  const a=metadata(layout);
  return {title:a.title||hints.title||clean(document.title)||clean(app.id),time:a.time||hints.time,sheet:clean(hints.sheet||sheet||sid)};
}
function selectionSummary(items,he){
  if(!Array.isArray(items))return he?'הבחירות אינן זמינות':'Selections unavailable';
  if(!items.length)return he?'אין בחירות':'No selections';
  const lines=items.slice(0,15).map(f=>{
    const count=Number(f.qSelectedCount||0),txt=typeof f.qSelected==='string'?f.qSelected:
      (Array.isArray(f.qSelected)?f.qSelected:[]).map(v=>v.qName).join(', ');
    return clean(f.qField,70)+' ('+count+')'+(txt?' · '+clean(txt,140)+(txt.length>140?'…':''):'');
  });
  if(items.length>15)lines.push('… +'+(items.length-15));
  return lines.join('\n');
}
// Snapshot only after explicit consent. Release even if the session handle arrives after a timeout.
async function selections(app,he,filterHost){
  const ctl=filterHost&&filterHost.__filterHubController;
  if(ctl&&!ctl.destroyed&&ctl.dpSelectionsReady&&Array.isArray(ctl.selections)){
    return selectionSummary(ctl.selections.map(x=>({qField:x.field,qSelected:x.selected,qSelectedCount:x.count})),he);
  }
  let finished=false,model=null;
  function release(){
    if(!finished||!model)return;
    const id=model.id||(model.qInfo&&model.qInfo.qId)||(model.layout&&model.layout.qInfo&&model.layout.qInfo.qId);
    model=null;if(!id)return;
    try{Promise.resolve(app.destroySessionObject(id)).catch(()=>{});}catch(_){}
  }
  const items=await read(cb=>{
    if(typeof app.destroySessionObject!=='function'){cb(null);return;}
    const task=app.getList('SelectionObject',r=>cb(r&&r.qSelectionObject&&r.qSelectionObject.qSelections));
    Promise.resolve(task).then(m=>{model=m;release();},()=>cb(null));
  });
  finished=true;release();return selectionSummary(items,he);
}
async function copy(str,container){
  try{await navigator.clipboard.writeText(str);return true;}catch(_){}
  const area=document.createElement('textarea');
  area.value=str;area.readOnly=true;area.className='dps-clip';container.append(area);
  try{area.select();return !!document.execCommand('copy');}catch(_){return false;}finally{area.remove();}
}
function actionKeys(p){return ['info','share','support'].filter(k=>p[k+'On']===true);}
function toolbar(p){return !!actionKeys(p).length&&(p.actionButton===true||p.navigator==='off');}
function node(tag,cls,text){
  const n=document.createElement(tag);n.className=cls||'';if(text!==undefined)n.textContent=text;return n;
}
function button(cls,text,fn){
  const b=node('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;
}
function icon(k){
  const paths={info:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20 M12 11v6 M12 7v.3',
    share:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
    support:'M3 14v-2a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-5 M3 12h4v6H5a2 2 0 0 1-2-2z M21 12h-4v6h4z',
    close:'M6 6l12 12M18 6 6 18',more:'M5 12h.1M12 12h.1M19 12h.1'};
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  for(const [key,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':k==='more'?4:1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(key,v);
  path.setAttribute('d',paths[k]);svg.append(path);return svg;
}
function label(k,he){
  return (he?{info:'מידע על הדוח',share:'שיתוף והעתקת קישור',support:'דיווח על תקלה',more:'פעולות'}:
    {info:'Report information',share:'Share & copy link',support:'Report an issue',more:'Actions'})[k];
}
function footer(parent,p,he,open,meta){
  const keys=actionKeys(p);
  if(!keys.length)return;
  const foot=node('footer','dps-foot');
  for(const k of keys){
    const b=button('dps-row','',()=>open(k));b.append(icon(k),node('span','',label(k,he)));b.setAttribute('aria-haspopup','dialog');foot.append(b);
  }
  const time=timestamp(meta&&meta.time,he);
  if(p.infoOn&&p.showReload&&time)foot.append(node('small','',(he?'טעינה אחרונה · ':'Last reload · ')+time));
  parent.append(foot);
}
function modal(s,key,trigger,hints){
  const {p,he,sid}=s,keys=actionKeys(p);
  if(s.dlg||!(keys.includes(key)||key==='more')||s.edit||s.dead)return;
  const t=(a,b)=>he?a:b;
  const app=qlik.currApp(s.ctx),id=clean(app.id||app.model&&app.model.id),urls=links(window.location,id,sid);
  document.dispatchEvent(new CustomEvent('qlik-pro:drawer-open-v1',{detail:{owner:s,extension:'QWorkspace'}}));
  const dlg=node('dialog','dps-dialog');dlg.dir=he?'rtl':'ltr';s.dlg=dlg;
  const head=node('header','dps-head'),title=node('h2'),body=node('div','dps-body'),bar=node('footer','dps-bar');
  const quit=button('dps-x','',()=>dismiss());quit.append(icon('close'));quit.setAttribute('aria-label',t('סגירה','Close'));
  head.append(title,quit);dlg.append(head,body,bar);
  let closed=false,token=0,dirty=false,base=null,person=null;
  const live=()=>!closed&&s.dlg===dlg&&!s.dead;
  function dismiss(force){
    if(!live())return;
    if(!force&&dirty&&!window.confirm(t('לסגור ללא שמירת התיאור?','Discard your description?')))return;
    closed=true;s.dlg=null;s.shutdown=null;
    document.removeEventListener('qlik-pro:drawer-open-v1',peer);
    if(dlg.open)dlg.close();dlg.remove();
    if(!force&&trigger&&trigger.isConnected)trigger.focus({preventScroll:true});
  }
  function peer(e){if(e.detail&&e.detail.owner!==s)dismiss(true);}
  s.shutdown=()=>dismiss(true);
  dlg.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
  dlg.addEventListener('close',()=>dismiss(true));
  dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}});
  dlg.addEventListener('keydown',e=>e.stopPropagation());
  document.addEventListener('qlik-pro:drawer-open-v1',peer);
  document.body.append(dlg);
  const status=node('div','dps-status');status.setAttribute('role','status');
  function setTitle(k){title.textContent=label(k,he);dlg.setAttribute('aria-label',title.textContent);}
  function line(name,value,ltr){
    if(!value)return;
    const row=node('div','dps-line'),v=node('bdi','',value);v.dir=ltr?'ltr':'auto';row.append(node('span','',name),v);body.append(row);
  }
  function field(name,el){const l=node('label','dps-field');l.append(node('span','',name),el);body.append(l);}
  function control(text,on,fn){
    const x=node('input');x.type='checkbox';x.checked=on;
    x.addEventListener('change',()=>fn(x.checked));
    const l=node('label','dps-check');l.append(x,node('span','',text));checks.append(l);return x;
  }
  const checks=node('div','dps-checks');
  function note(text){body.append(node('p','dps-note',text));}
  function actions(...buttons){bar.replaceChildren(status,...buttons);}
  async function copyValue(v,area){
    const ok=await copy(v,dlg);
    if(!live())return;
    status.textContent=ok?t('הועתק','Copied'):t('יש להעתיק ידנית','Copy manually');
    if(!ok){area.focus();area.select();}else if(area.className.includes('dps-preview')&&area.value===v)dirty=false;
  }
  const generic=t('הדוח','Report'),sheetText=t('גיליון','Sheet'),when=t('טעינה אחרונה','Last reload');
  function information(data,who){
    line(generic,data.title);line(sheetText,data.sheet);
    if(p.reportDescription)body.append(node('p','dps-description',String(p.reportDescription).slice(0,3000)));
    if(p.showReload)line(when,timestamp(data.time,he)||t('לא זמין','Unavailable'));
    if(p.showContact){
      line(t('אחראי','Contact'),who.name);
      line(who.fallback?t('תמיכת BI','BI support'):t('דוא״ל','Email'),who.to,true);
    }
    const url=docs(p.documentation);
    if(url){const a=node('a','dps-doc',t('פתיחת התיעוד ↗','Open documentation ↗'));a.href=url;a.target='_blank';a.rel='noopener noreferrer';body.append(a);}
    else if(p.documentation)note(t('נדרש קישור HTTPS תקין','A valid HTTPS link is required.'));
    const more=keys.filter(k=>k!=='info').map(k=>button('dps-btn'+(k==='support'?' dps-primary':''),label(k,he),()=>show(k)));
    actions(...(more.length?more:[button('dps-btn',t('סגירה','Close'),()=>dismiss())]));
  }
  function share(data){
    const target=node('select','dps-in'),url=node('input','dps-in dps-url');url.dir='ltr';url.readOnly=true;
    for(const k of ['sheet','app']){
      if(!urls[k])continue;
      const op=node('option','',(k==='sheet'?sheetText+' · '+data.sheet:generic+' · '+data.title));op.value=k;target.append(op);
    }
    if(!urls.app){note(t('קישור זמין רק בתוך יישום Qlik Sense.','Links require a Qlik Sense application URL.'));return;}
    field(t('מה לשתף?','Share'),target);field(t('קישור','Link'),url);
    note(t('הקישור אינו כולל בחירות. פתיחתו דורשת הרשאות מתאימות.','Links exclude selections. Recipients need existing access.'));
    const send=button('dps-btn',t('שיתוף בדוא״ל','Share by email'),()=>{if(send.dataset.uri)window.location.href=send.dataset.uri;});
    const cp=button('dps-btn dps-primary',t('העתקת קישור','Copy link'),()=>copyValue(url.value,url));
    function select(){
      const k=target.value||'app';url.value=urls[k];
      send.dataset.uri=mail('',data.title+(k==='sheet'?' — '+data.sheet:''),url.value);send.disabled=!send.dataset.uri;
      status.textContent=send.disabled&&p.shareMail?t('קישור ארוך. יש להעתיק.','Long link. Use copy.'):'';
    }
    target.addEventListener('change',select);select();actions(...(p.shareMail?[send,cp]:[cp]));
  }
  function form(data,who){
    const date=new Date().toLocaleString(he?'he-IL':'en-GB'),topics=choices(p,he);
    const category=node('select','dps-in'),description=node('textarea','dps-in dps-write');
    for(const text of topics){const o=node('option','',text);o.value=text;category.append(o);}
    description.dir='auto';description.rows=3;description.maxLength=3000;
    description.placeholder=t('מה קרה ומה ציפית לראות?','What happened? What did you expect?');
    if(who.name&&!who.fallback)line(t('אחראי','Contact'),who.name);
    line(who.fallback?t('תמיכת BI','BI support'):t('לכבוד','To'),who.to||t('לא הוגדרה כתובת. ניתן להעתיק את הפנייה.','No email configured. Copy the report instead.'),!!who.to);
    line(generic,[data.title,data.sheet].filter(Boolean).join(' · '));
    field(t('סוג הפנייה','Category'),category);field(t('תיאור הבעיה','Description'),description);
    body.append(checks);
    let context=false,link=false,includeTime=false,user='',sel='',waitingUser=false,waitingSel=false,seq=0,uid=0,uri='';
    const area=node('textarea','dps-in dps-preview');area.readOnly=true;area.rows=6;
    const cp=button('dps-btn',t('העתקת פרטי הפנייה','Copy report'),()=>copyValue(area.value,area));
    const send=button('dps-btn dps-primary',t('פתיחת דוא״ל','Open email'),()=>{if(uri&&!send.disabled)window.location.href=uri;});
    function update(){
      const cat=category.value||topics[0],lines=[clean(p.intro,350)||t('שלום,','Hello,'),'',cat,description.value.trim(),''];
      if(context){
        if(data.title!==id)lines.push(generic+': '+data.title);
        if(data.sheet&&data.sheet!==sid)lines.push(sheetText+': '+data.sheet);
      }
      if(link)lines.push(urls.sheet||urls.app);
      if(includeTime)lines.push(t('דווח בתאריך: ','Reported: ')+date);
      if(user)lines.push(t('מדווח: ','Reporter: ')+user);
      if(sel)lines.push('',t('סיכום בחירות:','Selection summary:'),sel);
      const subject=clean(String(p.subjectPattern||defaults.subjectPattern).replace(/\{(app|sheet|category)\}/g,(_,k)=>({app:context&&data.title!==id?data.title:'',sheet:context&&data.sheet!==sid?data.sheet:'',category:cat})[k]),180);
      const text=lines.join('\n');
      area.value=(who.to?t('אל: ','To: ')+who.to+'\n':'')+t('נושא: ','Subject: ')+subject+'\n\n'+text;
      uri=who.to?mail(who.to,subject,text):'';
      cp.disabled=waitingUser||waitingSel;send.disabled=cp.disabled||!uri;
      status.textContent=cp.disabled?t('טוען…','Loading…'):who.to&&!uri?t('הפנייה ארוכה. יש להעתיק אותה.','Long report. Use copy.'):'';
    }
    control(t('פרטי הדוח והגיליון','Report and sheet'),false,v=>{context=v;update();});
    if(urls.sheet||urls.app)control(t('קישור','Link'),false,v=>{link=v;update();});
    control(t('תאריך ושעה','Date and time'),false,v=>{includeTime=v;update();});
    async function getUser(v){
      const g=++uid;waitingUser=v;user='';update();
      if(!v)return;const r=await reporter();if(!live()||g!==uid)return;
      waitingUser=false;user=r||t('לא זמין','Unavailable');update();
    }
    if(p.allowReporter)control(t('שם משתמש','Login'),false,getUser);
    if(p.allowSelections)control(t('סיכום בחירות נוכחיות','Current selection summary'),false,async v=>{
      const g=++seq;waitingSel=v;sel='';update();
      if(!v)return;const result=await selections(app,he,s.host.filter);if(!live()||g!==seq)return;
      waitingSel=false;sel=result;update();
    });
    field(t('תצוגה מקדימה','Preview'),area);
    category.addEventListener('change',update);
    description.addEventListener('input',()=>{dirty=!!description.value.trim();update();});
    actions(cp,send);update();
  }
  async function show(k){
    const n=++token;
    setTitle(k);body.replaceChildren();bar.replaceChildren();status.textContent='';
    note(t('טוען…','Loading…'));
    if(k==='more'){
      body.replaceChildren();
      for(const name of keys){
        const b=button('dps-row','',()=>show(name));b.append(icon(name),node('span','',label(name,he)));body.append(b);
      }
      body.querySelector('button').focus();return;
    }
    if(!base)base=details(app,sid,hints||{});
    const need=k==='support'||(k==='info'&&p.showContact);
    if(need&&!person)person=contact(app,p);
    const [data,who]=await Promise.all([base,need?person:null]);
    if(!live()||n!==token)return;
    body.replaceChildren();body.scrollTop=0;
    if(k==='support')form(data,who);else if(k==='info')information(data,who);else share(data);
    const first=body.querySelector('select');if(first)first.focus({preventScroll:true});else quit.focus();
  }
  setTitle(key);
  try{dlg.showModal();}catch(_){dismiss(true);return;}
  show(key);
}
function detach(s){
  if(!s||!s.btn)return;
  window.removeEventListener('resize',s.place);window.removeEventListener('scroll',s.place,true);
  s.btn.remove();s.btn=null;
}
function destroy(s){
  if(!s)return;if(s.shutdown)s.shutdown();s.dead=true;detach(s);
}
function sync(host,p,he,edit,sid,ctx){
  let s=host.tools;
  const signature=JSON.stringify([sid,he,edit,...Object.keys(defaults).map(k=>p[k])]);
  if(!s||s.signature!==signature){
    destroy(s);s=host.tools={signature,he,edit,sid,ctx,host};
  }
  s.p=p;
  if(!toolbar(p)){detach(s);return;}
  const floating=!edit&&p.triggerPlacement==='floating',parent=floating?document.body:host.shell;
  if(s.btn&&s.btn.parentNode!==parent)detach(s);
  if(!s.btn){
    const b=s.btn=button('dps-launch','',()=>{
      if(s.edit||s.dead)return;
      const keys=actionKeys(s.p);
      modal(s,keys.length===1?keys[0]:'more',b,{});
    });
    b.setAttribute('aria-haspopup','dialog');b.setAttribute('data-qlik-pro-trigger','actions');
    s.place=()=>{
      if(!s.btn||!floating)return;
      const g=core.toolbarGeometry(s.p,'actions',window.innerWidth,window.innerHeight,document);
      Object.assign(b.style,{left:g.left+'px',top:g.top+'px',width:g.width+'px',height:g.height+'px'});
    };
    parent.append(b);
    if(floating){window.addEventListener('resize',s.place);window.addEventListener('scroll',s.place,true);}
  }
  const keys=actionKeys(p),k=keys.length===1?keys[0]:'more',b=s.btn;
  b.disabled=edit;b.dir=he?'rtl':'ltr';b.className='dps-launch '+(floating?'dps-float':'dp-module');
  b.replaceChildren(icon(k),node('span','',label(k,he)));b.title=label(k,he);b.setAttribute('aria-label',b.title);
  core.applyButtonStyle(b,p);s.place();
  if(p.buttonWidth<76)b.querySelector('span').hidden=true;
}
return {defaults,props,toolbar,footer,metadata,sync,modal,destroy,actionKeys,
  _test:{email,docs,choices,links,mail,contact,selectionSummary,selections,timestamp,read}};
});
