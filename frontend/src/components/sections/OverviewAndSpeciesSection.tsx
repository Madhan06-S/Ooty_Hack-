import {useState} from 'react';
import {useDataset} from '../../context/DatasetContext';

const asPct=(value:number)=>Number.isFinite(value)?(100*value).toFixed(1)+'%':'—';

export function OverviewAndSpeciesSection(){
  const {dataset}=useDataset();
  const [focus,setFocus]=useState<number>();
  const [region,setRegion]=useState('ALL');
  const waves=dataset?.waveDiagnostics??[];
  const pairs=dataset?.pairs?.filter(p=>region==='ALL'||p.region===region)??[];
  const series=waves.map((w,i)=>{
    if(!pairs.length)return {...w,raw:w.rawDetRate,occ:w.meanOccProb};
    const observations=pairs.map(p=>p.values[i]).filter(Boolean);
    const valid=observations.filter(v=>v[2]!==null);
    return {...w,raw:valid.reduce((s,r)=>s+(r[2]??0),0)/valid.length,
      occ:observations.reduce((s,r)=>s+r[0],0)/observations.length};
  });
  if(!series.length)return null;
  const active=Math.min(focus??series.length-1,series.length-1);
  const current=series[active];
  const x=(i:number)=>series.length===1?50:100*i/(series.length-1);
  const points=(field:'raw'|'occ')=>series.map((w,i)=>Number.isFinite(w[field])?x(i)+','+100*(1-w[field]):'').join(' ');
  const delta=(series[series.length-1].occ-series[0].occ)*100;
  return <section aria-label="Occupancy across survey waves">
    <article className="trend-card">
      <div className="trend-heading"><h2>Occupancy across survey waves</h2>
        {!!dataset?.pairs?.length&&<select aria-label="Chart region" value={region} onChange={e=>setRegion(e.target.value)}>
          <option value="ALL">All regions</option>{[...new Set(dataset.pairs.map(r=>r.region))].sort().map(r=><option key={r} value={r}>{r[0]+r.slice(1).toLowerCase()}</option>)}
        </select>}
      </div>
      <p>Estimated presence {delta<0?'fell':'rose'} {Math.abs(delta).toFixed(1)} percentage points from {series[0].wave} to {series[series.length-1].wave}.</p>
      <div className="chart-key" aria-live="polite">
        <b>{current.wave}</b>
        <span>Estimated occupancy <strong>{asPct(current.occ)}</strong></span>
        <span>Raw detections <strong>{asPct(current.raw)}</strong></span>
      </div>
      <div className="chart-space">
        {[0,25,50,75,100].map(p=><div key={p} className="gridline" style={{top:p+'%'}}><span>{100-p}%</span></div>)}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="chartShade" x2="0" y2="1"><stop stopColor="#619957" stopOpacity=".3"/><stop offset="1" stopColor="#619957" stopOpacity=".015"/></linearGradient></defs>
          <polygon points={'0,100 '+points('occ')+' 100,100'} fill="url(#chartShade)"/>
          <polyline points={points('occ')} fill="none" stroke="#287858" strokeWidth="2.8" vectorEffect="non-scaling-stroke"/>
          {series.map((r,i)=>i>0&&Number.isFinite(series[i-1].raw)&&Number.isFinite(r.raw)&&<line key={i} x1={x(i-1)} x2={x(i)} y1={100*(1-series[i-1].raw)} y2={100*(1-r.raw)} stroke="#c07831" strokeWidth="2.4" vectorEffect="non-scaling-stroke" strokeDasharray="5 5"/>)}
        </svg>
        {series.map((w,i)=><button key={w.wave} className="wave-hit" aria-pressed={i===active}
          aria-label={w.wave+' presence '+asPct(w.occ)+' raw detections '+asPct(w.raw)}
          onPointerEnter={()=>setFocus(i)} onFocus={()=>setFocus(i)} onClick={()=>setFocus(i)}
          style={{left:x(i)+'%',width:Math.min(18,98/series.length)+'%'}}>
          {Number.isFinite(w.raw)&&<i className="raw" style={{top:100*(1-w.raw)+'%'}}/>}
          <i style={{top:100*(1-w.occ)+'%'}}/>
          <span>{w.wave}</span>
        </button>)}
      </div>
    </article>
  </section>
}
