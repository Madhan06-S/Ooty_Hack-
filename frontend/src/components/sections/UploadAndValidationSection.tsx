import { useRef, useState } from 'react';
import { ArrowRight, Download, FolderOpen, LoaderCircle, UploadCloud } from 'lucide-react';
import { useDataset } from '../../context/DatasetContext';

export function UploadAndValidationSection(){
  const {settings,updateSettings,busy, validationError, uploadMixedFiles, status, clearActiveDataset}=useDataset();
  const [name,setName]=useState('My field survey');
  const [budget,setBudget]=useState('30');
  const [drag,setDrag]=useState(false);
  const folder=useRef<HTMLInputElement>(null);
  const files=useRef<HTMLInputElement>(null);
  function submit(list: FileList|null){
    if(!list?.length||busy)return;
    const limit=Math.max(1,Math.min(30,Math.round(Number(budget)||30)));
    setBudget(String(limit));
    void uploadMixedFiles(Array.from(list),name.trim()||'My field survey',limit);
  }
  return <div className="import-grid">
    <article className="box import">
      <div className={'drop '+(drag?'drag':'')} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)}
        onDrop={e=>{e.preventDefault();setDrag(false);submit(e.dataTransfer.files)}}>
        {busy?<LoaderCircle className="animate-spin" size={36}/>:<UploadCloud size={36} strokeWidth={1.4}/>}
        <h2 role="status">{busy?'Analyzing your survey…':'Drop your files here'}</h2>
        <p>{busy?'Keep this page open while results are calculated.':'Choose all survey CSVs together, a JSON report, or audio and photos.'}</p>
        <div className="tools">
          <button disabled={busy} className="tool strong" onClick={()=>files.current?.click()}>Select files <ArrowRight size={16}/></button>
          <button disabled={busy} className="tool" onClick={()=>folder.current?.click()}><FolderOpen size={16}/> Select folder</button>
        </div>
        <input ref={files} type="file" multiple accept=".csv,.json,audio/*,image/*" hidden onChange={e=>{submit(e.target.files);e.target.value=''}}/>
        <input ref={folder} type="file" multiple {...{webkitdirectory:''}} hidden onChange={e=>{submit(e.target.files);e.target.value=''}}/>
      </div>
      {validationError&&<div role="alert">{typeof validationError==='string'?validationError:validationError.message}</div>}
      <div className="fields">
        <label>Dataset name<input disabled={busy} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label>Budget · up to 30 units<input disabled={busy} type="number" min={1} max={30} value={budget} onChange={e=>setBudget(e.target.value)}/></label>
      </div>
      <label className="privacy"><input type="checkbox" checked={settings.localOnly} onChange={e=>updateSettings({localOnly:e.target.checked})}/> Process only in this browser</label>
      <p>{settings.localOnly?"Files stay on this device. Survey processing uses the simpler browser model.":"Survey CSVs and supported media are sent to the server for temporary processing. Use browser-only mode for sensitive data."}</p>
      {status==='LIVE_DATASET_LOADED'&&<button disabled={busy} className="under" onClick={clearActiveDataset}>Clear current data</button>}
    </article>
    <aside className="box requirements">
      <span className="mono">Survey checklist</span>
      <h2>What to include</h2>
      <p>Extract the ZIP and select the CSVs together. Include at least two affordable sites in North, Central and South.</p>
      <ul>{['sites','species','surveys','habitat_by_wave','detector_outputs'].map(f=><li key={f}>{f}.csv</li>)}</ul>
      <p>Add <b>reference_occupancy.csv</b> to train and evaluate with labelled examples. Offline or above 4.4 MB, the browser runs a simpler baseline. The offline Python package runs the full model.</p>
      <a className="under" href="/sample-survey.zip" download><Download size={16}/> Get synthetic mission CSVs</a>
    </aside>
  </div>
}
