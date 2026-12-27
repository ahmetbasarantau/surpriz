# Colab L4 GPU Pipeline for "Ahmet'i Döv" — Hair-Pulling V2 (15-Pose Neck-Pivoted Head Grid)
# Auto-downloads Ahmet's live idle.webp + landmarks.json from GitHub (ZERO manual uploads!)
# Key V2 upgrade:
#   - ZERO rubber face stretching: generates 15 real LivePortrait head/neck poses where
#     shoulders & shirt remain anchored while the HEAD pivots naturally from the neck
#     left/right/up/down/diagonal following the finger!
#   - Reuses messy hair & tufts from /content/hair_out_v1/ if already generated!
#   - Runs BiRefNet_HR with fp16-safe input dtype matching!
#   - Exports hair_landmarks.json + qa_hair_v2.png + /content/ahmet_hair_v2.zip

import gc
import json
import math
import os
import shutil
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/hair_out_v2"
V1_DIR = "/content/hair_out_v1"
ZIP_PATH = "/content/ahmet_hair_v2.zip"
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
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from torchvision import transforms
from transformers import AutoModelForImageSegmentation

os.makedirs(OUT_DIR, exist_ok=True)
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
DTYPE = torch.float16 if DEVICE == "cuda" else torch.float32
print(f"Device: {DEVICE} | GPU: {torch.cuda.get_device_name(0) if DEVICE == 'cuda' else 'CPU'}")


def download_inputs():
    if not os.path.exists(IDLE_PATH):
        urllib.request.urlretrieve(IDLE_URL, IDLE_PATH)
    if not os.path.exists(LMK_PATH):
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


def approx_lmk_for_pose(base_lm, yaw_deg, roll_deg, pitch_deg, tx, ty):
    # Neck pivot sits near (0.50, 0.67) in normalized sprite coordinates
    piv_x, piv_y = 0.50, 0.67
    ang = math.radians(roll_deg * 0.72)
    ca, sa = math.cos(ang), math.sin(ang)
    shift_x = tx * 0.52 + math.sin(math.radians(yaw_deg)) * 0.055
    shift_y = ty * 0.52 + math.sin(math.radians(pitch_deg)) * 0.042
    out = {}
    for k in ("le", "re", "nose", "ml", "mr"):
        px, py = base_lm[k]
        dx, dy = px - piv_x, py - piv_y
        rx = piv_x + dx * ca - dy * sa + shift_x
        ry = piv_y + dx * sa + dy * ca + shift_y
        out[k] = [round(float(np.clip(rx, 0.05, 0.95)), 4), round(float(np.clip(ry, 0.05, 0.95)), 4)]
    return out


def stage1_neck_follow_grid(idle_rgba, base_lm, birefnet):
    print("\n=== Stage 1: LivePortrait 15-Pose Neck-Pivoted Head-Pull Grid ===")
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

    # Load mask template safely for paste_back
    mask_crop = getattr(inf_cfg, "mask_crop", None)
    if mask_crop is None:
        mpath = os.path.join(lp_dir, "src", "utils", "resources", "mask_template.png")
        mask_crop = cv2.imread(mpath, cv2.IMREAD_COLOR)
    mask_ori = prepare_paste_back(mask_crop, crop_info["M_c2o"], dsize=(W, H))

    # Optional: calculate source eye/lip close ratios for realistic wince/grimace
    try:
        c_s_eyes = wrapper.calc_eye_close_ratio(crop_info["lmk_crop"][None])
        c_s_lip = wrapper.calc_lip_close_ratio(crop_info["lmk_crop"][None])
    except Exception:
        c_s_eyes, c_s_lip = None, None

    # 15 neck-pivoted poses: (filename, yaw, roll, pitch, tx, ty, eye_close, lip_open)
    poses = [
        # Horizontal neck sweep (7 poses)
        ("hair-left-3.webp",     -20.0, -22.0,  -5.0, -0.075, -0.010, 0.28, 0.28),
        ("hair-left-2.webp",     -13.0, -15.0,  -4.0, -0.050, -0.010, 0.25, 0.22),
        ("hair-left-1.webp",      -6.0,  -7.0,  -2.0, -0.024, -0.005, 0.20, 0.16),
        ("hair-center.webp",       0.0,   0.0,  -4.0,  0.000, -0.015, 0.22, 0.18),
        ("hair-right-1.webp",      6.0,   7.0,  -2.0,  0.024, -0.005, 0.20, 0.16),
        ("hair-right-2.webp",     13.0,  15.0,  -4.0,  0.050, -0.010, 0.25, 0.22),
        ("hair-right-3.webp",     20.0,  22.0,  -5.0,  0.075, -0.010, 0.28, 0.28),
        # Vertical & diagonal neck pulls (8 poses)
        ("hair-up-1.webp",         0.0,   0.0, -11.0,  0.000, -0.045, 0.24, 0.28),
        ("hair-up-2.webp",         0.0,   0.0, -18.0,  0.000, -0.080, 0.18, 0.42),
        ("hair-up-left.webp",    -12.0, -14.0, -13.0, -0.048, -0.055, 0.24, 0.30),
        ("hair-up-right.webp",    12.0,  14.0, -13.0,  0.048, -0.055, 0.24, 0.30),
        ("hair-down-1.webp",       0.0,   0.0,  12.0,  0.000,  0.035, 0.26, 0.22),
        ("hair-down-left.webp",  -12.0, -12.0,  10.0, -0.045,  0.030, 0.26, 0.22),
        ("hair-down-right.webp",  12.0,  12.0,  10.0,  0.045,  0.030, 0.26, 0.22),
        ("hair-yank.webp",         2.0,   5.0, -20.0,  0.010, -0.090, 0.15, 0.50),
    ]

    results = {}
    hair_lmks = {}
    t_base = x_s_info["t"].clone()

    for fname, dyaw, droll, dpitch, tx, ty, eye_r, lip_r in poses:
        try:
            pitch = x_s_info["pitch"] + dpitch
            yaw = x_s_info["yaw"] + dyaw
            roll = x_s_info["roll"] + droll
            R_new = get_rotation_matrix(pitch, yaw, roll)
            t_new = t_base.clone()
            t_new[..., 0] = t_new[..., 0] + tx
            t_new[..., 1] = t_new[..., 1] + ty

            x_d = x_s_info["scale"] * (x_s_info["kp"] @ R_new + x_s_info["exp"]) + t_new

            # Optional grimace eye-squint / mouth-open retargeting (safe try/except)
            try:
                if c_s_eyes is not None:
                    e_t = torch.tensor([[c_s_eyes[0][0], c_s_eyes[0][1], eye_r]], device=x_s.device, dtype=x_s.dtype)
                    d_eye = wrapper.retarget_eye(x_s, e_t)
                    x_d = x_d + d_eye.reshape_as(x_d)
                if c_s_lip is not None:
                    l_t = torch.tensor([[c_s_lip[0][0], lip_r]], device=x_s.device, dtype=x_s.dtype)
                    d_lip = wrapper.retarget_lip(x_s, l_t)
                    x_d = x_d + d_lip.reshape_as(x_d)
            except Exception:
                pass

            x_d = wrapper.stitching(x_s, x_d)
            out_dict = wrapper.warp_decode(f_s, x_s, x_d)
            I_p = wrapper.parse_output(out_dict["out"])[0]
            pasted = paste_back(I_p, crop_info["M_c2o"], img_rgb, mask_ori)
            pil_rgb = Image.fromarray(pasted)
            m = matte_birefnet(birefnet, pil_rgb, size=1024)
            rgba = np.clip(
                np.concatenate([pasted.astype(np.float32) / 255.0, m[..., None]], axis=-1) * 255.0,
                0, 255
            ).astype(np.uint8)
            im_out = Image.fromarray(rgba, mode="RGBA")
            im_out.save(os.path.join(OUT_DIR, fname), format="WEBP", quality=90, method=6)
            results[fname] = im_out
            key = os.path.splitext(fname)[0]
            hair_lmks[key] = approx_lmk_for_pose(base_lm, dyaw, droll, dpitch, tx, ty)
            print(f"  Saved {fname}")
        except Exception as e:
            print(f"  ERROR on {fname}: {e}")
            raise

    with open(os.path.join(OUT_DIR, "hair_landmarks.json"), "w", encoding="utf-8") as f:
        json.dump(hair_lmks, f, indent=2)

    os.chdir("/content")
    del wrapper, cropper
    gc.collect()
    torch.cuda.empty_cache()
    return results


def stage2_reuse_or_generate_messy_and_tufts(idle_rgba, lm, birefnet):
    print("\n=== Stage 2: Messy Hair & Loose Hair Tufts (reuse v1 if available!) ===")
    out_imgs = {}
    needed = ["hair-messy-1.webp", "hair-messy-2.webp", "fx-hair-tuft-1.webp", "fx-hair-tuft-2.webp"]
    missing = []
    for fn in needed:
        src = os.path.join(V1_DIR, fn)
        dst = os.path.join(OUT_DIR, fn)
        if os.path.exists(src):
            shutil.copy2(src, dst)
            out_imgs[fn] = Image.open(dst).convert("RGBA")
            print(f"  Reused from v1: {fn}")
        else:
            missing.append(fn)

    if not missing:
        return out_imgs

    # Generate only what's missing
    from diffusers import AutoPipelineForInpainting, AutoPipelineForImage2Image

    if any(m.startswith("hair-messy") for m in missing):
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
        hair_dome = (((xx - mid_x) / (eye_d * 1.95)) ** 2 + ((yy - (eye_y - eye_d * 1.15)) / (eye_d * 1.35)) ** 2) < 1.0
        mask_blur = ndimage.gaussian_filter(((yy < brow_line) & hair_dome).astype(np.float32), sigma=10.0)
        mask_pil = Image.fromarray(np.clip(mask_blur * 255.0, 0, 255).astype(np.uint8), mode="L")
        pipe = AutoPipelineForInpainting.from_pretrained(
            "OzzyGT/RealVisXL_V4.0_inpainting", torch_dtype=DTYPE, variant="fp16"
        ).to(DEVICE)
        base_arr = np.asarray(idle_rgba, dtype=np.float32) / 255.0
        neg = "hat, cap, wig, bald, altered face, different eyes, cartoon, anime, blurry, hands, fingers"
        for fn, prompt, strength, seed in (
            ("hair-messy-1.webp", "photorealistic studio portrait, same young man with tousled messy ruffled dark brown hair, several strands sticking up, soft warm studio lighting", 0.78, 101),
            ("hair-messy-2.webp", "photorealistic studio portrait, same young man with hilariously wild very messy pulled-up dark brown hair, crazy disheveled spikes in all directions, crisp hair strands", 0.90, 202),
        ):
            if fn not in missing:
                continue
            gen = torch.Generator(device=DEVICE).manual_seed(seed)
            out_rgb = pipe(prompt=prompt, negative_prompt=neg, image=src_1024, mask_image=mask_pil,
                           strength=strength, guidance_scale=7.0, num_inference_steps=30, generator=gen).images[0]
            m_new = matte_birefnet(birefnet, out_rgb, size=1024)
            out_512 = np.asarray(out_rgb.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255.0
            m_512 = cv2.resize(m_new, (W, H), interpolation=cv2.INTER_LINEAR)
            bw = cv2.resize(mask_blur, (W, H), interpolation=cv2.INTER_LINEAR)
            rgb_f = base_arr[..., :3] * (1.0 - bw[..., None]) + out_512 * bw[..., None]
            a_f = np.clip(base_arr[..., 3] * (1.0 - bw) + m_512 * bw, 0.0, 1.0)
            im_out = Image.fromarray(np.clip(np.concatenate([rgb_f, a_f[..., None]], axis=-1) * 255.0, 0, 255).astype(np.uint8), "RGBA")
            im_out.save(os.path.join(OUT_DIR, fn), format="WEBP", quality=90, method=6)
            out_imgs[fn] = im_out
            print(f"  Generated {fn}")
        del pipe
        gc.collect()
        torch.cuda.empty_cache()

    if any(m.startswith("fx-hair-tuft") for m in missing):
        try:
            pipe = AutoPipelineForImage2Image.from_pretrained("SG161222/RealVisXL_V4.0", torch_dtype=DTYPE, variant="fp16").to(DEVICE)
        except Exception:
            pipe = AutoPipelineForImage2Image.from_pretrained("SG161222/RealVisXL_V4.0", torch_dtype=DTYPE).to(DEVICE)
        for idx, seed in ((1, 303), (2, 404)):
            fn = f"fx-hair-tuft-{idx}.webp"
            if fn not in missing:
                continue
            G = 768
            guide = Image.new("RGB", (G, G), (236, 234, 232))
            dr = ImageDraw.Draw(guide)
            rng = np.random.default_rng(seed)
            for _ in range(42):
                ang = rng.uniform(-0.85, 0.85) + (0.25 if idx == 1 else -0.3)
                length = rng.uniform(110, 220)
                bend = rng.uniform(-55, 55)
                x0, y0 = G * 0.5 + rng.uniform(-45, 45), G * 0.5 + rng.uniform(-35, 35)
                pts = [(x0 + math.cos(ang) * length * t - math.sin(ang) * bend * (t * t * 3.2),
                        y0 + math.sin(ang) * length * t + math.cos(ang) * bend * (t * t * 3.2))
                       for t in np.linspace(-0.5, 0.5, 12)]
                col = (int(rng.integers(24, 48)), int(rng.integers(16, 34)), int(rng.integers(12, 26)))
                dr.line(pts, fill=col, width=int(rng.integers(3, 8)))
            guide = guide.filter(ImageFilter.GaussianBlur(radius=1.5))
            gen = torch.Generator(device=DEVICE).manual_seed(seed)
            out = pipe(prompt="macro studio product photograph of a single small loose tuft of natural dark brown human hair strands, isolated on flat light background, sharp individual strands, zero face",
                       negative_prompt="face, head, skin, scalp, hand, fingers, text, wig", image=guide, strength=0.68, guidance_scale=7.0, num_inference_steps=26, generator=gen).images[0]
            m = matte_birefnet(birefnet, out, size=1024)
            arr = np.asarray(out, dtype=np.float32) / 255.0
            lum = arr[..., 0] * 0.299 + arr[..., 1] * 0.587 + arr[..., 2] * 0.114
            m = m * np.clip((0.88 - lum) / 0.24, 0.0, 1.0)
            rgba = np.clip(np.concatenate([arr, m[..., None]], axis=-1) * 255.0, 0, 255).astype(np.uint8)
            ys, xs = np.where(rgba[..., 3] > 14)
            if len(ys) > 0:
                pad = 10
                rgba = rgba[max(0, ys.min() - pad):min(G, ys.max() + pad + 1), max(0, xs.min() - pad):min(G, xs.max() + pad + 1)]
            im_out = Image.fromarray(rgba, "RGBA")
            if im_out.width > 220:
                im_out = im_out.resize((220, max(1, int(round(im_out.height * (220 / im_out.width))))), Image.LANCZOS)
            im_out.save(os.path.join(OUT_DIR, fn), format="WEBP", quality=90, method=6)
            out_imgs[fn] = im_out
            print(f"  Generated {fn}")
        del pipe
        gc.collect()
        torch.cuda.empty_cache()
    return out_imgs


def build_qa_and_zip(all_imgs):
    items = sorted(all_imgs.items())
    cols = 5
    rows = math.ceil(len(items) / cols)
    cell = 230
    sheet = Image.new("RGB", (cols * cell + 20, rows * cell + 20), (26, 14, 24))
    dr = ImageDraw.Draw(sheet)
    for idx, (name, im) in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = 10 + c * cell, 10 + r * cell
        dr.rounded_rectangle([x0 + 5, y0 + 5, x0 + cell - 5, y0 + cell - 5], radius=12, fill=(38, 20, 32), outline=(120, 82, 98))
        sc = min((cell - 28) / im.width, (cell - 38) / im.height)
        nw, nh = max(1, int(im.width * sc)), max(1, int(im.height * sc))
        res = im.resize((nw, nh), Image.LANCZOS)
        sheet.paste(res, (x0 + (cell - nw) // 2, y0 + (cell - nh) // 2 - 6), res)
        dr.text((x0 + 12, y0 + cell - 22), name, fill=(252, 232, 214))

    sheet.save(os.path.join(OUT_DIR, "qa_hair_v2.png"))
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for fn in sorted(os.listdir(OUT_DIR)):
            zf.write(os.path.join(OUT_DIR, fn), arcname=fn)
    print(f"\nHAIR_V2_ALL_DONE! Zip: {ZIP_PATH} ({os.path.getsize(ZIP_PATH)/1024:.1f} KB), files={len(os.listdir(OUT_DIR))}")
    try:
        from google.colab import files
        files.download(ZIP_PATH)
    except Exception:
        print("Download manually from /content/ahmet_hair_v2.zip")


def main():
    t0 = time.time()
    idle, lm = download_inputs()
    birefnet = load_birefnet()
    all_imgs = {}
    all_imgs.update(stage1_neck_follow_grid(idle, lm, birefnet))
    all_imgs.update(stage2_reuse_or_generate_messy_and_tufts(idle, lm, birefnet))
    build_qa_and_zip(all_imgs)
    print(f"Total time: {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
