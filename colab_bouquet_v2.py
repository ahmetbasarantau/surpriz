# Colab GPU Overhaul Pipeline for "Melike'm e" Peony Bouquet (V2)
# Key V2 upgrades:
#   1) Reuse exact Depth-Anything-V2-Large 3D depth map (10/10 relief)
#   2) Box-prompted SAM-ViT-Huge with measured bouquet_grid.png boxes, NO negative points,
#      + scipy.ndimage.binary_fill_holes for 100% solid, hole-free peony cutouts
#   3) RealVisXL_V4.0_inpainting (variant="fp16", strength=0.88) behind the 8 solid front/mid blooms
#   4) Img2Img single-petal silhouette guides (strength=0.66, ~26% margin) so SDXL produces
#      12 TRUE single loose detached petals (never whole flowers!), cut with BiRefNet_HR

import gc
import json
import math
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/bouquet_out_v2"
PEONY_DIR = os.path.join(OUT_DIR, "peonies")
PETAL_DIR = os.path.join(OUT_DIR, "petals")
SRC_PATH = "/content/bouquet_src.webp"
ZIP_PATH = "/content/bouquet_overhaul_v2.zip"
BOUQUET_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/bouquet.webp"


def ensure_deps():
    pkgs = {
        "diffusers": "diffusers>=0.30.0",
        "transformers": "transformers>=4.44.0",
        "accelerate": "accelerate>=0.33.0",
        "safetensors": "safetensors",
        "scipy": "scipy",
        "timm": "timm",
        "einops": "einops",
        "kornia": "kornia",
        "PIL": "pillow",
        "cv2": "opencv-python-headless",
    }
    missing = []
    for mod, spec in pkgs.items():
        try:
            __import__(mod)
        except Exception:
            missing.append(spec)
    if missing:
        print(f"[DEPS] Installing missing packages: {missing}", flush=True)
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *missing])
    else:
        print("[DEPS] All required packages already installed.", flush=True)


def clear_gpu():
    import torch
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
        try:
            torch.cuda.ipc_collect()
        except Exception:
            pass


def make_petal_guide(shape_idx, color_name, size=768):
    """Paint ONE single cupped, softly ruffled detached flower petal centered in `size x size`
    with ~26% solid empty margin on all 4 sides, botanical claw-to-rim gradient, and faint veins.
    Guides RealVisXL Img2Img (strength=0.66) so it NEVER hallucinates a whole flower bloom."""
    import numpy as np
    from PIL import Image, ImageFilter

    palettes = {
        "blush": {
            "bg": (248, 248, 250),
            "claw": np.array([232.0, 152.0, 174.0]),
            "mid": np.array([247.0, 198.0, 212.0]),
            "rim": np.array([255.0, 240.0, 244.0]),
            "vein": np.array([218.0, 128.0, 152.0]),
            "edge_sh": np.array([204.0, 132.0, 154.0]),
        },
        "ivory": {
            "bg": (180, 182, 188),
            "claw": np.array([238.0, 224.0, 196.0]),
            "mid": np.array([251.0, 246.0, 238.0]),
            "rim": np.array([255.0, 254.0, 252.0]),
            "vein": np.array([224.0, 212.0, 196.0]),
            "edge_sh": np.array([202.0, 192.0, 182.0]),
        },
        "rose": {
            "bg": (248, 248, 250),
            "claw": np.array([182.0, 72.0, 106.0]),
            "mid": np.array([222.0, 126.0, 156.0]),
            "rim": np.array([250.0, 206.0, 220.0]),
            "vein": np.array([162.0, 56.0, 88.0]),
            "edge_sh": np.array([148.0, 58.0, 86.0]),
        },
        "coral": {
            "bg": (248, 248, 250),
            "claw": np.array([226.0, 112.0, 88.0]),
            "mid": np.array([245.0, 166.0, 142.0]),
            "rim": np.array([255.0, 222.0, 208.0]),
            "vein": np.array([204.0, 96.0, 74.0]),
            "edge_sh": np.array([196.0, 104.0, 82.0]),
        },
    }
    pal = palettes[color_name]

    # Organic shape presets (12 distinct silhouettes, zero cropping)
    rng = np.random.default_rng(700 + shape_idx * 37)
    angle_deg = [-12, 14, -6, 17, -14, 10, -4, 15, -18, 8, -11, 13][shape_idx % 12]
    width_sc = [1.02, 0.92, 1.08, 0.88, 1.04, 0.96, 1.10, 0.90, 1.00, 0.94, 1.06, 0.92][shape_idx % 12]
    ruffle_freq = [5, 7, 4, 6, 5, 6, 4, 7, 5, 6, 5, 7][shape_idx % 12]
    ruffle_amp = [0.055, 0.045, 0.068, 0.042, 0.058, 0.048, 0.060, 0.052, 0.064, 0.046, 0.054, 0.050][shape_idx % 12]
    notch_depth = [0.04, 0.09, 0.14, 0.03, 0.08, 0.02, 0.11, 0.06, 0.13, 0.05, 0.09, 0.04][shape_idx % 12]
    skew_x = [0.0, 0.10, -0.06, -0.11, 0.08, -0.08, 0.05, -0.09, 0.11, -0.05, 0.07, -0.10][shape_idx % 12]

    # Polar coordinate mesh centered in image; petal base (claw) sits at bottom, broad rim at top
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    nx = (xx - size * 0.5) / (size * 0.5)
    ny = (yy - size * 0.5) / (size * 0.5)

    # Rotate coordinate frame
    th = math.radians(angle_deg)
    rx = nx * math.cos(th) + ny * math.sin(th)
    ry = -nx * math.sin(th) + ny * math.cos(th)

    # Scale so petal occupies roughly 48% of width/height (~26% empty margin on all sides!)
    px = (rx / (0.48 * width_sc))
    py = (ry / 0.50)

    # Slight natural S-curve centerline bend
    px = px - skew_x * (0.25 - py * 0.45) ** 2 - skew_x * 0.35 * (py ** 2)

    # Smooth plump heart-shaped peony petal (no lollipop base, no sharp shell corner!)
    pivot_y = 0.90
    dx_f = px
    dy_f = pivot_y - py
    r_f = np.sqrt(dx_f ** 2 + dy_f ** 2)
    ang = np.arctan2(dx_f, np.maximum(dy_f, -0.5))

    max_ang = 0.78 + 0.07 * math.sin(shape_idx * 1.7)
    u_lat = np.clip(ang / max_ang, -1.6, 1.6)
    s_safe = np.clip(r_f / 1.68, 0.0, 1.0)

    # Outer soft ruffled rim radius (gentle rounded heart-cup)
    top_notch = notch_depth * 1.05 * np.exp(-((u_lat / 0.25) ** 2))
    ruffle = ruffle_amp * 0.72 * np.sin(u_lat * math.pi * ruffle_freq + rng.uniform(-0.7, 0.7))
    ruffle += ruffle_amp * 0.30 * np.cos(u_lat * math.pi * (ruffle_freq * 1.6) + 0.5)
    # Soft rounded shoulders (elliptical envelope)
    r_outer = (1.64 - top_notch + ruffle) * np.clip(1.0 - 0.38 * (u_lat ** 2), 0.25, 1.0)

    # Smooth rounded plump teardrop/cup silhouette (zero seam circle!)
    v_norm = np.clip((py + 0.80) / 1.60, 0.0, 1.0)  # 0 at top -> 1 at bottom claw
    env_w = 1.02 * np.maximum(np.sin(np.pi * np.maximum(1.0 - v_norm, 0.0) ** 0.62), 0.0) ** 0.78
    env_w = np.maximum(env_w, 0.0)
    d_body = (np.abs(px) / np.maximum(env_w, 0.015) - 1.0) * 0.38
    d_top = r_f - r_outer
    d_bot = py - 0.78
    # Smooth union of top ruffled rim & plump rounded body
    sdf = np.maximum(np.maximum(d_body, d_top), d_bot)

    # Crisp antialiased mask with gentle feather
    alpha = np.clip(0.5 - sdf * 48.0, 0.0, 1.0)

    # Subtle 3D cupped botanical shading + claw->mid->rim gradient
    t_grad = np.clip((0.86 - py) / 1.66, 0.0, 1.0)
    rgb = np.zeros((size, size, 3), dtype=np.float32)
    low_t = np.clip(t_grad / 0.42, 0.0, 1.0)
    hi_t = np.clip((t_grad - 0.42) / 0.58, 0.0, 1.0)
    col_low = pal["claw"][None, None, :] * (1.0 - low_t[:, :, None]) + pal["mid"][None, None, :] * low_t[:, :, None]
    col_hi = pal["mid"][None, None, :] * (1.0 - hi_t[:, :, None]) + pal["rim"][None, None, :] * hi_t[:, :, None]
    rgb = np.where(t_grad[:, :, None] < 0.42, col_low, col_hi)

    # Faint radiating botanical veins fanning from claw (0, 0.90) upward
    ang_fan = np.arctan2(px, np.maximum(0.05, 0.92 - py))
    vein_wave = (0.5 + 0.5 * np.cos(ang_fan * 44.0)) ** 3
    vein_wave *= (0.35 + 0.65 * (1.0 - t_grad * 0.55)) * np.clip(1.0 - np.abs(u_lat) * 0.65, 0.0, 1.0)
    rgb = rgb * (1.0 - vein_wave[:, :, None] * 0.14) + pal["vein"][None, None, :] * (vein_wave[:, :, None] * 0.14)

    # Gentle cupped directional light (soft highlight near center-left, gentle shadow on curled right/bottom rim)
    cup = np.exp(-(((u_lat + 0.18) ** 2) / 0.65 + ((t_grad - 0.55) ** 2) / 0.42))
    rim_curl = np.clip((np.abs(u_lat) - 0.62) / 0.38, 0.0, 1.0) ** 1.4
    rgb = rgb * (0.94 + 0.10 * cup[:, :, None])
    rgb = rgb * (1.0 - rim_curl[:, :, None] * 0.14) + pal["edge_sh"][None, None, :] * (rim_curl[:, :, None] * 0.14)

    # Soft studio contact drop shadow on backdrop for natural depth
    sh_alpha = np.asarray(
        Image.fromarray((alpha * 255).astype(np.uint8), mode="L").filter(ImageFilter.GaussianBlur(radius=10)),
        dtype=np.float32,
    ) / 255.0
    sh_shift = np.roll(np.roll(sh_alpha, 8, axis=0), 6, axis=1)
    sh_shift[:8, :] = 0
    sh_shift[:, :6] = 0

    bg_arr = np.full((size, size, 3), pal["bg"], dtype=np.float32)
    bg_with_sh = bg_arr * (1.0 - sh_shift[:, :, None] * 0.12)
    out = rgb * alpha[:, :, None] + bg_with_sh * (1.0 - alpha[:, :, None])
    return Image.fromarray(out.clip(0, 255).astype(np.uint8), mode="RGB")


def main():
    t_all = time.time()
    ensure_deps()

    import cv2
    import numpy as np
    import torch
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
    from scipy.ndimage import binary_fill_holes
    from torchvision import transforms

    os.makedirs(PEONY_DIR, exist_ok=True)
    os.makedirs(PETAL_DIR, exist_ok=True)

    gpu_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU"
    vram_gb = (
        torch.cuda.get_device_properties(0).total_memory / (1024 ** 3)
        if torch.cuda.is_available()
        else 0.0
    )
    print(f"[INIT] Device: {gpu_name} | VRAM: {vram_gb:.1f} GB | Torch: {torch.__version__}", flush=True)
    if not torch.cuda.is_available():
        raise RuntimeError("CUDA GPU is required for bouquet overhaul pipeline.")

    print(f"[FETCH] Downloading {BOUQUET_URL} -> {SRC_PATH}", flush=True)
    urllib.request.urlretrieve(BOUQUET_URL, SRC_PATH)
    src_rgba = Image.open(SRC_PATH).convert("RGBA")
    W, H = src_rgba.size
    src_arr = np.asarray(src_rgba)
    src_alpha = src_arr[:, :, 3]
    print(f"[FETCH] Loaded bouquet: {W}x{H} RGBA", flush=True)

    bg_velvet = Image.new("RGBA", (W, H), (24, 15, 22, 255))
    comp_rgb = Image.alpha_composite(bg_velvet, src_rgba).convert("RGB")
    comp_arr = np.asarray(comp_rgb)

    # Exact measured boxes & centers from bouquet_grid.png (796x934)
    PEONY_SPECS = [
        {"id": 0,  "box": [0.355, 0.068, 0.535, 0.165], "nx": 0.440, "ny": 0.112, "color": "rose",  "inBase": False, "label": "top-back rose"},
        {"id": 1,  "box": [0.172, 0.125, 0.332, 0.252], "nx": 0.252, "ny": 0.188, "color": "ivory", "inBase": False, "label": "upper-left ivory"},
        {"id": 2,  "box": [0.432, 0.115, 0.628, 0.228], "nx": 0.525, "ny": 0.170, "color": "ivory", "inBase": True,  "label": "upper-center ivory"},
        {"id": 3,  "box": [0.244, 0.170, 0.466, 0.328], "nx": 0.355, "ny": 0.248, "color": "blush", "inBase": True,  "label": "upper-left blush"},
        {"id": 4,  "box": [0.576, 0.174, 0.758, 0.305], "nx": 0.665, "ny": 0.242, "color": "rose",  "inBase": True,  "label": "upper-right rose"},
        {"id": 5,  "box": [0.730, 0.148, 0.880, 0.275], "nx": 0.805, "ny": 0.212, "color": "ivory", "inBase": False, "label": "far-right ivory"},
        {"id": 6,  "box": [0.415, 0.236, 0.632, 0.400], "nx": 0.520, "ny": 0.316, "color": "ivory", "inBase": True,  "label": "center hero ivory"},
        {"id": 7,  "box": [0.164, 0.312, 0.312, 0.488], "nx": 0.242, "ny": 0.402, "color": "coral", "inBase": True,  "label": "mid-left coral"},
        {"id": 8,  "box": [0.294, 0.340, 0.518, 0.535], "nx": 0.405, "ny": 0.438, "color": "blush", "inBase": True,  "label": "lower-left blush"},
        {"id": 9,  "box": [0.525, 0.348, 0.732, 0.534], "nx": 0.628, "ny": 0.442, "color": "coral", "inBase": True,  "label": "lower-right coral"},
        {"id": 10, "box": [0.658, 0.290, 0.742, 0.360], "nx": 0.700, "ny": 0.325, "color": "blush", "inBase": True,  "label": "right bud"},
        {"id": 11, "box": [0.715, 0.314, 0.858, 0.476], "nx": 0.788, "ny": 0.398, "color": "blush", "inBase": False, "label": "far-right blush"},
    ]

    # ------------------------------------------------------------------
    # STAGE 1: Depth-Anything-V2-Large 3D Depth Map
    # ------------------------------------------------------------------
    t0 = time.time()
    print("\n[STAGE 1] Running Depth-Anything-V2-Large...", flush=True)
    from transformers import pipeline as hf_pipeline
    depth_pipe = hf_pipeline(
        task="depth-estimation",
        model="depth-anything/Depth-Anything-V2-Large-hf",
        device=0,
        torch_dtype=torch.float16,
    )
    depth_res = depth_pipe(comp_rgb)
    depth_img = depth_res["depth"].resize((W, H), Image.BICUBIC)
    d_raw = np.asarray(depth_img, dtype=np.float32)

    valid_fg = src_alpha > 30
    d_min = float(np.percentile(d_raw[valid_fg], 2))
    d_max = float(np.percentile(d_raw[valid_fg], 98))
    d_norm = np.clip((d_raw - d_min) / max(1e-5, d_max - d_min), 0.0, 1.0)
    d_u8 = (d_norm * 255.0).astype(np.uint8)
    d_u8[~valid_fg] = 0
    depth_path = os.path.join(OUT_DIR, "bouquet_depth.webp")
    Image.fromarray(d_u8, mode="L").save(depth_path, "WEBP", quality=92)
    print(f"[STAGE 1] Saved {depth_path} in {time.time()-t0:.1f}s", flush=True)

    del depth_pipe, depth_res
    clear_gpu()

    # ------------------------------------------------------------------
    # STAGE 2: Box-Prompted SAM-ViT-Huge (NO negative pts + fill_holes!)
    # ------------------------------------------------------------------
    t0 = time.time()
    print("\n[STAGE 2] Running box-prompted SAM-ViT-Huge for 12 peonies...", flush=True)
    from transformers import SamModel, SamProcessor
    sam_model = SamModel.from_pretrained(
        "facebook/sam-vit-huge", torch_dtype=torch.float16
    ).to("cuda")
    sam_proc = SamProcessor.from_pretrained("facebook/sam-vit-huge")

    peony_records = []
    peony_masks = {}

    for spec in PEONY_SPECS:
        idx = spec["id"]
        bx0, by0, bx1, by1 = [
            spec["box"][0] * W,
            spec["box"][1] * H,
            spec["box"][2] * W,
            spec["box"][3] * H,
        ]
        cx = int(spec["nx"] * W)
        cy = int(spec["ny"] * H)

        inputs = sam_proc(
            comp_rgb,
            input_boxes=[[[bx0, by0, bx1, by1]]],
            input_points=[[[[cx, cy]]]],
            input_labels=[[[1]]],
            return_tensors="pt",
        ).to("cuda")
        inputs = {
            k: (v.to(torch.float16) if torch.is_floating_point(v) else v)
            for k, v in inputs.items()
        }

        with torch.no_grad():
            outputs = sam_model(**inputs, multimask_output=True)

        masks_t = sam_proc.image_processor.post_process_masks(
            outputs.pred_masks.cpu().float(),
            inputs["original_sizes"].cpu(),
            inputs["reshaped_input_sizes"].cpu(),
        )[0][0].numpy()
        scores = outputs.iou_scores.cpu().float().numpy()[0][0]

        # Padded box clip (+6px)
        cx0 = max(0, int(bx0) - 6)
        cy0 = max(0, int(by0) - 6)
        cx1 = min(W, int(bx1) + 6)
        cy1 = min(H, int(by1) + 6)
        box_clip = np.zeros((H, W), dtype=bool)
        box_clip[cy0:cy1, cx0:cx1] = True
        box_area = float(max(1, (cx1 - cx0) * (cy1 - cy0)))

        best_mask = None
        best_rank = -1e9
        for m_i in range(masks_t.shape[0]):
            cand = (masks_t[m_i] > 0.5) & box_clip & (src_alpha > 20)
            fill_frac = float(cand.sum()) / box_area
            iou_s = float(scores[m_i])
            if 0.32 <= fill_frac <= 0.94:
                rank = iou_s * 0.6 + fill_frac * 0.4
                if rank > best_rank:
                    best_rank = rank
                    best_mask = cand

        if best_mask is None:
            m_best = int(np.argmax(scores))
            best_mask = (masks_t[m_best] > 0.5) & box_clip & (src_alpha > 20)

        m_bool = best_mask.copy()
        m_u8 = m_bool.astype(np.uint8) * 255

        # Keep only the connected component containing (cx, cy), or largest component
        num_lbl, lbl_map, stats, _ = cv2.connectedComponentsWithStats(m_u8, connectivity=8)
        if num_lbl > 1:
            t_lbl = lbl_map[min(H - 1, max(0, cy)), min(W - 1, max(0, cx))]
            if t_lbl == 0 or stats[t_lbl, cv2.CC_STAT_AREA] < 0.25 * stats[1:, cv2.CC_STAT_AREA].max():
                t_lbl = int(np.argmax(stats[1:, cv2.CC_STAT_AREA])) + 1
            m_bool = (lbl_map == t_lbl)

        # Fill ALL interior holes cleanly + morphological close + 1.2px AA feather
        m_bool = binary_fill_holes(m_bool)
        kern = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        m_u8 = cv2.morphologyEx(m_bool.astype(np.uint8) * 255, cv2.MORPH_CLOSE, kern)
        m_u8 = (binary_fill_holes(m_u8 > 127)).astype(np.uint8) * 255
        m_u8 = np.minimum(m_u8, src_alpha)

        m_aa = np.asarray(
            Image.fromarray(m_u8, mode="L").filter(ImageFilter.GaussianBlur(radius=1.2)),
            dtype=np.uint8,
        )
        # Preserve interior solid opacity so zero translucency holes ever appear
        m_aa = np.where(m_u8 > 200, 255, m_aa)
        m_aa = np.minimum(m_aa, src_alpha)

        ys, xs = np.where(m_aa > 12)
        pad = 6
        x0 = max(0, int(xs.min()) - pad)
        y0 = max(0, int(ys.min()) - pad)
        x1 = min(W, int(xs.max()) + pad + 1)
        y1 = min(H, int(ys.max()) + pad + 1)
        bw, bh = x1 - x0, y1 - y0

        sp_arr = np.zeros((bh, bw, 4), dtype=np.uint8)
        sp_arr[:, :, :3] = src_arr[y0:y1, x0:x1, :3]
        sp_arr[:, :, 3] = m_aa[y0:y1, x0:x1]

        fname = f"peony_{idx:02d}.webp"
        Image.fromarray(sp_arr, mode="RGBA").save(
            os.path.join(PEONY_DIR, fname), "WEBP", quality=92
        )

        core_bool = m_u8 > 127
        mean_z = float(d_norm[core_bool].mean()) if core_bool.any() else 0.5
        nr_real = max(bw, bh) / (2.0 * W)
        fill_pct = 100.0 * float(core_bool.sum()) / box_area
        peony_masks[idx] = m_u8
        peony_records.append({
            "id": idx,
            "file": f"peonies/{fname}",
            "color": spec["color"],
            "nx": round((x0 + bw * 0.5) / W, 4),
            "ny": round((y0 + bh * 0.5) / H, 4),
            "nr": round(nr_real, 4),
            "z": round(mean_z, 4),
            "bbox": [x0, y0, bw, bh],
            "inBase": spec["inBase"],
        })
        print(
            f"  [PEONY {idx:02d}] {spec['label']:18s} fill={fill_pct:4.1f}% area={int(core_bool.sum()):5d}px z={mean_z:.3f} bbox=[{x0},{y0},{bw},{bh}]",
            flush=True,
        )

    peony_records.sort(key=lambda r: r["z"])
    print(f"[STAGE 2] Extracted {len(peony_records)}/12 peonies in {time.time()-t0:.1f}s", flush=True)

    del sam_model, sam_proc
    clear_gpu()

    # ------------------------------------------------------------------
    # STAGE 3: Clean Foliage-Backed Base Layer (RealVisXL_V4.0_inpainting)
    # ------------------------------------------------------------------
    t0 = time.time()
    print("\n[STAGE 3] Inpainting foliage backing behind 8 solid front/mid peonies...", flush=True)
    from diffusers import (
        DPMSolverMultistepScheduler,
        StableDiffusionXLImg2ImgPipeline,
        StableDiffusionXLInpaintPipeline,
    )

    union_mask = np.zeros((H, W), dtype=np.uint8)
    for spec in PEONY_SPECS:
        if spec["inBase"] and spec["id"] in peony_masks:
            union_mask = np.maximum(union_mask, peony_masks[spec["id"]])

    dil_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))
    union_dil = cv2.dilate(union_mask, dil_k, iterations=1)
    union_dil = np.where(src_alpha > 20, union_dil, 0).astype(np.uint8)

    inpaint_pipe = StableDiffusionXLInpaintPipeline.from_pretrained(
        "OzzyGT/RealVisXL_V4.0_inpainting",
        torch_dtype=torch.float16,
        variant="fp16",
        use_safetensors=True,
    ).to("cuda")
    inpaint_pipe.scheduler = DPMSolverMultistepScheduler.from_config(
        inpaint_pipe.scheduler.config, use_karras_sigmas=True
    )

    W8 = (W // 8) * 8
    H8 = (H // 8) * 8
    init_in = comp_rgb.resize((W8, H8), Image.BICUBIC)
    mask_in = Image.fromarray(union_dil, mode="L").resize((W8, H8), Image.NEAREST)

    gen_base = torch.Generator(device="cuda").manual_seed(4207)
    base_res = inpaint_pipe(
        prompt=(
            "lush dark green peony leaves, eucalyptus stems, baby's breath gypsophila, "
            "deep natural botanical foliage shadow inside a luxury floral bouquet, "
            "photorealistic, matching studio lighting"
        ),
        negative_prompt=(
            "pink flower, white peony, red bloom, coral flower, rose, petal, hand, ribbon, paper, text, watermark, blurry, plastic"
        ),
        image=init_in,
        mask_image=mask_in,
        width=W8,
        height=H8,
        num_inference_steps=34,
        guidance_scale=7.5,
        strength=0.88,
        generator=gen_base,
    ).images[0].resize((W, H), Image.BICUBIC)

    base_rgb = np.asarray(base_res, dtype=np.float32)
    soft_m = np.asarray(
        Image.fromarray(union_dil, mode="L").filter(ImageFilter.GaussianBlur(radius=3.5)),
        dtype=np.float32,
    ) / 255.0
    blended_rgb = (
        base_rgb * soft_m[:, :, None] + src_arr[:, :, :3].astype(np.float32) * (1.0 - soft_m[:, :, None])
    ).clip(0, 255).astype(np.uint8)
    base_rgba = np.dstack([blended_rgb, src_alpha])
    base_img = Image.fromarray(base_rgba, mode="RGBA")
    base_path = os.path.join(OUT_DIR, "bouquet_base.webp")
    base_img.save(base_path, "WEBP", quality=92)
    print(f"[STAGE 3] Saved {base_path} in {time.time()-t0:.1f}s", flush=True)

    del inpaint_pipe
    clear_gpu()

    # ------------------------------------------------------------------
    # STAGE 4: 12 TRUE Single Detached Petals via Img2Img Silhouette Guides
    # ------------------------------------------------------------------
    t0 = time.time()
    print("\n[STAGE 4a] Generating 12 TRUE single loose petals via Img2Img guides...", flush=True)
    try:
        i2i_pipe = StableDiffusionXLImg2ImgPipeline.from_pretrained(
            "SG161222/RealVisXL_V4.0",
            torch_dtype=torch.float16,
            variant="fp16",
            use_safetensors=True,
        ).to("cuda")
    except OSError:
        i2i_pipe = StableDiffusionXLImg2ImgPipeline.from_pretrained(
            "SG161222/RealVisXL_V4.0",
            torch_dtype=torch.float16,
            use_safetensors=True,
        ).to("cuda")
    i2i_pipe.scheduler = DPMSolverMultistepScheduler.from_config(
        i2i_pipe.scheduler.config, use_karras_sigmas=True
    )

    PETAL_SPECS = [
        ("blush", 1101, "extreme macro studio photograph of ONE single loose detached blush pastel pink flower petal lying flat on pure solid bright white background, delicate translucent silky tissue texture, fine radiating botanical veins, softly curled thin ruffled edge, minimalist botanical specimen"),
        ("blush", 1102, "extreme macro studio photograph of ONE single loose detached soft baby pink curved petal lying flat on pure solid bright white background, pale cream base, translucent delicate silky veins, thin wavy outer margin, minimalist botanical specimen"),
        ("blush", 1103, "extreme macro studio photograph of ONE single loose detached pale blush heart-notched flower petal lying flat on pure solid bright white background, delicate translucent papery silk surface, subtle natural fold, minimalist botanical specimen"),
        ("blush", 1104, "extreme macro studio photograph of ONE single loose detached powder pink flower petal lying flat on pure solid bright white background, gracefully curled outer edge, soft glowing backlit translucency, minimalist botanical specimen"),
        ("ivory", 2101, "extreme macro studio photograph of ONE single loose detached creamy ivory white flower petal lying flat on clean neutral gray studio background, warm pale butter base claw, delicate translucent silky veins, softly ruffled thin edge, minimalist botanical specimen"),
        ("ivory", 2102, "extreme macro studio photograph of ONE single loose detached champagne ivory off-white petal lying flat on clean neutral gray studio background, whisper of soft blush along ruffled rim, crisp silky botanical texture, minimalist specimen"),
        ("ivory", 2103, "extreme macro studio photograph of ONE single loose detached silky pearl-white flower petal lying flat on clean neutral gray studio background, natural gentle curl, ultra fine translucent veins, minimalist botanical specimen"),
        ("rose",  3101, "extreme macro studio photograph of ONE single loose detached deep dusty rose pink flower petal lying flat on pure solid bright white background, rich velvety rose base fading to soft lighter ruffled edge, fine translucent veins, minimalist specimen"),
        ("rose",  3102, "extreme macro studio photograph of ONE single loose detached muted antique rose flower petal lying flat on pure solid bright white background, delicately curled silky tissue margin, subtle organic translucency, minimalist botanical specimen"),
        ("rose",  3103, "extreme macro studio photograph of ONE single loose detached warm raspberry-rose flower petal lying flat on pure solid bright white background, thin ruffled wavy rim, layered gradient color, fine radiating veins, minimalist specimen"),
        ("coral", 4101, "extreme macro studio photograph of ONE single loose detached luminous coral-peach sunset flower petal lying flat on pure solid bright white background, warm apricot base transitioning to soft salmon-pink ruffled edge, delicate translucent silk veins"),
        ("coral", 4102, "extreme macro studio photograph of ONE single loose detached soft coral blush flower petal lying flat on pure solid bright white background, delicate cupped curl with golden-peach thin edge, fine backlit tissue veins, minimalist specimen"),
    ]
    PETAL_NEG = (
        "whole flower, full bloom, rosette, concentric layers, flower center, stamens, pollen, "
        "multiple petals, pile of petals, bouquet, stem, green leaf, bud, vase, cropped edge, "
        "text, watermark, painting, illustration, cartoon, 3d render"
    )

    raw_petals = []
    guide_thumbs = []
    for i, (color, seed, prompt) in enumerate(PETAL_SPECS):
        guide = make_petal_guide(i, color, size=768)
        guide_thumbs.append(guide)
        gen = torch.Generator(device="cuda").manual_seed(seed)
        im = i2i_pipe(
            prompt=prompt,
            negative_prompt=PETAL_NEG,
            image=guide,
            strength=0.66,
            num_inference_steps=32,
            guidance_scale=6.5,
            generator=gen,
        ).images[0]
        raw_petals.append((i, color, im))
        print(f"  [PETAL RAW {i:02d}/11] {color} generated", flush=True)

    del i2i_pipe
    clear_gpu()

    print("\n[STAGE 4b] Cutting clean alpha mattes with BiRefNet_HR...", flush=True)
    from transformers import AutoModelForImageSegmentation
    biref = AutoModelForImageSegmentation.from_pretrained(
        "ZhengPeng7/BiRefNet_HR",
        trust_remote_code=True,
        torch_dtype=torch.float16,
    ).to("cuda").eval()

    tf_biref = transforms.Compose([
        transforms.Resize((1024, 1024)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    petal_records = []
    petal_rgba_list = []

    for i, color, im in raw_petals:
        rw, rh = im.size
        inp = tf_biref(im).unsqueeze(0).to("cuda", dtype=torch.float16)
        with torch.no_grad():
            preds = biref(inp)[-1].sigmoid().cpu().float()
        matte = preds[0, 0].numpy()
        matte_u8 = (np.clip(matte, 0.0, 1.0) * 255.0).astype(np.uint8)
        matte_u8 = cv2.resize(matte_u8, (rw, rh), interpolation=cv2.INTER_CUBIC)

        bin_m = matte_u8 > 80
        num_lbl, lbl_map, stats, _ = cv2.connectedComponentsWithStats(bin_m.astype(np.uint8), connectivity=8)
        if num_lbl > 1:
            areas = stats[1:, cv2.CC_STAT_AREA]
            big_lbl = int(np.argmax(areas)) + 1
            keep_m = binary_fill_holes(lbl_map == big_lbl).astype(np.uint8)
            keep_dil = cv2.dilate(keep_m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
            matte_u8 = np.where(keep_dil > 0, matte_u8, 0).astype(np.uint8)
            # Fill tiny pinholes strictly inside petal core
            filled = binary_fill_holes(matte_u8 > 140)
            matte_u8 = np.where(filled, np.maximum(matte_u8, 255), matte_u8).astype(np.uint8)

        ys, xs = np.where(matte_u8 > 14)
        if len(xs) == 0:
            x0, y0, x1, y1 = 0, 0, rw, rh
        else:
            x0, x1 = int(xs.min()), int(xs.max()) + 1
            y0, y1 = int(ys.min()), int(ys.max()) + 1

        pw, ph = x1 - x0, y1 - y0
        side = int(max(pw, ph) * 1.20)
        sq = np.zeros((side, side, 4), dtype=np.uint8)
        ox = (side - pw) // 2
        oy = (side - ph) // 2
        sq[oy:oy + ph, ox:ox + pw, :3] = np.asarray(im)[y0:y1, x0:x1, :3]
        sq[oy:oy + ph, ox:ox + pw, 3] = matte_u8[y0:y1, x0:x1]

        petal_img = Image.fromarray(sq, mode="RGBA").resize((192, 192), Image.LANCZOS)
        fname = f"petal_{i:02d}.webp"
        petal_img.save(os.path.join(PETAL_DIR, fname), "WEBP", quality=92)
        petal_rgba_list.append((i, color, petal_img))
        petal_records.append({
            "id": i,
            "file": f"petals/{fname}",
            "color": color,
            "w": 192,
            "h": 192,
        })
        print(f"  [PETAL {i:02d}] {color:6s} -> {fname} (raw crop {pw}x{ph})", flush=True)

    del biref
    clear_gpu()
    print(f"[STAGE 4] Finished 12 single petals in {time.time()-t0:.1f}s", flush=True)

    # ------------------------------------------------------------------
    # STAGE 5: Manifest JSON, 3 High-Res QA Sheets & Download
    # ------------------------------------------------------------------
    manifest = {
        "width": W,
        "height": H,
        "peonies": peony_records,
        "petals": petal_records,
    }
    with open(os.path.join(OUT_DIR, "bouquet_manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    velvet_rgb = (28, 16, 24)
    font = ImageFont.load_default()

    # QA 1: 4x3 grid of all 12 single RGBA petals over dark velvet
    cell_p = 240
    qa_pet = Image.new("RGB", (4 * cell_p, 3 * cell_p), velvet_rgb)
    draw_pet = ImageDraw.Draw(qa_pet)
    for idx, (pid, col, p_im) in enumerate(petal_rgba_list):
        gx, gy = (idx % 4) * cell_p, (idx // 4) * cell_p
        tile = Image.new("RGBA", (cell_p, cell_p), velvet_rgb + (255,))
        tile.alpha_composite(p_im, ((cell_p - 192) // 2, (cell_p - 192) // 2 + 6))
        qa_pet.paste(tile.convert("RGB"), (gx, gy))
        draw_pet.rectangle([gx + 6, gy + 6, gx + 132, gy + 24], fill=(15, 8, 12))
        draw_pet.text((gx + 12, gy + 10), f"petal_{pid:02d} ({col})", fill=(255, 232, 214), font=font)
    qa_pet.save(os.path.join(OUT_DIR, "qa_petals_12up.png"))

    # QA 2: 4x3 grid of SAM peonies + color-coded mask overlay
    cell_s = 220
    grid_w, grid_h = 4 * cell_s, 3 * cell_s
    ov_w = int(W * (grid_h / H))
    qa_sam = Image.new("RGB", (grid_w + ov_w + 16, grid_h), velvet_rgb)
    draw_sam = ImageDraw.Draw(qa_sam)

    overlay_arr = comp_arr.copy().astype(np.float32)
    palette_rgb = [
        (255, 110, 150), (255, 215, 130), (140, 225, 255), (175, 255, 170),
        (255, 150, 100), (215, 155, 255), (255, 240, 175), (255, 100, 100),
        (120, 255, 220), (255, 185, 220), (190, 220, 255), (245, 195, 135),
    ]
    for idx_ord, rec in enumerate(sorted(peony_records, key=lambda r: r["id"])):
        pid = rec["id"]
        sp = Image.open(os.path.join(OUT_DIR, rec["file"])).convert("RGBA")
        gx, gy = (idx_ord % 4) * cell_s, (idx_ord // 4) * cell_s
        sp_fit = sp.copy()
        sp_fit.thumbnail((cell_s - 24, cell_s - 34), Image.LANCZOS)
        tile = Image.new("RGBA", (cell_s, cell_s), velvet_rgb + (255,))
        tile.alpha_composite(sp_fit, ((cell_s - sp_fit.width) // 2, (cell_s - sp_fit.height) // 2 + 10))
        qa_sam.paste(tile.convert("RGB"), (gx, gy))
        col = palette_rgb[pid % len(palette_rgb)]
        draw_sam.rectangle([gx + 4, gy + 4, gx + 158, gy + 22], fill=(15, 8, 12))
        draw_sam.text((gx + 8, gy + 8), f"p{pid:02d} {rec['color']} z={rec['z']:.2f}", fill=col, font=font)
        if pid in peony_masks:
            m_b = peony_masks[pid] > 127
            overlay_arr[m_b] = overlay_arr[m_b] * 0.54 + np.array(col, dtype=np.float32) * 0.46

    ov_img = Image.fromarray(overlay_arr.clip(0, 255).astype(np.uint8), mode="RGB").resize(
        (ov_w, grid_h), Image.BICUBIC
    )
    qa_sam.paste(ov_img, (grid_w + 16, 0))
    draw_sam.rectangle([grid_w + 22, 6, grid_w + 250, 24], fill=(15, 8, 12))
    draw_sam.text((grid_w + 28, 10), "SAM V2 Box Mask Overlay (12)", fill=(255, 232, 214), font=font)
    qa_sam.save(os.path.join(OUT_DIR, "qa_sam_peonies.png"))

    # QA 3: 4-up horizontal layers comparison
    recomp = base_img.copy()
    for rec in peony_records:
        sp = Image.open(os.path.join(OUT_DIR, rec["file"])).convert("RGBA")
        x0, y0, _, _ = rec["bbox"]
        recomp.alpha_composite(sp, (x0, y0))

    panels = [
        ("1. Original", comp_rgb),
        ("2. Depth-Anything-V2", Image.fromarray(d_u8, mode="L").convert("RGB")),
        ("3. Inpainted Foliage Base", Image.alpha_composite(bg_velvet, base_img).convert("RGB")),
        ("4. Recomposed (Base+12)", Image.alpha_composite(bg_velvet, recomp).convert("RGB")),
    ]
    pw_q, ph_q = 380, int(H * (380 / W))
    qa_lay = Image.new("RGB", (4 * pw_q + 24, ph_q + 30), (14, 9, 13))
    draw_lay = ImageDraw.Draw(qa_lay)
    for pi, (title, pim) in enumerate(panels):
        px = pi * (pw_q + 8)
        qa_lay.paste(pim.resize((pw_q, ph_q), Image.BICUBIC), (px, 26))
        draw_lay.text((px + 8, 6), title, fill=(255, 232, 214), font=font)
    qa_lay.save(os.path.join(OUT_DIR, "qa_layers_compare.png"))

    # Pack ZIP
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for root, _, files in os.walk(OUT_DIR):
            for fn in sorted(files):
                fp = os.path.join(root, fn)
                arc = os.path.relpath(fp, OUT_DIR).replace("\\", "/")
                zf.write(fp, arc)

    zip_bytes = os.path.getsize(ZIP_PATH)
    print(f"\n[DONE] Packed {ZIP_PATH} ({zip_bytes:,} bytes) in {time.time()-t_all:.1f}s!", flush=True)
    with zipfile.ZipFile(ZIP_PATH) as zf:
        print(f"[DONE] Zip file count: {len(zf.namelist())}", flush=True)

    try:
        from google.colab import files
        files.download(ZIP_PATH)
        print("[DOWNLOAD] Triggered google.colab.files.download()", flush=True)
    except Exception as e:
        print(f"[DOWNLOAD] Skipped Colab download helper: {e}", flush=True)


if __name__ == "__main__":
    main()
