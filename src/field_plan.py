"""Exact budget allocation with a two-site minimum in each region."""
from math import isfinite

REGIONS = ('NORTH','CENTRAL','SOUTH')


def optimize_plan(plan, budget):
    return optimize_rows(plan.to_dict('records'), budget)


def optimize_rows(rows, budget):
    if not 1 <= budget <= 30 or int(budget) != budget:
        raise ValueError('The mission budget must be between 1 and 30 units.')
    if {r['region'] for r in rows} != set(REGIONS):
        raise ValueError('North, Central and South must all be present.')
    if len({r['site_id'] for r in rows}) != len(rows) or not all(
            r['audit_cost']>0 and float(r['audit_cost']).is_integer() and
            isfinite(r['priority_score']) for r in rows):
        raise ValueError('Expected unique sites with positive integer costs.')
    # Keep the highest value per cost and count. Once a region is complete,
    # discard all partial plans that fail its minimum before adding sites elsewhere.
    states = {0:(0.,())}
    for region in REGIONS:
        available = sorted((r for r in rows if r['region']==region),key=lambda r:r['site_id'])
        local = {(spent,0): result for spent,result in states.items()}
        for row in available:
            for (spent,count),(value,selection) in list(local.items()):
                cost = spent+int(row['audit_cost'])
                if cost>budget:
                    continue
                key = (cost,min(2,count+1))
                proposal = value+float(row.get('exactPriority',row['priority_score']))
                if key not in local or proposal>local[key][0]:
                    local[key] = (proposal, selection+(row['site_id'],))
        states = {spent:pair for (spent,n),pair in local.items() if n==2}
        if not states:
            raise ValueError('Cannot fund two sites per region. Increase the budget or review site costs.')
    used = max(states, key=lambda b:(states[b][0],-b))
    return list(states[used][1]),used


def revise_plan(result, budget):
    """Re-use occupancy estimates when only the field budget changes."""
    rows = result['auditSites']
    selected,spent = optimize_rows(rows,budget)
    rows.sort(key=lambda r:(r['site_id'] not in selected,-r['exactPriority'],r['site_id']))
    counts = dict.fromkeys(REGIONS,0)
    for rank, row in enumerate(rows,1):
        row.update(rank=rank, selected_for_audit=row['site_id'] in selected)
        if row['selected_for_audit']:
            counts[row['region']]+=1
        if row['reason'].startswith(('Deferred','Uncertainty','High value')):
            row['reason'] = ('Uncertainty and regional coverage' if row['selected_for_audit']
                             else 'Deferred under budget and coverage constraints')
    objective = sum(r['exactPriority'] for r in rows if r['selected_for_audit'])
    result['summary']['audit'].update(budgetLimit=budget,budgetUsed=spent,sitesSelected=len(selected),
                                      regions=counts,objective=round(objective,4))
    if result['hotspotSite']['site_id']!=rows[0]['site_id']:
        # Rebuild the first site's summary from the unchanged evidence grid.
        labels={'ghost':'GHOST_POPULATION_MISLEADING_DROP','loss':'GENUINE_LOSS',
                'gain':'GENUINE_GAIN','other':'STABLE_OR_UNCERTAIN'}
        metadata={r['species_id']:r for r in result['speciesBreakdown']}
        result['hotspotSpecies']=[]
        for pair in result['pairs']:
            if pair['site']!=rows[0]['site_id']:
                continue
            info=metadata[pair['species']]
            a,b=pair['values'][0],pair['values'][-1]
            result['hotspotSpecies'].append(dict(
                species_id=pair['species'],guild=info['guild'].lower(),
                conservation_weight=info['conservation_weight'],
                audio_suitability=info['audio_suitability'],camera_suitability=info['camera_suitability'],
                prob_start=round(a[0],4),prob_end=round(b[0],4),delta_prob=round(b[0]-a[0],4),
                raw_start=a[2],raw_end=b[2],obs_w_start=round(a[3],3),obs_w_end=round(b[3],3),
                uncertainty_end=round(b[1],3),trend_label=labels[pair['trend']]))
    result['hotspotSite']=rows[0]
