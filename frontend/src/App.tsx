import {Walkthrough, Budget, LossCompare} from './components/Finals';
import './finals.css';
import {Spotlight, Evidence, Scorecard, Cleaning, RegionSummary, Records} from './components/Mission';
import {Radio, Leaf, CloudDownload} from 'lucide-react';
import { useEffect, useState, lazy, Suspense } from 'react';
import { ArrowRight, AudioLines, Binoculars, ChartNoAxesCombined, ChevronRight, ClipboardCheck, Download, Layers3, MapPinned, ScanLine, TrendingDown } from 'lucide-react';
import { DatasetProvider, useDataset } from './context/DatasetContext';
import { UnifiedHeader } from './components/UnifiedHeader';
import { UploadAndValidationSection } from './components/sections/UploadAndValidationSection';
import { OverviewAndSpeciesSection } from './components/sections/OverviewAndSpeciesSection';
const ModelCharts=lazy(()=>import('./components/sections/ModelsAndMetricsSection').then(m=>({default:m.ModelsAndMetricsSection})));
function ModelsAndMetricsSection(){return <Suspense fallback={<p>Loading species and model…</p>}><ModelCharts/></Suspense>}
import { MapAuditAndReviewSection } from './components/sections/MapAuditAndReviewSection';
import FieldScene from './components/FieldScene';
import type { AnalyzedPlatformDataset } from './types/platform';
const Media = lazy(()=>import('./components/sections/MediaEvidenceSection').then(m=>({default:m.MediaEvidenceSection})));
const Patterns = lazy(()=>import('./components/sections/UnknownAndFusionSection').then(m=>({default:m.UnknownAndFusionSection})));

const tabs=[
  ['overview','Overview',Layers3],
  ['evidence','Evidence',Radio],
  ['models','Species & model',ChartNoAxesCombined],
  ['audit-plan','Field plan',MapPinned],
  ['quality','Data quality',ClipboardCheck],
  ['records','Real observations',Leaf],
  ['media','Media',AudioLines],
] as const;
const pageKey=()=>location.hash.slice(1)||(location.search.includes('upload=1')?'upload':'overview');

function Overview({data}:{data:AnalyzedPlatformDataset}){
  const {summary:s,evaluationBundle:e}=data;
  if(data.validationReport.datasetFormat==='evaluation_json')return <><Scorecard d={data}/><ModelsAndMetricsSection/></>;
  if(data.validationReport.datasetFormat==='unified_manifest')return <><p className="box note"><b>{s.totalObservations} observations</b> {s.knownSpeciesIdentified} named species · {s.unknownPatternsCount} unknown records · {s.audioRecordingsProcessed} audio · {s.cameraTrapImagesAnalyzed} images</p><ModelsAndMetricsSection/></>;
  const first=data.auditSites.find(a=>a.selected_for_audit);
  const stats=[
    [Binoculars,'Records',s.totalObservations.toLocaleString('en-US'),s.sitesCount+' sites · '+s.speciesCount+' species','quality'],
    [ScanLine,'Validation accuracy',e&&Number.isFinite(e.accuracy)?(e.accuracy*100).toFixed(2)+'%':'—',e&&Number.isFinite(e.auroc)?'AUROC '+e.auroc.toFixed(4):'View model details','models'],
    [TrendingDown,'Potential losses',s.genuineLosses,s.genuineGains+' potential gains',data.pairs?'evidence?trend=loss':'models'],
    [MapPinned,'Planned visits',s.sitesSelected,s.budgetUsed+' of '+s.budgetLimit+' budget units','audit-plan']
  ] as const;
  return <>
    <div className="stats">{stats.map(([Icon,label,value,sub,key])=><a key={label} className="box" href={'#'+key}>
      <div><Icon size={17}/>{label}<ChevronRight size={15}/></div><strong>{value}</strong><p>{sub}</p>
    </a>)}</div>
    <Spotlight d={data}/>
    <div className={'report-grid '+(!data.waveDiagnostics.length?'only':'')}>
      <OverviewAndSpeciesSection/>
      {first?<aside className="priority">
        <FieldScene/>
        <div className="mono marker"><span/> First field visit</div>
        <div className="next">
          <small className="terrain-caption">Illustrative 3D terrain</small>
          <h2>{first.site_id}</h2>
          <p>{first.region} &nbsp;·&nbsp; {first.elevation_m.toLocaleString()} m &nbsp;·&nbsp; Cost {first.audit_cost}</p>
          <a href="#audit-plan">View field plan <ArrowRight size={16}/></a>
        </div>
      </aside>:<div className="box note">No field visits were scheduled. Upload a complete survey bundle to rank sites.</div>}
    </div>
    <LossCompare d={data}/>
    {data.waveDiagnostics.length>0&&<div className="box note">
      <b>Reading the survey</b> Each record represents one species at one site in one wave. A drop from at least 65% estimated presence to 35% or less flags a potential loss. The reverse suggests a gain. Inspect the evidence before planning a visit.
    </div>}
  </>
}

function Offline(){
  const [state,setState]=useState(navigator.serviceWorker?.controller?'Saved offline':'Save offline');
  async function save(){
    setState('Saving…');
    try{
      const registration=await navigator.serviceWorker.register('/sw.js');
      await registration.update();
      await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,45000))]);
      setState('Saved offline');
    }catch{setState('Retry offline save')}
  }
  return 'serviceWorker' in navigator?<button className="sample-download" onClick={save} disabled={state==='Saving…'}><CloudDownload size={16}/>{state}</button>:null
}

function Dashboard(){
  const {dataset:d,busy,validationError,audioItems,imageItems,combinedUmapPoints}=useDataset();
  const [route,setRoute]=useState(pageKey);
  useEffect(()=>{
    function sync(){setRoute(pageKey());window.scrollTo({top:0,behavior:'instant'});}
    window.addEventListener('hashchange',sync);
    return ()=>window.removeEventListener('hashchange',sync);
  },[]);
  const media=audioItems.length+imageItems.length;
  const sample=d?.slug==='sample-nilgiris'&&d.officialInputs;
  const section=route.split('?')[0];
  const key=busy?'upload':section==='upload'||(!d&&!media)?'upload':!d?'media':section;
  const title=key==='records'?'Field observations':key==='upload'?'Analyze your data':key==='media'?'Media evidence':d?.datasetName;
  const shown=tabs.filter(([id])=>id==='media'?media>0:id==='evidence'?!!d?.pairs?.length:id==='audit-plan'?!!d?.auditSites.length:!!d);
  const report=d?.validationReport;
  const hero=key==='overview'&&d?.officialInputs;
  return <div className={hero?'dash landing-dash':'dash'}>
    <UnifiedHeader/>
    <main className="desk">
      <div className="titlebar">
        <div className="title-copy">
          <div className="mono marker"><span/> {key==='upload'?'New analysis':key==='records'?'Real records · GBIF':d?.officialInputs?'OTY244 · Mission 02 · Synthetic survey':d?.executionMode==='python-backend'?'Server analysis':d?'Browser analysis':'Media quality'}</div>
          <h1>{title}</h1>
          {hero&&<p>Distinguish species loss from missed detections across four survey waves.</p>}
        </div>
        <div className="downloads">
          {hero&&<Walkthrough d={d}/>}
          {d?.officialInputs&&key!=='upload'&&key!=='records'&&<>
            <a className="sample-download" href="/sample-survey.zip" download><Download size={15}/> Input CSVs</a>
            {d.summary.budgetLimit===30&&<a className="sample-download" href="/mission-results.zip" download><Download size={15}/> Results ZIP</a>}
          </>}
          {(!sample||key==='upload'||key==='records')&&<a className="sample-download" href="/app">Mission survey <ArrowRight size={15}/></a>}
          <Offline/>
        </div>
      </div>
      {shown.length>0 && <nav aria-label="Survey sections" className="section-nav">{shown.map(([id,label,Icon])=>
        <a key={id} href={'#'+id} aria-current={id===key?'page':undefined}><Icon size={16}/><span>{label}</span><small>{id==='models'?'Model':id==='audit-plan'?'Plan':id==='quality'?'Quality':id==='records'?'GBIF':id==='evidence'?'Evidence':label}</small></a>)}</nav>}
      {key!=='upload'&&validationError&&<a href="#upload" className="box note">Review the last upload error →</a>}
      <div className="result" key={route}>
        {key==='overview'&&d?.computation&&<div className="box note">The uploaded {d.validationReport.hasReferenceLabels?'six mission files':'five unlabelled files'} match a saved Python run. The plan uses a {d.summary.budgetLimit}-unit budget.</div>}
        {key==='overview'&&d?.executionMode==='offline-browser'&&d?.pairs&&<div className="box note"><b>Browser baseline</b> {d.evaluationBundle?'Logistic regression with uploaded CAL labels.':'Uncalibrated evidence scores without labels.'} Use the Python package offline for the full model.</div>}
        {key==='upload'?<UploadAndValidationSection/>:key==='media'?
          <Suspense fallback={<p>Loading media…</p>}>
            <p className="box note">These are image and audio quality checks. Quality scores describe the recording or frame. Species identification requires expert review.</p>
            <Media/>{combinedUmapPoints.length>0&&<Patterns/>}
            {!media&&<a className="under" href="#upload">Upload media</a>}
          </Suspense>:d&&report?key==='evidence'?<Evidence d={d}/>:key==='records'?<Records/>:key==='models'?<>
            <Scorecard d={d}/>
            <ModelsAndMetricsSection/>
            {!d.evaluationBundle&&!d.speciesBreakdown.length&&<p>No species or validation results in this upload.</p>}
          </>:key==='audit-plan'?d.auditSites.length?<><Budget d={d}/><RegionSummary d={d}/><MapAuditAndReviewSection/></>:<p className="box note">No field plan for this upload.</p>:
          key==='quality'?<>
            <Cleaning d={d}/>
            <div className="box note"><b>{report.filesDetected.length} files</b> {report.filesDetected.join(' · ')}</div>
            <div className="checks">{d.challenges.map(c=><article className="box" key={c.id}>
              <span className="mono">{c.metric}</span><h2>{c.title}</h2><p>{c.summary}</p><p>{c.mitigation}</p>
            </article>)}</div>
            <div className="box note">{d.trainingSource}</div>
          </>:<Overview data={d}/>:null}
      </div>
    </main>
    <footer className="desk"><span>Beyond the Canopy &nbsp; / &nbsp; Ooty Hacks 2026</span><a href="/">Back to field study ↑</a></footer>
  </div>
}

export default function App(){
  return <DatasetProvider><Dashboard/></DatasetProvider>
}
