# Colab L4 GPU Pipeline for "Ahmet'i Döv" — Hair-Pulling ("Saç Baş Yolma") Pack (V1)
# Auto-downloads Ahmet's live idle.webp + landmarks.json from GitHub (ZERO manual uploads!)
# Generates:
#   1) hair-messy-1.webp & hair-messy-2.webp (RealVisXL_V4.0_inpainting fp16 + BiRefNet_HR)
#      — progressive disheveled/spiky pulled-hair states preserving Ahmet's exact face & shirt
#   2) fx-hair-tuft-1.webp & fx-hair-tuft-2.webp (RealVisXL_V4.0 img2img + BiRefNet_HR)
#      — photorealistic loose dark-brown hair clumps that rip out on hard yanks
#   3) hair-up.webp, hair-left.webp, hair-right.webp, hair-yank.webp (LivePortrait + BiRefNet_HR)
#      — real grimacing/squinting hair-pull facial expressions aligned 1:1 with idle.webp
#   4) qa_hair_v1.png + ahmet_hair_v1.zip (auto-downloaded)

import gc
import json
import math
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/hair_out_v1"
ZIP_PATH = "/content/ahmet_hair_v1.zip"
IDLE_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/ahmet/idle.webp"
LMK_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/ahmet/landmarks.json"
IDLE_PATH = "/content/ahmet_idle.webp"
LMK_PATH = "/content/ahmet_landmarks.json"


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
        print("Installing:", missing)
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-q", *missing])


ensure_deps()

import cv2
import numpy as np
import torch
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from torchvision import transforms
from transformers import AutoModelForImageSegmentation
from diffusers import AutoPipelineForInpainting, AutoPipelineForImage2Image

os.makedirs(OUT_DIR, exist_ok=True)
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32
print(f"Device: {DEVICE} | GPU: {torch.cuda.get_device_name(0) if DEVICE == 'cuda' else 'CPU'}")


def download_inputs():
    print("Downloading Ahmet idle.webp & landmarks.json from GitHub...")
    urllib.request.urlretrieve(IDLE_URL, IDLE_PATH)
    urllib.request.urlretrieve(LMK_URL, LMK_PATH)
    idle = Image.open(IDLE_PATH).convert("RGBA")
    with open(LMK_PATH, "r", encoding="utf-8") as f:
        lmk_all = json.load(f)
    lm = lmk_all.get("idle", {
        "le": [0.429, 0.411], "re": [0.568, 0.404],
        "nose": [0.495, 0.498], "ml": [0.447, 0.555], "mr": [0.575, 0.549],
    })
    print(f"Loaded idle.webp: {idle.size}")
    return idle, lm


def load_birefnet():
    print("Loading BiRefNet_HR...")
    model = AutoModelForImageSegmentation.from_pretrained(
        "ZhengPeng7/BiRefNet_HR", trust_remote_code=True
    ).to(DEVICE)
    model.eval()
    return model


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
    mask = cv2.resize(pred, pil_rgb.size, interpolation=cv2.INTER_LINEAR)
    return np.clip(mask, 0.0, 1.0)


def stage1_messy_hair(idle_rgba, lm, birefnet):
    print("\n=== Stage 1: AI-Inpainted Messy / Pulled Hair States (RealVisXL_V4.0_inpainting fp16) ===")
    W, H = idle_rgba.size
    SW, SH = 1024, 1024

    bg = Image.new("RGBA", (W, H), (34, 24, 32, 255))
    bg.alpha_composite(idle_rgba)
    src_1024 = bg.convert("RGB").resize((SW, SH), Image.LANCZOS)

    le_x, le_y = lm["le"][0] * SW, lm["le"][1] * SH
    re_x, re_y = lm["re"][0] * SW, lm["re"][1] * SH
    mid_x = (le_x + re_x) * 0.5
    eye_y = min(le_y, re_y)
    eye_d = math.hypot(re_x - le_x, re_y - le_y)

    yy, xx = np.mgrid[0:SH, 0:SW].astype(np.float32)
    brow_line = eye_y - eye_d * 0.46 + ((xx - mid_x) / (eye_d * 1.45)) ** 2 * (eye_d * 0.28)
    above_brows = yy < brow_line
    hair_dome = (((xx - mid_x) / (eye_d * 1.95)) ** 2 + ((yy - (eye_y - eye_d * 1.15)) / (eye_d * 1.35)) ** 2) < 1.0
    raw_mask = (above_brows & hair_dome).astype(np.float32)
    mask_blur = ndimage.gaussian_filter(raw_mask, sigma=10.0)
    mask_pil = Image.fromarray(np.clip(mask_blur * 255.0, 0, 255).astype(np.uint8), mode="L")

    pipe = AutoPipelineForInpainting.from_pretrained(
        "OzzyGT/RealVisXL_V4.0_inpainting",
        torch_dtype=DTYPE,
        variant="fp16",
    ).to(DEVICE)

    neg = (
        "hat, cap, wig, bald, receding hairline, altered face, different eyes, cartoon, anime, "
        "illustration, 3d render, plastic, blurry, watermark, text, hands, fingers"
    )
    configs = [
        (
            "hair-messy-1.webp",
            "photorealistic studio portrait, same young man with tousled messy ruffled dark brown hair, "
            "several hair strands sticking up and messy bedhead volume on top, natural dark brown hair texture, "
            "soft warm studio lighting, crisp hair strands",
            0.78,
            101,
        ),
        (
            "hair-messy-2.webp",
            "photorealistic studio portrait, same young man with hilariously wild very messy pulled-up dark brown hair, "
            "crazy disheveled bedhead spikes and loose strands sticking out in all directions on top of head, "
            "natural dark brown hair texture, soft warm studio lighting, sharp individual hair strands",
            0.90,
            202,
        ),
    ]

    results = {}
    base_arr = np.asarray(idle_rgba, dtype=np.float32) / 255.0
    for fname, prompt, strength, seed in configs:
        gen = torch.Generator(device=DEVICE).manual_seed(seed)
        out_rgb = pipe(
            prompt=prompt,
            negative_prompt=neg,
            image=src_1024,
            mask_image=mask_pil,
            strength=strength,
            guidance_scale=7.0,
            num_inference_steps=32,
            generator=gen,
        ).images[0]

        m_new = matte_birefnet(birefnet, out_rgb, size=1024)
        out_512 = np.asarray(out_rgb.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255.0
        m_512 = cv2.resize(m_new, (W, H), interpolation=cv2.INTER_LINEAR)
        blend_w = cv2.resize(mask_blur, (W, H), interpolation=cv2.INTER_LINEAR)

        final_rgb = base_arr[..., :3] * (1.0 - blend_w[..., None]) + out_512 * blend_w[..., None]
        final_a = np.clip(base_arr[..., 3] * (1.0 - blend_w) + m_512 * blend_w, 0.0, 1.0)

        rgba = np.clip(np.concatenate([final_rgb, final_a[..., None]], axis=-1) * 255.0, 0, 255).astype(np.uint8)
        im_out = Image.fromarray(rgba, mode="RGBA")
        im_out.save(os.path.join(OUT_DIR, fname), format="WEBP", quality=92, method=6)
        results[fname] = im_out
        print(f"  Saved {fname}: {im_out.size}")

    del pipe
    gc.collect()
    torch.cuda.empty_cache()
    return results


def stage2_hair_tufts(birefnet):
    print("\n=== Stage 2: Photorealistic Loose Hair Tufts (RealVisXL_V4.0 img2img + BiRefNet_HR) ===")
    try:
        pipe = AutoPipelineForImage2Image.from_pretrained(
            "SG161222/RealVisXL_V4.0",
            torch_dtype=DTYPE,
            variant="fp16",
        ).to(DEVICE)
    except Exception:
        pipe = AutoPipelineForImage2Image.from_pretrained(
            "SG161222/RealVisXL_V4.0",
            torch_dtype=DTYPE,
        ).to(DEVICE)

    tufts = {}
    for idx, seed in enumerate((303, 404), start=1):
        G = 768
        guide = Image.new("RGB", (G, G), (236, 234, 232))
        dr = ImageDraw.Draw(guide)
        rng = np.random.default_rng(seed)
        cx, cy = G * 0.5, G * 0.5
        for _ in range(42):
            ang = rng.uniform(-0.85, 0.85) + (0.25 if idx == 1 else -0.3)
            length = rng.uniform(110, 220)
            bend = rng.uniform(-55, 55)
            x0 = cx + rng.uniform(-45, 45)
            y0 = cy + rng.uniform(-35, 35)
            pts = []
            for t in np.linspace(-0.5, 0.5, 12):
                px = x0 + math.cos(ang) * length * t - math.sin(ang) * bend * (t * t * 3.2)
                py = y0 + math.sin(ang) * length * t + math.cos(ang) * bend * (t * t * 3.2)
                pts.append((px, py))
            col = (int(rng.integers(24, 48)), int(rng.integers(16, 34)), int(rng.integers(12, 26)))
            dr.line(pts, fill=col, width=int(rng.integers(3, 8)))
        guide = guide.filter(ImageFilter.GaussianBlur(radius=1.5))

        gen = torch.Generator(device=DEVICE).manual_seed(seed)
        out = pipe(
            prompt=(
                "macro studio product photograph of a single small loose tuft of natural dark brown human hair "
                "strands pulled out together, wispy curved dark brown hair lock, isolated centered on pure "
                "flat light studio background, ultra sharp individual hair strands, zero face, zero scalp"
            ),
            negative_prompt="face, head, skin, scalp, brush, comb, hand, fingers, text, shadow, fur ball, wig",
            image=guide,
            strength=0.68,
            guidance_scale=7.0,
            num_inference_steps=28,
            generator=gen,
        ).images[0]

        m = matte_birefnet(birefnet, out, size=1024)
        arr = np.asarray(out, dtype=np.float32) / 255.0
        lum = arr[..., 0] * 0.299 + arr[..., 1] * 0.587 + arr[..., 2] * 0.114
        m = m * np.clip((0.88 - lum) / 0.24, 0.0, 1.0)
        rgba = np.clip(np.concatenate([arr, m[..., None]], axis=-1) * 255.0, 0, 255).astype(np.uint8)
        ys, xs = np.where(rgba[..., 3] > 14)
        if len(ys) > 0:
            pad = 10
            rgba = rgba[max(0, ys.min() - pad):min(G, ys.max() + pad + 1),
                        max(0, xs.min() - pad):min(G, xs.max() + pad + 1)]
        im_out = Image.fromarray(rgba, mode="RGBA")
        if im_out.width > 220:
            nh = max(1, int(round(im_out.height * (220 / im_out.width))))
            im_out = im_out.resize((220, nh), Image.LANCZOS)
        fname = f"fx-hair-tuft-{idx}.webp"
        im_out.save(os.path.join(OUT_DIR, fname), format="WEBP", quality=92, method=6)
        tufts[fname] = im_out
        print(f"  Saved {fname}: {im_out.size}")

    del pipe
    gc.collect()
    torch.cuda.empty_cache()
    return tufts


def stage3_hair_pull_expressions(idle_rgba, lm, birefnet):
    print("\n=== Stage 3: LivePortrait Hair-Pull Grimace Expressions (hair-up / left / right / yank) ===")
    lp_dir = "/content/LivePortrait"
    expr_results = {}
    try:
        if not os.path.exists(lp_dir):
            subprocess.check_call(["git", "clone", "-q", "https://github.com/KwaiVGI/LivePortrait.git", lp_dir])
        weights_dir = os.path.join(lp_dir, "pretrained_weights")
        if not os.path.exists(os.path.join(weights_dir, "liveportrait", "base_models", "appearance_feature_extractor.pth")):
            subprocess.check_call([
                sys.executable, "-m", "pip", "install", "-q",
                "huggingface_hub", "onnxruntime-gpu", "tyro", "rich", "imageio", "pyyaml"
            ])
            from huggingface_hub import snapshot_download
            snapshot_download("KwaiVGI/LivePortrait", local_dir=weights_dir)

        sys.path.insert(0, lp_dir)
        os.chdir(lp_dir)
        from src.config.inference_config import InferenceConfig
        from src.config.crop_config import CropConfig
        from src.live_portrait_wrapper import LivePortraitWrapper
        from src.utils.cropper import Cropper
        from src.utils.camera import get_rotation_matrix

        inf_cfg = InferenceConfig()
        crop_cfg = CropConfig()
        wrapper = LivePortraitWrapper(inference_cfg=inf_cfg)
        cropper = Cropper(crop_cfg=crop_cfg)

        W, H = idle_rgba.size
        bg = Image.new("RGBA", (W, H), (28, 16, 26, 255))
        bg.alpha_composite(idle_rgba)
        img_rgb = np.asarray(bg.convert("RGB"))

        crop_info = cropper.crop_source_image(img_rgb, crop_cfg)
        img_crop_256 = crop_info["img_crop_256x256"]
        I_s = wrapper.prepare_source(img_crop_256)
        x_s_info = wrapper.get_kp_info(I_s)
        f_s = wrapper.extract_feature_3d(I_s)
        x_s = wrapper.transform_keypoint(x_s_info)
        mask_ori = wrapper.prepare_paste_back(
            inf_cfg.mask_crop, crop_info["M_c2o"], dsize=(W, H)
        )

        poses = [
            ("hair-up.webp",    -11.0,   0.0,   0.0, 0.34, 0.22),
            ("hair-left.webp",   -5.0, -14.0, -13.0, 0.28, 0.26),
            ("hair-right.webp",  -5.0,  14.0,  13.0, 0.28, 0.26),
            ("hair-yank.webp",  -14.0,   3.0,   6.0, 0.52, 0.16),
        ]

        for fname, dpitch, dyaw, droll, lip_r, eye_r in poses:
            x_d_info = {k: (v.clone() if torch.is_tensor(v) else v) for k, v in x_s_info.items()}
            x_d_info["pitch"] = x_s_info["pitch"] + dpitch
            x_d_info["yaw"] = x_s_info["yaw"] + dyaw
            x_d_info["roll"] = x_s_info["roll"] + droll
            R_new = get_rotation_matrix(x_d_info["pitch"], x_d_info["yaw"], x_d_info["roll"])
            exp_new = x_s_info["exp"].clone()
            delta_eye = wrapper.retarget_eye(x_s, torch.tensor([[eye_r]], device=x_s.device, dtype=x_s.dtype))
            delta_lip = wrapper.retarget_lip(x_s, torch.tensor([[lip_r]], device=x_s.device, dtype=x_s.dtype))
            x_d = x_s_info["scale"] * (x_s_info["kp"] @ R_new + exp_new) + x_s_info["t"]
            x_d = x_d + delta_eye.reshape_as(x_d) + delta_lip.reshape_as(x_d)
            x_d = wrapper.stitching(x_s, x_d)

            out_dict = wrapper.warp_decode(f_s, x_s, x_d)
            I_p = wrapper.parse_output(out_dict["out"])[0]
            pasted = wrapper.paste_back(I_p, crop_info["M_c2o"], img_rgb, mask_ori)
            pil_rgb = Image.fromarray(pasted)
            m = matte_birefnet(birefnet, pil_rgb, size=1024)
            rgba = np.clip(
                np.concatenate([pasted.astype(np.float32) / 255.0, m[..., None]], axis=-1) * 255.0,
                0, 255
            ).astype(np.uint8)
            im_out = Image.fromarray(rgba, mode="RGBA")
            im_out.save(os.path.join(OUT_DIR, fname), format="WEBP", quality=92, method=6)
            expr_results[fname] = im_out
            print(f"  Saved {fname}: {im_out.size}")
    except Exception as e:
        print(f"  [LivePortrait optional stage skipped due to: {e}] — messy hair & tufts still 100% ready!")
    finally:
        os.chdir("/content")
    return expr_results


def build_qa_and_zip(all_imgs):
    items = list(all_imgs.items())
    cols = min(4, max(1, len(items)))
    rows = math.ceil(len(items) / cols)
    cell = 280
    sheet = Image.new("RGB", (cols * cell + 20, rows * cell + 20), (26, 14, 24))
    dr = ImageDraw.Draw(sheet)
    for idx, (name, im) in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = 10 + c * cell, 10 + r * cell
        dr.rounded_rectangle([x0 + 6, y0 + 6, x0 + cell - 6, y0 + cell - 6], radius=14, fill=(38, 20, 32), outline=(120, 82, 98))
        sc = min((cell - 36) / im.width, (cell - 46) / im.height)
        nw, nh = max(1, int(im.width * sc)), max(1, int(im.height * sc))
        res = im.resize((nw, nh), Image.LANCZOS)
        sheet.paste(res, (x0 + (cell - nw) // 2, y0 + (cell - nh) // 2 - 6), res)
        dr.text((x0 + 16, y0 + cell - 26), name, fill=(252, 232, 214))

    qa_path = os.path.join(OUT_DIR, "qa_hair_v1.png")
    sheet.save(qa_path)

    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in sorted(os.listdir(OUT_DIR)):
            zf.write(os.path.join(OUT_DIR, fn), arcname=fn)
    print(f"\nALL DONE! Zip: {ZIP_PATH} ({os.path.getsize(ZIP_PATH)/1024:.1f} KB)")
    try:
        from google.colab import files
        files.download(ZIP_PATH)
    except Exception:
        print("Download manually from /content/ahmet_hair_v1.zip")


def main():
    t0 = time.time()
    idle, lm = download_inputs()
    birefnet = load_birefnet()
    all_imgs = {}
    all_imgs.update(stage1_messy_hair(idle, lm, birefnet))
    all_imgs.update(stage2_hair_tufts(birefnet))
    all_imgs.update(stage3_hair_pull_expressions(idle, lm, birefnet))
    build_qa_and_zip(all_imgs)
    print(f"Total time: {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
