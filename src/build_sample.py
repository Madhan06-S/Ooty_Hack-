"""Rebuild all outputs from the official inputs without network access."""
import json
from tempfile import TemporaryDirectory
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile, ZIP_DEFLATED
from src.dataset_solver import ROOT, DEFAULT_RAW, solve_dataset_folder

if __name__ == '__main__':
    dest = ROOT/'outputs/mission'
    sample = solve_dataset_folder(DEFAULT_RAW, dest, "The Ghost Population", compact=True)
    sample["folderPath"] = None
    sample["officialInputs"] = True
    sample['evaluationBundle'].pop('inferenceLatencyMs', None)
    (dest/'summary.json').write_text(json.dumps(sample, separators=(',',':'), allow_nan=False))
    # Keep the full evidence grid out of the first page's JS bundle.
    (ROOT/'frontend/src/sample.json').write_text(json.dumps(sample, separators=(',',':'), allow_nan=False))
    (ROOT/'frontend/src/overview.json').write_text(json.dumps(sample['summary'], indent=2))
    (ROOT/'frontend/src/cal-sites.json').write_text(json.dumps(sorted({r['site'] for r in sample['pairs'] if r['split']=='CAL'})))
    benchmark = dict(production_model=sample['summary']['validation']['model'],
                     leaderboard=sample['leaderboard'], evaluation=sample['evaluationBundle'])
    (ROOT/'outputs/hosted_benchmark.json').write_text(json.dumps(benchmark, indent=2, allow_nan=False))
    with ZipFile(ROOT/'frontend/public/mission-results.zip','w',ZIP_DEFLATED) as package:
        for name in ('occupancy_predictions.csv','ecological_trends.csv','audit_site_plan.csv','summary.json'):
            package.write(dest/name,name)
        package.write(ROOT/'outputs/hosted_benchmark.json','benchmark.json')
        package.write(ROOT/'outputs/hosted_nested.json','nested_validation.json')
    # Build separate, reproducible predictions for the optional unlabelled
    # upload path. Never serve the labelled snapshot for this input set.
    with TemporaryDirectory() as temp:
        folder=Path(temp)
        for csv in DEFAULT_RAW.glob('*.csv'):
            if csv.name!='reference_occupancy.csv':
                copyfile(csv,folder/csv.name)
        transfer=solve_dataset_folder(folder,folder/'out','Mission transfer',compact=True)
        transfer['folderPath']=None
        (ROOT/'outputs/transfer.json').write_text(json.dumps(transfer,separators=(',',':'),allow_nan=False))
    print(sample['summary'],sample['hotspotSite'])
