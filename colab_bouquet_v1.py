# Colab GPU Overhaul Pipeline for "Melike'm e" Peony Bouquet (V1)
# Stages:
#   1) Depth-Anything-V2-Large 3D depth map (bouquet_depth.webp)
#   2) SAM-ViT-Huge segmentation of 12 individual peony blooms (peonies/peony_00..11.webp)
#   3) RealVisXL V4.0 Inpainting clean foliage-backed base layer (bouquet_base.webp)
#   4) RealVisXL V4.0 + BiRefNet_HR 12 photorealistic macro peony petals (petals/petal_00..11.webp)
#   5) Manifest JSON + 3 high-res QA sheets + /content/bouquet_overhaul_v1.zip download

import gc
import json
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/bouquet_out"
PEONY_DIR = os.path.join(OUT_DIR, "peonies")
PETAL_DIR = os.path.join(OUT_DIR, "petals")
SRC_PATH = "/content/bouquet_src.webp"
ZIP_PATH = "/content/bouquet_overhaul_v1.zip"
BOUQUET_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/bouquet.webp"


def ensure_deps():
    pkgs = {
        "diffusers": "diffusers>=0.30.0",
        "transformers": "transformers>=4.44.0",
        "accelerate": "accelerate>=0.33.0",
        "safetensors": "safetensors",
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


def main():
    t_all = time.time()
    ensure_deps()

    import cv2
    import numpy as np
    import torch
    from PIL import Image, ImageDraw, ImageFilter, ImageFont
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

    # Fetch original bouquet RGBA
    print(f"[FETCH] Downloading {BOUQUET_URL} -> {SRC_PATH}", flush=True)
    urllib.request.urlretrieve(BOUQUET_URL, SRC_PATH)
    src_rgba = Image.open(SRC_PATH).convert("RGBA")
    W, H = src_rgba.size
    src_arr = np.asarray(src_rgba)
    src_alpha = src_arr[:, :, 3]
    print(f"[FETCH] Loaded bouquet: {W}x{H} RGBA", flush=True)

    # Composite onto dark velvet for depth/SAM/inpainting vision models
    bg_velvet = Image.new("RGBA", (W, H), (24, 15, 22, 255))
    comp_rgb = Image.alpha_composite(bg_velvet, src_rgba).convert("RGB")
    comp_arr = np.asarray(comp_rgb)

    # Exact coordinates for all 12 real peonies in assets/bouquet.webp
    PEONY_SPECS = [
        {"id": 0,  "nx": 0.44, "ny": 0.12, "nr": 0.095, "color": "rose",  "label": "top-back rose"},
        {"id": 1,  "nx": 0.25, "ny": 0.19, "nr": 0.095, "color": "ivory", "label": "upper-left tilted ivory"},
        {"id": 2,  "nx": 0.52, "ny": 0.17, "nr": 0.105, "color": "ivory", "label": "upper-center ivory"},
        {"id": 3,  "nx": 0.35, "ny": 0.25, "nr": 0.115, "color": "blush", "label": "upper-left big blush"},
        {"id": 4,  "nx": 0.66, "ny": 0.24, "nr": 0.100, "color": "rose",  "label": "upper-right deep rose"},
        {"id": 5,  "nx": 0.80, "ny": 0.21, "nr": 0.090, "color": "ivory", "label": "far-right tilted ivory"},
        {"id": 6,  "nx": 0.52, "ny": 0.31, "nr": 0.115, "color": "ivory", "label": "center hero ivory"},
        {"id": 7,  "nx": 0.23, "ny": 0.39, "nr": 0.100, "color": "coral", "label": "mid-left coral-pink"},
        {"id": 8,  "nx": 0.40, "ny": 0.44, "nr": 0.125, "color": "blush", "label": "lower-left hero blush"},
        {"id": 9,  "nx": 0.63, "ny": 0.44, "nr": 0.115, "color": "coral", "label": "lower-right hero coral"},
        {"id": 10, "nx": 0.70, "ny": 0.33, "nr": 0.060, "color": "blush", "label": "right bud"},
        {"id": 11, "nx": 0.78, "ny": 0.40, "nr": 0.095, "color": "blush", "label": "far-right pale blush"},
    ]
    INBASE_IDS = {2, 3, 4, 6, 7, 8, 9, 10}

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
    # STAGE 2: SAM-ViT-Huge Individual Peony Segmentation
    # ------------------------------------------------------------------
    t0 = time.time()
    print("\n[STAGE 2] Running SAM-ViT-Huge for 12 peonies...", flush=True)
    from transformers import SamModel, SamProcessor
    sam_model = SamModel.from_pretrained(
        "facebook/sam-vit-huge", torch_dtype=torch.float16
    ).to("cuda")
    sam_proc = SamProcessor.from_pretrained("facebook/sam-vit-huge")

    centers_px = [(int(s["nx"] * W), int(s["ny"] * H)) for s in PEONY_SPECS]
    corners_px = [(8, 8), (W - 8, 8), (8, H - 8), (W - 8, H - 8)]
    yy, xx = np.mgrid[0:H, 0:W]

    peony_records = []
    peony_masks = {}

    for idx, spec in enumerate(PEONY_SPECS):
        cx, cy = centers_px[idx]
        neg_pts = [centers_px[j] for j in range(len(PEONY_SPECS)) if j != idx] + corners_px
        pts = [[cx, cy]] + [[p[0], p[1]] for p in neg_pts]
        labels = [1] + [0] * len(neg_pts)

        inputs = sam_proc(
            comp_rgb,
            input_points=[[pts]],
            input_labels=[[labels]],
            return_tensors="pt",
        ).to("cuda")
        # Match float16 only for floating tensors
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

        img_area = float(W * H)
        rad_px = spec["nr"] * 1.60 * W
        rad_cap = ((xx - cx) ** 2 + (yy - cy) ** 2) <= (rad_px ** 2)

        best_mask = None
        best_score = -1.0
        for m_i in range(masks_t.shape[0]):
            cand = (masks_t[m_i] > 0.5) & rad_cap & (src_alpha > 20)
            area_frac = cand.sum() / img_area
            if 0.002 <= area_frac <= 0.095:
                s = float(scores[m_i])
                if s > best_score:
                    best_score = s
                    best_mask = cand

        if best_mask is None:
            # Fallback to highest IoU mask clipped by soft radius
            m_best = int(np.argmax(scores))
            best_mask = (masks_t[m_best] > 0.5) & rad_cap & (src_alpha > 20)
            if best_mask.sum() < 250:
                best_mask = (((xx - cx) ** 2 + (yy - cy) ** 2) <= (spec["nr"] * 1.05 * W) ** 2) & (src_alpha > 20)

        m_u8 = (best_mask.astype(np.uint8)) * 255
        # Keep only the connected component containing (cx, cy), or the largest component
        num_lbl, lbl_map, stats, _ = cv2.connectedComponentsWithStats(m_u8, connectivity=8)
        if num_lbl > 1:
            target_lbl = lbl_map[min(H - 1, max(0, cy)), min(W - 1, max(0, cx))]
            if target_lbl == 0:
                areas = stats[1:, cv2.CC_STAT_AREA]
                target_lbl = int(np.argmax(areas)) + 1
            m_u8 = np.where(lbl_map == target_lbl, 255, 0).astype(np.uint8)

        # Gentle morphological close + 1.2px Gaussian anti-alias
        kern = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        m_u8 = cv2.morphologyEx(m_u8, cv2.MORPH_CLOSE, kern)
        m_u8 = np.minimum(m_u8, src_alpha)
        m_aa = np.asarray(
            Image.fromarray(m_u8, mode="L").filter(ImageFilter.GaussianBlur(radius=1.2)),
            dtype=np.uint8,
        )
        # Preserve interior opacity cleanly
        m_aa = np.where(m_u8 == 0, np.minimum(m_aa, 48), m_aa)
        m_aa = np.minimum(m_aa, src_alpha)

        ys, xs = np.where(m_aa > 12)
        if len(xs) == 0:
            print(f"  [WARN] Peony {idx} empty mask, skipping!", flush=True)
            continue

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
        peony_masks[idx] = m_u8
        peony_records.append({
            "id": idx,
            "file": f"peonies/{fname}",
            "color": spec["color"],
            "nx": spec["nx"],
            "ny": spec["ny"],
            "nr": spec["nr"],
            "z": round(mean_z, 4),
            "bbox": [x0, y0, bw, bh],
            "inBase": idx in INBASE_IDS,
        })
        print(
            f"  [PEONY {idx:02d}] {spec['label']:24s} area={int(core_bool.sum()):5d}px z={mean_z:.3f} bbox=[{x0},{y0},{bw},{bh}]",
            flush=True,
        )

    # Sort back-to-front by z
    peony_records.sort(key=lambda r: r["z"])
    print(f"[STAGE 2] Extracted {len(peony_records)}/12 peonies in {time.time()-t0:.1f}s", flush=True)

    del sam_model, sam_proc
    clear_gpu()

    # ------------------------------------------------------------------
    # STAGE 3: Clean Foliage-Backed Base Layer (RealVisXL_V4.0_inpainting)
    # ------------------------------------------------------------------
    t0 = time.time()
    print("\n[STAGE 3] Inpainting foliage backing behind 8 front/mid peonies...", flush=True)
    from diffusers import (
        DPMSolverMultistepScheduler,
        StableDiffusionXLInpaintPipeline,
        StableDiffusionXLPipeline,
    )

    union_mask = np.zeros((H, W), dtype=np.uint8)
    for pid in INBASE_IDS:
        if pid in peony_masks:
            union_mask = np.maximum(union_mask, peony_masks[pid])

    dil_k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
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

    # SDXL prefers multiples of 8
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
            "pink flower, white peony, red bloom, petal, hand, ribbon, paper, text, watermark, blurry, plastic"
        ),
        image=init_in,
        mask_image=mask_in,
        width=W8,
        height=H8,
        num_inference_steps=32,
        guidance_scale=7.0,
        strength=0.82,
        generator=gen_base,
    ).images[0].resize((W, H), Image.BICUBIC)

    # Blend smoothly strictly inside dilated union mask & reapply original bouquet alpha
    base_rgb = np.asarray(base_res, dtype=np.float32)
    soft_m = np.asarray(
        Image.fromarray(union_dil, mode="L").filter(ImageFilter.GaussianBlur(radius=3.0)),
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
    # STAGE 4: 12 Photorealistic Macro Peony Petals (RealVisXL V4.0 + BiRefNet_HR)
    # ------------------------------------------------------------------
    t0 = time.time()
    print("\n[STAGE 4a] Generating 12 macro peony petals with RealVisXL_V4.0...", flush=True)
    try:
        sdxl = StableDiffusionXLPipeline.from_pretrained(
            "SG161222/RealVisXL_V4.0",
            torch_dtype=torch.float16,
            variant="fp16",
            use_safetensors=True,
        ).to("cuda")
    except OSError:
        sdxl = StableDiffusionXLPipeline.from_pretrained(
            "SG161222/RealVisXL_V4.0",
            torch_dtype=torch.float16,
            use_safetensors=True,
        ).to("cuda")
    sdxl.scheduler = DPMSolverMultistepScheduler.from_config(
        sdxl.scheduler.config, use_karras_sigmas=True
    )

    PETAL_PROMPTS = [
        ("blush", 1001, "single detached Sarah Bernhardt blush pastel pink peony petal, soft ruffled outer margin, delicate translucent silk veins, pale cream claw base, flat lay studio macro photography centered on pure solid bright white background"),
        ("blush", 1002, "single detached light blush rose peony petal, gracefully cupped and curled edges, organic velvety texture, luminous backlit translucency, centered on pure solid bright white background, studio macro shot"),
        ("blush", 1003, "single detached baby pink peony flower petal, heart-notched wavy top edge, subtle blush gradient fading to ivory rim, microscopic surface veins, centered isolated on pure white studio background"),
        ("blush", 1004, "single detached soft powder pink peony petal, slight S-curve natural fold, creamy peach-pink base, ultra crisp macro botanical photograph centered on pure solid white background"),
        ("ivory", 2001, "single detached creamy ivory white peony petal, warm pale butter yellow base claw, silky ruffled top edge, translucent delicate botanical veins, centered isolated on pure cool light gray studio background"),
        ("ivory", 2002, "single detached champagne ivory peony petal, softly cupped broad rounded shape, faint blush whisper on rim, ultra realistic macro floral photography, centered on pure light neutral gray background"),
        ("ivory", 2003, "single detached silky off-white peony flower petal, natural folded curve with gentle wavy edge, fine pearl texture and subtle translucent veins, centered isolated on pure light gray studio background"),
        ("rose",  3001, "single detached deep dusty rose pink peony petal, velvety rich magenta-rose base fading to lighter ruffled pink edge, organic macro vein detail, centered isolated on pure solid bright white background"),
        ("rose",  3002, "single detached muted antique rose peony petal, gracefully curled margin, soft translucent silk finish, subtle golden-pink claw base, studio macro photograph centered on pure solid white background"),
        ("rose",  3003, "single detached warm raspberry-rose peony petal, broad wavy cupped silhouette, delicate layered color gradient, crisp botanical macro detail, centered isolated on pure solid bright white background"),
        ("coral", 4001, "single detached luminous coral-peach sunset peony petal, rich apricot-coral base transitioning to warm salmon-pink wavy rim, silky macro texture and fine veins, centered on pure solid white background"),
        ("coral", 4002, "single detached soft coral blush peony petal, delicate cupped curve with ruffled golden-peach edge, glowing translucent macro studio photograph centered on pure solid white background"),
    ]
    PETAL_NEG = (
        "whole flower, bouquet, stem, green leaf, foliage, branch, multiple petals, pile of petals, "
        "vase, table, shadow clutter, hand, water droplet, text, watermark, illustration, cartoon, painting, 3d render"
    )

    raw_petals = []
    for i, (color, seed, prompt) in enumerate(PETAL_PROMPTS):
        gen = torch.Generator(device="cuda").manual_seed(seed)
        im = sdxl(
            prompt=prompt,
            negative_prompt=PETAL_NEG,
            width=768,
            height=768,
            num_inference_steps=30,
            guidance_scale=6.5,
            generator=gen,
        ).images[0]
        raw_petals.append((i, color, im))
        print(f"  [PETAL RAW {i:02d}/11] {color} generated", flush=True)

    del sdxl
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

        # Keep only largest connected component to drop any tiny speck
        bin_m = (matte_u8 > 80).astype(np.uint8)
        num_lbl, lbl_map, stats, _ = cv2.connectedComponentsWithStats(bin_m, connectivity=8)
        if num_lbl > 1:
            areas = stats[1:, cv2.CC_STAT_AREA]
            big_lbl = int(np.argmax(areas)) + 1
            keep_m = (lbl_map == big_lbl).astype(np.uint8)
            keep_dil = cv2.dilate(keep_m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
            matte_u8 = np.where(keep_dil > 0, matte_u8, 0).astype(np.uint8)

        ys, xs = np.where(matte_u8 > 14)
        if len(xs) == 0:
            print(f"  [WARN] Petal {i:02d} BiRefNet matte empty, falling back to full frame!", flush=True)
            x0, y0, x1, y1 = 0, 0, rw, rh
        else:
            x0, x1 = int(xs.min()), int(xs.max()) + 1
            y0, y1 = int(ys.min()), int(ys.max()) + 1

        pw, ph = x1 - x0, y1 - y0
        side = int(max(pw, ph) * 1.20)
        sq = np.zeros((side, side, 4), dtype=np.uint8)
        ox = (side - pw) // 2
        oy = (side - ph) // 2
        rgb_crop = np.asarray(im)[y0:y1, x0:x1, :3]
        a_crop = matte_u8[y0:y1, x0:x1]
        sq[oy:oy + ph, ox:ox + pw, :3] = rgb_crop
        sq[oy:oy + ph, ox:ox + pw, 3] = a_crop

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
    print(f"[STAGE 4] Finished 12 photorealistic petals in {time.time()-t0:.1f}s", flush=True)

    # ------------------------------------------------------------------
    # STAGE 5: Manifest JSON, 3 High-Res QA Sheets & Zip
    # ------------------------------------------------------------------
    manifest = {
        "width": W,
        "height": H,
        "peonies": peony_records,
        "petals": petal_records,
    }
    manifest_path = os.path.join(OUT_DIR, "bouquet_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    velvet_rgb = (28, 16, 24)
    try:
        font = ImageFont.load_default()
    except Exception:
        font = None

    # QA 1: 4x3 grid of all 12 RGBA petals over #1c1018 velvet
    cell_p = 240
    qa_pet = Image.new("RGB", (4 * cell_p, 3 * cell_p), velvet_rgb)
    draw_pet = ImageDraw.Draw(qa_pet)
    for idx, (pid, col, p_im) in enumerate(petal_rgba_list):
        gx, gy = (idx % 4) * cell_p, (idx // 4) * cell_p
        tile = Image.new("RGBA", (cell_p, cell_p), velvet_rgb + (255,))
        tile.alpha_composite(p_im, ((cell_p - 192) // 2, (cell_p - 192) // 2 + 6))
        qa_pet.paste(tile.convert("RGB"), (gx, gy))
        draw_pet.rectangle([gx + 6, gy + 6, gx + 128, gy + 24], fill=(15, 8, 12))
        draw_pet.text((gx + 12, gy + 10), f"petal_{pid:02d} ({col})", fill=(255, 232, 214), font=font)
    qa_pet_path = os.path.join(OUT_DIR, "qa_petals_12up.png")
    qa_pet.save(qa_pet_path)

    # QA 2: 4x3 grid of SAM peonies + side-by-side color-coded mask overlay
    cell_s = 220
    grid_w = 4 * cell_s
    grid_h = 3 * cell_s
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
        tile.alpha_composite(
            sp_fit,
            ((cell_s - sp_fit.width) // 2, (cell_s - sp_fit.height) // 2 + 10),
        )
        qa_sam.paste(tile.convert("RGB"), (gx, gy))
        col = palette_rgb[pid % len(palette_rgb)]
        draw_sam.rectangle([gx + 4, gy + 4, gx + 150, gy + 22], fill=(15, 8, 12))
        draw_sam.text(
            (gx + 8, gy + 8),
            f"p{pid:02d} {rec['color']} z={rec['z']:.2f}",
            fill=col,
            font=font,
        )
        if pid in peony_masks:
            m_b = peony_masks[pid] > 127
            overlay_arr[m_b] = overlay_arr[m_b] * 0.56 + np.array(col, dtype=np.float32) * 0.44

    ov_img = Image.fromarray(overlay_arr.clip(0, 255).astype(np.uint8), mode="RGB").resize(
        (ov_w, grid_h), Image.BICUBIC
    )
    qa_sam.paste(ov_img, (grid_w + 16, 0))
    draw_sam.rectangle([grid_w + 22, 6, grid_w + 230, 24], fill=(15, 8, 12))
    draw_sam.text((grid_w + 28, 10), "SAM 12-Peony Mask Overlay", fill=(255, 232, 214), font=font)
    qa_sam_path = os.path.join(OUT_DIR, "qa_sam_peonies.png")
    qa_sam.save(qa_sam_path)

    # QA 3: 4-up horizontal layers comparison
    recomp = base_img.copy()
    for rec in peony_records:
        sp = Image.open(os.path.join(OUT_DIR, rec["file"])).convert("RGBA")
        x0, y0, _, _ = rec["bbox"]
        recomp.alpha_composite(sp, (x0, y0))

    panels = [
        ("1. Original", comp_rgb),
        ("2. Depth-Anything-V2", Image.fromarray(d_u8, mode="L").convert("RGB")),
        ("3. Inpainted Base", Image.alpha_composite(bg_velvet, base_img).convert("RGB")),
        ("4. Recomposed (Base+12)", Image.alpha_composite(bg_velvet, recomp).convert("RGB")),
    ]
    pw_q, ph_q = 380, int(H * (380 / W))
    qa_lay = Image.new("RGB", (4 * pw_q + 24, ph_q + 30), (14, 9, 13))
    draw_lay = ImageDraw.Draw(qa_lay)
    for pi, (title, pim) in enumerate(panels):
        px = pi * (pw_q + 8)
        qa_lay.paste(pim.resize((pw_q, ph_q), Image.BICUBIC), (px, 26))
        draw_lay.text((px + 8, 6), title, fill=(255, 232, 214), font=font)
    qa_lay_path = os.path.join(OUT_DIR, "qa_layers_compare.png")
    qa_lay.save(qa_lay_path)

    # Pack everything into ZIP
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

    # Trigger browser download in Colab
    try:
        from google.colab import files
        files.download(ZIP_PATH)
        print("[DOWNLOAD] Triggered google.colab.files.download()", flush=True)
    except Exception as e:
        print(f"[DOWNLOAD] Skipped Colab download helper: {e}", flush=True)


if __name__ == "__main__":
    main()
