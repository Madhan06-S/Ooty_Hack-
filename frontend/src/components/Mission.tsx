import {useState} from 'react';
import {ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Download, Radio, Search} from 'lucide-react';
import type {AnalyzedPlatformDataset as Survey, SurveyPair} from '../types/platform';
import observations from '../observations.json';
import nested from '../generated/nested.json';

const label={loss:'Potential loss',gain:'Potential gain',other:'Stable or uncertain',ghost:'Ghost signal'};
const pct=(v:number)=>(100*v).toFixed(1)+'%';
const fmt=(v:number)=>Number.isFinite(v)?v.toFixed(4):'—';
const id=(p:SurveyPair)=>p.site+' / '+p.species;
const final=(p:SurveyPair)=>p.values[p.values.length-1];
const byTrend=(p:SurveyPair)=>p.trend==='ghost'?0:p.trend==='loss'?1:p.trend==='gain'?2:3;
const featured=(rows:SurveyPair[])=>rows.find(p=>p.trend==='ghost'&&p.split==='BLIND'&&final(p)[3]<p.values[0][3])??rows.find(p=>p.trend==='ghost')??rows[0];

function download(name:string,rows:(string|number|null)[][]){
  const lines=rows.map(cols=>cols.map(v=>{
    const raw=String(v??'');
    const safe=typeof v==='string'&&/^[\s]*[=+@-]/.test(raw)?"'"+raw:raw;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines],{type:'text/csv;charset=utf-8'}));
  a.download=name+'.csv';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

export function Spotlight({d}:{d:Survey}){
  const ghosts=d.pairs?.filter(p=>p.trend==='ghost')??[];
  const p=featured(ghosts);
  if(!p)return null;
  return <a href="#evidence?trend=ghost" className="spotlight">
    <div className="beacon"><Radio size={24}/></div>
    <div><h2>{ghosts.length} possible ghost populations</h2>
      <p>At {p.site}, detectors missed {p.species} in the last wave. The model still estimates a {pct(final(p)[0])} chance of presence.</p>
    </div>
    <strong>Inspect evidence <ArrowRight size={17}/></strong>
  </a>
}

function Pager({page,setPage,count,size}:{page:number,setPage:(n:number)=>void,count:number,size:number}){
  if(!count)return <p role="status">No matches. Try another filter.</p>;
  return <div className="pager"><span aria-live="polite">{page*size+1}–{Math.min(count,(page+1)*size)} of {count.toLocaleString()}</span>
    <button aria-label="Previous results" disabled={!page} onClick={()=>setPage(page-1)}><ChevronLeft size={16}/></button>
    <button aria-label="Next results" disabled={(page+1)*size>=count} onClick={()=>setPage(page+1)}><ChevronRight size={16}/></button>
  </div>
}

function Case({p,d}:{p:SurveyPair,d:Survey}){
  const last=final(p);
  const start=p.values[0];
  const plan=d.auditSites.find(s=>s.site_id===p.site);
  const kind=d.speciesBreakdown.find(s=>s.species_id===p.species)?.guild;
  const waves=d.waveDiagnostics.map(w=>w.wave);
  const change=last[3]-start[3];
  return <div className="case box">
    <div className="case-info">
      <span className={'badge '+p.trend}>{label[p.trend]}</span>
      <h2>{id(p)}</h2>
      <span className="mono">{p.region} · {p.split} · {kind}</span>
      <p>{p.trend==='ghost'?'A first-wave detection disappeared. The final estimate remains at least 60%, so the species may still be present.':
      p.trend==='loss'?'Estimated presence fell from at least 65% to 35% or less. Revisit this site to check for a local loss.':
      p.trend==='gain'?'Estimated presence rose from 35% or less to at least 65%. A field visit can confirm a possible gain.':
      'This pair did not cross a loss, gain or ghost threshold. Check uncertainty before inferring stability.'}
      {start[3]>0&&change!==0?' Effective effort '+(change<0?'fell ':'rose ')+pct(Math.abs(change)/start[3])+'.':''}</p>
      {plan&&<a className="under" href={'#audit-plan?site='+encodeURIComponent(p.site)}>{plan.selected_for_audit?'Planned visit':'Deferred'} · rank {plan.rank} <ArrowRight size={14}/></a>}
    </div>
    <div className="waves"><table><thead><tr><th>Survey wave</th>{p.values.map((_,i)=><th key={i}>{waves[i]??i}</th>)}</tr></thead>
      <tbody><tr className="prob"><th>Presence</th>{p.values.map(([v],i)=><td key={i}><div className="bar"><span style={{height:pct(v)}}/></div>{pct(v)}</td>)}</tr>
      <tr><th>Detected</th>{p.values.map(([,,r],i)=><td key={i} className={r===0?'miss':''}>{r===null?'—':r?'Yes':'No'}</td>)}</tr>
      <tr><th>Uncertainty</th>{p.values.map(([,u],i)=><td key={i}>{u.toFixed(3)}</td>)}</tr>
      <tr><th>Effort</th>{p.values.map(([,,,w],i)=><td key={i}>{w.toFixed(2)}</td>)}</tr></tbody>
    </table></div>
  </div>
}

export function Evidence({d}:{d:Survey}){
  const query=new URLSearchParams(location.hash.split('?')[1]);
  const [text,setText]=useState(query.get('site')??'');
  const [trend,setTrend]=useState(query.get('trend')??'');
  const [miss,setMiss]=useState(query.get('miss')==='yes');
  const [split,setSplit]=useState('');
  const [region,setRegion]=useState(query.get('region')??'');
  const [page,setPage]=useState(0);
  const [picked,setPicked]=useState<SurveyPair>();
  const rows=(d.pairs??[]).filter(p=>!miss||(p.values[0][2]===1&&final(p)[2]===0));
  const matches=rows.filter(p=>(!text||id(p).toLowerCase().includes(text.trim().toLowerCase()))&&(!trend||p.trend===trend||(trend==='rest'&&['other','gain'].includes(p.trend)))&&(!region||p.region===region)&&(!split||p.split===split)).sort((a,b)=>byTrend(a)-byTrend(b));
  const hero=featured(matches);
  if(hero)matches.unshift(...matches.splice(matches.indexOf(hero),1));
  const visible=matches.slice(page*8,page*8+8);
  const selected=picked??visible[0];
  function reset(){setPicked(undefined);setPage(0)}
  function exportRows(){
    download('occupancy-evidence',[
      ['site_id','species_id','region','split','trend','wave','probability','uncertainty','raw_detection','effort'],
      ...matches.flatMap(p=>p.values.map((v,i)=>[p.site,p.species,p.region,p.split,p.trend,d.waveDiagnostics[i]?.wave??i,...v]))
    ]);
  }
  if(!d.pairs?.length)return <p className="box note">Upload a complete survey to inspect changes by wave.</p>;
  return <>
    {miss&&<div className="box note"><b>Detected first, missed last</b> Showing only pairs with a first-wave detection and a final-wave miss. <button className="site-link" onClick={()=>{setMiss(false);setTrend('');reset()}}>Show all pairs</button></div>}
    <div className="filters">
      <label><Search size={17}/><input type="search" aria-label="Search site or species" placeholder="Site or species ID" value={text} onChange={e=>{setText(e.target.value);reset()}}/></label>
      <select aria-label="Trend" value={trend} onChange={e=>{setTrend(e.target.value);reset()}}><option value="">All trends</option>{miss&&<option value="rest">Other changes</option>}{Object.entries(label).map(([v,l])=><option value={v} key={v}>{l} · {rows.filter(p=>p.trend===v).length}</option>)}</select>
      <select aria-label="Region" value={region} onChange={e=>{setRegion(e.target.value);reset()}}><option value="">All regions</option>{[...new Set(rows.map(p=>p.region))].map(v=><option key={v}>{v}</option>)}</select>
      <select aria-label="Split" value={split} onChange={e=>{setSplit(e.target.value);reset()}}><option value="">All sites</option>{[...new Set(rows.map(p=>p.split))].map(v=><option key={v}>{v}</option>)}</select>
      <button className="reset" onClick={()=>{setText('');setRegion('');setTrend('');setSplit('');setMiss(false);reset()}}>Reset</button>
      <button className="download" disabled={!matches.length} onClick={exportRows}><Download size={15}/> Export CSV</button>
    </div>
    {selected&&<Case d={d} p={selected}/>}
    <div className="box ledger">
      <div className="ledger-head"><h2>Site and species pairs</h2><Pager page={page} setPage={n=>{setPage(n);setPicked(undefined)}} count={matches.length} size={8}/></div>
      <div className="pair-grid">{visible.map(p=><button key={id(p)} aria-pressed={selected===p} onClick={()=>{setPicked(p);document.querySelector('.case')?.scrollIntoView({block:'nearest'})}}>
        <div><strong>{id(p)}</strong><small>{p.region} · {p.split}</small></div><span className={'badge '+p.trend}>{label[p.trend]}</span>
      </button>)}</div>
    </div>
    <div className="box note"><b>How to read the evidence</b> Presence is a retrospective estimate across the survey. Uncertainty is 4p(1−p), highest at 50% presence and lowest near 0% or 100%. Effort sums the visit weights after accounting for uptime, conditions and detector suitability. A dash indicates unavailable detection evidence. All changes need field confirmation.</div>
  </>
}

export function Scorecard({d}:{d:Survey}){
  const eb=d.evaluationBundle;
  if(!eb)return null;
  const metrics=[['accuracy','Accuracy'],['macro_f1','Macro-F1'],['precision','Precision'],['recall','Recall'],['auroc','AUROC'],['brier','Brier ↓'],['ece','ECE ↓']] as const;
  const val=(k:typeof metrics[number][0],v:number)=>k==='accuracy'&&Number.isFinite(v)?(v*100).toFixed(2)+'%':fmt(v);
  const raw=d.validationReport.datasetFormat==='raw_mission_bundle';
  return <div className="box ledger scorecard">
    <div className="ledger-head"><h2>{raw?'Site-held-out validation':'Reported metrics'}</h2>{raw&&<span className="mono">{d.validationReport.calLabelRows.toLocaleString()} CAL · {d.validationReport.blindRows.toLocaleString()} BLIND</span>}</div>
    <div className="scores">{metrics.map(([k,l])=><div key={k}><span>{l}</span><strong>{val(k,eb[k])}</strong>{d.officialInputs&&<small>Nested {val(k,nested[k])}</small>}</div>)}</div>
    <p>{d.executionMode==='python-backend'?'Each fold holds out entire sites. The main scores use a decision threshold tuned on pooled predictions. ':d.trainingSource+' '}
      {d.officialInputs?'The nested check fits calibration and selects a threshold inside each training fold. BLIND labels are unavailable. ':''}
      Lower Brier and expected calibration error (ECE) are better.</p>
    {d.officialInputs&&<details className="baseline"><summary>Compare with the qualifying model</summary>
      <div className="version-table"><table><thead><tr><th>CAL evaluation</th>{metrics.map(([k,l])=><th key={k}>{l}</th>)}</tr></thead><tbody>
        {([['Qualifying · pooled',['91.92%','0.9192','0.9180','0.9195','0.9729','0.0620','0.0070']],
          ['Current · pooled',metrics.map(([k])=>val(k,eb[k]))],
          ['Qualifying · nested',['91.83%','0.9183','0.9165','0.9195','0.9732','0.0617','0.0087']],
          ['Current · nested',metrics.map(([k])=>val(k,nested[k]))]] as const).map(([name,values])=>
          <tr key={name}><th>{name}</th>{values.map((v,j)=><td key={j}>{v}</td>)}</tr>)}
      </tbody></table></div><p>Both versions use the same 60 labelled sites. The current model improves pooled accuracy and the Brier score. Calibration error increased, pooled precision dipped and nested recall fell. Small score differences may reflect sampling variation.</p>
    </details>}
  </div>
}

export function RegionSummary({d}:{d:Survey}){
  const rows=d.pairs;
  if(!rows?.length)return null;
  const ranked=['NORTH','CENTRAL','SOUTH'].map(name=>{
    const sites=d.auditSites.filter(s=>s.region===name);
    const pairs=rows.filter(p=>p.region===name);
    return {name,mean:sites.reduce((sum,p)=>sum+p.priority_score,0)/sites.length,selected:sites.filter(p=>p.selected_for_audit).length,
      uncertainty:pairs.reduce((sum,p)=>sum+final(p)[1],0)/pairs.length,
      losses:pairs.filter(p=>p.trend==='loss').length,ghosts:pairs.filter(p=>p.trend==='ghost').length};
  }).sort((a,b)=>b.mean-a.mean);
  const valid=d.summary.budgetUsed<=Math.min(30,d.summary.budgetLimit)&&ranked.every(r=>r.selected>=2);
  return <div className="box ledger regions">
    <div className="ledger-head"><h2>Regional priorities</h2><span className="badge">{valid?'✓ Budget and coverage met':'Review constraints'}</span></div>
    <div className="region-grid">{ranked.map((r,i)=><a key={r.name} href={'#evidence?region='+r.name}>
      <div className="mono">0{i+1} &nbsp; {r.name} <ArrowUpRight size={16}/></div>
      <strong>{r.mean.toFixed(2)}</strong> mean priority per site
      <p>{r.losses} potential losses · {r.ghosts} ghost signals</p>
      <p>{r.uncertainty.toFixed(3)} mean final uncertainty</p>
    </a>)}</div>
    <p>{d.planMethod} maximizes total priority within the budget, reserving at least two sites per region. Priority sums each species’ conservation weight times its final uncertainty, with 1 added for potential loss or 0.8 for a ghost signal before weighting.</p>
    <button className="under" onClick={()=>download('field-visits',[['rank','site','region','cost','priority','reason'],...d.auditSites.filter(p=>p.selected_for_audit).map(p=>[p.rank,p.site_id,p.region,p.audit_cost,p.priority_score,p.reason])])}><Download size={15}/> Export selected sites</button>
  </div>
}

export function Cleaning({d}:{d:Survey}){
  const c=d.cleaning;
  if(!c)return null;
  const checks=[['Duplicate surveys removed',c.duplicateSurveys],['Duplicate detector rows removed',c.duplicateDetections],['Habitat rows merged',d.validationReport.duplicateHabitatRowsMerged],['Missing scores excluded',c.missingScores],['Invalid scores excluded',c.outOfRangeScores],['Missing active times set to zero',c.missingMinutes],['Active times clipped to schedule',c.outOfRangeMinutes],['Missing or invalid condition indices',c.invalidIndices],['Negative counts masked',c.negativeEvents]] as const;
  return <><div className="box ledger"><div className="ledger-head"><h2>Cleaning report</h2><span className="mono">{d.validationReport.calLabelRows.toLocaleString()} labelled · {d.validationReport.blindRows.toLocaleString()} unlabelled</span></div>
    <div className="clean-grid">{checks.map(([k,n])=><div key={k}><span>{k}</span><strong>{n.toLocaleString()}</strong></div>)}</div>
  </div>
  <div className="box ledger"><div className="ledger-head"><h2>How survey coverage changed</h2><span className="mono">Wave averages</span></div>
    <div className="coverage">{d.waveDiagnostics.map(w=><div key={w.wave}>
      <div className="mono">{w.wave} · {w.surveys.toLocaleString()} surveys</div>
      <strong>{w.zeroActiveSurveys} inactive</strong>
      <span>Effective effort {w.meanObsWeight?.toFixed(2)??'—'}</span>
      <span>Uncertainty {w.meanUncertainty.toFixed(3)}</span>
    </div>)}</div>
    <p>Inactive sensors cannot confirm absence. As effective effort falls, check the uncertainty in each estimate before interpreting a decline.</p>
  </div></>
}

export function Records(){
  const [species,setSpecies]=useState('');
  const [page,setPage]=useState(0);
  const records=observations.records;
  const taxa=[...new Set(records.map(r=>r.species))].sort();
  const [year,setYear]=useState<number>();
  const filtered=records.filter(r=>!species||r.species===species);
  const first=Math.min(...records.map(r=>r.year));
  const last=Math.max(...records.map(r=>r.year));
  const years=Array.from({length:last-first+1},(_,i)=>first+i);
  const counts=years.map(y=>filtered.filter(r=>r.year===y).length);
  const peak=Math.max(...counts,1);
  const list=filtered.filter(r=>year===undefined||r.year===year);
  return <>
    <div className="box ledger records">
      <div className="ledger-head"><h2>{records.length} wildlife observations from Tamil Nadu</h2><a className="download" href="/observations.csv" download><Download size={15}/> Download all records</a></div>
      <p>These CC0 records come from <a href={observations.dataset} target="_blank" rel="noreferrer">iNaturalist Research-grade Observations via GBIF ↗</a>. This selection covers five species from 2017 to 2025. We omit coordinates and keep these observations separate from mission training and validation. Sightings alone cannot establish population change.</p>
      <div className="taxa">{['',...taxa].map(t=><button key={t} aria-pressed={species===t} onClick={()=>{setSpecies(t);setPage(0);setYear(undefined)}}>{t||'All species'}<strong>{records.filter(r=>!t||r.species===t).length}</strong></button>)}</div>
      <div className="years-heading"><h3>Observations by year</h3>
        <button disabled={year===undefined} onClick={()=>{setYear(undefined);setPage(0)}}>All years</button>
      </div>
      <div className="observation-years" role="group" aria-label="Filter sightings by year">
        {years.map((y,i)=><button key={y} aria-pressed={year===y} disabled={!counts[i]}
          aria-label={y+' · '+counts[i]+' records'} onClick={()=>{setYear(year===y?undefined:y);setPage(0)}}>
          <b>{counts[i]}</b><i style={{height:Math.round(66*counts[i]/peak)}}/><span>{y}</span>
        </button>)}
      </div>
      <p className="record-help">Choose a year to filter the archive. Counts reflect reporting activity in this sample. A zero means this archive has no matching records.</p>
    </div>
    <div className="box ledger"><div className="ledger-head"><h2 aria-live="polite">{species||'Observation archive'}{year?' · '+year:''} · {list.length} {list.length===1?'record':'records'}</h2><Pager count={list.length} page={page} setPage={setPage} size={10}/></div>
      <div className="records-grid">{list.slice(page*10,page*10+10).map(r=><a key={r.key} target="_blank" rel="noreferrer" href={'https://www.gbif.org/occurrence/'+r.key}>
        <em>{r.species}</em><span>{r.year}</span><small>GBIF {r.key}</small><ArrowUpRight size={15}/>
      </a>)}</div>
    </div>
  </>
}
