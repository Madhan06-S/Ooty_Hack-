import open_clip
import timm

print("1/2 Downloading OpenCLIP ViT-B-32...")
open_clip.create_model_and_transforms("ViT-B-32", pretrained="laion2b_s34b_b79k")

print("2/2 Downloading ResNet34 feature extractor...")
timm.create_model("resnet34", pretrained=True)

print("Done! Mission 02 models are cached locally.")
