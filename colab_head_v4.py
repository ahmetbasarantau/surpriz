# Colab L4 GPU Pipeline for "Ahmet'i Döv" — V4 Separate Head Object + Real Shirt Sandwich + Photorealistic Hair Lock
# Produces true 3-layer studio-grade puppet assets (ZERO rubber neck/shirt stretching!):
#   1) torso_back.webp  : static shoulders + back collar + cleanly shaded neck-socket interior (behind neck)
#   2) shirt_front.webp : static white Lacoste shirt + front collar wings (IN FRONT of moving neck!)
#   3) head/r{r}_c{c}.webp + head/{dmg1,dmg2,soot}/r{r}_c{c}.webp : 5x5 = 25 HEAD+NECK-ONLY RGBA cutouts (NO shirt!)
#      with shared identical alpha mask across clean/dmg1/dmg2/soot so bruises/blood/soot stay 100% pixel-locked!
#   4) hair_lock_{1,2,3}.webp : photorealistic pulled-hair locks crafted directly from Ahmet's real hair pixels
#      (exact espresso color, wave texture, natural shine, feathered scalp root, tapered wispy tip)
#   5) head_landmarks.json : real detected 2D landmarks (le, re, nose, ml, mr) + neck_pivot + hair_bbox
#   6) qa_head_v4.png : contact sheet showing torso_back, shirt_front, sandwich composite, shifted head test,
#      dmg2 locked poses, and the photorealistic hair_lock sprites!

import json
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/head_out_v4"
ZIP_PATH = "/content/ahmet_head_v4.zip"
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
import torch.nn.functional as F
from PIL import Image, ImageDraw
from torchvision import transforms
from transformers import (
    AutoModelForImageSegmentation,
    SegformerForSemanticSegmentation,
)

for sub in ("head", "head/dmg1", "head/dmg2", "head/soot"):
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


def load_face_parser():
    print("Loading jonathandinu/face-parsing (SegFormer-B5)...")
    model_id = "jonathandinu/face-parsing"
    model = SegformerForSemanticSegmentation.from_pretrained(model_id).to(DEVICE)
    model.eval()
    return None, model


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


@torch.no_grad()
def parse_face(proc, model, pil_rgb):
    W, H = pil_rgb.size
    tf = transforms.Compose([
        transforms.Resize((512, 512)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    pixel_values = tf(pil_rgb).unsqueeze(0).to(DEVICE)
    logits = model(pixel_values=pixel_values).logits  # (1, 19, h, w)
    upsampled = F.interpolate(logits, size=(H, W), mode="bilinear", align_corners=False)
    probs = F.softmax(upsampled, dim=1)[0].float().cpu().numpy()  # (19, H, W)
    # Classes: 0=bg, 1=skin, 2=nose, 3=eye_g, 4=l_eye, 5=r_eye, 6=l_brow, 7=r_brow,
    # 8=l_ear, 9=r_ear, 10=mouth, 11=u_lip, 12=l_lip, 13=hair, 14=hat, 15=ear_r,
    # 16=neck_l, 17=neck, 18=cloth
    return probs


def build_head_and_cloth_masks(probs, outer_alpha):
    """Build crisp, feather-matched head+neck mask and cloth (shirt/collar) mask."""
    cloth_p = probs[18]
    hair_p = probs[13]
    head_ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
    head_p = probs[head_ids].sum(axis=0)
    # Remove any cloth bleed from head mask cleanly while preserving inner neck depth
    head_soft = np.clip(head_p - cloth_p * 0.45, 0.0, 1.0)
    # Combine with BiRefNet outer silhouette so hair wisps stay razor sharp!
    head_mask = np.clip(head_soft * outer_alpha, 0.0, 1.0)
    # Smooth tiny pixel jaggedness without blurring hair strands
    head_mask = cv2.GaussianBlur(head_mask.astype(np.float32), (0, 0), 0.7)

    # Extend neck base slightly downward inside the shirt collar so tilting/springing NEVER leaves a gap!
    # Keep cloth cleanly in front of the neck stem.
    cloth_mask = np.clip(cloth_p * outer_alpha, 0.0, 1.0)
    cloth_mask = cv2.GaussianBlur(cloth_mask.astype(np.float32), (0, 0), 0.65)
    hair_mask = np.clip(hair_p * outer_alpha, 0.0, 1.0)
    return head_mask, cloth_mask, hair_mask


def make_torso_layers(clean_rgb, outer_alpha, probs, nose_xy, W, H):
    """Create static torso_back.webp (shaded neck cavity) & shirt_front.webp (foreground collar/shirt)."""
    cloth_p = probs[18]
    neck_p = probs[17]
    skin_p = probs[1]

    # Sharp foreground shirt/collar (class 18)
    cloth_bin = (cloth_p > 0.35).astype(np.float32)
    # Close tiny holes inside white shirt buttons/folds
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    cloth_closed = cv2.morphologyEx(cloth_bin, cv2.MORPH_CLOSE, k_close)
    # Keep soft anti-aliased inner collar rim
    shirt_a = np.clip(np.maximum(cloth_p, cloth_closed * 0.92) * outer_alpha, 0.0, 1.0)
    # Drop any stray tiny specks above the shoulders
    shoulder_cut_y = int(H * 0.56)
    shirt_a[:shoulder_cut_y, :] = 0.0
    shirt_a = cv2.GaussianBlur(shirt_a.astype(np.float32), (0, 0), 0.8)

    # Clean RGB for shirt_front: bleed white shirt pixels 4px inward over collar edge to prevent dark halo
    shirt_mask_u8 = (shirt_a > 0.5).astype(np.uint8)
    inpaint_rim = cv2.dilate((shirt_mask_u8 == 0).astype(np.uint8), np.ones((7, 7), np.uint8)) * (shirt_a > 0.02).astype(np.uint8)
    # Actually keep original RGB where shirt_a > 0.55 and telea-fill background right outside collar
    shirt_rgb = clean_rgb.copy()
    outside_bg = (cloth_p < 0.55).astype(np.uint8) * 255
    shirt_rgb_filled = cv2.inpaint(shirt_rgb, outside_bg, 7, cv2.INPAINT_TELEA)
    mix = np.clip((shirt_a - 0.15) / 0.55, 0.0, 1.0)[..., None]
    shirt_rgb_clean = np.clip(shirt_rgb * mix + shirt_rgb_filled * (1.0 - mix), 0, 255).astype(np.uint8)

    shirt_front_rgba = np.dstack([shirt_rgb_clean, np.clip(shirt_a * 255.0, 0, 255).astype(np.uint8)])

    # torso_back: ONLY sits inside/behind the V-neck collar opening (below jaw/chin) as a subtle
    # realistic shaded skin-toned neck socket so extreme side/upward springs NEVER reveal a dark void!
    neck_region = ((neck_p > 0.20) | ((cloth_p > 0.20) & (np.arange(H)[:, None] > int(H * 0.62)))).astype(np.float32)
    neck_region *= outer_alpha
    # Soft collar-interior cavity mask strictly inside torso width & below chin line
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    nx = nose_xy[0] * W
    ny_top = H * 0.64
    ny_bot = H * 0.90
    cavity = np.clip(1.0 - ((xx - nx) / (W * 0.145)) ** 2, 0.0, 1.0)
    cavity_v = np.clip((yy - ny_top) / (H * 0.07), 0.0, 1.0) * np.clip((ny_bot - yy) / (H * 0.10), 0.0, 1.0)
    back_a = np.clip(np.maximum(shirt_a * 0.98, cavity * cavity_v * 0.92), 0.0, 1.0)
    back_a = cv2.GaussianBlur(back_a.astype(np.float32), (0, 0), 1.6)

    # Sample authentic lower-neck skin color for natural interior shadow
    sample_mask = (neck_p > 0.65) & (yy > H * 0.66) & (yy < H * 0.80)
    if sample_mask.sum() > 20:
        med_skin = np.median(clean_rgb[sample_mask], axis=0).astype(np.float32)
    else:
        med_skin = np.array([186.0, 146.0, 126.0], dtype=np.float32)
    # Deepen slightly so it reads as authentic inner-collar shadow behind the moving neck
    depth_shade = (0.48 + 0.34 * np.clip((yy - ny_top) / (H * 0.16), 0.0, 1.0))[..., None]
    socket_rgb = np.clip(med_skin * depth_shade, 0, 255).astype(np.uint8)
    back_rgb = np.where((shirt_a > 0.65)[..., None], shirt_rgb_clean, socket_rgb)
    torso_back_rgba = np.dstack([back_rgb, np.clip(back_a * 255.0, 0, 255).astype(np.uint8)])

    return torso_back_rgba, shirt_front_rgba


def extend_neck_stem(head_rgb, head_mask, probs, W, H):
    """Extend the bottom of the neck smoothly downward by ~42px behind shirt_front so head pulls/tilts NEVER detach."""
    neck_p = probs[17]
    # Find neck bottom rows
    neck_band = (neck_p > 0.45) & (np.arange(H)[:, None] > int(H * 0.62))
    out_rgb = head_rgb.copy().astype(np.float32)
    out_a = head_mask.copy().astype(np.float32)

    ys, xs = np.where(neck_band)
    if len(ys) < 30:
        return head_rgb, head_mask

    y_ref = int(np.percentile(ys, 70))
    row_slice = slice(max(0, y_ref - 8), min(H, y_ref + 4))
    strip_mask = (neck_p[row_slice, :] > 0.35).astype(np.float32)
    col_cov = strip_mask.mean(axis=0)
    active_xs = np.where(col_cov > 0.25)[0]
    if len(active_xs) < 10:
        return head_rgb, head_mask

    x_lo = max(0, int(active_xs[0]) - 2)
    x_hi = min(W - 1, int(active_xs[-1]) + 2)
    cx = 0.5 * (x_lo + x_hi)
    half_w = max(18.0, 0.5 * (x_hi - x_lo))

    # Build vertical color profile from the actual lower neck row (authentic grain & tone!)
    row_rgb = np.median(head_rgb[row_slice, :, :], axis=0).astype(np.float32)
    ext_len = int(H * 0.12)
    for dy in range(ext_len):
        y = y_ref + dy
        if y >= H:
            break
        t = dy / max(1, ext_len - 1)
        shade = 1.0 - 0.14 * t
        # Taper smoothly at bottom and sides
        v_fade = float(np.clip(1.0 - max(0.0, (t - 0.68) / 0.32), 0.0, 1.0))
        width_scale = 1.0 + 0.08 * t
        for x in range(max(0, int(cx - half_w * width_scale - 6)), min(W, int(cx + half_w * width_scale + 6))):
            d_side = abs(x - cx) / max(1.0, half_w * width_scale)
            h_fade = float(np.clip((1.05 - d_side) / 0.18, 0.0, 1.0))
            stem_a = h_fade * v_fade
            if stem_a > out_a[y, x] + 0.02:
                # Blend in extended real neck skin tone ONLY where head_mask is not already opaque
                w_new = np.clip((stem_a - out_a[y, x]) / max(0.05, stem_a), 0.0, 1.0)
                col_sample = row_rgb[min(W - 1, max(0, x))] * shade
                out_rgb[y, x] = out_rgb[y, x] * (1.0 - w_new) + col_sample * w_new
                out_a[y, x] = max(out_a[y, x], stem_a)

    # Also ensure upper face/hair alpha stays clean & cloth pixels above collar vanish cleanly
    out_a = np.clip(out_a, 0.0, 1.0)
    return np.clip(out_rgb, 0, 255).astype(np.uint8), out_a


def extract_real_hair_locks(clean_rgb, hair_mask):
    """Build 3 photorealistic pulled-hair locks directly from Ahmet's real hair pixels (zero cartoon lines!)."""
    ys, xs = np.where(hair_mask > 0.65)
    # Sample rich hair texture patch from Ahmet's actual hair
    if len(ys) > 200:
        y0, y1 = int(np.percentile(ys, 15)), int(np.percentile(ys, 75))
        x0, x1 = int(np.percentile(xs, 18)), int(np.percentile(xs, 82))
        patch = clean_rgb[y0:y1, x0:x1].astype(np.float32)
        p_mask = hair_mask[y0:y1, x0:x1] > 0.65
        med_hair = np.median(patch[p_mask], axis=0) if p_mask.any() else np.array([28.0, 22.0, 20.0])
        dark_hair = np.percentile(patch[p_mask], 18, axis=0) if p_mask.any() else np.array([15.0, 11.0, 10.0])
        hi_hair = np.percentile(patch[p_mask], 88, axis=0) if p_mask.any() else np.array([78.0, 62.0, 52.0])
    else:
        med_hair = np.array([28.0, 22.0, 20.0])
        dark_hair = np.array([15.0, 11.0, 10.0])
        hi_hair = np.array([78.0, 62.0, 52.0])

    locks = []
    LW, LH = 220, 120  # Root at LEFT (x=0..40, wide & softly feathered), pulled wispy tip at RIGHT (x=190..216)
    for variant in range(3):
        rng = np.random.default_rng(1042 + variant * 97)
        rgb = np.zeros((LH, LW, 3), dtype=np.float32)
        alpha = np.zeros((LH, LW), dtype=np.float32)
        yy, xx = np.mgrid[0:LH, 0:LW].astype(np.float32)
        t = xx / float(LW - 1)  # 0 = scalp root, 1 = gathered pulled tip
        cy = LH * 0.5
        # Organic gathered wavy profile: broad at scalp root, pinches smoothly near pulled fingertip, gentle curl!
        wave = np.sin(t * np.pi * (1.35 + variant * 0.25) + variant * 0.8) * (4.5 + variant * 1.4) * np.sin(t * np.pi)
        half_thick = 36.0 * ((1.0 - t) ** 0.72) + 6.5 * np.exp(-((t - 0.82) / 0.16) ** 2) + 1.8
        dist = np.abs(yy - (cy + wave))
        norm_d = dist / np.maximum(1.0, half_thick)

        # Base soft body volume so pulled lock reads as real gathered hair mass, NOT isolated wires
        body_a = np.clip(1.0 - norm_d ** 2.1, 0.0, 1.0)
        root_fade = np.clip(t / 0.13, 0.0, 1.0)
        tip_fade = np.clip((1.0 - t) / 0.14, 0.0, 1.0) ** 0.85
        body_a *= root_fade * tip_fade * 0.78

        # Cylindrical hair-volume lighting using Ahmet's EXACT dark/mid/specular hair tones
        shade = 0.72 + 0.34 * np.exp(-((norm_d - 0.12) / 0.48) ** 2) - 0.18 * (norm_d ** 1.6)
        base_col = med_hair[None, None, :] * shade[..., None]
        # Subtle longitudinal sheen band across mid-lock like real studio-lit espresso hair
        sheen = np.exp(-((t - 0.44) / 0.22) ** 2) * np.exp(-((norm_d - 0.08) / 0.42) ** 2) * 0.52
        rgb = base_col * (1.0 - sheen[..., None]) + hi_hair[None, None, :] * sheen[..., None]
        alpha = body_a

        # Layer 160 ultra-fine natural wavy hair strands sampled with micro-jitter in Ahmet's real colors!
        canvas_u8 = np.clip(rgb, 0, 255).astype(np.uint8)
        alpha_u8 = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)
        for s_i in range(160):
            r_off = rng.uniform(-0.95, 0.95)
            strand_len = rng.uniform(0.76, 0.99)
            w_amp = rng.uniform(-3.0, 3.0)
            w_freq = rng.uniform(1.1, 2.2)
            mix_t = rng.random()
            if mix_t < 0.35:
                col = tuple(int(c) for c in np.clip(dark_hair + rng.uniform(-4, 5, 3), 0, 255))
                str_a = int(rng.uniform(155, 235))
            elif mix_t < 0.82:
                col = tuple(int(c) for c in np.clip(med_hair + rng.uniform(-6, 8, 3), 0, 255))
                str_a = int(rng.uniform(135, 220))
            else:
                col = tuple(int(c) for c in np.clip(hi_hair + rng.uniform(-8, 10, 3), 0, 255))
                str_a = int(rng.uniform(95, 165))
            pts = []
            for k in range(24):
                tk = (k / 23.0) * strand_len
                xi = tk * (LW - 1)
                wv = np.sin(tk * np.pi * (1.35 + variant * 0.25) + variant * 0.8) * (4.5 + variant * 1.4) * np.sin(tk * np.pi)
                ht = 36.0 * ((1.0 - tk) ** 0.72) + 6.5 * np.exp(-((tk - 0.82) / 0.16) ** 2) + 1.8
                jitter = np.sin(tk * np.pi * w_freq + s_i * 0.43) * w_amp * np.sin(tk * np.pi)
                yi = cy + wv + r_off * ht * 0.94 + jitter
                pts.append([int(round(xi)), int(round(yi))])
            pts_arr = np.array(pts, dtype=np.int32).reshape(-1, 1, 2)
            thick = 1 if rng.random() < 0.72 else 2
            cv2.polylines(canvas_u8, [pts_arr], False, col, thick, lineType=cv2.LINE_AA)
            cv2.polylines(alpha_u8, [pts_arr], False, str_a, thick, lineType=cv2.LINE_AA)

        # Re-apply soft root/tip alpha envelope so scalp attachment & pulled end fade seamlessly
        env = (np.clip(t / 0.11, 0.0, 1.0) * (np.clip((1.0 - t) / 0.10, 0.0, 1.0) ** 0.8))
        alpha_final = np.clip((alpha_u8.astype(np.float32) / 255.0) * env, 0.0, 1.0)
        alpha_final = cv2.GaussianBlur(alpha_final, (0, 0), 0.45)
        locks.append(np.dstack([canvas_u8, np.clip(alpha_final * 255.0, 0, 255).astype(np.uint8)]))
    return locks


def extract_lmk_norm(cropper, crop_cfg, rgb_u8, W, H, fallback_lmk):
    try:
        faces = cropper.face_analysis_wrapper.get(rgb_u8[..., ::-1])
        if faces and len(faces) > 0:
            kps = faces[0]["kps"]
            return {
                "le":   [round(float(np.clip(kps[0, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[0, 1] / H, 0.04, 0.96)), 4)],
                "re":   [round(float(np.clip(kps[1, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[1, 1] / H, 0.04, 0.96)), 4)],
                "nose": [round(float(np.clip(kps[2, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[2, 1] / H, 0.04, 0.96)), 4)],
                "ml":   [round(float(np.clip(kps[3, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[3, 1] / H, 0.04, 0.96)), 4)],
                "mr":   [round(float(np.clip(kps[4, 0] / W, 0.04, 0.96)), 4), round(float(np.clip(kps[4, 1] / H, 0.04, 0.96)), 4)],
            }
        return fallback_lmk
    except Exception:
        return fallback_lmk


def composite_on_bg(rgba_pil, bg_rgb=(28, 16, 26)):
    bg = Image.new("RGBA", rgba_pil.size, (*bg_rgb, 255))
    bg.alpha_composite(rgba_pil)
    return np.asarray(bg.convert("RGB"))


def run():
    t0 = time.time()
    sources = download_sources()
    clean_rgba = sources["clean"]
    W, H = clean_rgba.size
    clean_rgb_raw = composite_on_bg(clean_rgba)

    birefnet = load_birefnet()
    fp_proc, fp_model = load_face_parser()

    # Load LivePortrait (already cached in Colab if v3 ran earlier!)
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
    from src.utils.crop import prepare_paste_back, paste_back

    inf_cfg = InferenceConfig()
    crop_cfg = CropConfig()
    wrapper = LivePortraitWrapper(inference_cfg=inf_cfg)
    cropper = Cropper(crop_cfg=crop_cfg)

    base_lmk = {
        "le": [0.429, 0.411], "re": [0.568, 0.404],
        "nose": [0.495, 0.498], "ml": [0.447, 0.555], "mr": [0.575, 0.549],
    }
    base_lmk = extract_lmk_norm(cropper, crop_cfg, clean_rgb_raw, W, H, base_lmk)
    print(f"Base nose: {base_lmk['nose']}")

    # 1) Static shirt/body sandwich layers from clean idle.webp
    idle_alpha = matte_birefnet(birefnet, Image.fromarray(clean_rgb_raw), size=1024)
    idle_probs = parse_face(fp_proc, fp_model, Image.fromarray(clean_rgb_raw))
    torso_back_rgba, shirt_front_rgba = make_torso_layers(
        clean_rgb_raw, idle_alpha, idle_probs, base_lmk["nose"], W, H
    )
    torso_back_pil = Image.fromarray(torso_back_rgba, mode="RGBA")
    shirt_front_pil = Image.fromarray(shirt_front_rgba, mode="RGBA")
    torso_back_pil.save(os.path.join(OUT_DIR, "torso_back.webp"), format="WEBP", quality=88, method=5)
    shirt_front_pil.save(os.path.join(OUT_DIR, "shirt_front.webp"), format="WEBP", quality=88, method=5)
    print("  Saved static torso_back.webp & shirt_front.webp!")

    # 2) Synthesize 3 photorealistic pulled-hair locks from Ahmet's real hair pixels
    _, _, idle_hair_mask = build_head_and_cloth_masks(idle_probs, idle_alpha)
    hair_locks = extract_real_hair_locks(clean_rgb_raw, idle_hair_mask)
    for idx, lk in enumerate(hair_locks, start=1):
        Image.fromarray(lk, mode="RGBA").save(
            os.path.join(OUT_DIR, f"hair_lock_{idx}.webp"), format="WEBP", quality=88, method=5
        )
    print("  Saved hair_lock_1..3.webp (real Ahmet hair pixels)!")

    # Save real hair bounding box so UI grab hit-zone matches his exact hair silhouette
    hys, hxs = np.where(idle_hair_mask > 0.45)
    hair_bbox = [
        round(float(hxs.min() / W), 4) if len(hxs) else 0.28,
        round(float(hys.min() / H), 4) if len(hys) else 0.14,
        round(float(hxs.max() / W), 4) if len(hxs) else 0.72,
        round(float(hys.max() / H), 4) if len(hys) else 0.36,
    ]

    # 3) Prepare LivePortrait crop & exact inverse matrix for all 4 layers
    crop_info = cropper.crop_source_image(clean_rgb_raw, crop_cfg)
    M_c2o = crop_info["M_c2o"]
    mask_crop = getattr(inf_cfg, "mask_crop", None)
    if mask_crop is None:
        mask_crop = cv2.imread(os.path.join(lp_dir, "src", "utils", "resources", "mask_template.png"), cv2.IMREAD_COLOR)
    mask_ori = prepare_paste_back(mask_crop, M_c2o, dsize=(W, H))

    c256_ref = crop_info["img_crop_256x256"]
    M_inv_raw = cv2.invertAffineTransform(M_c2o[:2, :])
    cand_256 = cv2.warpAffine(clean_rgb_raw, M_inv_raw, (256, 256), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    cand_512 = cv2.resize(
        cv2.warpAffine(clean_rgb_raw, M_inv_raw, (512, 512), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT),
        (256, 256), interpolation=cv2.INTER_AREA
    )
    err_256 = float(np.abs(cand_256.astype(np.float32) - c256_ref.astype(np.float32)).mean())
    err_512 = float(np.abs(cand_512.astype(np.float32) - c256_ref.astype(np.float32)).mean())
    crop_sz = 512 if err_512 < err_256 else 256
    print(f"Crop matrix size={crop_sz} (err256={err_256:.2f}, err512={err_512:.2f})")

    src_feats = {}
    src_rgbs = {}
    for name in ("clean", "dmg1", "dmg2", "soot"):
        if name == "clean":
            rgb = clean_rgb_raw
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

    # Auto-calibrate per-axis viewer-aligned signs (guaranteed c0=LEFT, c4=RIGHT, r0=UP, r4=DOWN)
    t_tx = render_pose("clean", 0.0, 0.0, 0.0, +0.06, 0.0)
    tx_sign = 1.0 if (extract_lmk_norm(cropper, crop_cfg, t_tx, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_ty = render_pose("clean", 0.0, 0.0, 0.0, 0.0, +0.05)
    ty_sign = 1.0 if (extract_lmk_norm(cropper, crop_cfg, t_ty, W, H, base_lmk)["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0
    t_roll = render_pose("clean", 0.0, +16.0, 0.0, 0.0, 0.0)
    roll_sign = 1.0 if (extract_lmk_norm(cropper, crop_cfg, t_roll, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_yaw = render_pose("clean", +16.0, 0.0, 0.0, 0.0, 0.0)
    yaw_sign = 1.0 if (extract_lmk_norm(cropper, crop_cfg, t_yaw, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_pitch = render_pose("clean", 0.0, 0.0, +14.0, 0.0, 0.0)
    pitch_sign = 1.0 if (extract_lmk_norm(cropper, crop_cfg, t_pitch, W, H, base_lmk)["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0
    print(f"Per-axis signs: yaw={yaw_sign:+.0f} roll={roll_sign:+.0f} tx={tx_sign:+.0f} | pitch={pitch_sign:+.0f} ty={ty_sign:+.0f}")

    yaw_steps   = [-24.0, -12.0, 0.0, +12.0, +24.0]
    roll_steps  = [-12.0,  -6.0, 0.0,  +6.0, +12.0]
    tx_steps    = [-0.04, -0.02, 0.0, +0.02, +0.04]
    pitch_steps = [-14.0,  -7.0, 0.0,  +7.0, +14.0]
    ty_steps    = [-0.03, -0.015, 0.0, +0.015, +0.03]

    head_meta = {
        "hair_bbox": hair_bbox,
        "pivot": [round(float(base_lmk["nose"][0]), 4), 0.72],
        "poses": {},
    }
    qa_heads = {}
    qa_dmg2 = {}

    for r in range(5):
        for c in range(5):
            dyaw = yaw_steps[c] * yaw_sign
            droll = roll_steps[c] * roll_sign
            tx = tx_steps[c] * tx_sign
            dpitch = pitch_steps[r] * pitch_sign
            ty = ty_steps[r] * ty_sign

            key = f"head_r{r}_c{c}"
            fname = f"r{r}_c{c}.webp"

            clean_p = render_pose("clean", dyaw, droll, dpitch, tx, ty)
            outer_a = matte_birefnet(birefnet, Image.fromarray(clean_p), size=1024)
            probs = parse_face(fp_proc, fp_model, Image.fromarray(clean_p))
            head_mask, _, _ = build_head_and_cloth_masks(probs, outer_a)

            # Separate HEAD+NECK cutout with extended neck stem (ZERO shirt attached!)
            head_rgb_ext, head_a_ext = extend_neck_stem(clean_p, head_mask, probs, W, H)
            alpha_u8 = np.clip(head_a_ext * 255.0, 0, 255).astype(np.uint8)

            im_c = Image.fromarray(np.dstack([head_rgb_ext, alpha_u8]), mode="RGBA")
            im_c.save(os.path.join(OUT_DIR, "head", fname), format="WEBP", quality=82, method=5)
            qa_heads[(r, c)] = im_c

            for lname in ("dmg1", "dmg2", "soot"):
                p_rgb = render_pose(lname, dyaw, droll, dpitch, tx, ty)
                p_rgb_ext, _ = extend_neck_stem(p_rgb, head_mask, probs, W, H)
                im_l = Image.fromarray(np.dstack([p_rgb_ext, alpha_u8]), mode="RGBA")
                im_l.save(os.path.join(OUT_DIR, "head", lname, fname), format="WEBP", quality=80, method=5)
                if lname == "dmg2" and (r, c) in ((0, 2), (2, 0), (2, 4), (4, 2)):
                    qa_dmg2[(r, c)] = im_l

            head_meta["poses"][key] = extract_lmk_norm(cropper, crop_cfg, clean_p, W, H, base_lmk)
            print(f"  [{r},{c}] head-only 4 layers | nose={head_meta['poses'][key]['nose']}")

    with open(os.path.join(OUT_DIR, "head_landmarks.json"), "w", encoding="utf-8") as f:
        json.dump(head_meta, f, indent=2)

    # Sanity orientation check
    nx_l = head_meta["poses"]["head_r2_c0"]["nose"][0]
    nx_c = head_meta["poses"]["head_r2_c2"]["nose"][0]
    nx_r = head_meta["poses"]["head_r2_c4"]["nose"][0]
    print(f"ORIENTATION CHECK: X left={nx_l:.3f} < mid={nx_c:.3f} < right={nx_r:.3f}")

    # Build rich QA sheet: Row 0-1 sandwich demos (center, shifted left+rotated, shifted right+up, hair lock demo)
    # Row 2: hair_lock_1..3 zoomed on dark velvet bg, Row 3: head_only dmg2 poses!
    cell = 220
    sheet = Image.new("RGB", (5 * cell + 20, 4 * cell + 30), (26, 12, 22))
    dr = ImageDraw.Draw(sheet)

    def make_sandwich(head_im, dx=0, dy=0, deg=0.0, lock_im=None, lock_pos=None, lock_deg=0.0):
        comp = Image.new("RGBA", (W, H), (28, 16, 26, 255))
        comp.alpha_composite(torso_back_pil)
        # Rotate head around collar pivot (pivot_x, H*0.72)
        pv = (base_lmk["nose"][0] * W, H * 0.72)
        hd = head_im.rotate(-deg, resample=Image.BICUBIC, center=pv)
        comp.alpha_composite(hd, (int(dx), int(dy)))
        if lock_im is not None and lock_pos is not None:
            lk = lock_im.rotate(-lock_deg, resample=Image.BICUBIC, expand=True)
            comp.alpha_composite(lk, (int(lock_pos[0]), int(lock_pos[1])))
        comp.alpha_composite(shirt_front_pil)
        return comp.convert("RGB")

    # Row 0: Layer breakdown & live rig demos!
    panels = [
        ("torso_back", Image.alpha_composite(Image.new("RGBA", (W, H), (28, 16, 26, 255)), torso_back_pil).convert("RGB")),
        ("shirt_front", Image.alpha_composite(Image.new("RGBA", (W, H), (28, 16, 26, 255)), shirt_front_pil).convert("RGB")),
        ("head_only r2c2", Image.alpha_composite(Image.new("RGBA", (W, H), (28, 16, 26, 255)), qa_heads[(2, 2)]).convert("RGB")),
        ("sandwich LEFT+14deg", make_sandwich(qa_heads[(2, 0)], dx=-16, dy=-12, deg=-14)),
        ("sandwich RIGHT+lock", make_sandwich(
            qa_heads[(2, 4)], dx=18, dy=-14, deg=14,
            lock_im=Image.fromarray(hair_locks[0], mode="RGBA").resize((155, 84), Image.LANCZOS),
            lock_pos=(int(W * 0.56), int(H * 0.14)), lock_deg=-18
        )),
    ]
    for i, (label, pim) in enumerate(panels):
        th = pim.resize((cell - 10, cell - 10), Image.LANCZOS)
        x0, y0 = 10 + i * cell + 5, 10
        sheet.paste(th, (x0, y0))
        dr.text((x0 + 4, y0 + 2), label, fill=(255, 228, 196))

    # Row 1: dmg2 head-only poses inside stationary shirt sandwich!
    dmg_tests = [
        ("dmg2 r2c0 LEFT", qa_dmg2[(2, 0)], -14, -8, -10),
        ("dmg2 r0c2 UP", qa_dmg2[(0, 2)], 0, -20, 0),
        ("clean r2c2 REF", make_sandwich(qa_heads[(2, 2)], 0, 0, 0), 0, 0, 0),
        ("dmg2 r2c4 RIGHT", qa_dmg2[(2, 4)], 14, -8, 10),
        ("dmg2 r4c2 DOWN", qa_dmg2[(4, 2)], 0, 8, 0),
    ]
    for i, (label, him, dx, dy, deg) in enumerate(dmg_tests):
        pim = him if isinstance(him, Image.Image) and him.mode == "RGB" else make_sandwich(him, dx, dy, deg)
        th = pim.resize((cell - 10, cell - 10), Image.LANCZOS)
        x0, y0 = 10 + i * cell + 5, 10 + cell + 5
        sheet.paste(th, (x0, y0))
        dr.text((x0 + 4, y0 + 2), label, fill=(255, 180, 180))

    # Row 2: 3 hair_lock sprites enlarged on velvet bg + edge poses
    for i in range(3):
        bg_l = Image.new("RGBA", (260, 160), (42, 22, 34, 255))
        lk_im = Image.fromarray(hair_locks[i], mode="RGBA")
        bg_l.alpha_composite(lk_im, (20, 20))
        th = bg_l.convert("RGB").resize((cell - 10, cell - 10), Image.LANCZOS)
        x0, y0 = 10 + i * cell + 5, 10 + 2 * cell + 10
        sheet.paste(th, (x0, y0))
        dr.text((x0 + 4, y0 + 2), f"hair_lock_{i+1}", fill=(255, 228, 196))
    for j, rc in enumerate(((0, 0), (4, 4))):
        pim = make_sandwich(qa_heads[rc], dx=(-16 if rc[1] == 0 else 16), dy=(-14 if rc[0] == 0 else 4), deg=(-12 if rc[1] == 0 else 12))
        th = pim.resize((cell - 10, cell - 10), Image.LANCZOS)
        x0, y0 = 10 + (3 + j) * cell + 5, 10 + 2 * cell + 10
        sheet.paste(th, (x0, y0))
        dr.text((x0 + 4, y0 + 2), f"corner r{rc[0]}c{rc[1]}", fill=(255, 228, 196))

    # Row 3: quick 5-col yaw sweep check
    for c in range(5):
        pim = make_sandwich(qa_heads[(2, c)], dx=(c - 2) * 8, dy=-abs(c - 2) * 3, deg=(c - 2) * 6)
        th = pim.resize((cell - 10, cell - 10), Image.LANCZOS)
        x0, y0 = 10 + c * cell + 5, 10 + 3 * cell + 15
        sheet.paste(th, (x0, y0))
        dr.text((x0 + 4, y0 + 2), f"yaw r2c{c}", fill=(200, 240, 255))

    sheet.save(os.path.join(OUT_DIR, "qa_head_v4.png"))

    os.chdir("/content")
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for root_d, _, files in os.walk(OUT_DIR):
            for fn in sorted(files):
                fp = os.path.join(root_d, fn)
                rel = os.path.relpath(fp, OUT_DIR)
                zf.write(fp, arcname=rel)

    print(f"\nHEAD_V4_ALL_DONE! Zip: {ZIP_PATH} ({os.path.getsize(ZIP_PATH)/(1024*1024):.2f} MB) | elapsed={time.time()-t0:.1f}s")
    try:
        from google.colab import files
        files.download(ZIP_PATH)
    except Exception:
        print("Download manually from /content/ahmet_head_v4.zip")


if __name__ == "__main__":
    run()
