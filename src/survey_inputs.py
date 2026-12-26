"""Data checks shared by the occupancy and visit-level estimators."""
from pathlib import Path
import pandas as pd

def require_columns(table, filename, columns):
    missing = sorted(set(columns) - set(table.columns))
    if missing:
        raise ValueError(f"Missing columns in {filename}: {', '.join(missing)}")
    if table.empty:
        raise ValueError(f"Empty input in {filename}")


def read_visits(folder: Path):
    visits = pd.read_csv(folder / 'surveys.csv')
    det = pd.read_csv(folder / 'detector_outputs.csv')
    require_columns(visits, "surveys.csv", [
        "survey_id", "site_id", "wave", "modality", "scheduled_minutes",
        "active_minutes", "noise_index", "obstruction_index", "rain_index",
        "firmware", "time_of_day"])
    require_columns(det, "detector_outputs.csv", [
        "survey_id", "species_id", "reported_detection", "model_score", "event_count"])
    for frame in (visits, det):
        for key in ('site_id','species_id','survey_id','wave','firmware','time_of_day','modality'):
            if key in frame:
                frame[key] = frame[key].astype(str).str.strip().str.upper()
    cleaned = {}
    for frame, key, name in [(visits, ['survey_id'], 'duplicateSurveys'),
                              (det, ['survey_id','species_id'], 'duplicateDetections')]:
        before = len(frame)
        frame.drop_duplicates(inplace=True)
        cleaned[name] = before-len(frame)
        if frame.duplicated(key).any():
            raise ValueError("Conflicting records for " + ', '.join(key))
    numeric = lambda s: pd.to_numeric(s, errors='coerce')
    active = numeric(visits.active_minutes)
    scheduled = numeric(visits.scheduled_minutes)
    cleaned['missingMinutes'] = int(active.isna().sum())
    cleaned['outOfRangeMinutes'] = int(((active<0)|(active>scheduled)).sum())
    visits['scheduled_minutes'] = scheduled.clip(lower=0).fillna(0)
    visits['active_minutes'] = active.fillna(0).clip(0,visits.scheduled_minutes)
    cleaned['invalidIndices'] = 0
    for col in ['noise_index','obstruction_index','rain_index']:
        v = numeric(visits[col])
        cleaned['invalidIndices'] += int((~v.between(0,1)).sum())
        visits[col] = v.where(v.between(0,1))
    scores = numeric(det.model_score)
    cleaned['missingScores'] = int(scores.isna().sum())
    cleaned['outOfRangeScores'] = int((scores.notna() & ~scores.between(0,1)).sum())
    det['model_score'] = scores.where(scores.between(0,1))
    events = numeric(det.event_count)
    det['event_count'] = events.where(events>=0)
    cleaned['negativeEvents'] = int((events<0).sum())
    visits.attrs['cleaned'] = cleaned
    return visits,det
