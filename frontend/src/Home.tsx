import {useState} from 'react';
import {ArrowDown, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, MapPin, Volume2, ScanLine, Route, Github, Download} from 'lucide-react';
import Brand from './components/Brand';
import FieldScene from './components/FieldScene';
import summary from './generated/overview.json';

const plates=[
  ['sambar','Sambar deer','Rusa unicolor'],
  ['ooty-hills','Shola grasslands','Nilgiri Hills'],
  ['nilgiris-relief','Forest mosaic','Landscape view']
];
const methods=[
  [Volume2,'Read the signals','Combine acoustic and camera detections with habitat observations, sensor uptime and survey effort.'],
  [ScanLine,'Estimate occupancy','Compare raw detections with estimated presence across four survey waves. Account for rain, noise and changes in equipment.'],
  [Route,'Plan a field visit','Rank locations by uncertainty, potential loss and conservation value. Fit visits to the available field budget.']
] as const;
export default function Home(){
  const [plate,setPlate]=useState(0);
  const [file,title,detail]=plates[plate];
  const {dataset,validation}=summary;
  return <div className="home">
    <section className={'cover plate-'+plate}>
      <div className="photoframe"><img key={file} src={'/'+file+'.webp'} alt={title} fetchPriority="high"/></div>
      <FieldScene mist/>
      <header className="topline wrap">
        <Brand/>
        <nav><a href="/app#records">Real observations</a><a href="#methods">How it works</a><a href="https://github.com/Madhan06-S/Ooty_Hack-" target="_blank" rel="noreferrer">GitHub <ArrowUpRight size={15}/></a></nav>
        <a className="outlinebtn" href="/app">Dashboard <ArrowUpRight size={17}/></a>
      </header>
      <div className="intro wrap">
        <div className="mono marker"><span/> Mission 02 &nbsp; / &nbsp; The Ghost Population</div>
        <h1>See what the<br/><em>forest hides.</em></h1>
        <p>When wildlife goes quiet, is it gone or did our sensors miss it? Trace the evidence across four survey waves and plan the next field visit.</p>
        <div className="actions">
          <a className="primary" href="/app">Explore the survey <ArrowRight size={19}/></a>
          <a className="softlink" href="/app?upload=1">Analyze your data <ArrowUpRight size={16}/></a>
        </div>
      </div>
      <div className="coverfoot wrap">
        <a href="#study" className="mono"><ArrowDown size={17}/> Scroll to explore</a>
        <div className="caption" aria-live="polite"><span className="mono">0{plate+1} / 03</span><div><strong>{title}</strong><em>{detail}</em></div></div>
        <div className="arrows">
          <button aria-label="Previous photograph" onClick={()=>setPlate((plate+2)%3)}><ChevronLeft/></button>
          <button aria-label="Next photograph" onClick={()=>setPlate((plate+1)%3)}><ChevronRight/></button>
        </div>
      </div>
    </section>
    <main>
      <div className="studybar" id="study">
        <div className="wrap figures">
          {[[dataset.sites,'Survey sites'],[dataset.species,'Indicator species'],[dataset.waves,'Survey waves'],[dataset.totalObservations.toLocaleString('en-US'),'Occupancy estimates']].map(([n,label])=><div key={label}><strong>{n}</strong><span>{label}</span></div>)}
        </div>
      </div>
      <section className="wrap story">
        <div className="studytext">
          <div className="mono marker"><span/> Ooty Hacks · Synthetic mission data</div>
          <h2>Missing sightings.<br/><em>Or missing species?</em></h2>
          <p>A silent recorder during a storm tells us little about the animals nearby. The official simulation combines field conditions with acoustic and camera detections to estimate whether a species is still present.</p>
          <p>The occupancy model reached <b>{(validation.accuracy*100).toFixed(2)}% accuracy</b> on {dataset.calLabelled.toLocaleString('en-US')} labelled records in five-fold validation grouped by site. The decision threshold was tuned on out-of-fold predictions.</p>
          <a href="/app#records" className="under">Explore real Tamil Nadu sightings <ArrowUpRight size={17}/></a>
          <a href="/app#models" className="under">Inspect the results <ArrowRight size={17}/></a>
        </div>
        <div className="relief"><FieldScene/><div className="mono"><MapPin size={15}/> Nilgiri Hills</div><small>Illustrative terrain · 3D study</small></div>
      </section>
      <section className="wrap method" id="methods">
        <div className="mono marker"><span/> How it works</div>
        <h2>From observation to <em>action.</em></h2>
        <div className="steps">{methods.map(([Icon,name,description],i)=><div key={name}>
          <div><Icon size={27} strokeWidth={1.5}/><span className="mono">0{i+1}</span></div>
          <h3>{name}</h3><p>{description}</p>
        </div>)}</div>
        <div className="actions"><a className="primary" href="/app">Open dashboard <ArrowRight size={18}/></a>
          <a className="softlink" href="/sample-survey.zip" download><Download size={17}/> Download sample CSVs</a>
        </div>
      </section>
    </main>
    <footer><div className="wrap"><Brand/><span className="mono">Ooty Hacks 2026 &nbsp; / &nbsp; Mission 02</span><a href="https://github.com/Madhan06-S/Ooty_Hack-" aria-label="Source on GitHub"><Github size={20}/></a></div></footer>
  </div>
}
