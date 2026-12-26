import type {AnalyzedPlatformDataset, AuditSiteItem} from '../types/platform';

type Site = Pick<AuditSiteItem, 'region'|'audit_cost'|'site_id'|'priority_score'|'exactPriority'>;
type Selection = {cost:number,score:number,ids:string[],count:number};
const regions=['NORTH','CENTRAL','SOUTH'] as const;

export function minBudget(sites:Site[]){
  return regions.reduce((total,region)=>{
    const costs=sites.filter(s=>s.region===region).map(s=>s.audit_cost).sort((a,b)=>a-b);
    return costs.length>=2?total+costs[0]+costs[1]:Infinity;
  },0);
}

// Exact 0/1 knapsack. Retain the best selection per cost and capped regional
// count, discarding infeasible states at each region boundary.
export function optimize(sites:Site[],budgetLimit:number){
  if(!Number.isInteger(budgetLimit)||budgetLimit>30||budgetLimit<minBudget(sites))return null;
  let plans:Selection[]=[{cost:0,score:0,ids:[],count:0}];
  const ordered=[...sites].sort((a,b)=>a.site_id<b.site_id?-1:a.site_id>b.site_id?1:0);
  for(const region of regions){
    const states=new Map(plans.map(p=>[p.cost*3,{...p,count:0}]));
    for(const row of ordered.filter(s=>s.region===region)){
      for(const prev of Array.from(states.values())){
        const cost=prev.cost+row.audit_cost;
        const count=Math.min(2,prev.count+1);
        const score=prev.score+(row.exactPriority??row.priority_score);
        const key=cost*3+count;
        if(cost<=budgetLimit && score>(states.get(key)?.score??-Infinity))
          states.set(key,{cost,count,score,ids:[...prev.ids,row.site_id]});
      }
    }
    plans=Array.from(states.values()).filter(p=>p.count===2);
  }
  return plans.sort((a,b)=>b.score-a.score||a.cost-b.cost)[0]??null;
}

export function scenario(d:AnalyzedPlatformDataset,budget:number):AnalyzedPlatformDataset {
  if(!d.pairs?.length||d.summary.budgetLimit===budget)return d;
  const plan=optimize(d.auditSites,budget);
  if(!plan)return d;
  const selected=new Set(plan.ids);
  const counts={NORTH:0,CENTRAL:0,SOUTH:0};
  const auditSites=d.auditSites.map(s=>{
    const visit=selected.has(s.site_id);
    if(visit)counts[s.region]++;
    let reason=s.reason;
    if(visit!==s.selected_for_audit&&!/loss|missed|recovery/i.test(reason))
      reason=visit?'Uncertainty and regional coverage':'Deferred under this budget';
    return {...s,selected_for_audit:visit,reason};
  }).sort((a,b)=>Number(b.selected_for_audit)-Number(a.selected_for_audit)||
        (b.exactPriority??b.priority_score)-(a.exactPriority??a.priority_score));
  auditSites.forEach((s,i)=>{s.rank=i+1});
  return {...d,auditSites,summary:{...d.summary,budgetLimit:budget,budgetUsed:plan.cost,sitesSelected:selected.size,regions:counts}};
}
