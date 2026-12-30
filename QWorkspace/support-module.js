// QWorkspace 1.4.10. UI and context are scoped to one QWorkspace object.
// Read only. No repository queries, application patches or external requests.
define(['qlik','./shared-core','css!./support.css'],function(qlik,core){
'use strict';
const defaults={
  supportOn:false,infoOn:false,shareOn:false,actionButton:false,
  contactMode:'manual',supportTo:'',supportFallback:'',ownerName:'',nameVariable:'',emailVariable:'',
  categories:'',subjectPattern:'[Qlik] {category}',intro:'',
  allowSelections:false,allowReporter:false,showContact:false,
  supportRoutes:[],supportExcludeFields:'',supportReloadHours:0,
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
      enable:flag('supportOn','Contact support · פנייה לתמיכה'),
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
      user:flag('allowReporter','Include login if enabled · שם משתמש'),
      selections:flag('allowSelections','Include selections if enabled · בחירות'),
      excluded:field('supportExcludeFields','Exclude fields from email · names separated by |'),
      reloadHours:{ref:'dp.supportReloadHours',type:'integer',min:0,defaultValue:0,label:'Warn when reload is older than (hours) · 0 = off'}
    },d=>enabled(d,'supportOn')),
    routing:group('Support routing · ניתוב פניות',{
      tip:{component:'text',label:'Optional. Match a topic, sheet ID or both. More specific rules win, then topic, then sheet. Otherwise the report contact is used.'},
      routes:{type:'array',ref:'dp.supportRoutes',label:'Recipients',itemTitleRef:'address',allowAdd:true,allowRemove:true,allowMove:true,
        addTranslation:'Add recipient',items:{
          topic:{ref:'topic',type:'string',label:'Exact category · empty = any',defaultValue:''},
          sheetId:{ref:'sheetId',type:'string',label:'Sheet ID · empty = all',defaultValue:''},
          team:{ref:'team',type:'string',label:'Team name',defaultValue:''},
          address:{ref:'address',type:'string',label:'Recipient email',defaultValue:''}
        }}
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
// A configured category may be one of the built-in labels in either language.
function topicIndex(topic){
  const index=choices({},true).indexOf(topic);
  return index>=0?index:choices({},false).indexOf(topic);
}
function topicHint(topic,he){
  const hints=he?[
    'איזה ערך מוצג ומה הערך הצפוי? ציינו גם את התקופה.',
    'אילו נתונים חסרים ולאיזו תקופה?',
    'לאיזה דוח או גיליון ניסיתם להיכנס? מה הופיע בהודעה?',
    'איזו פעולה ביצעתם וכמה זמן המתנתם?',
    'מה לא מוצג כראוי ובאיזה חלק של הגיליון?',
    'מה הייתם רוצים לשנות ואיך זה יעזור לכם?',
    'על איזה נתון או חישוב תרצו לשאול?',
    'תארו בקצרה את הבקשה שלכם.'
  ]:[
    'Which value is shown? What did you expect, and for which period?',
    'Which data is missing, and for what period?',
    'Which report or sheet did you try to open? What message appeared?',
    'What were you doing and how long did you wait?',
    'Which part of the sheet looks wrong?',
    'What would you change, and how would it help?',
    'Which figure or calculation would you like to understand?',
    'Briefly describe what you need.'
  ];
  return hints[topicIndex(topic)]||(he?'כדאי לציין את שם המדד או הטבלה הרלוונטיים.':'Please include the relevant KPI or table name.');
}
function supportRoute(p,sid,topic,contact){
  let match=null,rank=0;
  for(const rule of Array.isArray(p.supportRoutes)?p.supportRoutes:[]){
    if(!rule)continue;
    const cat=clean(rule.topic,64),sheet=clean(rule.sheetId);
    if(!cat&&!sheet||sheet&&sheet!==sid)continue;
    if(cat&&cat!==topic&&(topicIndex(cat)<0||topicIndex(cat)!==topicIndex(topic)))continue;
    const score=(cat?2:0)+(sheet?1:0);
    if(score>rank){match=rule;rank=score;}
  }
  if(!match)return contact;
  const to=email(match.address);
  return {to,name:clean(match.team),invalid:!to};
}
function clientInfo(){
  const ua=String(navigator.userAgent||'');
  const agent=/(Edg|Firefox|OPR)\/(\d+)/i.exec(ua)||/(Chrome|Version)\/(\d+)/i.exec(ua);
  const face=agent?(({Edg:'Edge',OPR:'Opera',Version:'Safari'})[agent[1]]||agent[1])+' '+agent[2]:'';
  const screen=window.screen||{};
  return [face,screen.width&&screen.height?screen.width+'×'+screen.height+' px':'',
    window.innerWidth&&window.innerHeight?'viewport '+window.innerWidth+'×'+window.innerHeight:'','QWorkspace 1.4.10'].filter(Boolean).join(' · ');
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
  const s=String(r&&r.qReturn||''),u=/UserId\s*=\s*([^;]+)/i.exec(s),d=/UserDirectory\s*=\s*([^;]+)/i.exec(s);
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
function selectionSummary(items,he,exclude,stateName){
  const state=stateName&&stateName!=='$'?(he?'מצב חלופי: ':'Alternate state: ')+clean(stateName,80):'';
  const withState=txt=>state?state+'\n'+txt:txt;
  const key=name=>String(name||'').trim().replace(/^\[(.*)\]$/,'$1').replace(/\]\]/g,']').toLowerCase();
  const denied=new Set(String(exclude||'').split('|').map(key).filter(Boolean));
  if(!Array.isArray(items))return withState(he?'הבחירות אינן זמינות':'Selections unavailable');
  if(!items.length)return withState(he?'אין בחירות':'No selections');
  const lines=items.filter(f=>f&&f.qField&&!denied.has(key(f.qField))).map(f=>{
    const count=Number(f.qSelectedCount||0),txt=typeof f.qSelected==='string'?f.qSelected:
      (Array.isArray(f.qSelected)?f.qSelected:[]).map(v=>v.qName).join(', ');
    return clean(f.qField,70)+' ('+count+')'+(txt?' · '+clean(txt,140)+(txt.length>140?'…':''):'');
  });
  if(lines.length<items.length)lines.push(he?'חלק מהבחירות הושמטו לפי הגדרות הדוח':'Some selections omitted by report settings');
  return withState(lines.join('\n'));
}
// Snapshot when support opens, subject to the configured reporting policy. Release even if the session handle arrives after a timeout.
async function selections(app,he,filterHost,exclude,stateName){
  const ctl=filterHost&&filterHost.__filterHubController;
  const effectiveState=String((ctl&&ctl.stateName)||stateName||'$').trim()||'$';
  if(ctl&&!ctl.destroyed&&ctl.dpSelectionsReady&&Array.isArray(ctl.selections)){
    return selectionSummary(ctl.selections.map(x=>({qField:x.field,qSelected:x.selected,qSelectedCount:x.count})),he,exclude,effectiveState);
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
    const onReply=r=>cb(r&&r.qSelectionObject&&r.qSelectionObject.qSelections);
    const task=effectiveState!=='$'&&typeof app.createGenericObject==='function'?
      app.createGenericObject({qInfo:{qType:'SelectionObject'},qSelectionObjectDef:{qStateName:effectiveState}},onReply):
      app.getList('SelectionObject',onReply);
    Promise.resolve(task).then(m=>{model=m;release();},()=>cb(null));
  });
  finished=true;release();return selectionSummary(items,he,exclude,effectiveState);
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
    mail:'M3 4h18v16H3Z M3 5l9 7 9-7',
    copy:'M8 8h13v13H8Z M4 16H3V3h13v1',check:'M4 12l5 5L20 6',
    support:'M3 14v-2a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-5 M3 12h4v6H5a2 2 0 0 1-2-2z M21 12h-4v6h4z',
    close:'M6 6l12 12M18 6 6 18',more:'M5 12h.1M12 12h.1M19 12h.1'};
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(svg.namespaceURI,'path');
  for(const [key,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':k==='more'?4:1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(key,v);
  path.setAttribute('d',paths[k]);svg.append(path);return svg;
}
function label(k,he){
  return (he?{info:'מידע על הדוח',share:'שיתוף והעתקת קישור',support:'פנייה לתמיכה',more:'פעולות'}:
    {info:'Report information',share:'Share & copy link',support:'Contact support',more:'Actions'})[k];
}
function shortLabel(k,he){
  return (he?{info:'מידע',share:'שיתוף',support:'תמיכה',more:'פעולות'}:
    {info:'Info',share:'Share',support:'Support',more:'Actions'})[k]||label(k,he);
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
  let closed=false,token=0,base=null,person=null;
  const live=()=>!closed&&s.dlg===dlg&&!s.dead;
  function dismiss(force){
    if(!live())return;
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
  function note(text){body.append(node('p','dps-note',text));}
  function actions(...buttons){bar.replaceChildren(status,...buttons);}
  async function copyValue(v,area){
    const ok=await copy(v,dlg);
    if(!live())return;
    status.textContent=ok?t('הועתק','Copied'):t('יש להעתיק ידנית','Copy manually');
    if(!ok){area.focus();area.select();}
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
    dlg.classList.add('dps-support');
    const topics=choices(p,he),unavailable=t('לא זמין','Unavailable');
    const reportName=node('div','dps-sub');
    reportName.append(node('bdi','',data.title));
    if(data.sheet)reportName.append(node('span','',' · '),node('bdi','',data.sheet));
    const badge=node('span','dps-badge'),heading=node('div','dps-heading');
    badge.append(icon('support'));
    heading.append(title,reportName);
    head.replaceChildren(badge,heading,quit);

    const formView=node('div','dps-edit'),preview=node('div','dps-read');
    const back=button('dps-link',t('חזרה לעריכה','Back to form'),()=>display(false));
    const area=node('pre','dps-preview');
    area.dir='auto';area.tabIndex=0;
    preview.append(back,area);preview.hidden=true;
    body.append(formView,preview);

    const category=node('select','dps-in dps-topic');
    const placeholder=node('option','',t('בחרו סוג פנייה','Choose a category'));
    placeholder.value='';placeholder.disabled=true;placeholder.selected=true;
    category.append(placeholder);
    for(const topic of topics){
      const option=node('option','',topic);
      option.value=topic;category.append(option);
    }
    // The initial state must remain unclassified, even for a single custom category.
    category.value='';category.required=true;
    const description=node('textarea','dps-in dps-write');
    description.rows=4;description.dir=he?'rtl':'ltr';description.maxLength=3000;description.required=true;
    description.placeholder=t('מה קרה ומה ציפיתם לראות?','What happened? What did you expect?');
    // Only the text survives a close on this mounted object. Re-read context on every opening.
    description.value=s.draftText||'';
    const count=node('bdi','dps-count');count.dir='ltr';
    const hint=node('small','dps-hint'),tip=node('small','dps-hint',
      t('אפשר לצרף צילום מסך לטיוטה לפני השליחה.','You can attach a screenshot to the draft before sending.'));
    const reset=button('dps-link dps-reset',t('ניקוי התיאור','Clear description'),()=>{
      description.value='';saveText();description.focus();
    });
    function input(labelText,control,meta){
      const l=node('label','dps-field'),caption=node('span','dps-caption',labelText);
      if(meta)caption.append(meta);
      l.append(caption,control);formView.append(l);
    }
    input(t('סוג הפנייה','Category'),category);
    input(t('תיאור הפנייה','Description'),description,count);
    const notes=node('div','dps-notes');notes.append(hint,reset);formView.append(notes);
    const reload=timestamp(data.time,he),hours=Number(p.supportReloadHours);
    if(reload&&hours>0&&Date.now()-new Date(data.time).getTime()>hours*3600000){
      formView.append(node('p','dps-alert',t('הנתונים לא עודכנו מאז ','Last data reload was ')+reload+
        t('. ייתכן שחסרים נתונים עדכניים.','. Recent data may be missing.')));
    }
    const card=node('section','dps-summary'),summaryHead=node('div','dps-summary-head');
    summaryHead.append(icon('check'),node('strong','',t('פרטים שיצורפו אוטומטית','Included automatically')));
    const included=node('div','dps-included'),team=node('div','dps-team');
    const peek=button('dps-link',t('תצוגה מקדימה של המייל','Preview email'),()=>{if(validate())display(true);});
    card.append(summaryHead,included,team,peek);formView.append(card,tip);

    const date=new Date().toLocaleString(he?'he-IL':'en-GB'),url=urls.sheet||urls.app;
    const technical=clientInfo(),sendLabel=node('span');
    const send=button('dps-btn dps-primary','',()=>deliver(false));
    const cp=button('dps-btn dps-copy','',()=>deliver(true));
    send.append(icon('mail'),sendLabel);
    cp.append(icon('copy'),node('span','',t('העתקת הפנייה','Copy report')));
    actions(send,cp);
    const notice=node('div','dps-notice');notice.setAttribute('role','status');
    body.append(notice);
    let waiting=true,busy=false,user='',sel='',revision=0;
    const includedFields=[t('דוח וגיליון','Report and sheet'),url&&t('קישור','Link'),
      t('תאריך ושעה','Date and time'),p.allowReporter&&t('שם משתמש','Login'),
      p.allowSelections&&t('סיכום בחירות','Selection summary'),when,t('פרטים טכניים','Technical details')];
    included.textContent=includedFields.filter(Boolean).join(' · ');

    function message(){
      const cat=category.value,recipient=supportRoute(p,sid,cat,who);
      const pattern=p.subjectPattern||defaults.subjectPattern;
      const subject=clean(String(pattern).replace(/\{(app|sheet|category)\}/g,(_,k)=>
        ({app:data.title,sheet:data.sheet,category:cat})[k]),180);
      const lines=[clean(p.intro,350)||t('שלום,','Hello,'),'',cat,description.value.trim(),'',
        generic+': '+data.title,sheetText+': '+(data.sheet||unavailable)];
      if(url)lines.push(url);
      lines.push(t('מועד הפנייה: ','Reported: ')+date,when+': '+(reload||unavailable));
      if(p.allowReporter)lines.push(t('מדווח: ','Reporter: ')+(user||unavailable));
      if(p.allowSelections)lines.push('',t('סיכום בחירות','Selection summary'),sel||unavailable);
      lines.push('',technical);
      if(id)lines.push('App ID: '+id);
      if(sid)lines.push('Sheet ID: '+sid);
      const text=lines.join('\n'),to=recipient.to;
      const full=(to?t('אל: ','To: ')+to+'\n':'')+t('נושא: ','Subject: ')+subject+'\n\n'+text;
      const uri=to?mail(to,subject,text):'';
      return {recipient,subject,text,full,uri};
    }
    function display(readOnly){
      formView.hidden=readOnly;preview.hidden=!readOnly;
      title.textContent=readOnly?t('תצוגה מקדימה','Email preview'):label('support',he);
      dlg.setAttribute('aria-label',title.textContent);
      body.scrollTop=0;
      (readOnly?back:!category.value?category:description).focus();
    }
    function validate(){
      const control=!category.value?category:!description.value.trim()?description:null;
      if(!control)return true;
      display(false);
      status.textContent=control===category?t('בחרו סוג פנייה','Choose a category'):t('כתבו תיאור קצר','Enter a description');
      control.setAttribute('aria-invalid','true');control.focus();
      return false;
    }
    function update(){
      revision++;
      const m=message(),r=m.recipient,valid=!!(category.value&&description.value.trim());
      description.dir=description.value?'auto':he?'rtl':'ltr';
      count.textContent=description.value.length+' / 3000';
      hint.textContent=topicHint(category.value,he);
      reset.hidden=!description.value;
      team.textContent=r.to?t('לידי ','To ')+(r.name||t('צוות התמיכה','Support team')):'';
      const long=!!r.to&&!m.uri&&valid;
      sendLabel.textContent=long?t('העתקה ופתיחת טיוטה','Copy & open draft'):t('פתיחת טיוטה במייל','Open email draft');
      notice.textContent=waiting?'':r.invalid?t('כתובת היעד אינה תקינה. ניתן להעתיק את הפנייה.','Invalid route address. Copy the report instead.'):
        !r.to&&category.value?t('לא הוגדרה כתובת. ניתן להעתיק את הפנייה.','No recipient configured. Copy the report instead.'):
        long?t('הפנייה ארוכה. התוכן יועתק ללוח. הדביקו אותו בטיוטה באמצעות Ctrl+V.','Long report. The body will be copied. Paste it into the draft with Ctrl+V.'):'';
      notice.hidden=!notice.textContent;
      area.textContent=m.full;
      peek.disabled=waiting||busy;
      cp.disabled=waiting||busy;
      send.disabled=waiting||busy||(!r.to&&!!category.value);
      status.textContent=waiting?t('טוען…','Loading…'):'';
      if(category.value)category.removeAttribute('aria-invalid');
      if(description.value.trim())description.removeAttribute('aria-invalid');
    }
    function saveText(){s.draftText=description.value;update();}
    category.addEventListener('change',update);
    description.addEventListener('input',saveText);
    function selectManually(m){
      display(true);
      area.textContent=m.full;area.focus();
      try{
        const range=document.createRange();range.selectNodeContents(area);
        const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
      }catch(_){}
      status.textContent=t('העתיקו את הפנייה ידנית (Ctrl+C)','Copy the report manually (Ctrl+C)');
    }
    async function deliver(copyOnly){
      if(!live()||waiting||busy||!validate())return;
      if(preview.hidden){display(true);status.textContent=t('בדקו את התוכן והנמען לפני הייצוא','Review the content and recipient before exporting');return;}
      const m=message(),current=revision;
      if(!copyOnly&&!m.recipient.to)return;
      if(!copyOnly&&m.uri){
        try{window.location.href=m.uri;}catch(_){selectManually(m);}
        return;
      }
      busy=true;send.disabled=cp.disabled=peek.disabled=true;
      const ok=await copy(copyOnly?m.full:m.text,dlg);
      if(!live())return;
      busy=false;
      const changed=current!==revision;
      update();
      if(changed){status.textContent=t('הפנייה השתנתה. נסו שוב.','The report changed. Try again.');return;}
      if(!ok){selectManually(m);return;}
      if(copyOnly){status.textContent=t('הועתק','Copied');return;}
      const draft=mail(m.recipient.to,m.subject,'');
      if(!draft){selectManually(m);return;}
      status.textContent=t('הועתק. הדביקו בטיוטה (Ctrl+V)','Copied. Paste into draft (Ctrl+V)');
      try{window.location.href=draft;}catch(_){selectManually(m);}
    }
    update();
    Promise.all([
      p.allowReporter?reporter():'',
      p.allowSelections?selections(app,he,s.host&&s.host.filter,p.supportExcludeFields,p.qStateName):''
    ]).then(results=>{
      if(!live())return;
      [user,sel]=results;waiting=false;update();
    },()=>{if(live()){waiting=false;update();}});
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
  if(s.unwatch){s.unwatch();s.unwatch=null;}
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
    if(floating)s.unwatch=core.watchViewport(s.place);
  }
  const keys=actionKeys(p),k=keys.length===1?keys[0]:'more',b=s.btn;
  b.disabled=edit;b.dir=he?'rtl':'ltr';b.className='dps-launch '+(floating?'dps-float':'dp-module')+(p.arrangement==='combined'?' dp-combined':'');
  b.replaceChildren(icon(k),node('span','',shortLabel(k,he)));b.title=label(k,he);b.setAttribute('aria-label',b.title);
  core.applyButtonStyle(b,p);s.place();
  const caption=b.querySelector('span');
  caption.hidden=p.buttonWidth<62;
}
return {defaults,props,toolbar,footer,metadata,sync,modal,destroy,actionKeys,
  _test:{supportRoute,topicHint,clientInfo,email,docs,choices,links,mail,contact,selectionSummary,selections,timestamp,read}};
});
