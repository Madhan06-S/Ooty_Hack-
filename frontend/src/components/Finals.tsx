import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, CirclePlay, RotateCcw, X} from 'lucide-react';
import {useDataset} from '../context/DatasetContext';
import {minBudget} from '../lib/fieldPlan';
import type {AnalyzedPlatformDataset as Survey, SurveyPair} from '../types/platform';
import nested from '../generated/nested.json';

const percent=(n:number)=>(100*n).toFixed(1)+'%';
const end=(p:SurveyPair)=>p.values[p.values.length-1];
const pairKey=(p:SurveyPair)=>p.site+' / '+p.species;
const pairUrl=(p:SurveyPair)=>'#evidence?site='+encodeURIComponent(pairKey(p));
const regions=['NORTH','CENTRAL','SOUTH'] as const;

export function Budget({d}:{d:Survey}){
  const {changeBudget,originalBudget}=useDataset();
  const {budgetLimit,sitesSelected,budgetUsed,regions:counts}=d.summary;
  const minimum=minBudget(d.auditSites);
  const selected=d.auditSites.filter(s=>s.selected_for_audit);
  const priority=selected.reduce((sum,s)=>sum+(s.exactPriority??s.priority_score),0);
  const changed=budgetLimit!==originalBudget;
  if(!d.pairs?.length||!Number.isFinite(minimum)||minimum>30)return null;
  return <section className="budget" aria-label="Interactive field budget">
    <div className="budget-limits">
      <div className="budget-head">
        <label htmlFor="field-budget">Field budget</label>
        <output htmlFor="field-budget">{budgetLimit} units</output>
      </div>
      <input id="field-budget" type="range" min={minimum} max="30" value={budgetLimit}
        onChange={e=>changeBudget(Number(e.target.value))}/>
      <div className="budget-presets">
        {[...new Set([minimum,15,20,25,30])].filter(n=>n>=minimum).map(n=>
          <button key={n} aria-pressed={budgetLimit===n} onClick={()=>changeBudget(n)}>{n}</button>)}
        <button onClick={()=>changeBudget(originalBudget)} disabled={!changed}><RotateCcw size={13}/> Reset</button>
      </div>
    </div>
    <div className="budget-output" aria-live="polite">
      <div><b>{sitesSelected} sites</b><span>{budgetUsed} units used · {priority.toFixed(1)} priority points</span></div>
      <div className="allocation">{regions.map(name=><span key={name} style={{flex:counts[name]}}/>)}</div>
      <div className="allocation-key">{regions.map(name=><span key={name}>{name.toLowerCase()} <b>{counts[name]}</b></span>)}</div>
      <small><Check size={14}/> Two or more sites in every region</small>
    </div>
  </section>
}

function Comparison({d,visit}:{d:Survey,visit:(href:string)=>void}){
  const rows=d.pairs!.filter(p=>p.split==='BLIND' && p.values[0][2]===1 && end(p)[2]===0);
  const ghost=rows.find(p=>p.trend==='ghost'&&end(p)[3]<p.values[0][3])??rows.find(p=>p.trend==='ghost');
  const loss=rows.find(p=>p.trend==='loss'&&p.species===ghost?.species)??rows.find(p=>p.trend==='loss');
  return <div className="compare">{[ghost,loss].map(p=>p&&<button key={pairKey(p)} className={p.trend} onClick={()=>visit(pairUrl(p))}>
    <span className="mono">{pairKey(p)} <ArrowUpRight size={15}/></span>
    <div className="mini-bars">{p.values.map(([value,,hit],i)=><div key={i}>
      <div><span style={{height:percent(value)}}/></div>
      <b>{percent(value)}</b><small>{d.waveDiagnostics[i]?.wave}</small>
      <small>{hit===null?'—':hit?'Hit':'Miss'}</small>
    </div>)}</div>
    <strong>{p.trend==='ghost'?'Possible missed presence':'Potential local loss'}</strong>
  </button>)}</div>
}

export function Walkthrough({d}:{d:Survey}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [step,setStep]=useState(0);
  const [active,setActive]=useState(false);
  const {changeBudget}=useDataset();
  const initialBudget=useRef(d.summary.budgetLimit);
  const waves=d.waveDiagnostics;
  const first=waves[0],last=waves[waves.length-1];
  const hotspot=d.auditSites.find(r=>r.selected_for_audit);
  const report=d.validationReport;
  const chapters=[
    ['The survey','What changed in the forest?','In the first wave, '+first.zeroActiveSurveys+' surveys recorded zero active minutes. By the last wave, that number reached '+last.zeroActiveSurveys+'. A missed sighting means less when the sensors are failing.','#quality','Inspect data quality'],
    ['The evidence','Two misses. Two different stories.','Both species–site pairs were detected at the start and missed at the end. The bars show estimated presence across all four waves. Select a case to inspect the evidence.','#evidence?trend=ghost','Explore ghost signals'],
    ['The model','Can we trust the estimates?','We hold out entire sites during validation. The stricter nested check fits calibration and selects the cutoff within each training split. Only CAL sites have labels.','#models','Read the scorecard'],
    ['The decision','Where would you send a field team?','Move the slider to replan visits. The optimizer prioritizes conservation value, uncertainty and possible losses or missed detections while covering all three regions.','#audit-plan','Open this field plan']
  ];
  function close(keep=false){
    if(!keep)changeBudget(initialBudget.current);
    setActive(false);dialog.current?.close();
  }
  function visit(href:string){close(step===3);location.hash=href}
  useEffect(()=>{
    if(!active)return;
    const before=document.body.style.overflow;
    document.body.style.overflow='hidden';
    return ()=>{document.body.style.overflow=before};
  },[active]);
  useEffect(()=>{
    if(active)dialog.current?.showModal();
  },[active]);
  const [chapter,title,body,href,cta]=chapters[step];
  return <>
    <button className="tour-trigger" onClick={()=>{
      initialBudget.current=d.summary.budgetLimit;setStep(0);setActive(true);
    }}><CirclePlay size={18}/> Guided tour</button>
    <dialog ref={dialog} className="tour" aria-labelledby="tour-title" onCancel={e=>{e.preventDefault();close()}}
      onClick={e=>{if(e.target===dialog.current)close()}} onKeyDown={e=>{
        if(e.target instanceof HTMLInputElement)return;
        if(e.key==='ArrowRight')setStep(Math.min(step+1,3));
        if(e.key==='ArrowLeft')setStep(Math.max(step-1,0));
      }}>
      {active&&<div className="tour-body">
        <div className="tour-top">
          <span className="mono">0{step+1} / 04 &nbsp; · &nbsp; {chapter}</span>
          <button onClick={()=>close()} aria-label="Close guided tour"><X size={21}/></button>
        </div>
        <div className="tour-track">{chapters.map(([name],i)=><button key={name} aria-label={name} aria-current={step===i?'step':undefined} className={i<=step?'lit':''} onClick={()=>setStep(i)}/>)}</div>
        <div className="tour-slide" key={step} aria-live="polite">
          <h2 id="tour-title">{title}</h2><p>{body}</p>
          {step===0&&<div className="tour-waves">{waves.map(w=><div key={w.wave}>
            <span className="mono">{w.wave}</span><b>{w.zeroActiveSurveys}</b><small>inactive</small>
            <div className="meter"><i style={{width:percent(w.zeroActiveSurveys/w.surveys)}}/></div>
            <small>of {w.surveys.toLocaleString()}</small>
          </div>)}</div>}
          {step===1&&<Comparison d={d} visit={visit}/>}
          {step===2&&<div className="tour-validation">
            <div><b>{(nested.accuracy*100).toFixed(2)}%</b><span>Nested accuracy</span></div>
            <div><b>{report.calLabelRows.toLocaleString()}</b><span>Labelled CAL rows</span></div>
            <div><b>{report.blindRows.toLocaleString()}</b><span>Unscored BLIND rows</span></div>
          </div>}
          {step===3&&<><Budget d={d}/><p className="first-stop">First visit · {hotspot?.site_id} · {hotspot?.reason}</p></>}
        </div>
        <div className="tour-foot">
          <button aria-label="Previous step" onClick={()=>setStep(step-1)} disabled={step===0}><ArrowLeft size={17}/></button>
          {step<3&&<button className="tour-jump" onClick={()=>visit(href)}>{cta} <ArrowUpRight size={15}/></button>}
          <button className="tour-next" onClick={()=>step===3?visit(href):setStep(step+1)}>{step===3?cta:'Next'} <ArrowRight size={16}/></button>
        </div>
      </div>}
    </dialog>
  </>
}

export function LossCompare({d}:{d:Survey}){
  const pairs=d.pairs??[];
  const rows=pairs.filter(p=>p.values[0][2]===1&&end(p)[2]===0);
  if(!rows.length)return null;
  const groups=[['loss','Potential loss'],['ghost','Ghost signal'],['rest','Other changes']];
  const n=rows.filter(p=>p.trend==='loss').length;
  const g=rows.filter(p=>p.trend==='ghost').length;
  return <div className="box ledger missed">
    <div className="ledger-head"><h2>What a missed detection means</h2><span className="mono">First to last wave</span></div>
    <p>{rows.length.toLocaleString()} site–species pairs went from detected to undetected. The model flags {n} of those as potential losses and {g} as possible missed presence.</p>
    <div className="allocation">{[n,g,rows.length-n-g].map((count,i)=><span key={i} style={{flex:count}}/>)}</div>
    <div className="missed-links">{groups.map(([key,label],i)=><a key={key} href={'#evidence?miss=yes&trend='+key}><b>{[n,g,rows.length-n-g][i]}</b> {label} <ChevronRight size={14}/></a>)}</div>
  </div>
}
