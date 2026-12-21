from huggingface_hub import snapshot_download
from ultralytics import YOLO

# Base YOLO weights
YOLO("yolo26n.pt")
YOLO("yolo11n.pt")

# Pre-trained wildfire & smoke detection weights (Pyronear)
snapshot_download(
    repo_id="pyronear/yolov11s",
    local_dir="./models/pyronear_fire",
    revision="v8.3.0",
)

print("Done! All Mission 01 models are cached locally.")
