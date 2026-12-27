# Colab Tesla T4 Studio Pipeline — "Ahmet'i Döv" V6 Recursive Hair-Pull Training
#   - 7 exact grab points around Ahmet's hairline (p0..p6)
#   - 3 recursively chained pull stages per point (idle -> best(s1) -> best(s2) -> best(s3)) = 21 pulls
#   - OzzyGT/RealVisXL_V4.0_inpainting + DPMSolverMultistepScheduler(Karras, dpmsolver++) @ 56/60/64 steps
#   - Automated Multi-Candidate Critic (4 candidates + up to 2 recursive retry rounds per slot!):
#       1) YCrCb skin/hand contamination hard gate (<= 0.015)
#       2) LAB Delta-E color fidelity vs Ahmet's real crown hair
#       3) Laplacian high-frequency strand sharpness inside pulled tuft
#       4) CLIP (openai/clip-vit-base-patch32) quality margin (positive vs hand/cartoon/blur)
#       5) Outward dark-hair pixel progression gate (s1 < s2 < s3)
#   - Stage 2: SDXL Refiner 1.0 micro-detail pass (30 steps, denoising_start=0.80) masked strictly to hair zone
#   - Stage 3: BiRefNet_HR 1024px matte -> 578x576 WebP (q=90) + full & tight-zoom 3x7 QA grids + zip
#   - Crash-proof checkpointing & CLI args for visual-audit Round 2:
#       --only p1,p4 --force --candidates 6 --seed-offset 7000

import argparse
import gc
import json
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/hair_out_v6"
CKPT_DIR = "/content/hair_v6_ckpt"
ZIP_PATH = "/content/ahmet_hair_v6.zip"
BASE_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/ahmet"

HAIR_POINTS = [
    {"id": "p0", "label": "far_left",  "anchor": [0.33, 0.27], "dir": [-0.94, -0.34]},
    {"id": "p1", "label": "left",      "anchor": [0.37, 0.20], "dir": [-0.78, -0.62]},
    {"id": "p2", "label": "top_left",  "anchor": [0.44, 0.16], "dir": [-0.42, -0.91]},
    {"id": "p3", "label": "top",       "anchor": [0.52, 0.14], "dir": [ 0.04, -1.00]},
    {"id": "p4", "label": "top_right", "anchor": [0.60, 0.16], "dir": [ 0.48, -0.88]},
    {"id": "p5", "label": "right",     "anchor": [0.66, 0.22], "dir": [ 0.80, -0.60]},
    {"id": "p6", "label": "far_right", "anchor": [0.69, 0.29], "dir": [ 0.94, -0.34]},
]

PULL_STAGES = [
    {"id": "s1", "pull_r": 0.068, "inc_r": 0.068, "steps": 56, "strength": 0.56, "cfg": 6.4, "min_gain": 280},
    {"id": "s2", "pull_r": 0.125, "inc_r": 0.062, "steps": 60, "strength": 0.62, "cfg": 6.6, "min_gain": 420},
    {"id": "s3", "pull_r": 0.185, "inc_r": 0.065, "steps": 64, "strength": 0.66, "cfg": 6.8, "min_gain": 520},
]

PROMPT = (
    "photorealistic DSLR studio portrait photography, short thick dark charcoal-espresso wavy men's hair "
    "being pulled firmly outward into a messy natural tugged lock of hair, crisp individual dark espresso "
    "hair strands and delicate wispy flyaways, seamless natural scalp attachment, exact matching dark "
    "charcoal-brown hair color and soft studio lighting, smooth out-of-focus dark burgundy velvet studio "
    "background, razor-sharp macro hair fiber detail"
)
NEGATIVE = (
    "hand, fingers, fist, thumb, palm, arm, glove, skin on hair, forehead change, cartoon, illustration, "
    "painting, 3d render, cgi, wig, long hair, ponytail, braids, blonde, light brown highlight, red hair, "
    "grey hair, green tint, halo, distorted face, deformed eyes, watermark, text, blurry smudge, blotch"
)

POS_CLIP = [
    "photorealistic DSLR macro photo of short dark charcoal-brown men's hair strands pulled outward",
    "natural messy dark espresso hair tuft with crisp individual hair fibers on dark studio background",
]
NEG_CLIP = [
    "human hand or fingers grabbing hair",
    "cartoon wig or digital painting or smudge",
    "blurry dark blob or artificial artifact",
]


def ensure_deps():
    pkgs = {
        "diffusers": "diffusers>=0.30.0",
        "transformers": "transformers>=4.44.0",
        "accelerate": "accelerate",
        "safetensors": "safetensors",
        "timm": "timm",
        "einops": "einops",
        "kornia": "kornia",
        "PIL": "pillow",
        "cv2": "opencv-python-headless",
        "huggingface_hub": "huggingface_hub",
    }
    missing = []
    for mod, spec in pkgs.items():
        try:
            __import__(mod)
        except Exception:
            missing.append(spec)
    if missing:
        print("Installing:", missing, flush=True)
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *missing])


ensure_deps()

import cv2
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image, ImageDraw
from torchvision import transforms
from transformers import (
    AutoModelForImageSegmentation,
    CLIPModel,
    CLIPProcessor,
    SegformerForSemanticSegmentation,
)

for d in (os.path.join(OUT_DIR, "hair_pull"), CKPT_DIR, os.path.join(CKPT_DIR, "refined")):
    os.makedirs(d, exist_ok=True)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
print(f"V6 Device: {DEVICE} | GPU: {torch.cuda.get_device_name(0) if DEVICE == 'cuda' else 'CPU'}", flush=True)


def parse_args():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", type=str, default="", help="Comma-separated point ids e.g. p1,p4")
    ap.add_argument("--force", action="store_true", help="Re-generate even if checkpoint exists")
    ap.add_argument("--candidates", type=int, default=4, help="Initial candidates per (point, stage)")
    ap.add_argument("--max-retries", type=int, default=2, help="Recursive retry rounds if hard gate fails")
    ap.add_argument("--seed-offset", type=int, default=0, help="Global seed offset for fresh exploration")
    ap.add_argument("--skip-refiner", action="store_true", help="Skip SDXL Refiner stage")
    args, _ = ap.parse_known_args()
    return args


def download_base_assets():
    idle_p = "/content/src_clean_v6.webp"
    torso_p = "/content/src_torso_v6.webp"
    head_p = "/content/src_head_r3c4_v6.webp"
    urllib.request.urlretrieve(f"{BASE_URL}/idle.webp", idle_p)
    urllib.request.urlretrieve(f"{BASE_URL}/torso_base.webp", torso_p)
    urllib.request.urlretrieve(f"{BASE_URL}/head/r3_c4.webp", head_p)
    clean_rgba = Image.open(idle_p).convert("RGBA")
    torso_rgba = Image.open(torso_p).convert("RGBA")
    head_rgba = Image.open(head_p).convert("RGBA")
    return clean_rgba, torso_rgba, head_rgba


def composite_on_bg(rgba_pil, bg_rgb=(30, 14, 24)):
    bg = Image.new("RGBA", rgba_pil.size, (*bg_rgb, 255))
    bg.alpha_composite(rgba_pil)
    return np.asarray(bg.convert("RGB"))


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


def build_stage_warp_and_mask(base_rgb_1024, face_protect_1024, anchor_uv, dir_xy, inc_r, cum_r):
    """Incrementally warp hair pixels from previous winning stage (or idle) + build clean pull corridor mask."""
    S = 1024
    yy, xx = np.mgrid[0:S, 0:S].astype(np.float32)
    u = xx / float(S)
    v = yy / float(S)

    ax, ay = float(anchor_uv[0]), float(anchor_uv[1])
    dx, dy = float(dir_xy[0]), float(dir_xy[1])
    ln = max(1e-6, (dx * dx + dy * dy) ** 0.5)
    dx, dy = dx / ln, dy / ln

    # Incremental warp starts from prior tip position so s1->s2->s3 keeps strand continuity!
    prev_r = max(0.0, cum_r - inc_r)
    wx = ax + dx * (prev_r * 0.55)
    wy = ay + dy * (prev_r * 0.55)
    du = u - wx
    dv = v - wy
    seg_len = max(1e-4, inc_r)
    proj = np.clip((du * dx + dv * dy) / seg_len, 0.0, 1.0)
    px = wx + dx * proj * seg_len
    py = wy + dy * proj * seg_len
    d_seg = np.hypot(u - px, v - py)
    width_env = (0.072 + 0.018 * (cum_r / 0.185)) * (1.0 - 0.50 * proj) + 0.020
    seg_w = np.clip(1.0 - (d_seg / np.maximum(0.014, width_env)) ** 2, 0.0, 1.0)

    d_anc = np.hypot(du, dv)
    rad_w = np.clip(1.0 - (d_anc / (0.12 + inc_r * 0.7)), 0.0, 1.0) ** 1.45
    field = np.maximum(seg_w * 0.94, rad_w * 0.72) * (1.0 - face_protect_1024)

    src_x = np.clip((u - dx * inc_r * field * 0.96) * S, 0, S - 1).astype(np.float32)
    src_y = np.clip((v - dy * inc_r * field * 0.96) * S, 0, S - 1).astype(np.float32)
    warped = cv2.remap(base_rgb_1024, src_x, src_y, interpolation=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

    warp_a = cv2.GaussianBlur((seg_w * (1.0 - face_protect_1024) * 0.96).astype(np.float32), (0, 0), 3.0)
    init_rgb = np.clip(base_rgb_1024 * (1.0 - warp_a[..., None]) + warped * warp_a[..., None], 0, 255).astype(np.uint8)

    # Full corridor mask from anchor -> cumulative tip (slightly wider for clean flyaways)
    du_full = u - ax
    dv_full = v - ay
    proj_f = np.clip((du_full * dx + dv_full * dy) / max(1e-4, cum_r * 1.24), -0.15, 1.05)
    proj_fc = np.clip(proj_f, 0.0, 1.0)
    pmx = ax + dx * proj_fc * (cum_r * 1.22)
    pmy = ay + dy * proj_fc * (cum_r * 1.22)
    dm = np.hypot(u - pmx, v - pmy)
    mw = 0.090 * (1.0 - 0.30 * proj_fc) + 0.032
    raw_mask = np.clip((mw - dm) / 0.025, 0.0, 1.0)
    anc_m = np.clip((0.085 - np.hypot(du_full, dv_full)) / 0.024, 0.0, 1.0)
    mask = np.maximum(raw_mask, anc_m) * (1.0 - face_protect_1024)
    mask = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 4.0)

    # Outward-only zone (strictly outside untouched crown silhouette) for skin/hand & progression scoring
    return Image.fromarray(init_rgb), Image.fromarray(np.clip(mask * 255.0, 0, 255).astype(np.uint8), mode="L"), mask


def load_realvis_pipe():
    from diffusers import AutoPipelineForInpainting, DPMSolverMultistepScheduler
    candidates = [
        ("OzzyGT/RealVisXL_V4.0_inpainting", {"torch_dtype": torch.float16, "variant": "fp16"}),
        ("OzzyGT/RealVisXL_V4.0_inpainting", {"torch_dtype": torch.float16}),
        ("diffusers/stable-diffusion-xl-1.0-inpainting-0.1", {"torch_dtype": torch.float16, "variant": "fp16"}),
    ]
    last_err = None
    for mid, kw in candidates:
        try:
            print(f"Loading base inpaint pipeline: {mid}...", flush=True)
            pipe = AutoPipelineForInpainting.from_pretrained(mid, **kw)
            pipe.scheduler = DPMSolverMultistepScheduler.from_config(
                pipe.scheduler.config,
                use_karras_sigmas=True,
                algorithm_type="dpmsolver++",
            )
            pipe.enable_model_cpu_offload()
            if hasattr(pipe, "enable_vae_slicing"):
                pipe.enable_vae_slicing()
            print(f"  Loaded {mid} w/ DPM++ Karras OK!", flush=True)
            return pipe, mid
        except Exception as e:
            print(f"  Failed {mid}: {e}", flush=True)
            last_err = e
    raise RuntimeError(f"Base inpaint pipeline failed: {last_err}")


def load_refiner_pipe():
    from diffusers import DPMSolverMultistepScheduler
    try:
        from diffusers import StableDiffusionXLImg2ImgPipeline as RefinerPipe
    except Exception:
        from diffusers import AutoPipelineForImageToImage as RefinerPipe
    try:
        print("Loading SDXL Refiner 1.0 (fp16)...", flush=True)
        ref = RefinerPipe.from_pretrained(
            "stabilityai/stable-diffusion-xl-refiner-1.0",
            torch_dtype=torch.float16,
            variant="fp16",
        )
        ref.scheduler = DPMSolverMultistepScheduler.from_config(
            ref.scheduler.config,
            use_karras_sigmas=True,
            algorithm_type="dpmsolver++",
        )
        ref.enable_model_cpu_offload()
        if hasattr(ref, "enable_vae_slicing"):
            ref.enable_vae_slicing()
        print("  Loaded SDXL Refiner 1.0 OK!", flush=True)
        return ref, "sdxl-refiner-1.0"
    except Exception as e:
        print(f"  SDXL Refiner unavailable ({e}); will export raw Karras winners!", flush=True)
        return None, "fallback"


def score_candidate(cand_rgb_1024, mask_f, idle_hair_zone_1024, target_lab, clip_model, clip_proc, prev_gain, min_gain):
    """Score candidate hair pull using pixel hygiene + LAB color + sharpness + CLIP margin + progression."""
    # Crop tight around active pull region for CLIP & sharpness
    ys, xs = np.where(mask_f > 0.25)
    y0, y1 = max(0, int(ys.min()) - 40), min(1024, int(ys.max()) + 40)
    x0, x1 = max(0, int(xs.min()) - 40), min(1024, int(xs.max()) + 40)

    # 1) Outward dark-hair pixel gain strictly outside untouched idle crown silhouette
    outward = (mask_f > 0.30) & (idle_hair_zone_1024 < 0.25)
    bg_ref = np.array([30.0, 14.0, 24.0], dtype=np.float32)
    diff_bg = np.linalg.norm(cand_rgb_1024.astype(np.float32) - bg_ref[None, None, :], axis=2)
    # Also exclude very bright white artifacts
    lum = 0.299 * cand_rgb_1024[:, :, 0] + 0.587 * cand_rgb_1024[:, :, 1] + 0.114 * cand_rgb_1024[:, :, 2]
    hair_out = outward & (diff_bg > 22.0) & (lum < 145.0)
    gain_px = int(hair_out.sum())

    # 2) YCrCb skin/hand contamination strictly inside outward pull zone
    ycrcb = cv2.cvtColor(cand_rgb_1024, cv2.COLOR_RGB2YCrCb)
    cr = ycrcb[:, :, 1]
    cb = ycrcb[:, :, 2]
    yy_l = ycrcb[:, :, 0]
    skin_px = outward & (yy_l > 82) & (cr >= 136) & (cr <= 176) & (cb >= 80) & (cb <= 128)
    skin_ratio = float(skin_px.sum()) / max(1.0, float(outward.sum()))

    # 3) LAB Delta-E color drift of pulled hair pixels vs Ahmet's crown hair
    if gain_px > 120:
        lab = cv2.cvtColor(cand_rgb_1024, cv2.COLOR_RGB2LAB).astype(np.float32)
        cand_lab = np.median(lab[hair_out], axis=0)
        delta_e = float(np.linalg.norm(cand_lab - target_lab))
    else:
        delta_e = 40.0

    # 4) Strand sharpness (Laplacian variance inside active tuft crop)
    crop = cand_rgb_1024[y0:y1, x0:x1]
    gray = cv2.cvtColor(crop, cv2.COLOR_RGB2GRAY)
    lap_var = float(cv2.Laplacian(gray, cv2.CV_32F).var())
    sharp_norm = min(1.0, lap_var / 260.0)

    # 5) CLIP positive vs negative semantic margin
    with torch.no_grad():
        texts = POS_CLIP + NEG_CLIP
        inputs = clip_proc(text=texts, images=Image.fromarray(crop), return_tensors="pt", padding=True)
        out = clip_model(**inputs)
        probs_sim = out.logits_per_image[0].float().cpu().numpy()
        pos_s = float(np.mean(probs_sim[:len(POS_CLIP)]))
        neg_s = float(np.max(probs_sim[len(POS_CLIP):]))
        clip_margin = pos_s - neg_s

    # Progression requirement
    req_gain = max(min_gain, int(prev_gain * 1.18)) if prev_gain > 0 else min_gain
    prog_ok = gain_px >= req_gain

    hard_pass = (skin_ratio <= 0.015) and (clip_margin > -0.5) and prog_ok
    # Composite quality score
    prog_score = min(1.2, gain_px / max(1.0, float(req_gain))) * 1.4
    score = (
        clip_margin * 0.55
        + sharp_norm * 2.1
        + prog_score
        - delta_e * 0.065
        - skin_ratio * 90.0
    )
    return {
        "score": round(float(score), 4),
        "hard_pass": bool(hard_pass),
        "skin_ratio": round(skin_ratio, 5),
        "delta_e": round(delta_e, 2),
        "lap_var": round(lap_var, 1),
        "clip_margin": round(clip_margin, 3),
        "gain_px": gain_px,
        "req_gain": req_gain,
    }


def make_qa_grids(out_dir, torso_base, head_ref, scores):
    W, H = head_ref.size
    # Full 3x7 grid
    cell = 175
    full = Image.new("RGB", (7 * cell + 16, 3 * cell + 28), (24, 12, 20))
    dr_f = ImageDraw.Draw(full)
    # Tight 3x7 crown zoom grid
    zcell = 200
    zoom = Image.new("RGB", (7 * zcell + 16, 3 * zcell + 28), (24, 12, 20))
    dr_z = ImageDraw.Draw(zoom)

    for c_i, hp in enumerate(HAIR_POINTS):
        for r_i, st in enumerate(PULL_STAGES):
            tag = f"{hp['id']}_{st['id']}"
            fp = os.path.join(out_dir, "hair_pull", f"{tag}.webp")
            if not os.path.exists(fp):
                continue
            tuft = Image.open(fp).convert("RGBA")
            comp = Image.new("RGBA", (W, H), (30, 14, 24, 255))
            comp.alpha_composite(torso_base)
            comp.alpha_composite(head_ref)
            comp.alpha_composite(tuft)
            comp_rgb = comp.convert("RGB")

            th = comp_rgb.resize((cell - 6, cell - 6), Image.LANCZOS)
            xf, yf = 8 + c_i * cell + 3, 8 + r_i * cell + 6
            full.paste(th, (xf, yf))
            sc = scores.get(tag, {})
            lbl = f"{tag} s={sc.get('score','?')} {'OK' if sc.get('hard_pass') else '!'}"
            dr_f.text((xf + 3, yf + 2), lbl, fill=(255, 228, 196) if sc.get("hard_pass") else (255, 130, 130))

            # Tight crown closeup (upper half focused on hair!)
            crop = comp_rgb.crop((int(W * 0.08), 0, int(W * 0.92), int(H * 0.56))).resize((zcell - 6, zcell - 6), Image.LANCZOS)
            xz, yz = 8 + c_i * zcell + 3, 8 + r_i * zcell + 6
            zoom.paste(crop, (xz, yz))
            zlbl = f"{tag} dE={sc.get('delta_e','?')} g={sc.get('gain_px','?')}"
            dr_z.text((xz + 3, yz + 2), zlbl, fill=(220, 248, 255))

    full.save(os.path.join(out_dir, "qa_hair_v6.png"))
    zoom.save(os.path.join(out_dir, "qa_hair_v6_zoom.png"))


def run():
    args = parse_args()
    t0 = time.time()
    only_set = set(x.strip() for x in args.only.split(",") if x.strip())

    clean_rgba, torso_rgba, head_rgba = download_base_assets()
    W, H = clean_rgba.size
    clean_rgb_raw = composite_on_bg(clean_rgba, bg_rgb=(30, 14, 24))
    clean_1024 = np.asarray(Image.fromarray(clean_rgb_raw).resize((1024, 1024), Image.LANCZOS))

    # Build hair & face-protect masks once via BiRefNet_HR + SegFormer-B5
    print("Extracting base hair & face-protection masks...", flush=True)
    birefnet = AutoModelForImageSegmentation.from_pretrained("ZhengPeng7/BiRefNet_HR", trust_remote_code=True).to(DEVICE)
    birefnet.eval()
    fp_model = SegformerForSemanticSegmentation.from_pretrained("jonathandinu/face-parsing").to(DEVICE)
    fp_model.eval()

    idle_outer_a = matte_birefnet(birefnet, Image.fromarray(clean_rgb_raw), size=1024)
    idle_probs = parse_face(fp_model, Image.fromarray(clean_rgb_raw))
    idle_hair_mask = np.clip(idle_probs[13] * idle_outer_a, 0.0, 1.0)
    idle_hair_1024 = cv2.resize(idle_hair_mask, (1024, 1024), interpolation=cv2.INTER_LINEAR)

    # Protect skin, face features, ears, neck, shirt (+ ~20px dilation radius!)
    prot_ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18]
    idle_prot = (idle_probs[prot_ids].sum(axis=0) > 0.30).astype(np.uint8)
    idle_prot_1024 = cv2.resize(idle_prot, (1024, 1024), interpolation=cv2.INTER_NEAREST)
    k_prot = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (39, 39))
    idle_prot_1024 = cv2.dilate(idle_prot_1024, k_prot).astype(np.float32)
    idle_prot_1024 = cv2.GaussianBlur(idle_prot_1024, (0, 0), 3.0)

    # Exact target crown color (RGB & LAB)
    crown_crop = clean_rgb_raw[int(H * 0.16):int(H * 0.28), int(W * 0.36):int(W * 0.64)].astype(np.float32)
    crown_m = idle_hair_mask[int(H * 0.16):int(H * 0.28), int(W * 0.36):int(W * 0.64)] > 0.55
    ahmet_hair_med = np.median(crown_crop[crown_m], axis=0) if crown_m.any() else np.array([27.0, 22.0, 21.0])
    ahmet_lab = np.median(
        cv2.cvtColor(clean_rgb_raw[int(H * 0.16):int(H * 0.28), int(W * 0.36):int(W * 0.64)], cv2.COLOR_RGB2LAB).astype(np.float32)[crown_m],
        axis=0
    ) if crown_m.any() else np.array([19.0, 131.0, 129.0])
    print(f"Target crown RGB={np.round(ahmet_hair_med,1)} | LAB={np.round(ahmet_lab,1)}", flush=True)

    # Offload masks models before SDXL
    del fp_model
    birefnet.to("cpu")
    gc.collect()
    if DEVICE == "cuda":
        torch.cuda.empty_cache()

    # Load CLIP critic on CPU (tiny, zero GPU contention with SDXL!)
    print("Loading CLIP critic (openai/clip-vit-base-patch32) on CPU...", flush=True)
    clip_proc = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
    clip_model = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").to("cpu")
    clip_model.eval()

    scores_path = os.path.join(CKPT_DIR, "scores_v6.json")
    scores = {}
    if os.path.exists(scores_path):
        with open(scores_path, "r", encoding="utf-8") as f:
            scores = json.load(f)

    # ================================================================
    # STAGE 1: RealVisXL DPM++ Karras + Multi-Candidate Recursive Critic
    # ================================================================
    stage_masks = {}
    need_stage1 = False
    for hp in HAIR_POINTS:
        for st in PULL_STAGES:
            tag = f"{hp['id']}_{st['id']}"
            _, _, mf = build_stage_warp_and_mask(clean_1024, idle_prot_1024, hp["anchor"], hp["dir"], st["inc_r"], st["pull_r"])
            stage_masks[tag] = mf
            in_only = (not only_set) or (hp["id"] in only_set)
            ckpt_img_p = os.path.join(CKPT_DIR, f"{tag}.png")
            if in_only and (args.force or not os.path.exists(ckpt_img_p) or tag not in scores):
                need_stage1 = True

    used_base = "checkpoint"
    if need_stage1:
        pipe, used_base = load_realvis_pipe()
    else:
        pipe = None
        print("All requested Stage 1 checkpoints exist! Jumping straight to Stage 2 Refiner + Stage 3 export!", flush=True)

    for p_idx, hp in enumerate(HAIR_POINTS):
        if only_set and hp["id"] not in only_set:
            continue

        prev_rgb_1024 = clean_1024.copy()
        prev_gain = 0

        for s_idx, st in enumerate(PULL_STAGES):
            tag = f"{hp['id']}_{st['id']}"
            ckpt_img_p = os.path.join(CKPT_DIR, f"{tag}.png")
            mask_f = stage_masks[tag]

            if os.path.exists(ckpt_img_p) and not args.force and tag in scores:
                print(f"  [SKIP ckpt] {tag} score={scores[tag]['score']}", flush=True)
                prev_rgb_1024 = np.asarray(Image.open(ckpt_img_p).convert("RGB").resize((1024, 1024), Image.LANCZOS))
                prev_gain = int(scores[tag].get("gain_px", 0))
                continue

            init_pil, mask_pil, _ = build_stage_warp_and_mask(
                prev_rgb_1024, idle_prot_1024, hp["anchor"], hp["dir"], st["inc_r"], st["pull_r"]
            )

            best_img = None
            best_sc = None
            cur_strength = st["strength"]
            cur_cfg = st["cfg"]

            # Round 0: args.candidates candidates; up to args.max_retries recursive retry rounds!
            for r_round in range(args.max_retries + 1):
                n_cand = args.candidates if r_round == 0 else 2
                for c_i in range(n_cand):
                    seed = 60000 + args.seed_offset + p_idx * 1000 + s_idx * 100 + r_round * 20 + c_i * 7
                    gen = torch.Generator(device="cpu").manual_seed(seed)
                    cand_pil = pipe(
                        prompt=PROMPT,
                        negative_prompt=NEGATIVE,
                        image=init_pil,
                        mask_image=mask_pil,
                        guidance_scale=cur_cfg,
                        num_inference_steps=st["steps"],
                        strength=min(0.84, cur_strength),
                        generator=gen,
                    ).images[0].resize((1024, 1024), Image.LANCZOS)
                    cand_rgb = np.asarray(cand_pil)
                    sc = score_candidate(cand_rgb, mask_f, idle_hair_1024, ahmet_lab, clip_model, clip_proc, prev_gain, st["min_gain"])
                    sc["seed"] = seed
                    sc["round"] = r_round
                    sc["strength"] = round(min(0.84, cur_strength), 2)
                    print(
                        f"    {tag} r{r_round}.c{c_i} | score={sc['score']:+.3f} pass={sc['hard_pass']} "
                        f"gain={sc['gain_px']}/{sc['req_gain']} skin={sc['skin_ratio']:.4f} dE={sc['delta_e']} lap={sc['lap_var']} clip={sc['clip_margin']:+.2f}",
                        flush=True,
                    )
                    if best_sc is None or (sc["hard_pass"] and not best_sc["hard_pass"]) or (
                        sc["hard_pass"] == best_sc["hard_pass"] and sc["score"] > best_sc["score"]
                    ):
                        best_sc = sc
                        best_img = cand_rgb

                if best_sc["hard_pass"]:
                    break
                # Recursive adaptation for next retry round
                if best_sc["gain_px"] < best_sc["req_gain"]:
                    cur_strength = min(0.84, cur_strength + 0.05)
                if best_sc["skin_ratio"] > 0.015:
                    cur_cfg = min(7.6, cur_cfg + 0.4)
                print(f"    -> {tag} retry round {r_round+1} (str={cur_strength:.2f}, cfg={cur_cfg:.2f})", flush=True)

            Image.fromarray(best_img).save(ckpt_img_p)
            scores[tag] = best_sc
            with open(scores_path, "w", encoding="utf-8") as f:
                json.dump(scores, f, indent=2)
            print(f"  [SAVED] {tag} BEST score={best_sc['score']:+.3f} pass={best_sc['hard_pass']} (gain={best_sc['gain_px']})", flush=True)

            # Chain winning image into next pull stage!
            prev_rgb_1024 = best_img
            prev_gain = int(best_sc["gain_px"])

    if pipe is not None:
        del pipe
    del clip_model, clip_proc
    gc.collect()
    if DEVICE == "cuda":
        torch.cuda.empty_cache()

    # ================================================================
    # STAGE 2: SDXL Refiner 1.0 Micro-Detail Pass (strictly inside hair mask!)
    # ================================================================
    if not args.skip_refiner:
        ref_pipe, ref_name = load_refiner_pipe()
        if ref_pipe is not None:
            for p_idx, hp in enumerate(HAIR_POINTS):
                if only_set and hp["id"] not in only_set:
                    continue
                for s_idx, st in enumerate(PULL_STAGES):
                    tag = f"{hp['id']}_{st['id']}"
                    raw_p = os.path.join(CKPT_DIR, f"{tag}.png")
                    ref_p = os.path.join(CKPT_DIR, "refined", f"{tag}.png")
                    if not os.path.exists(raw_p):
                        continue
                    if os.path.exists(ref_p) and not args.force:
                        continue
                    raw_im = Image.open(raw_p).convert("RGB")
                    raw_arr = np.asarray(raw_im).astype(np.float32)
                    gen = torch.Generator(device="cpu").manual_seed(91000 + p_idx * 50 + s_idx)
                    out_ref = ref_pipe(
                        prompt=PROMPT,
                        negative_prompt=NEGATIVE,
                        image=raw_im,
                        num_inference_steps=30,
                        strength=0.22,
                        guidance_scale=5.5,
                        generator=gen,
                    ).images[0].resize((1024, 1024), Image.LANCZOS)
                    ref_arr = np.asarray(out_ref).astype(np.float32)
                    # Blend strictly inside hair-pull mask so face/background stay 100.0% untouched!
                    m = stage_masks[tag][..., None]
                    blended = np.clip(raw_arr * (1.0 - m) + ref_arr * m, 0, 255).astype(np.uint8)
                    Image.fromarray(blended).save(ref_p)
                    print(f"  [REFINED] {tag} via {ref_name}", flush=True)
            del ref_pipe
            gc.collect()
            if DEVICE == "cuda":
                torch.cuda.empty_cache()

    # ================================================================
    # STAGE 3: BiRefNet_HR 1024px Matte + Crown Color Match + Export WebPs & QA
    # ================================================================
    print("Matting all 21 V6 hair pulls with BiRefNet_HR...", flush=True)
    birefnet.to(DEVICE)
    for hp in HAIR_POINTS:
        for st in PULL_STAGES:
            tag = f"{hp['id']}_{st['id']}"
            ref_p = os.path.join(CKPT_DIR, "refined", f"{tag}.png")
            raw_p = os.path.join(CKPT_DIR, f"{tag}.png")
            src_p = ref_p if (os.path.exists(ref_p) and not args.skip_refiner) else raw_p
            if not os.path.exists(src_p):
                continue
            out_rgb_1024 = np.asarray(Image.open(src_p).convert("RGB"))
            mask_f = stage_masks[tag]
            matte_a = matte_birefnet(birefnet, Image.fromarray(out_rgb_1024), size=1024)
            tuft_a = np.clip(matte_a * mask_f * (1.0 - idle_prot_1024), 0.0, 1.0)
            tuft_a = cv2.GaussianBlur(tuft_a.astype(np.float32), (0, 0), 0.9)

            tuft_rgb = cv2.resize(out_rgb_1024, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
            tuft_a_wh = cv2.resize(tuft_a, (W, H), interpolation=cv2.INTER_AREA)

            strong_px = tuft_a_wh > 0.65
            if strong_px.sum() > 80:
                gen_med = np.median(tuft_rgb[strong_px], axis=0)
                c_scale = np.clip(ahmet_hair_med / np.maximum(gen_med, 6.0), 0.55, 1.45)
                c_scale = 0.25 + 0.75 * c_scale  # strong 75% color lock to Ahmet's real crown!
                tuft_rgb = np.clip(tuft_rgb * c_scale[None, None, :], 0, 255)

            tuft_rgba = np.dstack([tuft_rgb, np.clip(tuft_a_wh * 255.0, 0, 255)]).astype(np.uint8)
            Image.fromarray(tuft_rgba, mode="RGBA").save(
                os.path.join(OUT_DIR, "hair_pull", f"{tag}.webp"), format="WEBP", quality=90, method=5
            )

    with open(os.path.join(OUT_DIR, "scores_v6.json"), "w", encoding="utf-8") as f:
        json.dump(scores, f, indent=2)

    make_qa_grids(OUT_DIR, torso_rgba, head_rgba, scores)

    os.chdir("/content")
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for root_d, _, files in os.walk(OUT_DIR):
            for fn in sorted(files):
                fp = os.path.join(root_d, fn)
                rel = os.path.relpath(fp, OUT_DIR)
                zf.write(fp, arcname=rel)

    passed = sum(1 for v in scores.values() if v.get("hard_pass"))
    print(
        f"\nHAIR_V6_ALL_DONE! Model={used_base} | Passed={passed}/{len(scores)} | "
        f"Zip={ZIP_PATH} ({os.path.getsize(ZIP_PATH)/(1024*1024):.2f} MB) | elapsed={time.time()-t0:.1f}s",
        flush=True,
    )
    try:
        from google.colab import files
        files.download(ZIP_PATH)
    except Exception:
        print("Download manually from /content/ahmet_hair_v6.zip", flush=True)


if __name__ == "__main__":
    run()
