"""Run with python -m src.validate_hosted. Outer test sites never set the threshold."""
import json
import numpy as np
from sklearn.metrics import accuracy_score, roc_auc_score, f1_score, brier_score_loss, precision_score, recall_score
from sklearn.model_selection import GroupKFold
from src.dataset_solver import (build_feature_table, DEFAULT_RAW, ROOT, _logistic_model,
                                _ece, _platt_fit, _platt_apply, _crossfit_platt, _tuned_threshold)
from src.visit_evidence import prepare_visits, VisitEvidence


def evaluate():
    frame, _, base = build_feature_table(DEFAULT_RAW)
    df, extra, visits = prepare_visits(frame, DEFAULT_RAW)
    labels = df.cal_occupied.to_numpy()
    site = df.site_id.to_numpy()
    rows = np.flatnonzero(df.cal_occupied.notna())
    X = df[base+extra].fillna(0).to_numpy(float)
    predictions = np.zeros(len(df))
    decisions = np.zeros(len(df), dtype=bool)
    folds = []

    def predict(train, test):
        assert set(site[train]).isdisjoint(site[test])
        evidence = VisitEvidence().fit(visits, labels, train)
        features = evidence.transform(visits, df, X)
        model = _logistic_model().fit(features[train], labels[train])
        return model.predict_proba(features[test])[:,1]

    for tr, te in GroupKFold(5).split(rows, groups=site[rows]):
        train, test = rows[tr], rows[te]
        raw = np.zeros(len(train))
        for a,b in GroupKFold(5).split(train, groups=site[train]):
            raw[b] = predict(train[a], train[b])
        y = labels[train].astype(int)
        threshold = _tuned_threshold(y, _crossfit_platt(raw, y, site[train]))
        predictions[test] = _platt_apply(_platt_fit(raw, y), predict(train, test))
        decisions[test] = predictions[test] >= threshold
        folds.append(dict(test_sites=len(set(site[test])), threshold=round(threshold,3),
                          accuracy=accuracy_score(labels[test], decisions[test])))
        print(folds[-1], flush=True)

    return dict(method='Nested 5-fold by site, threshold and calibration on outer training sites',
                folds=folds, accuracy=accuracy_score(labels[rows], decisions[rows]),
                macro_f1=f1_score(labels[rows], decisions[rows], average='macro'),
                auroc=roc_auc_score(labels[rows], predictions[rows]),
                ece=_ece(labels[rows],predictions[rows])[0],
                precision=precision_score(labels[rows],decisions[rows]),
                recall=recall_score(labels[rows],decisions[rows]),
                brier=brier_score_loss(labels[rows], predictions[rows]))


if __name__ == '__main__':
    result = evaluate()
    print(result)
    dest = ROOT / 'outputs' / 'mission'
    dest.mkdir(parents=True, exist_ok=True)
    (dest / 'nested_validation.json').write_text(json.dumps(result, indent=2))
