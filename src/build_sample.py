"""Recompute the labelled and unlabelled mission snapshots without network access."""
import json
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory

from src.dataset_solver import DEFAULT_RAW, ROOT, solve_dataset_folder

DEST = ROOT / "outputs" / "mission"


def save(name, data, *, compact=False):
    formatting = {"separators": (",", ":")} if compact else {"indent": 2}
    (DEST / name).write_text(json.dumps(data, allow_nan=False, **formatting))


def main():
    DEST.mkdir(parents=True, exist_ok=True)
    sample = solve_dataset_folder(DEFAULT_RAW, DEST, "The Ghost Population", compact=True)
    sample["folderPath"] = None
    sample["officialInputs"] = True
    sample["evaluationBundle"].pop("inferenceLatencyMs", None)
    save("summary.json", sample, compact=True)
    save("benchmark.json", {
        "production_model": sample["summary"]["validation"]["model"],
        "leaderboard": sample["leaderboard"],
        "evaluation": sample["evaluationBundle"],
    })

    # Five-file uploads have no labels. Keep their predictions and metadata separate.
    with TemporaryDirectory() as temp:
        folder = Path(temp)
        for csv in DEFAULT_RAW.glob("*.csv"):
            if csv.name != "reference_occupancy.csv":
                copyfile(csv, folder / csv.name)
        transfer = solve_dataset_folder(folder, folder / "out", "Mission transfer", compact=True)
        transfer["folderPath"] = None
        save("transfer.json", transfer, compact=True)
    print(sample["summary"], sample["hotspotSite"])


if __name__ == "__main__":
    main()
