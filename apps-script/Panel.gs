function doGet(){
 return HtmlService.createHtmlOutput(MS_HTML_).setTitle("Mato School · Captación y admisiones").addMetaTag("viewport","width=device-width, initial-scale=1");
}
function panelMato(start,end){
 const now=Utilities.formatDate(new Date(),'America/New_York','yyyy-MM-dd');
 start=start||'2026-12-26';end=end||now;
 if(![start,end].every(s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s)||start<'2026-12-26'||start>end||end>now)throw Error('Revisa las fechas');
 try{
 const cache=CacheService.getScriptCache(),key='v11:'+start+':'+end,prior=cache.get(key);
 if(prior)return JSON.parse(prior);
 const result=readSchool_(start,end);
 result.updated=Utilities.formatDate(new Date(),'America/New_York','HH:mm:ss');
 cache.put(key,JSON.stringify(result),45);
 return result;
 }catch(e){console.error(String(e));throw Error('No se pudo consultar el panel. Se volverá a intentar automáticamente.')}
}
function readSchool_(start,end){
 const today=Utilities.formatDate(new Date(),'America/New_York','yyyy-MM-dd');
 start=start||'2026-12-26';end=end||today;
 if(![start,end].every(x=>/^\d{4}-\d\d-\d\d$/.test(x))||start>end||end>today)throw Error('Revisa las fechas');
 const sh=Sheets.Spreadsheets.Values.get(setting_('CRM_ID'),'Solicitudes!A2:O').values||[];
 const out={start,end,today,leads:0,enrolled:0,missing:0,source:{},schedule:{},lang:{},stage:{},device:{},steps:{},clicks:0,views:0};
 function inc(m,k){k=String(k||'Sin indicar').trim();if(!Object.prototype.hasOwnProperty.call(Object.prototype,k))m[k]=(m[k]||0)+1}
 const leadTags=[];
 const safeSource=s=>clean(s);
 const safe=(s,re)=>re.test(s)?s:'Otros';
 const seen=new Set();
 sh.forEach(r=>{
 const dt=String(r[1]||'').slice(0,10);
 if(!r[0]||seen.has(r[0])||String(r[14]||'').trim()!=='Real'||dt<start||dt>end)return;
 const pairs=String(r[9]||'').match(/utm_(?:source|medium|campaign|content|term)=[a-z0-9_.%-]+/ig)||[];
 const conv=String(r[9]||'').match(/conv_(?:source|medium|campaign|content|term)=[^&]+/ig)||[];
 leadTags.push(tagsFor('?'+(conv.some(x=>/^conv_source=/i.test(x))?conv.map(x=>x.replace(/^conv_/i,'utm_')):pairs).join('&')));
 seen.add(r[0]);out.leads++;if(/^matriculad/i.test(r[11]))out.enrolled++;if(!r[12])out.missing++;
 const src=(String(r[9]||'').match(/utm_source=([a-z0-9_.-]+)/i)||[])[1]||'Sin UTM';
 inc(out.source,safeSource(src[0].toUpperCase()+src.slice(1)));inc(out.schedule,safe(r[5],/^(fin de semana|entre semana|fines de semana|weekends?|weekdays?)$/i));inc(out.lang,safe(r[7],/^(español|inglés|english|spanish)$/i));inc(out.stage,safe(r[11],/^(nuevo|contactado|en seguimiento|interesado|inscrito|matriculad[oa]|no interesado|pendiente|perdido|cerrado)$/i));
 });
 const prop='properties/'+setting_('GA4_ID'),f=(fieldName,value)=>({filter:{fieldName,stringFilter:{matchType:'FULL_REGEXP',value}}}),not=notExpression=>({notExpression}),and=(...expressions)=>({andGroup:{expressions}});
 const meta=AnalyticsData.Properties.getMetadata(prop+'/metadata').dimensions.map(x=>x.apiName);
 if(!meta.includes('customEvent:original_content'))throw Error('Dimensión original_content no disponible');
 const filters=[not(and(f('date','20261227'),f('customEvent:original_content','formulario_mato_school_(en|es)')))];
 for(const dim of ['customEvent:original_campaign','customEvent:conversion_campaign','customEvent:original_source','customEvent:conversion_source','sessionCampaignName','customEvent:original_content']){
 if(meta.includes(dim))filters.push(not(f(dim,'(.*[_. -])?(qa|prueba|pruebas|test|demo|testing)([_. -].*|[0-9].*)?')));
 }
 const events=['form_view','form_start','(form|article|direct)_submit','(banner|article|form|direct|link)_click'];
 const requests=events.map((ev,i)=>({dateRanges:[{startDate:start,endDate:end}],metrics:[{name:'eventCount'},{name:'totalUsers'}],dimensions:i===3?[]:[{name:'deviceCategory'}],metricAggregations:i===3?[]:['TOTAL'],dimensionFilter:and(f('eventName','mato_school_'+ev),...filters)}));
 const sourceDim=meta.includes('customEvent:original_source')?'customEvent:original_source':'sessionSource';
 requests.push({...requests[0],dimensions:[{name:sourceDim}],metricAggregations:[]});
 const sessionsReport=AnalyticsData.Properties.runReport({dateRanges:requests[0].dateRanges,dimensionFilter:requests[0].dimensionFilter,metrics:[{name:'sessions'},{name:'eventCount'}]},prop);
 out.sessions=Number(sessionsReport.rows?.[0]?.metricValues[0].value||0);
 out.sessionViews=Number(sessionsReport.rows?.[0]?.metricValues[1].value||0);
 const query={dateRanges:requests[0].dateRanges,dimensionFilter:requests[0].dimensionFilter,metrics:[{name:'sessions'}]};
 function clean(v){
  v=String(v||'').trim();
  if(!v||/^\((not set|direct|none|organic|referral|not provided)\)$/i.test(v))return '—';
  return /^[\p{L}\p{N} ._-]{1,100}$/u.test(v)&&!/[0-9]{9}/.test(v)&&!/(?:\d[ .-]*){10}/.test(v)?v:'Reservado';
 }
 function tagsFor(url){
 const p={};
 for(const part of (url.split('?')[1]||'').split('#')[0].split('&')){
 const [key,v]=part.split('=');
 if(!/^utm_(source|medium|campaign|content|term)$/i.test(key))continue;
 try{p[key.toLowerCase()]=decodeURIComponent((v||'').replace(/\+/g,' '))}catch(e){}
 }
 return ['source','medium','campaign','content','term'].map(k=>clean(p['utm_'+k]));
 }
 function routeRows(){
 const exact=(fieldName,value)=>({filter:{fieldName,stringFilter:{matchType:'EXACT',value,caseSensitive:true}}});
 const dims=new Set(Array.from(JSON.stringify(query.dimensionFilter).matchAll(/"fieldName":"([^"]+)"/g),m=>m[1]));
 const fields=['pageLocation','sessionSource','customEvent:original_content','customEvent:conversion_content','customEvent:conversion_medium','sessionCampaignName','customEvent:conversion_campaign','customEvent:conversion_term','customEvent:conversion_source'].filter(d=>(!d.startsWith('customEvent:')||meta.includes(d))&&(dims.has(d)||dims.size<9&&dims.add(d)));
 const dimensions=fields.map(name=>({name})),items=[];
 let offset=0,expected;
 do{
 const report=AnalyticsData.Properties.runReport({...query,dimensions,offset,limit:5000,orderBys:fields.map(dimensionName=>({dimension:{dimensionName}}))},prop);
 if(report.metadata?.dataLossFromOtherRow)throw Error('Datos agrupados por Analytics');
 expected=Number(report.rowCount||0);
 for(const r of report.rows||[]){
 const vals=r.dimensionValues.map(d=>d.value||''),raw=Object.fromEntries(fields.map((d,i)=>[d,vals[i]]));
 const url=raw.pageLocation,session=['sessionSource','sessionMedium','sessionCampaignName','sessionManualAdContent','sessionManualTerm'].map(k=>clean(raw[k]));
 let t=tagsFor(url),origin='',fallback=false;
 const content=clean(raw['customEvent:conversion_content']),source=clean(raw['customEvent:conversion_source']),prior=clean(raw['customEvent:original_content']);
 const foreign=a=>/realty|mato[_-]lehigh|whatsapp[_-]lehigh/i.test(a.join(' '));
 if(t.every(x=>x==='—')){
 fallback=true;
 if(source!=='—'||content!=='—')t=[source,clean(raw['customEvent:conversion_medium']),clean(raw['customEvent:conversion_campaign']),content,clean(raw['customEvent:conversion_term'])];
 if(t[3]==='—'&&prior!=='—')t[3]=prior;
 if(t[0]==='—'&&/^https?:\/\/swflrealestatedata\.com\/mato-school\/solicitud\/?$/i.test(url)&&/^(img|cta)_/.test(t[3]))t[0]='blog';
 if(t[0]==='—'&&!foreign(session)&&session[0]!=='—'&&(t[3]==='—'||t[3]===session[3]))t=session.slice();
 }
 if(foreign(t)||/[?&]action=(?!mato_school(?:&|$))/i.test(url))t=['—','—','—','—','—'];
 else if(!foreign(session)&&session[0]!=='—'&&t[0]!=='—'&&session[0].toLowerCase()!==t[0].toLowerCase()&&session[2]!=='—')origin=session[0];
 items.push({prior,t,origin,fallback,vals,n:Number(r.metricValues[0].value)});
 }
 if(!report.rows?.length)break;
 offset+=report.rows.length;
 }while(offset<expected);

 // Complete missing fields only where a single recorded link matches all known keys.
 const full=Array.from(new Map(items.filter(a=>!a.fallback&&a.t[0]!=='—').map(a=>[JSON.stringify(a.t),a.t])).values());
 for(const a of items)if(a.fallback&&a.t[3]!=='—'&&a.t[2]!=='—'){
 const match=full.filter(t=>a.t.every((v,i)=>v==='—'||v===t[i]));
 if(match.length===1)a.t=match[0];
 }
 const byKey=new Map();
 for(const a of items){
 const id=JSON.stringify([a.t,a.origin]),b=byKey.get(id)||{...a,n:0,values:[]};
 b.n+=a.n;b.values.push(a.vals);byKey.set(id,b);
 }
 const groups=Array.from(byKey.values()).sort((a,b)=>a.t.filter(v=>v==='—').length-b.t.filter(v=>v==='—').length||JSON.stringify(a.t).localeCompare(JSON.stringify(b.t))||a.origin.localeCompare(b.origin));
 const result=[],sum=groups.reduce((n,a)=>n+a.n,0);
 let used=0;
 const prefix=[];
 for(const [i,a] of groups.entries()){
 let n=a.n;
 if(sum!==out.sessions){
 for(const v of a.values)prefix.push(and(...fields.map((d,j)=>exact(d,v[j]))));
 const total=i===groups.length-1?out.sessions:Number(AnalyticsData.Properties.runReport({...query,dimensionFilter:and(query.dimensionFilter,{orGroup:{expressions:prefix.slice()}})},prop).rows?.[0]?.metricValues[0].value||0);
 n=total-used;
 }
 if(n<0||n>a.n)throw Error('Sesiones incompatibles');
 used+=n;
 if(n)result.push([...a.t,a.origin,n]);
 }
 if(used!==out.sessions)throw Error('Revisar sesiones');

 if(!fields.includes('sessionSource')){
 const keys=['customEvent:original_content','sessionSource','sessionCampaignName'];
 const sources=new Map();
 let pos=0;
 while(true){
 const q=AnalyticsData.Properties.runReport({...query,dimensions:keys.map(name=>({name})),orderBys:keys.map(dimensionName=>({dimension:{dimensionName}})),limit:5000,offset:pos},prop);
 for(const row of q.rows||[]){
 const [id,source,campaign]=row.dimensionValues.map(v=>clean(v.value));
 if(id==='—')continue;
 const m=sources.get(id)||new Map(),key=campaign==='—'||source==='—'||/realty|mato[_-]lehigh/i.test(source+' '+campaign)?'':source;
 m.set(key,(m.get(key)||0)+Number(row.metricValues[0].value));sources.set(id,m);
 }
 pos+=q.rows?.length||0;if(!q.rows?.length||pos>=Number(q.rowCount||0))break;
 }
 for(const [id,m] of sources){
 const targets=result.filter(t=>t[3]===id&&t[0]!=='—');
 if(targets.length!==1||items.some(a=>(a.prior===id)!==(a.t[3]===id)))continue;
 const t=targets[0];
 if(Array.from(m.values()).reduce((n,x)=>n+x,0)!==t[6])continue;
 for(const [from,n] of m)if(from&&from!==t[0]&&n>0){
 result.push([...t.slice(0,5),from,n]);t[6]-=n;
 }
 }
 }
 return result.filter(t=>t[6]>0).sort((a,b)=>b[6]-a[6]||Number(!!a[5])-Number(!!b[5]));
 }
 out.links=routeRows();
 const buckets=new Map();
 const idFor=t=>JSON.stringify(t.slice(0,5));
 for(const t of out.links){
 if(t[0]==='—'||t.includes('Reservado'))continue;
 const id=idFor(t),b=buckets.get(id)||{leads:0,access:0,rows:0};
 b.access+=t[6];b.rows++;buckets.set(id,b);
 }
 out.unmatched=0;
 for(const t of leadTags){const b=buckets.get(idFor(t));if(b)b.leads++;else {const matches=Array.from(buckets).filter(([key])=>{const v=JSON.parse(key);return v[0]===t[0]&&v[3]!=='—'&&v[3]===t[3]&&v.every((x,i)=>x==='—'||x===t[i])});if(matches.length===1)matches[0][1].leads++;else out.unmatched++}}
 const shown=new Set();
 for(const t of out.links){
 const id=idFor(t),b=buckets.get(id);
 if(!b)t.push(null);
 else if(shown.has(id))t.push({shared:true});
 else {t.push(b);shown.add(id)}
 }
 const reports=AnalyticsData.Properties.batchRunReports({requests},prop).reports;
 const val=(row,j)=>Number(row?.metricValues?.[j]?.value||0);
 out.steps.all=[0,0,0];
 reports.forEach((report,i)=>{
 if(i===4){
 const origins=new Map();for(const r of report.rows||[]){const k=safeSource(r.dimensionValues[0].value);origins.set(k,(origins.get(k)||0)+val(r,0))}out.origins=Array.from(origins);return}
 if(i===3){out.web=val(report.rows?.[0],0);return}
 if(report.rows?.length&&!report.totals?.length)throw Error('Faltan totales de Analytics');
 out.steps.all[i]=val(report.totals?.[0],1);
 if(i===0)out.views=val(report.totals?.[0],0);
 for(const row of report.rows||[]){
 const key=row.dimensionValues[0].value;
 if(!out.steps[key])out.steps[key]=[0,0,0];
 out.steps[key][i]=val(row,1);if(i===0)out.device[key]=val(row,1);
 }
 });
 const rows=Sheets.Spreadsheets.Values.get(setting_('JETPACK_ID'),'Jetpack!A1:H').values||[];
 if(rows[0]?.[2]!=='Clics Jetpack'||rows[0]?.[6]!=='utm_content')throw Error('Revisar columnas de Jetpack');
 const totals=new Map();
 for(const r of rows.slice(1)){
 const [label,lang,n,src,medium,campaign,content,sent]=r;
 const date=String(sent).replace(/-/g,'');
 if(!/^Formulario · Mato School$/i.test(label)||medium!=='email'||!/^formulario_mato_school_(es|en)$/i.test(content)||!/^\d{8}$/.test(date)||date<start.replace(/-/g,'')||date>end.replace(/-/g,'')||/(^|[_-])(qa|test|demo|prueba)([_-]|$)/i.test(campaign))continue;
 const id=[src,campaign,content,date].join('|');
 if(!/^\d+$/.test(n))throw Error('Revisar clics Jetpack');
 totals.set(id,Math.max(totals.get(id)||0,Number(n)));
 }
 out.mail=Array.from(totals.values()).reduce((a,b)=>a+b,0);
 out.clicks=out.web+out.mail;
 return out;
}





const MS_HTML_="<!doctype html><html lang=\"es\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Mato School · Captación y admisiones</title>\n<style>\n*{box-sizing:border-box}body{margin:0;background:#eff4fa;color:#102f51;font:16px/1.45 'Segoe UI',sans-serif}main{max-width:1150px;margin:auto;padding:3%}header{background:#0c2b50;color:white;padding:26px 32px;border-radius:18px;border-bottom:5px solid #187dd7}h1{font-size:clamp(24px,4vw,36px);margin:6px 0}small{color:#506781}header small{color:#bedcfe}header b{letter-spacing:3px;font-size:13px}section{display:grid;gap:16px;grid-template-columns:repeat(2,1fr);margin:16px 0}article{background:white;border:1px solid #dae5f1;border-radius:15px;padding:22px;min-width:0}h2{font-size:19px;margin:0 0 16px}strong{font-size:32px;display:block}.kpi{grid-template-columns:repeat(4,1fr)}.kpi article{padding:16px 20px}.row{display:flex;justify-content:space-between;gap:8px;margin:12px 0 5px}.track{height:15px;background:#edf2f8;border-radius:5px;overflow:hidden}.track i{display:block;height:100%;background:#0874ce;border-radius:5px}.pair{display:flex;align-items:center;gap:8%;margin:20px 0}.ring{width:36%;aspect-ratio:1;display:grid;place-items:center;background:conic-gradient(#0874ce 0 var(--p),#13ab9d var(--p));border-radius:100%}.ring strong{width:72%;aspect-ratio:1;border-radius:100%;display:grid;place-items:center;background:white;font-size:26px}.legend{flex:1}.legend span:before{content:\"\";display:inline-block;width:10px;height:10px;background:#0874ce;border-radius:50%;margin-right:6px}.legend div+div span:before{background:#13ab9d}button{font:inherit;border:0;padding:6px 12px;background:#e7f1fb;color:#174575;cursor:pointer;border-radius:7px}button[aria-pressed=true]{color:white;background:#0c396a}footer{font-size:13px;color:#47617c}a{color:#075fae}details{margin-top:18px}summary{cursor:pointer;color:#0062af} @media(max-width:730px){section{grid-template-columns:1fr}.kpi{grid-template-columns:1fr 1fr;gap:8px}.kpi article{padding:12px}article,header{padding:16px}.legend{font-size:14px}button{font-size:14px}}\n.kpi{grid-template-columns:repeat(5,minmax(0,1fr))}#dates{display:flex;flex-wrap:wrap;align-items:end;gap:8px;margin-top:12px;font-size:14px}input{display:block;border:0;border-radius:6px;font:inherit;padding:6px;color:#102f51}.legend .row span:before{background:var(--c)!important}.row{flex-wrap:wrap;overflow-wrap:anywhere}.row b{white-space:nowrap}.legend{min-width:0}.ring{flex-shrink:0}#buttons button{margin:2px} @media(max-width:960px){.kpi{grid-template-columns:repeat(3,1fr)}}@media(max-width:730px){.kpi{grid-template-columns:repeat(2,minmax(0,1fr))}.kpi article:first-child{grid-column:1/-1}.pair{gap:5%}.ring strong{font-size:20px}#dates label{flex:auto}input{width:100%;min-width:0}section{grid-template-columns:minmax(0,1fr)}}.channelTitle,.channelFoot{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap}.channelTitle h2{margin:0}.channelTitle b{color:#0874ce}.channelRow{display:grid;grid-template-columns:180px minmax(0,1fr) 46px 80px;align-items:center;gap:14px;margin:13px 0}.channelRow span{overflow-wrap:anywhere}.channelRow b,.channelRow small{text-align:right;font-size:16px}.channelFoot{border-top:1px solid #dae5f1;margin-top:18px;padding-top:13px}.channelFoot b{font-size:14px}@media(max-width:730px){.channelRow{grid-template-columns:minmax(0,1fr) auto auto;gap:5px 10px}.channelRow .track{grid-column:1/-1;grid-row:2;height:10px}.channelRow small{font-size:14px}.channelFoot b{font-size:13px}}#detailTip{white-space:normal;overflow-wrap:anywhere;max-width:min(300px,85vw)}#channels .channelRow{grid-template-columns:180px minmax(0,1fr) 46px 80px 106px}.crRate{text-align:right;color:#0874ce;font-size:15px;line-height:1.15}.crRate:before{content:'Conversión';display:block;font-size:11px;color:#52677e;font-weight:500}@media(max-width:730px){#channels .channelRow{grid-template-columns:minmax(0,1fr) auto auto 76px}.crRate{font-size:13px}} </style><main><header><b>MATO SCHOOL OF REAL ESTATE</b><h1>Captación y admisiones</h1><small id=\"status\" role=\"status\">Consultando Analytics y CRM…</small>\n<form id=\"dates\"><label>Desde <input type=\"date\" id=\"from\" required></label><label>Hasta <input type=\"date\" id=\"to\" required></label><button>Aplicar</button><button type=\"button\" id=\"reset\">Hasta hoy</button></form></header>\n<div id=\"data\" hidden>\n<section class=\"kpi\" id=\"kpis\"></section>\n<article id=\"channels\"><div class=\"channelTitle\"><h2>Accesos al formulario por enlace</h2><b id=\"channelTotal\"></b></div><div id=\"channelRows\"></div><div class=\"channelFoot\"><small id=\"channelNote\"></small><b id=\"clickSummary\"></b></div>\n</article>\n<section><article><h2>Del formulario a la solicitud</h2><div id=\"buttons\"></div><div id=\"chart\"></div><p id=\"rate\" aria-live=\"polite\"></p><small>GA4 · Usuarios por evento. Cada etapa se cuenta por separado.</small></article>\n<article><h2>¿De dónde llegaron los leads?</h2><div id=\"sources\"></div><p id=\"leadtext\"></p><small>CRM · Primera fuente registrada por solicitud</small></article>\n<article><h2>Dispositivo de acceso</h2><div id=\"devices\"></div><small>GA4 · Usuarios por dispositivo. Una persona puede usar varios.</small></article>\n<article><h2>Preferencias de los interesados</h2><div id=\"schedule\"></div><small>CRM · Horario e idioma del curso</small></article></section>\n<article><h2>Seguimiento comercial</h2><span id=\"follow\"></span> <details><summary>¿Qué canales atraen interesados y cuántos solicitan información?</summary><div id=\"breakdown\"></div></details></article>\n<footer><p>Google Analytics y CRM de Mato School · Consulta automática cada minuto mientras el panel esté visible. Los datos de Analytics pueden llegar con retraso.</p></footer></div></main>\n<style>\n[data-info]{cursor:pointer;touch-action:manipulation}\n[data-info]:focus-visible{outline:2px solid #0874ce;outline-offset:3px}\n[data-info] .track,[data-info] .track i,.slice{transition:transform .16s,filter .16s}\n[data-info].lit .track{transform:scaleY(1.28);box-shadow:0 2px 6px #0c2b5020}\n[data-info].lit .track i{background:#0059ac}\n[data-info].lit span,[data-info].lit b{color:#0059ac;font-weight:700}\n.ring{position:relative;background:none}\n.ring svg{position:absolute;inset:0;overflow:visible;width:100%;height:100%}\n.ring strong{pointer-events:none;background:none}\n.slice{transform-origin:50px 50px}\n.slice.lit{transform:scale(1.075);filter:drop-shadow(0 2px 2px #0c2b5040) brightness(1.05)}\n#detailTip{position:fixed;z-index:1000;pointer-events:none;background:#0c2b50;color:white;padding:10px 15px;border-radius:10px;font-size:14px;box-shadow:0 5px 16px #0c2b5033;max-width:min(290px,90vw);overflow-wrap:anywhere}\n#detailTip b{display:block;color:#c5e7ff;font-size:16px}\n@media(prefers-reduced-motion:reduce){[data-info] .track,.slice{transition:none}}\n</style><div id=\"detailTip\" role=\"tooltip\" hidden></div><script>\nconst by=id=>document.getElementById(id),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\"','&quot;'),pct=(n,d)=>d?(100*n/d).toLocaleString('es',{maximumFractionDigits:1})+' %':'—';\nlet refreshed=0,busy=false;let D,key='all',rolling=true,seq=0;\nconst labels={all:'Todos',mobile:'Celular',desktop:'Computadora',tablet:'Tablet'},colors=['#0874ce','#13ab9d','#ed9b36','#755bc4','#365374','#dc5870'];\nfunction info(t,n,d,group=''){\n const v=n+' de '+d+' · '+pct(n,d);\n return ' tabindex=\"0\" data-info=\"'+esc(t)+'\" data-value=\"'+esc(v)+'\" aria-label=\"'+esc(t+' · '+v)+'\" data-group=\"'+group+'\"';\n}\nconst tip=by('detailTip');\nlet active=null;\nfunction hideTip(){document.querySelectorAll('.lit').forEach(el=>el.classList.remove('lit'));tip.hidden=true;active=null}\nfunction showTip(el,e){\n if(!el)return hideTip();\n if(active!==el){\n hideTip();active=el;el.classList.add('lit');\n if(el.dataset.group)document.querySelectorAll('[data-group=\"'+el.dataset.group+'\"]').forEach(a=>a.classList.add('lit'));\n tip.innerHTML=esc(el.dataset.info)+'<b>'+esc(el.dataset.value)+'</b>';tip.hidden=false;\n }\n const r=el.getBoundingClientRect(),x=e?.clientX??(r.left+r.right)/2,y=e?.clientY??r.top;\n tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-6,x-tip.offsetWidth/2))+'px';\n tip.style.top=Math.max(6,Math.min(innerHeight-tip.offsetHeight-6,y>tip.offsetHeight+22?y-tip.offsetHeight-16:y+20))+'px';\n}\nconst hit=e=>e.target.closest?.('[data-info]');\ndocument.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')showTip(hit(e),e)});\ndocument.addEventListener('pointerdown',e=>showTip(hit(e),e));\ndocument.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!e.relatedTarget)hideTip()});\ndocument.addEventListener('focusin',e=>{if(hit(e)&&e.target.matches(':focus-visible'))showTip(hit(e))});\ndocument.addEventListener('focusout',e=>{if(e.target===active)hideTip()});\ndocument.addEventListener('keydown',e=>{if(e.key==='Escape')hideTip()});\nfor(const ev of ['scroll','resize','blur'])window.addEventListener(ev,hideTip);\nfunction bar(t,n,d){return '<div'+info(t,n,d)+'><div class=\"row\"><span>'+esc(t)+'</span><b>'+n+' · '+pct(n,d)+'</b></div><div class=\"track\"><i style=\"width:'+Math.min(100,d?100*n/d:0)+'%\"></i></div></div>'}\nfunction plot(k){hideTip();\nkey=k;const [v,s,e]=D.steps[k]||[0,0,0];\nby('chart').innerHTML=bar('Visitaron',v,v)+bar('Iniciaron',s,v)+bar('Enviaron',e,v);\nby('rate').textContent='Envíos / visitantes · '+pct(e,v);\nby('buttons').replaceChildren();\nfor(const id of new Set(['all','mobile','desktop',...Object.keys(D.steps)])){const b=document.createElement('button');b.textContent=labels[id]||id;b.setAttribute('aria-pressed',id===k);b.onclick=()=>plot(id);by('buttons').append(b,' ')}\n}\nfunction ring(id,m){\nconst a=Object.entries(m).sort((a,b)=>b[1]-a[1]),total=a.reduce((x,y)=>x+y[1],0);let p=0;\nif(!total){by(id).textContent='Sin registros en el período';return}\nconst point=(v,r)=>[50+r*Math.sin(v*2*Math.PI),50-r*Math.cos(v*2*Math.PI)].join(' ');\nconst arcs=a.map(([t,n],i)=>{\n const start=p,end=p+=n/total,large=n*2>total?1:0;\n const attrs=' class=\"slice\" '+info(labels[t]||t,n,total,id+i);\n if(n===total)return '<circle'+attrs+' cx=\"50\" cy=\"50\" r=\"43\" fill=\"none\" stroke=\"'+colors[i%6]+'\" stroke-width=\"14\"/>';\n return '<path'+attrs+' fill=\"'+colors[i%6]+'\" d=\"M'+point(start,50)+' A50 50 0 '+large+' 1 '+point(end,50)+' L'+point(end,36)+' A36 36 0 '+large+' 0 '+point(start,36)+' Z\"/>';\n}).join('');\nby(id).innerHTML='<div class=\"pair\"><div class=\"ring\"><svg viewBox=\"0 0 100 100\">'+arcs+'</svg><strong>'+total+'</strong></div><div class=\"legend\">'+a.map(([t,n],i)=>'<div class=\"row\"'+info(labels[t]||t,n,total,id+i)+' style=\"--c:'+colors[i%6]+'\"><span>'+esc(labels[t]||t)+'</span><b>'+n+' · '+pct(n,total)+'</b></div>').join('')+'</div></div>';\n}\nfunction renderChannels(x){\n const name=t=>t==='whatsapp'?'WhatsApp':t.charAt(0).toUpperCase()+t.slice(1).replaceAll('_',' ');\n const rows=x.links?.length?x.links.map(([src,med,camp,content,term,via,n,conv])=>{\n const base=src==='—'?'Origen sin identificar':name(src);\n const label=(via?name(via)+' → ':'')+base+(content==='—'?'':' · '+name(content.replace(/^(img|cta)_/i,'').replace(src+'_','')));\n const rate=!conv?'Sin atribución':conv.shared?'Tasa conjunta':pct(conv.leads,conv.access)+(conv.rows>1?'*':'');\n const summary=!conv?'Sin atribución verificable':conv.shared?'Tasa agrupada por enlace':conv.leads+' solicitudes / '+conv.access+' accesos · '+rate;\n return [label,n,[summary,via,'Fuente: '+src,'Medio: '+med,'Campaña: '+camp,'Contenido: '+content,'Término: '+term].filter(Boolean).join(' · '),rate]\n }):x.accesses||[],sum=rows.reduce((s,r)=>s+r[1],0),total=x.sessions;\n by('channelTotal').textContent=total+' '+(total===1?'acceso':'accesos')+(total&&sum===total?' · 100 %':'');\n by('channelRows').innerHTML=rows.map(([s,n,detail,rate])=>'<div class=\"channelRow\"'+info(detail||s,n,total)+'><span>'+esc(s)+'</span><div class=\"track\"><i style=\"width:'+Math.min(100,total?100*n/total:0)+'%\"></i></div><b>'+n+'</b><small>'+pct(n,total)+'</small><strong class=\"crRate\">'+esc(rate)+'</strong></div>').join('')||'Sin accesos en estas fechas.';\n by('channelNote').textContent='Conversión = solicitudes únicas del CRM ÷ accesos de GA4 del período. '+(rows.some(r=>r[3]?.endsWith('*'))?'* Las rutas que comparten enlace tienen una tasa conjunta. ':'')+(x.unmatched?x.unmatched+' solicitudes sin enlace coincidente. ':'')+'Toca una barra para ver el detalle.';\n by('clickSummary').textContent=x.clicks+' clics brutos · '+x.mail+' correo · '+x.web+' web';\n}\nfunction draw(x){\nrenderChannels(x);\nbusy=false;refreshed=Date.now();D=x;by('from').min=by('to').min='2026-12-26';by('from').value=x.start;by('to').value=x.end;by('from').max=by('to').max=x.today;\nby('status').textContent='Todos los canales · '+x.start+' a '+x.end+' · Actualizado '+x.updated+' (Florida)';\nby('kpis').innerHTML=[['Accesos únicos al formulario',x.sessions,x.clicks+' clics brutos · Web y correo'],['Visualizaciones totales',x.views,'Del formulario, con repeticiones'],['Usuarios únicos',x.steps.all[0],'Del formulario'],['Solicitudes',x.leads,'CRM · Registros reales'],['Matrículas',x.enrolled,pct(x.enrolled,x.leads)+' de las solicitudes']].map(([t,n,s])=>'<article>'+t+'<strong>'+n+'</strong><small>'+s+'</small></article>').join('');\nplot(x.steps[key]?key:'all');ring('sources',x.source);ring('devices',x.device);\nby('leadtext').textContent='Fuentes registradas: '+Object.keys(x.source).length;\nby('schedule').innerHTML=[...Object.entries(x.schedule),...Object.entries(x.lang).map(([t,n])=>['Curso · '+t,n])].map(([t,n])=>bar(t,n,x.leads)).join('')||'Sin solicitudes';\nby('follow').textContent=Object.entries(x.stage).map(([t,n])=>t+': '+n).join(' · ')+' · Sin próxima fecha de contacto: '+x.missing;\nconst mix=(m)=>Object.entries(m).sort((a,b)=>b[1]-a[1]).map(([k,n])=>esc(k.charAt(0).toUpperCase()+k.slice(1))+' ('+n+')').join(' · ')||'Sin datos';\nconst orig=Object.fromEntries(x.origins||[]),left=x.views-Object.values(orig).reduce((a,b)=>a+b,0);\nif(left>0)orig['Sin identificar']=left;\nby('breakdown').innerHTML='<p><b>Alcance.</b> El formulario recibió '+x.views+' visualizaciones en '+x.sessions+' sesiones de '+x.steps.all[0]+' usuarios. Volver a abrirlo durante la misma sesión cuenta como otra visualización y mantiene un solo acceso. Una nueva sesión sí suma otro acceso.</p>'+\n'<p><b>Fuente original de las visualizaciones.</b> Las barras usan las UTM de la URL del formulario. Si se usan varios enlaces en una sesión, se prioriza el artículo, después la publicación de Instagram y luego los demás enlaces etiquetados. La flecha indica el canal de llegada al artículo. Aquí se agrupan las aperturas según la primera fuente registrada, que puede ser distinta. '+mix(orig)+'. Se incluyen todos los canales que Analytics pudo medir, incluso accesos sin etiqueta.</p>'+\n'<p><b>Resultados comerciales.</b> Solicitudes reales por origen según el CRM · '+mix(x.source)+'. Matrículas actuales entre esas solicitudes · '+x.enrolled+(x.leads?' de '+x.leads+' ('+pct(x.enrolled,x.leads)+')':'')+'. '+(x.missing?'Quedan '+x.missing+' solicitudes sin próxima fecha de contacto.':'')+'</p>'+\n'<p><b>Cómo leer los clics.</b> '+x.web+' desde la web, incluidos los enlaces del artículo al formulario, y '+x.mail+' acumulados de los correos enviados en estas fechas. Pueden incluir verificaciones automáticas. Las redes sociales y los QR aportan accesos cuando se abre el formulario. Sus clics de origen no están disponibles.</p>'+\n'<p><b>Calidad de los datos.</b> Se excluyen pruebas identificadas y aperturas sospechosas de los dos enlaces de correo del 27 de diciembre de 2026. Es una estimación. Las barras cuentan usuarios por etapa en Analytics y el CRM confirma las solicitudes sin repetir su identificador. El filtro de dispositivo solo afecta a las barras.</p>';\nby('data').hidden=false;\n}\nfunction load(a,b){hideTip();\nconst i=++seq;busy=true;if(!D||a!==D.start||(b&&b!==D.end)){by('status').textContent='Consultando Analytics y CRM…';by('data').hidden=true;}\ngoogle.script.run.withSuccessHandler(x=>{if(i===seq)draw(x)}).withFailureHandler(e=>{if(i===seq){busy=false;by('status').textContent='Consulta fallida · '+e.message}}).panelMato(a||'',b||'');\n}\nby('dates').onsubmit=e=>{e.preventDefault();rolling=false;load(by('from').value,by('to').value)};\nby('reset').onclick=()=>{rolling=true;load()};\nif(window.google?.script?.run){load();function refresh(){if(document.hidden||busy||Date.now()-refreshed<20000)return;if(D&&(document.activeElement?.type==='date'||by('from').value!==D.start||by('to').value!==D.end))return;load(D?.start,rolling?'':D?.end)}setInterval(refresh,60000);document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh)}\n\n</script></html>\r\n\r\n\r\n\r\n";
function setting_(key){const value=PropertiesService.getScriptProperties().getProperty(key);if(!value)throw Error('Falta '+key);return value;}
