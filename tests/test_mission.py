from itertools import combinations
from pathlib import Path
import json
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from api.index import app
from src.field_plan import optimize_plan
from src.dataset_solver import build_feature_table, DEFAULT_RAW

def test_exact_budget():
    sites = pd.DataFrame([
        (f'{region}-{i}',region,cost,value)
        for region in ['NORTH','SOUTH','CENTRAL']
        for i,(cost,value) in enumerate([(1,2),(1,3),(3,5),(5,12)])
    ],columns=['site_id','region','audit_cost','priority_score'])
    selected,spent=optimize_plan(sites,12)
    options=sites.to_dict('records')
    best=max(sum(s['priority_score'] for s in group)
             for n in range(6,len(sites)+1) for group in combinations(options,n)
             if sum(s['audit_cost'] for s in group)<=12
             and min(sum(s['region']==r for s in group) for r in sites.region.unique())>=2)
    assert sites[sites.site_id.isin(selected)].priority_score.sum()==best and spent<=12
    for budget in (0,5,31):
        with pytest.raises(ValueError):
            optimize_plan(sites,budget)

def test_cal_only(tmp_path):
    for f in DEFAULT_RAW.glob('*.csv'):
        (tmp_path/f.name).write_bytes(f.read_bytes())
    with (tmp_path/'reference_occupancy.csv').open('a') as ref:
        ref.write('\nSITE-001,SP01,W0,1\n')
    grid,_,_=build_feature_table(tmp_path)
    assert grid.loc[grid.site_id=='SITE-001','cal_occupied'].isna().all()
    assert grid.cal_occupied.count()==2400

def test_full_mission():
    files=[('files',(f.name,f.read_bytes())) for f in DEFAULT_RAW.glob('*.csv')]
    client=TestClient(app)
    assert client.post('/api/datasets/solve',files=files,data={'budget_limit':31}).status_code==422
    data=client.post('/api/datasets/solve',files=files,data={'dataset_name':'The Ghost Population'}).json()
    assert data['computation']=='cached'
    assert data['cleaning']['duplicateSurveys']==104 and data['cleaning']['duplicateDetections']==1037
    pairs=data['pairs']
    assert len(pairs)==len({(r['site'],r['species']) for r in pairs})==1200
    assert sum(r['split']=='BLIND' for r in pairs)==600
    for r in pairs:
        v=r['values']
        assert len(v)==4
        for p,u,d,w in v:
            assert 0<=p<=1 and 0<=u<=1 and abs(u-4*p*(1-p))<1e-5
            assert d in (0,1,None) and w>=0
        if r['trend']=='ghost':
            assert v[0][2]==1 and v[-1][2]==0 and v[-1][0]>=.6
    plan=data['summary']['audit']
    assert plan['budgetUsed']<=30 and min(plan['regions'].values())>=2
    # Check the served report against the independently exported survey tables.
    mission = Path("outputs/mission")
    grid = pd.read_csv(mission / "occupancy_predictions.csv")
    trends = pd.read_csv(mission / "ecological_trends.csv")
    assert len(grid) == data["summary"]["dataset"]["totalObservations"] == 4800
    assert grid.loc[grid.split == "BLIND", "cal_occupied"].isna().all()
    assert trends.trend_label.value_counts().to_dict() == data["summary"]["trends"]
    assert len(trends) == len(pairs)
    assert data['evaluationBundle']==client.get('/api/benchmark').json()['evaluation']


def test_replanning_all_mission_budgets():
    from src.field_plan import revise_plan
    reference = pd.read_csv('outputs/mission/audit_site_plan.csv')
    original = json.loads(Path('outputs/mission/summary.json').read_text())
    for units in range(6,31):
        result=json.loads(json.dumps(original))
        revise_plan(result,units)
        audit=result['summary']['audit']
        selected=[s for s in result['auditSites'] if s['selected_for_audit']]
        expected, cost = optimize_plan(reference,units)
        assert {s['site_id'] for s in selected}==set(expected)
        assert audit['budgetUsed']==cost==sum(s['audit_cost'] for s in selected)<=units
        assert min(audit['regions'].values())>=2
        assert audit['sitesSelected']==len(selected)
        assert result['hotspotSite']==selected[0]
        probs={p['species']:p['values'][-1][0] for p in result['pairs'] if p['site']==selected[0]['site_id']}
        assert all(abs(s['prob_end']-probs[s['species_id']])<.0001 for s in result['hotspotSpecies'])
        assert result['pairs']==original['pairs']


def test_saved_uploads_and_infeasible_budget():
    client=TestClient(app)
    files=[('files',(f.name,f.read_bytes())) for f in DEFAULT_RAW.glob('*.csv')]
    for labelled in (True, False):
        bundle=[f for f in files if labelled or f[1][0]!='reference_occupancy.csv']
        resp=client.post('/api/datasets/solve',files=bundle,data={'budget_limit':15})
        assert resp.status_code==200
        run=resp.json()
        assert run['computation']=='replanned'
        assert bool(run.get('evaluationBundle'))==labelled
        assert run['summary']['audit']['budgetUsed']<=15
        if not labelled:
            assert all(p['split']=='UNLABELLED' for p in run['pairs'])
    assert client.post('/api/datasets/solve',files=files,data={'budget_limit':5}).status_code==422
    assert client.post('/api/datasets/solve',files=files+[files[0]]).status_code==400


def test_changed_input_never_uses_saved_run():
    client=TestClient(app)
    files=[('files',(f.name,b'bad\n' if f.name=='sites.csv' else f.read_bytes()))
           for f in DEFAULT_RAW.glob('*.csv')]
    assert client.post('/api/datasets/solve',files=files).status_code==422
