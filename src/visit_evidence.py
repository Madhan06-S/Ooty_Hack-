import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import HistGradientBoostingClassifier


def prepare_visits(df, folder):
    """Aggregate valid visits with firmware and survey conditions, without using labels."""
    from .survey_inputs import read_visits
    surveys, det = read_visits(folder)
    species = pd.read_csv(folder / 'species.csv')
    for table in (surveys, det, species):
        for key in ('site_id', 'species_id', 'survey_id', 'modality', 'wave', 'firmware'):
            if key in table:
                table[key] = table[key].astype(str).str.strip().str.upper()
    r = (det.drop_duplicates(['survey_id','species_id'])
         .merge(surveys.drop_duplicates('survey_id'), on='survey_id')
         .merge(species, on='species_id'))
    r = r[pd.to_numeric(r.active_minutes, errors='coerce') > 0].copy()
    for col in ("active_minutes", "scheduled_minutes", "noise_index", "obstruction_index", "rain_index"):
        r[col] = pd.to_numeric(r[col], errors="coerce")
    for col in ("firmware","time_of_day"):
        if col not in r:
            r[col] = ""
        r[col] = r[col].astype(str).str.strip().str.upper()
    score = pd.to_numeric(r.model_score, errors='coerce')
    audio = r.modality.eq('AUDIO')
    suitability = np.where(audio,r.audio_suitability,r.camera_suitability)
    effort = (r.active_minutes/r.scheduled_minutes).clip(0,1).fillna(0)
    noise = r.noise_index.fillna(.5)
    obstruction = r.obstruction_index.fillna(.5)
    rain = r.rain_index.fillna(.5)
    quality = 1-(noise+obstruction+rain)/3
    firmware = r.firmware.eq('F2').astype(float)
    score = score.where(score.between(0,1))
    strength = ((score-.3)/.38).clip(0,1)
    interference = np.where(audio,noise,obstruction)
    extra = dict(strength=strength,score_sum=score,valid_scores=score.notna().astype(int),
                 power=score**2,detected=(score>=.55).astype(float),soft=1/(1+np.exp(-18*(score-.5))),
                 fw=firmware,fw_h=firmware*strength,noise_h=noise*strength,
                 ob_h=obstruction*strength,rain_h=rain*strength,suit_h=suitability*strength,
                 suit=suitability,quality=quality,quality_h=quality*strength,eff_h=effort*strength,
                 eff=effort,mod_noise_h=interference*strength,mod_noise=interference)
    keys = ['site_id','species_id','wave']
    agg = r.assign(**extra).groupby(keys)[list(extra)].sum()
    out = df.join(agg,on=keys).fillna({c:0 for c in extra})
    evidence = np.tanh((out.strength-.17*out.valid_scores)/1.3)
    groups = evidence.groupby([out.site_id,out.species_id])
    out['previous_evidence'] = groups.shift(1).fillna(0)
    out['following_evidence'] = groups.shift(-1).fillna(0)
    new_cols = list(extra) + ["previous_evidence","following_evidence"]

    # Context observed in the same survey, without using occupancy labels.
    adjusted = score - .09*firmware
    other = adjusted.groupby(r.survey_id).transform("mean") * len(species) - adjusted
    reliability = ((.75+.65*suitability) * np.sqrt(effort.clip(.05,1))
                   * (1-.55*rain-.25*noise-.25*obstruction).clip(.15,1))
    visits = r[keys].assign(score=score,fw=firmware,suit=suitability,eff=effort,
        noise=noise,ob=obstruction,rain=rain,audio=audio.astype(int),other=other,
        reliability=reliability,night=(r.time_of_day=="NIGHT").astype(int))
    visits = visits.dropna().merge(out[keys].assign(row=np.arange(len(out))),on=keys)
    return out, new_cols, visits.drop(columns=keys)




def signal_basis(v):
    """Separate smooth detector responses from weather and hardware effects.

    The F2 offset is a modelling assumption. Overlapping ramps allow intermediate
    confidence readings instead of reducing a visit to a single yes/no vote.
    """
    s=v.score.to_numpy()
    base=np.column_stack((v.fw, v.suit, v.eff, v.noise, v.ob, v.rain, v.audio, v.night,v.reliability,
                          v.audio*v.noise, (1-v.audio)*v.ob, v.eff*v.suit, v.eff*v.rain, v.fw*v.rain,
                          v.fw*v.audio,v.noise*v.ob, v.eff**2, v.suit**2))
    adjusted=s-.095*v.fw.to_numpy()
    soft=1/(1+np.exp(-22*(adjusted-.414)))
    # Score relative to the estimated sensor offset, with truncated ramps around the overlap area
    banks=np.column_stack([np.clip((adjusted-a)/.18,0,1) for a in [.05,.22,.32,.42,.55,.72]])
    interact=base[:,:13]*soft[:,None]
    return np.column_stack((base,soft,banks,interact)),base


def temporal_context(total, waves, scale):
    """Two-state evidence propagation. Use all waves for retrospective estimates."""
    z = scale*total.reshape(-1,waves)
    forward, backward = np.zeros_like(z), np.zeros_like(z)
    same, change = np.log(.85), np.log(.15)
    def step(r):
        return np.logaddexp(same+r,change)-np.logaddexp(same,change+r)
    for i in range(1,waves):
        forward[:,i] = step(z[:,i-1]+forward[:,i-1])
        backward[:,-i-1] = step(z[:,-i]+backward[:,-i])
    return forward.ravel(),backward.ravel()


class VisitEvidence:
    """Estimate how much a detector score adds to evidence from survey conditions alone."""
    def fit(self, visits, labels, train_rows):
        rows = visits.row.to_numpy()
        keep = np.isin(rows, train_rows)
        targets = labels[rows[keep]]
        self.models = []
        self.smooth_models = []
        if len(np.unique(targets)) < 2:
            return self
        for exclude in (["row"], ["row","score","other"]):
            model = HistGradientBoostingClassifier(max_iter=105, max_depth=5,
                l2_regularization=4, learning_rate=.08, min_samples_leaf=100,
                early_stopping=False, random_state=42)
            model.fit(visits.loc[keep].drop(columns=exclude).to_numpy(float), targets.astype(int))
            self.models.append((model,exclude))
        for a in signal_basis(visits):
            classifier = make_pipeline(StandardScaler(), LogisticRegression(C=.1,max_iter=3000))
            self.smooth_models.append(classifier.fit(a[keep], targets.astype(int)))
        return self

    def transform(self, visits, df, matrix):
        total = np.zeros(len(df))
        if self.models and len(visits):
            full, conditions = [model.decision_function(visits.drop(columns=exclude).to_numpy(float))
                                for model,exclude in self.models]
            total = np.bincount(visits.row, weights=full-conditions, minlength=len(df))
        smooth = np.zeros(len(df))
        if self.smooth_models and len(visits):
            full, conditions = [m.decision_function(a) for m,a in zip(self.smooth_models,signal_basis(visits))]
            smooth = np.bincount(visits.row, weights=full-conditions, minlength=len(df))
        waves = df.wave.nunique()
        # These constants are development choices, not empirical transition rates.
        context = ["canopy_fraction","initial_canopy","elevation_m","fragmentation",
                   "disturbance_index","water_availability","wave_idx"]
        context += [c for c in df if c.startswith(("sp_","reg_"))]
        return np.column_stack((df[context].fillna(0).to_numpy(float), total, matrix,
                                *temporal_context(total,waves,.5),smooth,
                                *temporal_context(smooth,waves,1.)))
