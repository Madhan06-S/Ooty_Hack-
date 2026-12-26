# Earlier PS2 experiments

[Return to the current mission](../README.md) · [Historical results](../outputs/research)

These optional experiments cover the original multimodal pipeline and previous occupancy baselines. The deployed dashboard uses [src/](../src) and [outputs/mission/](../outputs/mission).

## What is here

| Directory | Purpose |
| --- | --- |
| [baselines/](baselines) | Earlier occupancy and stacked ensemble experiments. The older 26-site plan in [baseline results](../outputs/research/baseline) used a different model and planner. |
| [multimodal/](multimodal) | Numbered stages from schema validation through preprocessing, embeddings, clustering, consistency checks, evaluation and training. [Media reports](../outputs/research/media) use 18 synthetic observations as a pipeline check. |
| [camera/](camera) | A separate experiment on 200 streamed [Channel Islands camera-trap images](https://huggingface.co/datasets/lila-bc-community/channel-islands-camera-traps). The [saved summary](../outputs/research/camera/hf_real_clusters_summary.json) records three clusters and a silhouette score of 0.819. |
| [configs/](configs) | Audio, vision and fusion settings for the early pipeline |
| [setup/](setup) | Optional downloads for OpenCLIP, ResNet, YOLO and [Pyronear](https://huggingface.co/pyronear/yolov11s) |

## Running experiments

Use a separate Python environment for the optional dependencies. Run everything from the repository root. Model and dataset downloads require internet access and may use substantial disk space.

```sh
python -m pip install -r research/requirements.txt
```

To run the original occupancy baseline and the multi-model benchmark, use the following commands. The [stored leaderboard](../outputs/research/occupancy_benchmark.json) records the historical run. Rerunning experiments with different library versions may change the results.

```sh
python research/baselines/train_ghost_population.py
python -m src.dataset_solver
```

To run the media pipeline on the existing [synthetic fixtures](../data/01_raw/metadata/observations.csv), first cache the encoders.

```sh
python research/setup/download_m2_models.py
python research/multimodal/run_all.py
python research/multimodal/07_train_baselines.py
python research/multimodal/08_test_all_metrics.py
```

To reproduce the camera-trap workflow, run the following scripts in sequence. The source is streamed and may change over time.

```sh
python research/camera/import_hf_subset.py
python research/camera/run_hf_images.py
python research/camera/cluster_hf_real.py
```

The optional local storage API lives in [backend/main.py](../backend/main.py). It runs with `python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000`. It creates the SQLite database and local dataset folders on demand. Model weights, processed audio, derived features, local databases and new uploads remain outside version control.
