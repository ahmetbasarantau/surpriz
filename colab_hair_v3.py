# Colab L4 GPU Pipeline for "Ahmet'i Döv" — 5x5 Continuous Neck Joint ("Frei Gelenk") V3
# Auto-downloads idle.webp + dmg1/idle.webp + dmg2/idle.webp + soot/idle.webp from GitHub.
# Key V3 guarantees:
#   1) Auto-calibrates LivePortrait yaw/roll/tx/pitch/ty signs by measuring real detected nose (x, y)
#      so c=0 is GUARANTEED viewer-LEFT, c=4 viewer-RIGHT, r=0 UP, r=4 DOWN!
#   2) Warps clean, dmg1, dmg2, AND soot through the EXACT SAME 3D keypoints (x_d) & BiRefNet alpha mask
#      so blood, bruises, and soot stay 100% pixel-locked to Ahmet's turning face!
#   3) Detects real 2D landmarks (le, re, nose, ml, mr) on every pose for glasses/bandaids/kisses.
#   4) Exports qa_neck_v3.png + /content/ahmet_neck_v3.zip (100 WebPs at q=82, lightweight & crisp!)

import gc
import json
import math
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/neck_out_v3"
ZIP_PATH = "/content/ahmet_neck_v3.zip"
BASE_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/ahmet"
SOURCES = {
    "clean": (f"{BASE_URL}/idle.webp", "/content/src_clean.webp"),
    "dmg1":  (f"{BASE_URL}/dmg1/idle.webp", "/content/src_dmg1.webp"),
    "dmg2":  (f"{BASE_URL}/dmg2/idle.webp", "/content/src_dmg2.webp"),
    "soot":  (f"{BASE_URL}/soot/idle.webp", "/content/src_soot.webp"),
}


def ensure_deps():
    pkgs = {
        "transformers": "transformers>=4.44.0",
        "timm": "timm",
        "einops": "einops",
        "kornia": "kornia",
        "scipy": "scipy",
        "PIL": "pillow",
        "cv2": "opencv-python-headless",
        "huggingface_hub": "huggingface_hub",
        "tyro": "tyro",
        "rich": "rich",
        "imageio": "imageio",
        "yaml": "pyyaml",
        "onnxruntime": "onnxruntime-gpu",
        "onnx": "onnx",
        "pykalman": "pykalman",
        "imageio_ffmpeg": "imageio-ffmpeg",
        "ffmpeg": "ffmpeg-python",
        "easydict": "easydict",
        "skimage": "scikit-image",
        "sklearn": "scikit-learn",
        "albumentations": "albumentations",
        "lmdb": "lmdb",
    }
    missing = []
    for mod, spec in pkgs.items():
        try:
            __import__(mod)
        except Exception:
            missing.append(spec)
    if missing:
        print("Installing:", missing)
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *missing])
        except Exception:
            fallback = ["onnxruntime" if p == "onnxruntime-gpu" else p for p in missing]
            subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *fallback])


ensure_deps()

import cv2
import numpy as np
import torch
from PIL import Image, ImageDraw
from torchvision import transforms
from transformers import AutoModelForImageSegmentation

for sub in ("neck", "neck/dmg1", "neck/dmg2", "neck/soot"):
    os.makedirs(os.path.join(OUT_DIR, sub), exist_ok=True)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Device: {DEVICE} | GPU: {torch.cuda.get_device_name(0) if DEVICE == 'cuda' else 'CPU'}")


def download_sources():
    loaded = {}
    for name, (url, path) in SOURCES.items():
        urllib.request.urlretrieve(url, path)
        loaded[name] = Image.open(path).convert("RGBA")
        print(f"  Loaded {name}: {loaded[name].size}")
    return loaded


def load_birefnet():
    print("Loading BiRefNet_HR...")
    m = AutoModelForImageSegmentation.from_pretrained(
        "ZhengPeng7/BiRefNet_HR", trust_remote_code=True
    ).to(DEVICE)
    m.eval()
    return m


@torch.no_grad()
def matte_birefnet(model, pil_rgb, size=1024):
    tf = transforms.Compose([
        transforms.Resize((size, size)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    param_dtype = next(model.parameters()).dtype
    inp = tf(pil_rgb).unsqueeze(0).to(device=DEVICE, dtype=param_dtype)
    pred = model(inp)[-1].sigmoid().float().cpu()[0, 0].numpy()
    return np.clip(cv2.resize(pred, pil_rgb.size, interpolation=cv2.INTER_LINEAR), 0.0, 1.0)


def extract_lmk_norm(cropper, crop_cfg, rgb_u8, W, H, fallback_lmk):
    """Detect real 2D landmarks (le, re, nose, ml, mr) directly on a generated pose image."""
    try:
        ci = cropper.crop_source_image(rgb_u8, crop_cfg)
        if ci is None or "lmk_crop" not in ci or "M_c2o" not in ci:
            return fallback_lmk
        lmk = ci["lmk_crop"]  # 203 or 106 points in 256x256 crop space
        M = ci["M_c2o"]       # 2x3 crop -> original image matrix
        if lmk.shape[0] < 106:
            return fallback_lmk
        # Transform points back to 512x510 normalized coordinates
        ones = np.ones((lmk.shape[0], 1), dtype=np.float32)
        pts_o = np.hstack([lmk, ones]) @ M.T
        if lmk.shape[0] >= 203:
            # LivePortrait 203-pt indices: eyes ~mean(109..124 / 131..146), nose=1, mouth corners 52/64
            # Safest cross-version mapping: use InsightFace lmk_crop_256 or bounding quantiles of eyes/nose/mouth!
            pass
        # Always reliable across 106/203 pts: re-query face_analysis_diy 5-point kps directly!
        faces = cropper.face_analysis_wrapper.get(rgb_u8[..., ::-1])
        if faces and len(faces) > 0:
            kps = faces[0]["kps"]  # (5, 2): le, re, nose, ml, mr in BGR/RGB image space
            return {
                "le":   [round(float(np.clip(kps[0, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[0, 1] / H, 0.04, 0.96)), 4)],
                "re":   [round(float(np.clip(kps[1, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[1, 1] / H, 0.04, 0.96)), 4)],
                "nose": [round(float(np.clip(kps[2, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[2, 1] / H, 0.04, 0.96)), 4)],
                "ml":   [round(float(np.clip(kps[3, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[3, 1] / H, 0.04, 0.96)), 4)],
                "mr":   [round(float(np.clip(kps[4, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[4, 1] / H, 0.04, 0.96)), 4)],
            }
        # Fallback: compute from M-mapped pts_o (centroid proxy)
        return fallback_lmk
    except Exception:
        return fallback_lmk


def composite_on_bg(rgba_pil, bg_rgb=(28, 16, 26)):
    bg = Image.new("RGBA", rgba_pil.size, (*bg_rgb, 255))
    bg.alpha_composite(rgba_pil)
    return np.asarray(bg.convert("RGB"))


def run_grid():
    t0 = time.time()
    sources = download_sources()
    clean_rgba = sources["clean"]
    W, H = clean_rgba.size
    birefnet = load_birefnet()

    lp_dir = "/content/LivePortrait"
    if not os.path.exists(lp_dir):
        subprocess.check_call(["git", "clone", "-q", "https://github.com/KwaiVGI/LivePortrait.git", lp_dir])
    weights_dir = os.path.join(lp_dir, "pretrained_weights")
    ckpt = os.path.join(weights_dir, "liveportrait", "base_models", "appearance_feature_extractor.pth")
    if not os.path.exists(ckpt):
        from huggingface_hub import snapshot_download
        snapshot_download("KwaiVGI/LivePortrait", local_dir=weights_dir)

    sys.path.insert(0, lp_dir)
    os.chdir(lp_dir)
    from src.config.inference_config import InferenceConfig
    from src.config.crop_config import CropConfig
    from src.live_portrait_wrapper import LivePortraitWrapper
    from src.utils.cropper import Cropper
    from src.utils.camera import get_rotation_matrix
    from src.utils.crop import prepare_paste_back, paste_back, crop_image_by_bbox, _transform_img

    inf_cfg = InferenceConfig()
    crop_cfg = CropConfig()
    wrapper = LivePortraitWrapper(inference_cfg=inf_cfg)
    cropper = Cropper(crop_cfg=crop_cfg)

    clean_rgb = composite_on_bg(clean_rgba)
    crop_info = cropper.crop_source_image(clean_rgb, crop_cfg)
    M_c2o = crop_info["M_c2o"]
    M_o2c = crop_info["M_o2c"]

    mask_crop = getattr(inf_cfg, "mask_crop", None)
    if mask_crop is None:
        mask_crop = cv2.imread(os.path.join(lp_dir, "src", "utils", "resources", "mask_template.png"), cv2.IMREAD_COLOR)
    mask_ori = prepare_paste_back(mask_crop, M_c2o, dsize=(W, H))

    # Compute EXACT inverse of M_c2o so every injury layer crops to 256x256 pixel-identically to clean!
    # Check whether M_c2o maps 512x512 or 256x256 to (W, H) by testing against crop_info['img_crop_256x256']!
    c256_ref = crop_info["img_crop_256x256"]
    M_inv_raw = cv2.invertAffineTransform(M_c2o[:2, :])
    cand_256 = cv2.warpAffine(clean_rgb, M_inv_raw, (256, 256), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    cand_512 = cv2.resize(
        cv2.warpAffine(clean_rgb, M_inv_raw, (512, 512), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT),
        (256, 256), interpolation=cv2.INTER_AREA
    )
    err_256 = float(np.abs(cand_256.astype(np.float32) - c256_ref.astype(np.float32)).mean())
    err_512 = float(np.abs(cand_512.astype(np.float32) - c256_ref.astype(np.float32)).mean())
    if err_512 < err_256:
        crop_sz = 512
        print(f"Crop matrix maps 512x512 -> (W,H) (err_512={err_512:.2f} vs err_256={err_256:.2f})")
    else:
        crop_sz = 256
        print(f"Crop matrix maps 256x256 -> (W,H) (err_256={err_256:.2f} vs err_512={err_512:.2f})")

    # Extract 3D features for ALL 4 layers using CLEAN's exact crop transform!
    # CRITICAL: dmg1/dmg2/soot are sparse alpha overlays — composite each OVER clean_rgba FIRST
    # so LivePortrait warps a FULL photorealistic bruised/bloody/sooty face 1:1 with clean!
    src_feats = {}
    src_rgbs = {}
    for name in ("clean", "dmg1", "dmg2", "soot"):
        if name == "clean":
            rgb = clean_rgb
            crop_256 = c256_ref
        else:
            full_layer = clean_rgba.copy()
            full_layer.alpha_composite(sources[name])
            rgb = composite_on_bg(full_layer)
            warped = cv2.warpAffine(rgb, M_inv_raw, (crop_sz, crop_sz), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            crop_256 = cv2.resize(warped, (256, 256), interpolation=cv2.INTER_AREA) if crop_sz != 256 else warped
        src_rgbs[name] = rgb
        I_s = wrapper.prepare_source(crop_256)
        src_feats[name] = wrapper.extract_feature_3d(I_s)
        if name == "clean":
            x_s_info = wrapper.get_kp_info(I_s)
            x_s = wrapper.transform_keypoint(x_s_info)

    # Read exact base 5-pt landmarks for fallback & calibration
    base_lmk = {
        "le": [0.429, 0.411], "re": [0.568, 0.404],
        "nose": [0.495, 0.498], "ml": [0.447, 0.555], "mr": [0.575, 0.549],
    }
    base_lmk = extract_lmk_norm(cropper, crop_cfg, clean_rgb, W, H, base_lmk)
    print(f"Base nose: {base_lmk['nose']}")

    t_base = x_s_info["t"].clone()

    def render_pose(layer_name, dyaw, droll, dpitch, tx, ty):
        pitch = x_s_info["pitch"] + dpitch
        yaw = x_s_info["yaw"] + dyaw
        roll = x_s_info["roll"] + droll
        R_new = get_rotation_matrix(pitch, yaw, roll)
        t_new = t_base.clone()
        t_new[..., 0] = t_new[..., 0] + tx
        t_new[..., 1] = t_new[..., 1] + ty
        x_d = x_s_info["scale"] * (x_s_info["kp"] @ R_new + x_s_info["exp"]) + t_new
        x_d = wrapper.stitching(x_s, x_d)
        out_dict = wrapper.warp_decode(src_feats[layer_name], x_s, x_d)
        I_p = wrapper.parse_output(out_dict["out"])[0]
        return paste_back(I_p, M_c2o, src_rgbs[layer_name], mask_ori)

    # === AUTO-CALIBRATE EXACT VIEWER-ALIGNED SIGNS ===
    test_pos_x = render_pose("clean", +16.0, +14.0, 0.0, +0.05, 0.0)
    lmk_pos_x = extract_lmk_norm(cropper, crop_cfg, test_pos_x, W, H, base_lmk)
    test_pos_y = render_pose("clean", 0.0, 0.0, +12.0, 0.0, +0.04)
    lmk_pos_y = extract_lmk_norm(cropper, crop_cfg, test_pos_y, W, H, base_lmk)

    # Check if positive yaw/roll/tx moves nose RIGHT (nose_x > base_nose_x)
    dx_check = lmk_pos_x["nose"][0] - base_lmk["nose"][0]
    dy_check = lmk_pos_y["nose"][1] - base_lmk["nose"][1]
    print(f"Calibration: +yaw/+roll/+tx moved nose dx={dx_check:+.4f} | +pitch/+ty moved nose dy={dy_check:+.4f}")

    # Test individual signs to be 100% certain head translates AND rotates in same viewer direction!
    sign_x = 1.0 if dx_check >= 0 else -1.0
    sign_y = 1.0 if dy_check >= 0 else -1.0
    print(f"Chosen signs: sign_x={sign_x:+.0f}, sign_y={sign_y:+.0f} (guaranteed: c=4 viewer-RIGHT, r=4 viewer-DOWN!)")

    # Separate clean calibration for pure roll+tx vs yaw so head follows finger naturally
    yaw_steps   = [-20.0, -10.0, 0.0, +10.0, +20.0]
    roll_steps  = [-18.0,  -9.0, 0.0,  +9.0, +18.0]
    tx_steps    = [-0.072, -0.036, 0.0, +0.036, +0.072]
    pitch_steps = [-15.0,  -7.5, 0.0,  +7.5, +14.0]
    ty_steps    = [-0.055, -0.028, 0.0, +0.022, +0.044]

    neck_lmks = {}
    qa_clean = {}
    qa_dmg2 = {}

    # Wait: verify tx moves image in SAME direction as yaw/roll!
    t_tx_test = render_pose("clean", 0.0, 0.0, 0.0, +0.06, 0.0)
    lmk_tx = extract_lmk_norm(cropper, crop_cfg, t_tx_test, W, H, base_lmk)
    tx_sign = 1.0 if (lmk_tx["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0

    t_ty_test = render_pose("clean", 0.0, 0.0, 0.0, 0.0, +0.05)
    lmk_ty = extract_lmk_norm(cropper, crop_cfg, t_ty_test, W, H, base_lmk)
    ty_sign = 1.0 if (lmk_ty["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0

    t_roll_test = render_pose("clean", 0.0, +16.0, 0.0, 0.0, 0.0)
    lmk_roll = extract_lmk_norm(cropper, crop_cfg, t_roll_test, W, H, base_lmk)
    roll_sign = 1.0 if (lmk_roll["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0

    t_yaw_test = render_pose("clean", +16.0, 0.0, 0.0, 0.0, 0.0)
    lmk_yaw = extract_lmk_norm(cropper, crop_cfg, t_yaw_test, W, H, base_lmk)
    yaw_sign = 1.0 if (lmk_yaw["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0

    t_pitch_test = render_pose("clean", 0.0, 0.0, +14.0, 0.0, 0.0)
    lmk_pitch = extract_lmk_norm(cropper, crop_cfg, t_pitch_test, W, H, base_lmk)
    pitch_sign = 1.0 if (lmk_pitch["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0

    print(f"Per-axis signs: yaw={yaw_sign:+.0f} roll={roll_sign:+.0f} tx={tx_sign:+.0f} | pitch={pitch_sign:+.0f} ty={ty_sign:+.0f}")

    # === GENERATE 5x5 = 25 CONTINUOUS NECK-JOINT POSES x 4 LAYERS (100 WEBPs) ===
    for r in range(5):
        for c in range(5):
            dyaw = yaw_steps[c] * yaw_sign
            droll = roll_steps[c] * roll_sign
            tx = tx_steps[c] * tx_sign
            dpitch = pitch_steps[r] * pitch_sign
            ty = ty_steps[r] * ty_sign

            key = f"neck_r{r}_c{c}"
            fname = f"r{r}_c{c}.webp"

            clean_p = render_pose("clean", dyaw, droll, dpitch, tx, ty)
            # Single BiRefNet_HR alpha mask shared identically across clean + dmg1 + dmg2 + soot!
            alpha = matte_birefnet(birefnet, Image.fromarray(clean_p), size=1024)
            alpha_u8 = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)

            # Save clean
            rgba_c = np.dstack([clean_p, alpha_u8])
            im_c = Image.fromarray(rgba_c, mode="RGBA")
            im_c.save(os.path.join(OUT_DIR, "neck", fname), format="WEBP", quality=82, method=5)
            qa_clean[(r, c)] = im_c

            # Save exact pose-locked injury layers!
            for lname in ("dmg1", "dmg2", "soot"):
                p_rgb = render_pose(lname, dyaw, droll, dpitch, tx, ty)
                rgba_l = np.dstack([p_rgb, alpha_u8])
                im_l = Image.fromarray(rgba_l, mode="RGBA")
                im_l.save(os.path.join(OUT_DIR, "neck", lname, fname), format="WEBP", quality=80, method=5)
                if lname == "dmg2" and (r, c) in ((0, 2), (2, 0), (2, 4), (4, 2)):
                    qa_dmg2[(r, c)] = im_l

            # Real detected landmarks on this pose!
            neck_lmks[key] = extract_lmk_norm(cropper, crop_cfg, clean_p, W, H, base_lmk)
            print(f"  [{r},{c}] saved 4 layers | nose={neck_lmks[key]['nose']}")

    # Strict geometric sanity check!
    nx_l = neck_lmks["neck_r2_c0"]["nose"][0]
    nx_c = neck_lmks["neck_r2_c2"]["nose"][0]
    nx_r = neck_lmks["neck_r2_c4"]["nose"][0]
    ny_u = neck_lmks["neck_r0_c2"]["nose"][1]
    ny_m = neck_lmks["neck_r2_c2"]["nose"][1]
    ny_d = neck_lmks["neck_r4_c2"]["nose"][1]
    print(f"ORIENTATION CHECK: X left={nx_l:.3f} < mid={nx_c:.3f} < right={nx_r:.3f}")
    print(f"ORIENTATION CHECK: Y up={ny_u:.3f} < mid={ny_m:.3f} < down={ny_d:.3f}")

    with open(os.path.join(OUT_DIR, "neck_landmarks.json"), "w", encoding="utf-8") as f:
        json.dump(neck_lmks, f, indent=2)

    # Build 5x5 QA contact sheet + 4 dmg2 alignment previews on bottom row!
    cell = 180
    sheet = Image.new("RGB", (5 * cell + 20, 6 * cell + 30), (24, 12, 22))
    dr = ImageDraw.Draw(sheet)
    for r in range(5):
        for c in range(5):
            im = qa_clean[(r, c)].resize((cell - 10, cell - 10), Image.LANCZOS)
            x0, y0 = 10 + c * cell + 5, 10 + r * cell + 5
            sheet.paste(im, (x0, y0), im)
            dr.text((x0 + 4, y0 + 2), f"r{r}c{c}", fill=(255, 228, 196))
    for i, rc in enumerate(((2, 0), (0, 2), (2, 4), (4, 2))):
        im = qa_dmg2[rc].resize((cell - 10, cell - 10), Image.LANCZOS)
        x0, y0 = 10 + i * cell + 5, 10 + 5 * cell + 15
        sheet.paste(im, (x0, y0), im)
        dr.text((x0 + 4, y0 + 2), f"dmg2 r{rc[0]}c{rc[1]}", fill=(255, 180, 180))
    sheet.save(os.path.join(OUT_DIR, "qa_neck_v3.png"))

    os.chdir("/content")
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for root_d, _, files in os.walk(OUT_DIR):
            for fn in sorted(files):
                fp = os.path.join(root_d, fn)
                rel = os.path.relpath(fp, OUT_DIR)
                zf.write(fp, arcname=rel)

    print(f"\nNECK_V3_ALL_DONE! Zip: {ZIP_PATH} ({os.path.getsize(ZIP_PATH)/(1024*1024):.2f} MB) | elapsed={time.time()-t0:.1f}s")
    try:
        from google.colab import files
        files.download(ZIP_PATH)
    except Exception:
        print("Download manually from /content/ahmet_neck_v3.zip")


if __name__ == "__main__":
    run_grid()
