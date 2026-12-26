// Both the dashboard and its downloads use the same files as the Python API.
// Keep explicit file lists so uploads and local data never enter public archives.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';

const raw = new URL('../../data/01_raw/', import.meta.url);
const results = new URL('../../outputs/mission/', import.meta.url);
const generated = new URL('../src/generated/', import.meta.url);
const assets = new URL('../public/', import.meta.url);
await mkdir(generated, {recursive: true});

async function buildArchive(name, folder, files) {
  const entries = {};
  for (const file of files) entries[file] = await readFile(new URL(file, folder));
  const zip = zipSync(entries, {level: 6, mtime: new Date(2000, 0, 1)});
  await writeFile(new URL(name, assets), zip);
  return entries;
}

await buildArchive('sample-survey.zip', raw, [
  'sites.csv', 'species.csv', 'habitat_by_wave.csv', 'surveys.csv',
  'detector_outputs.csv', 'reference_occupancy.csv',
]);
const mission = await buildArchive('mission-results.zip', results, [
  'occupancy_predictions.csv', 'ecological_trends.csv', 'audit_site_plan.csv',
  'summary.json', 'benchmark.json', 'nested_validation.json',
]);

// The landing page needs the summary only. Load the full survey on /app.
const {summary, pairs} = JSON.parse(mission['summary.json']);
const calSites = [...new Set(pairs.filter(p => p.split === 'CAL').map(p => p.site))].sort();
await writeFile(new URL('sample.json', generated), mission['summary.json']);
await writeFile(new URL('nested.json', generated), mission['nested_validation.json']);
await writeFile(new URL('overview.json', generated), JSON.stringify(summary));
await writeFile(new URL('cal-sites.json', generated), JSON.stringify(calSites));

const source = new URL('../src/observations.json', import.meta.url);
const {records, dataset} = JSON.parse(await readFile(source, 'utf8'));
const rows = [['gbif_id', 'species', 'year', 'state', 'license', 'dataset_doi', 'source']];
for (const {key, species, year} of records) {
  rows.push([key, species, year, 'Tamil Nadu', 'CC0 1.0', dataset.replace('https://doi.org/', ''),
    'https://www.gbif.org/occurrence/' + key]);
}
function cell(value) {
  const s = String(value);
  return /[",\r\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}
const csv = rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
await writeFile(new URL('observations.csv', assets), csv);
