# Colab GPU Pipeline — "Ahmet'i Döv" V7 Real 3D LivePortrait "Hafif İrkilme" Head Grid
# Bakes genuine 3D expression blend (idle -> hurt-1 wince/flinch) directly into all
# 9x7 = 63 gırtlak-cut head poses x 4 layers (clean, dmg1, dmg2, soot = 252 WebPs):
#   - Near center (r=3, c=4): subtle 0.42 wince on initial grab
#   - Outer edges (hard pull): natural 0.68 wince (never exaggerated/goofy!)
#   - Same identical gırtlak-cut alpha mask across clean/dmg1/dmg2/soot so bruises/blood stay 100% locked!
#   - Outputs qa_flinch_v7.png, head_landmarks.json, and /content/ahmet_flinch_v7.zip

import json
import math
import os
import subprocess
import sys
import time
import urllib.request
import zipfile

OUT_DIR = "/content/flinch_out_v7"
ZIP_PATH = "/content/ahmet_flinch_v7.zip"
BASE_URL = "https://raw.githubusercontent.com/ahmetbasarantau/surpriz/main/assets/ahmet"
SOURCES = {
    "clean": (f"{BASE_URL}/idle.webp", "/content/src_clean_v7.webp"),
    "dmg1":  (f"{BASE_URL}/dmg1/idle.webp", "/content/src_dmg1_v7.webp"),
    "dmg2":  (f"{BASE_URL}/dmg2/idle.webp", "/content/src_dmg2_v7.webp"),
    "soot":  (f"{BASE_URL}/soot/idle.webp", "/content/src_soot_v7.webp"),
    "hurt":  (f"{BASE_URL}/hurt-1.webp", "/content/src_hurt_v7.webp"),
    "torso": (f"{BASE_URL}/torso_base.webp", "/content/src_torso_v7.webp"),
}
PIVOT_V = 0.695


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

for sub in ("head", "head/dmg1", "head/dmg2", "head/soot"):
    os.makedirs(os.path.join(OUT_DIR, sub), exist_ok=True)

DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
print(f"V7 Device: {DEVICE} | GPU: {torch.cuda.get_device_name(0) if DEVICE == 'cuda' else 'CPU'}", flush=True)


def download_sources():
    loaded = {}
    for name, (url, path) in SOURCES.items():
        urllib.request.urlretrieve(url, path)
        loaded[name] = Image.open(path).convert("RGBA")
        print(f"  Loaded {name}: {loaded[name].size}", flush=True)
    return loaded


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


def cut_head_at_girtlak(probs, outer_alpha, W, H):
    head_ids = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]
    head_p = probs[head_ids].sum(axis=0)
    cloth_p = probs[18]
    raw_head = np.clip(head_p - cloth_p * 0.55, 0.0, 1.0) * outer_alpha

    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    u = xx / float(W)
    v = yy / float(H)
    v_cut = 0.715 - 0.045 * np.clip(((u - 0.50) / 0.14) ** 2, 0.0, 1.6)
    feather = 0.024
    girtlak_env = np.clip((v_cut + feather - v) / (2.0 * feather), 0.0, 1.0)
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


def run():
    t0 = time.time()
    sources = download_sources()
    clean_rgba = sources["clean"]
    torso_base_pil = sources["torso"]
    W, H = clean_rgba.size
    clean_rgb_raw = composite_on_bg(clean_rgba, bg_rgb=(30, 14, 24))
    hurt_rgb_raw = composite_on_bg(sources["hurt"], bg_rgb=(30, 14, 24))

    print("Loading BiRefNet_HR & SegFormer-B5...", flush=True)
    birefnet = AutoModelForImageSegmentation.from_pretrained("ZhengPeng7/BiRefNet_HR", trust_remote_code=True).to(DEVICE)
    birefnet.eval()
    fp_model = SegformerForSemanticSegmentation.from_pretrained("jonathandinu/face-parsing").to(DEVICE)
    fp_model.eval()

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

    # Extract 3D features for clean + sparse injury layers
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

    # Extract genuine 3D hurt-1 wince/irkilme expression keypoints!
    hurt_ci = cropper.crop_source_image(hurt_rgb_raw, crop_cfg)
    I_hurt = wrapper.prepare_source(hurt_ci["img_crop_256x256"])
    exp_hurt = wrapper.get_kp_info(I_hurt)["exp"]
    exp_diff = float(torch.abs(exp_hurt - x_s_info["exp"]).mean().item())
    print(f"Extracted 3D hurt-1 expression! mean |exp_hurt - exp_idle| = {exp_diff:.5f}", flush=True)

    t_base = x_s_info["t"].clone()

    def render_pose(layer_name, dyaw, droll, dpitch, tx, ty, flinch_w):
        pitch = x_s_info["pitch"] + dpitch
        yaw = x_s_info["yaw"] + dyaw
        roll = x_s_info["roll"] + droll
        R_new = get_rotation_matrix(pitch, yaw, roll)
        t_new = t_base.clone()
        t_new[..., 0] = t_new[..., 0] + tx
        t_new[..., 1] = t_new[..., 1] + ty
        exp_blend = x_s_info["exp"] * (1.0 - flinch_w) + exp_hurt * flinch_w
        x_d = x_s_info["scale"] * (x_s_info["kp"] @ R_new + exp_blend) + t_new
        x_d = wrapper.stitching(x_s, x_d)
        out_dict = wrapper.warp_decode(src_feats[layer_name], x_s, x_d)
        I_p = wrapper.parse_output(out_dict["out"])[0]
        return paste_back(I_p, M_c2o, src_rgbs[layer_name], mask_ori)

    # Auto-calibrate per-axis viewer-aligned signs
    t_tx = render_pose("clean", 0.0, 0.0, 0.0, +0.06, 0.0, 0.0)
    tx_sign = 1.0 if (extract_lmk_norm(cropper, t_tx, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_ty = render_pose("clean", 0.0, 0.0, 0.0, 0.0, +0.05, 0.0)
    ty_sign = 1.0 if (extract_lmk_norm(cropper, t_ty, W, H, base_lmk)["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0
    t_roll = render_pose("clean", 0.0, +16.0, 0.0, 0.0, 0.0, 0.0)
    roll_sign = 1.0 if (extract_lmk_norm(cropper, t_roll, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_yaw = render_pose("clean", +16.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    yaw_sign = 1.0 if (extract_lmk_norm(cropper, t_yaw, W, H, base_lmk)["nose"][0] - base_lmk["nose"][0]) >= 0 else -1.0
    t_pitch = render_pose("clean", 0.0, 0.0, +14.0, 0.0, 0.0, 0.0)
    pitch_sign = 1.0 if (extract_lmk_norm(cropper, t_pitch, W, H, base_lmk)["nose"][1] - base_lmk["nose"][1]) >= 0 else -1.0
    print(f"Per-axis signs: yaw={yaw_sign:+.0f} roll={roll_sign:+.0f} tx={tx_sign:+.0f} | pitch={pitch_sign:+.0f} ty={ty_sign:+.0f}", flush=True)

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
        "flinch_range": [0.42, 0.68],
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

            # Progressive subtle "hafif irkilme" weight: 0.42 at center -> 0.68 on hard pull
            dist_norm = min(1.0, math.hypot((c - 4) / 4.0, (r - 3) / 3.0))
            flinch_w = 0.42 + 0.26 * dist_norm

            key = f"head_r{r}_c{c}"
            fname = f"r{r}_c{c}.webp"

            clean_p = render_pose("clean", dyaw, droll, dpitch, tx, ty, flinch_w)
            outer_a = matte_birefnet(birefnet, Image.fromarray(clean_p), size=1024)
            probs = parse_face(fp_model, Image.fromarray(clean_p))
            head_a = cut_head_at_girtlak(probs, outer_a, W, H)
            alpha_u8 = np.clip(head_a * 255.0, 0, 255).astype(np.uint8)

            im_c = Image.fromarray(np.dstack([clean_p, alpha_u8]), mode="RGBA")
            im_c.save(os.path.join(OUT_DIR, "head", fname), format="WEBP", quality=80, method=4)
            if r == 3 and c in (0, 2, 4, 6, 8):
                qa_clean[c] = (im_c, flinch_w)

            for lname in ("dmg1", "dmg2", "soot"):
                p_rgb = render_pose(lname, dyaw, droll, dpitch, tx, ty, flinch_w)
                im_l = Image.fromarray(np.dstack([p_rgb, alpha_u8]), mode="RGBA")
                im_l.save(os.path.join(OUT_DIR, "head", lname, fname), format="WEBP", quality=76, method=4)
                if lname == "dmg2" and r == 3 and c in (0, 2, 4, 6, 8):
                    qa_dmg2[c] = im_l

            head_meta["poses"][key] = extract_lmk_norm(cropper, clean_p, W, H, base_lmk)
        print(f"  Row {r+1}/{ROWS} complete (9x4=36 WebPs w/ 3D flinch)", flush=True)

    with open(os.path.join(OUT_DIR, "head_landmarks.json"), "w", encoding="utf-8") as f:
        json.dump(head_meta, f, indent=2)

    nx_l = head_meta["poses"]["head_r3_c0"]["nose"][0]
    nx_m = head_meta["poses"]["head_r3_c4"]["nose"][0]
    nx_r = head_meta["poses"]["head_r3_c8"]["nose"][0]
    print(f"ORIENTATION CHECK (V7 9x7): left={nx_l:.3f} < mid={nx_m:.3f} < right={nx_r:.3f}", flush=True)

    # QA contact sheet: Row 0 clean flinch sweep over torso_base, Row 1 dmg2 flinch sweep!
    cell = 220
    sheet = Image.new("RGB", (5 * cell + 20, 2 * cell + 20), (26, 12, 22))
    dr = ImageDraw.Draw(sheet)
    pv = (base_lmk["nose"][0] * W, PIVOT_V * H)

    def comp_over_torso(him, c):
        deg = (c - 4) * 3.0
        dx = (c - 4) * 1.5
        dy = -abs(c - 4) * 0.6
        comp = Image.new("RGBA", (W, H), (30, 14, 24, 255))
        comp.alpha_composite(torso_base_pil)
        hd = him.rotate(-deg, resample=Image.BICUBIC, center=pv)
        comp.alpha_composite(hd, (int(dx), int(dy)))
        return comp.convert("RGB")

    labels = {0: "LEFT", 2: "MID-L", 4: "CENTER", 6: "MID-R", 8: "RIGHT"}
    for i, c in enumerate((0, 2, 4, 6, 8)):
        im_c, fw = qa_clean[c]
        th0 = comp_over_torso(im_c, c).resize((cell - 10, cell - 10), Image.LANCZOS)
        sheet.paste(th0, (10 + i * cell + 5, 10))
        dr.text((10 + i * cell + 9, 12), f"{labels[c]} fw={fw:.2f}", fill=(255, 228, 196))

        th1 = comp_over_torso(qa_dmg2[c], c).resize((cell - 10, cell - 10), Image.LANCZOS)
        sheet.paste(th1, (10 + i * cell + 5, 10 + cell + 5))
        dr.text((10 + i * cell + 9, 10 + cell + 7), f"dmg2 {labels[c]}", fill=(255, 180, 180))

    sheet.save(os.path.join(OUT_DIR, "qa_flinch_v7.png"))

    os.chdir("/content")
    with zipfile.ZipFile(ZIP_PATH, "w", zipfile.ZIP_DEFLATED) as zf:
        for root_d, _, files in os.walk(OUT_DIR):
            for fn in sorted(files):
                fp = os.path.join(root_d, fn)
                rel = os.path.relpath(fp, OUT_DIR)
                zf.write(fp, arcname=rel)

    print(
        f"\nFLINCH_V7_ALL_DONE! Zip: {ZIP_PATH} ({os.path.getsize(ZIP_PATH)/(1024*1024):.2f} MB) | elapsed={time.time()-t0:.1f}s",
        flush=True,
    )
    try:
        from google.colab import files
        files.download(ZIP_PATH)
    except Exception:
        print("Download manually from /content/ahmet_flinch_v7.zip", flush=True)


if __name__ == "__main__":
    run()
