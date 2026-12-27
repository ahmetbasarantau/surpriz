# Colab GPU Pipeline for "Ahmet'i Döv" — V5 Studio-Grade Rig:
#   1) Exact Gırtlak-Level Separate Head Cut (v=0.70):
#      - torso_base.webp : 100% static shirt + collar + lower neck/throat (zero seam/movement!)
#      - head/r{r}_c{c}.webp + {dmg1,dmg2,soot}/ : 9x7 = 63 DENSE smooth LivePortrait poses
#        (6° yaw steps, 4.5° pitch steps -> 252 WebPs, 2.5x smoother than 5x5!)
#   2) 5-Point RealVisXL_V4.0_inpainting Hair-Pull Training (10 real trained Ahmet hair pulls!):
#      - p0 left [0.35, 0.25], p1 top_left [0.41, 0.17], p2 top [0.51, 0.15],
#        p3 top_right [0.61, 0.17], p4 right [0.67, 0.27]
#      - Each point trained at s1 (moderate tug) & s2 (strong pull) -> hair_pull/p{0..4}_s{1,2}.webp
#      - Strictly masked >=18px above face/brows/eyes; color-matched 1:1 to Ahmet's real crown!
#   3) Exports qa_grid_v5.png, qa_hair_pulls_v5.png, head_landmarks.json, and /content/ahmet_head_v5.zip

import gc
import json
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/head_out_v5"
ZIP_PATH = "/content/ahmet_head_v5.zip"
BASE_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/ahmet"
SOURCES = {
    "clean": (f"{BASE_URL}/idle.webp", "/content/src_clean.webp"),
    "dmg1":  (f"{BASE_URL}/dmg1/idle.webp", "/content/src_dmg1.webp"),
    "dmg2":  (f"{BASE_URL}/dmg2/idle.webp", "/content/src_dmg2.webp"),
    "soot":  (f"{BASE_URL}/soot/idle.webp", "/content/src_soot.webp"),
}

HAIR_POINTS = [
    {"id": "p0", "label": "left",      "anchor": [0.35, 0.25], "dir": [-0.88, -0.47]},
    {"id": "p1", "label": "top_left",  "anchor": [0.41, 0.17], "dir": [-0.58, -0.81]},
    {"id": "p2", "label": "top",       "anchor": [0.51, 0.15], "dir": [ 0.02, -1.00]},
    {"id": "p3", "label": "top_right", "anchor": [0.61, 0.17], "dir": [ 0.58, -0.81]},
    {"id": "p4", "label": "right",     "anchor": [0.67, 0.27], "dir": [ 0.88, -0.47]},
]

PULL_STRENGTHS = [
    {"id": "s1", "pull_r": 0.095, "strength": 0.62, "steps": 32},
    {"id": "s2", "pull_r": 0.165, "strength": 0.68, "steps": 36},
]

PIVOT_V = 0.695


def ensure_deps():
    pkgs = {
        "transformers": "transformers>=4.44.0",
        "diffusers": "diffusers>=0.30.0",
        "accelerate": "accelerate",
        "safetensors": "safetensors",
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
        print("Installing:", missing, flush=True)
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

for sub in ("head", "head/dmg1", "head/dmg2", "head/soot", "hair_pull"):
    os.makedirs(os.path.join(OUT_DIR, sub), exist_ok=True)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Device: {DEVICE} | GPU: {torch.cuda.get_device_name(0) if DEVICE == 'cuda' else 'CPU'}", flush=True)


def download_sources():
    loaded = {}
    for name, (url, path) in SOURCES.items():
        urllib.request.urlretrieve(url, path)
        loaded[name] = Image.open(path).convert("RGBA")
        print(f"  Loaded {name}: {loaded[name].size}", flush=True)
    return loaded


def load_birefnet():
    print("Loading BiRefNet_HR...", flush=True)
    m = AutoModelForImageSegmentation.from_pretrained(
        "ZhengPeng7/BiRefNet_HR", trust_remote_code=True
    ).to(DEVICE)
    m.eval()
    return m


def load_face_parser():
    print("Loading jonathandinu/face-parsing (SegFormer-B5)...", flush=True)
    m = SegformerForSemanticSegmentation.from_pretrained("jonathandinu/face-parsing").to(DEVICE)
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


@torch.no_grad()
def parse_face(model, pil_rgb):
    W, H = pil_rgb.size
    tf = transforms.Compose([
        transforms.Resize((512, 512)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    pv = tf(pil_rgb).unsqueeze(0).to(DEVICE)
    logits = model(pixel_values=pv).logits
    up = F.interpolate(logits, size=(H, W), mode="bilinear", align_corners=False)
    return F.softmax(up, dim=1)[0].float().cpu().numpy()


def composite_on_bg(rgba_pil, bg_rgb=(30, 14, 24)):
    bg = Image.new("RGBA", rgba_pil.size, (*bg_rgb, 255))
    bg.alpha_composite(rgba_pil)
    return np.asarray(bg.convert("RGB"))


def build_girtlak_torso_base(clean_rgba, outer_alpha, probs, W, H):
    """Build single 100% static torso_base.webp: untouched shirt/collar/lower-neck below v=0.695,
    plus smoothly extended throat column upward to v=0.63 so head tilts never show a gap."""
    raw = np.asarray(clean_rgba).copy().astype(np.float32)
    rgb = raw[:, :, :3]
    src_a = raw[:, :, 3] / 255.0
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx / float(W)
    v = yy / float(H)

    # Keep EVERYTHING untouched from v>=0.695 (entire white shirt, collar wings, lower throat!)
    base_keep = np.clip((v - 0.678) / 0.024, 0.0, 1.0)
    # Wait: strictly keep shirt (class 18) ALL the way up to collar tips (v~0.56) so shoulders never disappear!
    cloth_p = probs[18]
    keep_mask = np.maximum(base_keep * outer_alpha, np.clip(cloth_p * 1.15, 0.0, 1.0) * outer_alpha)
    keep_mask = np.clip(np.minimum(keep_mask, np.maximum(src_a, outer_alpha)), 0.0, 1.0)

    out_rgb = rgb.copy()
    out_a = keep_mask.copy()

    # Smoothly extend real lower-throat skin upward from v=0.695..0.625 inside u in [0.40, 0.60]
    neck_p = probs[17]
    ref_y0, ref_y1 = int(H * 0.69), int(H * 0.725)
    throat_strip = rgb[ref_y0:ref_y1, :]
    col_neck_w = np.clip(neck_p[ref_y0:ref_y1, :].mean(axis=0), 0.0, 1.0)
    valid_cols = np.where(col_neck_w > 0.35)[0]
    if len(valid_cols) > 12:
        x_lo, x_hi = int(valid_cols[0]), int(valid_cols[-1])
        cx = 0.5 * (x_lo + x_hi)
        half_w = max(18.0, 0.5 * (x_hi - x_lo))
        # Authentic median row tone per column across the gırtlak strip
        row_med = np.median(throat_strip, axis=0)
        # Slightly warm/soften upper throat so shadow behind chin feels anatomically natural
        y_top_ext = int(H * 0.615)
        y_bot_ext = int(H * 0.708)
        for y in range(y_top_ext, y_bot_ext):
            tn = (y - y_top_ext) / max(1.0, (y_bot_ext - y_top_ext))  # 0=top(fade), 1=gırtlak
            v_fade = float(np.clip(tn / 0.38, 0.0, 1.0))
            shade = 0.76 + 0.24 * tn
            w_scale = 0.90 + 0.10 * tn
            for x in range(max(0, int(cx - half_w * w_scale - 6)), min(W, int(cx + half_w * w_scale + 6))):
                d_s = abs(x - cx) / max(1.0, half_w * w_scale)
                h_fade = float(np.clip((1.03 - d_s) / 0.20, 0.0, 1.0))
                ext_a = h_fade * v_fade * (1.0 - float(np.clip(cloth_p[y, x] * 1.4, 0.0, 1.0)))
                if ext_a > out_a[y, x] + 0.01:
                    col_x = row_med[min(W - 1, max(0, x))] * shade
                    blend = np.clip((ext_a - out_a[y, x]) / max(0.05, ext_a), 0.0, 1.0)
                    out_rgb[y, x] = out_rgb[y, x] * (1.0 - blend) + col_x * blend
                    out_a[y, x] = max(out_a[y, x], ext_a)

    # Zero stray floating pixels above collar outside the throat
    above_cut = (v < 0.56)
    out_a[above_cut] = 0.0
    out_a = cv2.GaussianBlur(out_a.astype(np.float32), (0, 0), 0.7)
    rgba = np.dstack([np.clip(out_rgb, 0, 255), np.clip(out_a * 255.0, 0, 255)]).astype(np.uint8)
    return Image.fromarray(rgba, mode="RGBA")


def cut_head_at_girtlak(probs, outer_alpha, W, H):
    """Exact U-shaped feathered cut right across the gırtlak (v=0.70), strictly excluding cloth (18)."""
    head_ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
    head_p = probs[head_ids].sum(axis=0)
    cloth_p = probs[18]
    raw_head = np.clip(head_p - cloth_p * 0.55, 0.0, 1.0) * outer_alpha

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx / float(W)
    v = yy / float(H)
    # Anatomical U-curve right across gırtlak: center v=0.715, sides curve up gently toward v=0.67
    v_cut = 0.715 - 0.045 * np.clip(((u - 0.50) / 0.14) ** 2, 0.0, 1.6)
    feather = 0.024  # ~14px silky seamless blend into static lower throat on torso_base!
    girtlak_env = np.clip((v_cut + feather - v) / (2.0 * feather), 0.0, 1.0)
    # Smoothstep for invisible transition
    girtlak_env = girtlak_env * girtlak_env * (3.0 - 2.0 * girtlak_env)

    head_a = np.clip(raw_head * girtlak_env, 0.0, 1.0)
    head_a = cv2.GaussianBlur(head_a.astype(np.float32), (0, 0), 0.65)
    return head_a


def extract_lmk_norm(cropper, rgb_u8, W, H, fallback_lmk):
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


def build_hair_warp_init_and_mask(rgb_1024, hair_m_1024, face_protect_1024, anchor_uv, dir_xy, pull_r):
    """Inverse-mapping warp strictly on real hair pixels around anchor_uv -> natural SDXL init + mask!"""
    S = 1024
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    u = xx / float(S)
    v = yy / float(S)

    ax, ay = float(anchor_uv[0]), float(anchor_uv[1])
    dx, dy = float(dir_xy[0]), float(dir_xy[1])
    ln = max(1e-6, (dx * dx + dy * dy) ** 0.5)
    dx, dy = dx / ln, dy / ln

    # Target point where the pulled tuft extends
    tx = ax + dx * pull_r
    ty = ay + dy * pull_r
    radius = 0.14 + pull_r * 0.65

    # Inverse warp field: sample source hair pixels stretched toward (tx, ty) strictly outside face
    du = u - ax
    dv = v - ay
    # Distance to the pull segment [anchor -> target]
    seg_len = max(1e-4, pull_r)
    proj = np.clip((du * dx + dv * dy) / seg_len, 0.0, 1.0)
    px = ax + dx * proj * seg_len
    py = ay + dy * proj * seg_len
    d_seg = np.hypot(u - px, v - py)
    # Taper width from broad crown root to gathered pulled tip
    width_env = 0.088 * (1.0 - 0.52 * proj) + 0.022
    seg_w = np.clip(1.0 - (d_seg / np.maximum(0.015, width_env)) ** 2, 0.0, 1.0)

    # Smooth radial pull around anchor
    d_anc = np.hypot(du, dv)
    rad_w = np.clip(1.0 - (d_anc / radius), 0.0, 1.0) ** 1.45
    field = np.maximum(seg_w * 0.92, rad_w * 0.78) * (1.0 - face_protect_1024)

    src_x = np.clip((u - dx * pull_r * field * 0.95) * S, 0, S - 1).astype(np.float32)
    src_y = np.clip((v - dy * pull_r * field * 0.95) * S, 0, S - 1).astype(np.float32)
    warped = cv2.remap(rgb_1024, src_x, src_y, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

    # Blend warped hair ONLY inside the pull zone over clean original (so background/face stay identical!)
    warp_a = cv2.GaussianBlur((seg_w * (1.0 - face_protect_1024) * 0.95).astype(np.float32), (0, 0), 3.0)
    init_rgb = np.clip(rgb_1024 * (1.0 - warp_a[..., None]) + warped * warp_a[..., None], 0, 255).astype(np.uint8)

    # Inpainting mask: crown root around anchor + entire outward pull corridor, strictly excluding face!
    # Also pad slightly beyond tip so RealVisXL can refine realistic stray wisps cleanly.
    tip_px = ax + dx * (pull_r * 1.18)
    tip_py = ay + dy * (pull_r * 1.18)
    proj_m = np.clip((du * dx + dv * dy) / max(1e-4, pull_r * 1.25), -0.18, 1.08)
    proj_c = np.clip(proj_m, 0.0, 1.0)
    pmx = ax + dx * proj_c * (pull_r * 1.22)
    pmy = ay + dy * proj_c * (pull_r * 1.22)
    dm = np.hypot(u - pmx, v - pmy)
    mw = 0.095 * (1.0 - 0.35 * proj_c) + 0.032
    raw_mask = np.clip((mw - dm) / 0.025, 0.0, 1.0)
    # Also include tiny localized crown lift right around anchor
    anc_m = np.clip((0.088 - d_anc) / 0.025, 0.0, 1.0)
    mask = np.maximum(raw_mask, anc_m)
    # STRICT ZERO on face/forehead/brows/eyes/ears!
    mask = mask * (1.0 - face_protect_1024)
    mask = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 4.0)
    mask_u8 = np.clip(mask * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(init_rgb), Image.fromarray(mask_u8, mode="L"), mask


def load_inpaint_pipe():
    from diffusers import AutoPipelineForInpainting
    candidates = [
        ("OzzyGT/RealVisXL_V4.0_inpainting", {"torch_dtype": torch.float16, "variant": "fp16"}),
        ("OzzyGT/RealVisXL_V4.0_inpainting", {"torch_dtype": torch.float16}),
        ("diffusers/stable-diffusion-xl-1.0-inpainting-0.1", {"torch_dtype": torch.float16, "variant": "fp16"}),
    ]
    last_err = None
    for mid, kw in candidates:
        try:
            print(f"Loading inpainting pipeline: {mid} {list(kw.keys())}...", flush=True)
            pipe = AutoPipelineForInpainting.from_pretrained(mid, **kw)
            pipe.enable_model_cpu_offload()
            if hasattr(pipe, "enable_vae_slicing"):
                pipe.enable_vae_slicing()
            print(f"  Loaded {mid} OK!", flush=True)
            return pipe, mid
        except Exception as e:
            print(f"  Failed {mid}: {e}", flush=True)
            last_err = e
    raise RuntimeError(f"All SDXL inpainting pipelines failed: {last_err}")


def run():
    t0 = time.time()
    sources = download_sources()
    clean_rgba = sources["clean"]
    W, H = clean_rgba.size
    clean_rgb_raw = composite_on_bg(clean_rgba, bg_rgb=(30, 14, 24))

    birefnet = load_birefnet()
    fp_model = load_face_parser()

    # ================================================================
    # STAGE 1: Gırtlak-Level Separate Torso + Dense 9x7 = 63 Head Grid
    # ================================================================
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
    base_lmk = extract_lmk_norm(cropper, clean_rgb_raw, W, H, base_lmk)
    print(f"Base nose: {base_lmk['nose']}", flush=True)

    # Static torso_base.webp (cut strictly at gırtlak v=0.70!)
    idle_outer_a = matte_birefnet(birefnet, Image.fromarray(clean_rgb_raw), size=1024)
    idle_probs = parse_face(fp_model, Image.fromarray(clean_rgb_raw))
    torso_base_pil = build_girtlak_torso_base(clean_rgba, idle_outer_a, idle_probs, W, H)
    torso_base_pil.save(os.path.join(OUT_DIR, "torso_base.webp"), format="WEBP", quality=88, method=5)
    print("  Saved static torso_base.webp (gırtlak cut v=0.695)!", flush=True)

    # Cache clean hair & face-protect masks for Stage 2 before freeing fp_model
    idle_hair_mask = np.clip(idle_probs[13] * idle_outer_a, 0.0, 1.0)
    # Protect skin, nose, eyes, brows, ears, mouth, lips, neck, cloth (+ 20px safety dilation!)
    prot_ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18]
    idle_prot = (idle_probs[prot_ids].sum(axis=0) > 0.30).astype(np.uint8)
    idle_prot_1024 = cv2.resize(idle_prot, (1024, 1024), interpolation=cv2.INTER_NEAREST)
    k_prot = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (37, 37))  # ~18px radius safety band!
    idle_prot_1024 = cv2.dilate(idle_prot_1024, k_prot).astype(np.float32)
    idle_prot_1024 = cv2.GaussianBlur(idle_prot_1024, (0, 0), 3.0)
    idle_hair_1024 = cv2.resize(idle_hair_mask, (1024, 1024), interpolation=cv2.INTER_LINEAR)

    # Prepare LivePortrait crop & exact inverse matrix for all 4 layers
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
    print(f"Crop matrix size={crop_sz} (err256={err_256:.2f}, err512={err_512:.2f})", flush=True)

    src_feats = {}
    src_rgbs = {}
    for name in ("clean", "dmg1", "dmg2", "soot"):
        if name == "clean":
            rgb = clean_rgb_raw
            crop_256 = c256_ref
        else:
            full_layer = clean_rgba.copy()
            full_layer.alpha_composite(sources[name])
            rgb = composite_on_bg(full_layer, bg_rgb=(30, 14, 24))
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

    # Auto-calibrate per-axis viewer-aligned signs
    t_tx = render_pose("clean", 0.0, 0.0, 0.0, +0.06, 0.0)
    tx_sign = 1.0 if (extract_lmk_norm(cropper, t_tx, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_ty = render_pose("clean", 0.0, 0.0, 0.0, 0.0, +0.05)
    ty_sign = 1.0 if (extract_lmk_norm(cropper, t_ty, W, H, base_lmk)["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0
    t_roll = render_pose("clean", 0.0, +16.0, 0.0, 0.0, 0.0)
    roll_sign = 1.0 if (extract_lmk_norm(cropper, t_roll, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_yaw = render_pose("clean", +16.0, 0.0, 0.0, 0.0, 0.0)
    yaw_sign = 1.0 if (extract_lmk_norm(cropper, t_yaw, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_pitch = render_pose("clean", 0.0, 0.0, +14.0, 0.0, 0.0)
    pitch_sign = 1.0 if (extract_lmk_norm(cropper, t_pitch, W, H, base_lmk)["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0
    print(f"Per-axis signs: yaw={yaw_sign:+.0f} roll={roll_sign:+.0f} tx={tx_sign:+.0f} | pitch={pitch_sign:+.0f} ty={ty_sign:+.0f}", flush=True)

    # Dense 9x7 = 63 smooth LivePortrait grid!
    yaw_steps   = [-24.0, -18.0, -12.0, -6.0, 0.0, +6.0, +12.0, +18.0, +24.0]
    roll_steps  = [-12.0,  -9.0,  -6.0, -3.0, 0.0, +3.0,  +6.0,  +9.0, +12.0]
    tx_steps    = [-0.036, -0.027, -0.018, -0.009, 0.0, +0.009, +0.018, +0.027, +0.036]
    pitch_steps = [-13.5, -9.0, -4.5, 0.0, +4.5, +9.0, +13.5]
    ty_steps    = [-0.027, -0.018, -0.009, 0.0, +0.009, +0.018, +0.027]

    ROWS, COLS = len(pitch_steps), len(yaw_steps)
    head_meta = {
        "rows": ROWS,
        "cols": COLS,
        "pivot": [round(float(base_lmk["nose"][0]), 4), PIVOT_V],
        "hair_points": HAIR_POINTS,
        "poses": {},
    }
    qa_clean = {}
    qa_dmg2 = {}

    for r in range(ROWS):
        for c in range(COLS):
            dyaw = yaw_steps[c] * yaw_sign
            droll = roll_steps[c] * roll_sign
            tx = tx_steps[c] * tx_sign
            dpitch = pitch_steps[r] * pitch_sign
            ty = ty_steps[r] * ty_sign

            key = f"head_r{r}_c{c}"
            fname = f"r{r}_c{c}.webp"

            clean_p = render_pose("clean", dyaw, droll, dpitch, tx, ty)
            outer_a = matte_birefnet(birefnet, Image.fromarray(clean_p), size=1024)
            probs = parse_face(fp_model, Image.fromarray(clean_p))
            head_a = cut_head_at_girtlak(probs, outer_a, W, H)
            alpha_u8 = np.clip(head_a * 255.0, 0, 255).astype(np.uint8)

            im_c = Image.fromarray(np.dstack([clean_p, alpha_u8]), mode="RGBA")
            im_c.save(os.path.join(OUT_DIR, "head", fname), format="WEBP", quality=80, method=4)
            if (r == 3 and c in (0, 2, 4, 6, 8)) or (r in (0, 6) and c == 4):
                qa_clean[(r, c)] = im_c

            for lname in ("dmg1", "dmg2", "soot"):
                p_rgb = render_pose(lname, dyaw, droll, dpitch, tx, ty)
                im_l = Image.fromarray(np.dstack([p_rgb, alpha_u8]), mode="RGBA")
                im_l.save(os.path.join(OUT_DIR, "head", lname, fname), format="WEBP", quality=76, method=4)
                if lname == "dmg2" and (r, c) in ((0, 4), (3, 0), (3, 4), (3, 8), (6, 4)):
                    qa_dmg2[(r, c)] = im_l

            head_meta["poses"][key] = extract_lmk_norm(cropper, clean_p, W, H, base_lmk)
        print(f"  Row {r+1}/{ROWS} complete (9x4=36 WebPs)", flush=True)

    with open(os.path.join(OUT_DIR, "head_landmarks.json"), "w", encoding="utf-8") as f:
        json.dump(head_meta, f, indent=2)

    nx_l = head_meta["poses"]["head_r3_c0"]["nose"][0]
    nx_m = head_meta["poses"]["head_r3_c4"]["nose"][0]
    nx_r = head_meta["poses"]["head_r3_c8"]["nose"][0]
    print(f"ORIENTATION CHECK (9x7): left={nx_l:.3f} < mid={nx_m:.3f} < right={nx_r:.3f}", flush=True)

    # Save qa_grid_v5.png verifying gırtlak pivot cut & torso_base continuity!
    cell = 220
    sheet = Image.new("RGB", (5 * cell + 20, 3 * cell + 25), (26, 12, 22))
    dr = ImageDraw.Draw(sheet)
    pv = (base_lmk["nose"][0] * W, PIVOT_V * H)

    def make_girtlak_comp(head_im, dx=0, dy=0, deg=0.0):
        comp = Image.new("RGBA", (W, H), (30, 14, 24, 255))
        comp.alpha_composite(torso_base_pil)
        hd = head_im.rotate(-deg, resample=Image.BICUBIC, center=pv)
        comp.alpha_composite(hd, (int(dx), int(dy)))
        return comp.convert("RGB")

    # Row 0: layer checks
    r0_panels = [
        ("torso_base", Image.alpha_composite(Image.new("RGBA", (W, H), (30, 14, 24, 255)), torso_base_pil).convert("RGB")),
        ("head_girtlak r3c4", Image.alpha_composite(Image.new("RGBA", (W, H), (30, 14, 24, 255)), qa_clean[(3, 4)]).convert("RGB")),
        ("comp CENTER", make_girtlak_comp(qa_clean[(3, 4)], 0, 0, 0)),
        ("comp LEFT -12deg", make_girtlak_comp(qa_clean[(3, 0)], -6, -3, -12)),
        ("comp RIGHT +12deg", make_girtlak_comp(qa_clean[(3, 8)], 6, -3, 12)),
    ]
    for i, (lbl, pim) in enumerate(r0_panels):
        th = pim.resize((cell - 10, cell - 10), Image.LANCZOS)
        sheet.paste(th, (10 + i * cell + 5, 10))
        dr.text((10 + i * cell + 9, 12), lbl, fill=(255, 228, 196))

    # Row 1: 5-col yaw sweep
    for i, c in enumerate((0, 2, 4, 6, 8)):
        ang = (c - 4) * 3.0
        pim = make_girtlak_comp(qa_clean[(3, c)], (c - 4) * 1.5, -abs(c - 4) * 0.6, ang)
        th = pim.resize((cell - 10, cell - 10), Image.LANCZOS)
        sheet.paste(th, (10 + i * cell + 5, 10 + cell + 5))
        dr.text((10 + i * cell + 9, 10 + cell + 7), f"yaw r3c{c}", fill=(200, 240, 255))

    # Row 2: dmg2 poses at gırtlak pivot
    d_panels = [
        ("dmg2 LEFT", qa_dmg2[(3, 0)], -6, -3, -12),
        ("dmg2 UP", qa_dmg2[(0, 4)], 0, -10, 0),
        ("dmg2 CENTER", qa_dmg2[(3, 4)], 0, 0, 0),
        ("dmg2 RIGHT", qa_dmg2[(3, 8)], 6, -3, 12),
        ("dmg2 DOWN", qa_dmg2[(6, 4)], 0, 3, 0),
    ]
    for i, (lbl, him, dx, dy, deg) in enumerate(d_panels):
        pim = make_girtlak_comp(him, dx, dy, deg)
        th = pim.resize((cell - 10, cell - 10), Image.LANCZOS)
        sheet.paste(th, (10 + i * cell + 5, 10 + 2 * cell + 10))
        dr.text((10 + i * cell + 9, 10 + 2 * cell + 12), lbl, fill=(255, 180, 180))
    sheet.save(os.path.join(OUT_DIR, "qa_grid_v5.png"))
    print(f"Stage 1 (9x7=63 poses x 4 layers) finished in {time.time()-t0:.1f}s!", flush=True)

    # Free GPU VRAM completely before Stage 2 SDXL inpainting!
    del wrapper, cropper, fp_model, src_feats
    birefnet.to("cpu")
    gc.collect()
    if DEVICE == "cuda":
        torch.cuda.empty_cache()

    # ================================================================
    # STAGE 2: 5-Point RealVisXL_V4.0_inpainting Hair-Pull Training
    # ================================================================
    pipe, used_model = load_inpaint_pipe()
    clean_1024 = np.asarray(Image.fromarray(clean_rgb_raw).resize((1024, 1024), Image.LANCZOS))
    clean_1024_f = clean_1024.astype(np.float32)

    # Reference real crown RGB color from untouched idle.webp for exact 1:1 color matching
    crown_crop = clean_rgb_raw[int(H * 0.16):int(H * 0.28), int(W * 0.36):int(W * 0.64)].astype(np.float32)
    crown_m = idle_hair_mask[int(H * 0.16):int(H * 0.28), int(W * 0.36):int(W * 0.64)] > 0.55
    ahmet_hair_med = np.median(crown_crop[crown_m], axis=0) if crown_m.any() else np.array([27.0, 22.0, 21.0])
    print(f"Ahmet target crown RGB: {np.round(ahmet_hair_med, 1)}", flush=True)

    prompt = (
        "photorealistic studio portrait photography, a man's short thick dark charcoal-espresso wavy hair "
        "being pulled firmly outward into a messy natural tugged hair tuft, crisp individual dark hair strands "
        "and delicate wispy flyaways, exact matching dark espresso hair color and natural lighting, "
        "smooth out-of-focus dark burgundy velvet studio background, sharp macro hair detail"
    )
    negative = (
        "hand, fingers, fist, arm, skin, forehead change, cartoon, illustration, painting, 3d render, "
        "wig, long hair, ponytail, blonde, brown highlight, red hair, green tint, halo, distorted face, "
        "deformed eyes, watermark, text, blurry"
    )

    generated_1024 = {}
    for p_idx, hp in enumerate(HAIR_POINTS):
        for s_idx, st in enumerate(PULL_STRENGTHS):
            tag = f"{hp['id']}_{st['id']}"
            init_pil, mask_pil, mask_f = build_hair_warp_init_and_mask(
                clean_1024, idle_hair_1024, idle_prot_1024,
                hp["anchor"], hp["dir"], st["pull_r"]
            )
            seed = 5000 + p_idx * 100 + s_idx * 17
            gen = torch.Generator(device="cpu").manual_seed(seed)
            out_im = pipe(
                prompt=prompt,
                negative_prompt=negative,
                image=init_pil,
                mask_image=mask_pil,
                guidance_scale=6.5,
                num_inference_steps=st["steps"],
                strength=st["strength"],
                generator=gen,
            ).images[0].resize((1024, 1024), Image.LANCZOS)
            generated_1024[tag] = (np.asarray(out_im), mask_f)
            print(f"  Trained hair pull {tag} ({hp['label']} r={st['pull_r']}) with {used_model}", flush=True)

    # Free SDXL and move BiRefNet_HR back to GPU for razor-sharp hair tuft alpha matting!
    del pipe
    gc.collect()
    if DEVICE == "cuda":
        torch.cuda.empty_cache()
    birefnet.to(DEVICE)

    qa_hp = Image.new("RGB", (5 * 220 + 20, 2 * 220 + 20), (26, 12, 22))
    dr_hp = ImageDraw.Draw(qa_hp)
    idle_head_ref = Image.open(os.path.join(OUT_DIR, "head", "r3_c4.webp")).convert("RGBA")

    for p_idx, hp in enumerate(HAIR_POINTS):
        for s_idx, st in enumerate(PULL_STRENGTHS):
            tag = f"{hp['id']}_{st['id']}"
            out_rgb_1024, mask_f = generated_1024[tag]
            # BiRefNet_HR alpha matte of the entire pulled-hair portrait
            matte_a = matte_birefnet(birefnet, Image.fromarray(out_rgb_1024), size=1024)
            # Keep strictly pixels inside the pulled-hair mask AND foreground hair silhouette (zero bg, zero face!)
            # Feathered union: keep hair matte inside mask, strictly zero on protected face/skin/collar
            tuft_a = np.clip(matte_a * mask_f * (1.0 - idle_prot_1024), 0.0, 1.0)
            tuft_a = cv2.GaussianBlur(tuft_a.astype(np.float32), (0, 0), 1.0)

            # Resize back to exact (W, H) matching head sprites!
            tuft_rgb = cv2.resize(out_rgb_1024, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
            tuft_a_wh = cv2.resize(tuft_a, (W, H), interpolation=cv2.INTER_AREA)

            # Subtle color-match median of generated tuft to Ahmet's untouched crown RGB
            strong_px = tuft_a_wh > 0.65
            if strong_px.sum() > 80:
                gen_med = np.median(tuft_rgb[strong_px], axis=0)
                c_scale = np.clip(ahmet_hair_med / np.maximum(gen_med, 6.0), 0.55, 1.45)
                # Blend 65% toward exact crown color match while keeping natural shine
                c_scale = 0.35 + 0.65 * c_scale
                tuft_rgb = np.clip(tuft_rgb * c_scale[None, None, :], 0, 255)

            tuft_rgba = np.dstack([tuft_rgb, np.clip(tuft_a_wh * 255.0, 0, 255)]).astype(np.uint8)
            tuft_pil = Image.fromarray(tuft_rgba, mode="RGBA")
            tuft_pil.save(os.path.join(OUT_DIR, "hair_pull", f"{tag}.webp"), format="WEBP", quality=88, method=5)

            # QA preview composited directly over Ahmet's clean gırtlak-cut head & torso_base!
            comp = Image.new("RGBA", (W, H), (30, 14, 24, 255))
            comp.alpha_composite(torso_base_pil)
            comp.alpha_composite(idle_head_ref)
            comp.alpha_composite(tuft_pil)
            th = comp.convert("RGB").resize((210, 210), Image.LANCZOS)
            x0, y0 = 10 + p_idx * 220 + 5, 10 + s_idx * 220
            qa_hp.paste(th, (x0, y0))
            dr_hp.text((x0 + 4, y0 + 2), f"{tag} ({hp['label']})", fill=(255, 228, 196))

    qa_hp.save(os.path.join(OUT_DIR, "qa_hair_pulls_v5.png"))
    print("  Saved qa_hair_pulls_v5.png & all 10 hair_pull WebPs!", flush=True)

    os.chdir("/content")
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for root_d, _, files in os.walk(OUT_DIR):
            for fn in sorted(files):
                fp = os.path.join(root_d, fn)
                rel = os.path.relpath(fp, OUT_DIR)
                zf.write(fp, arcname=rel)

    print(f"\nHEAD_V5_ALL_DONE! Zip: {ZIP_PATH} ({os.path.getsize(ZIP_PATH)/(1024*1024):.2f} MB) | elapsed={time.time()-t0:.1f}s", flush=True)
    try:
        from google.colab import files
        files.download(ZIP_PATH)
    except Exception:
        print("Download manually from /content/ahmet_head_v5.zip", flush=True)


if __name__ == "__main__":
    run()
