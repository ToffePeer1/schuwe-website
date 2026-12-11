"""Blur faces in a video: YuNet detection per frame, linked into tracks whose gaps are filled,
plus manual boxes for faces the detector misses (profiles in haze).
Writes raw BGR frames (from --start) to stdout for ffmpeg, and a debug sheet.

usage: blur_faces.py <in.mp4> <model.onnx> <debug-dir> <manual.json> <start-frame>
manual.json: [{"from": f, "to": f, "box": [x, y, w, h]}, ...] in video pixels.
"""
import json
import sys

import cv2
import numpy as np

SCORE = 0.45      # low on purpose: a false blur is cheap, a missed face is not
TOP_IGNORE = 0.38  # ignore hits in the top of the frame (balloons)
LINK_DIST = 160   # px: hits this close in consecutive-ish frames belong to one track
GAP = 45          # frames: fill gaps up to this long inside a track (1.5 s)
HOLD = 10         # frames: extend each track at both ends
PAD = 0.7         # grow each box by this fraction on every side


def detect_all(path, model):
    cap = cv2.VideoCapture(path)
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    det = cv2.FaceDetectorYN.create(model, "", (w, h), SCORE, 0.3, 5000)
    frames, hits = [], []
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        found = []
        boosted = cv2.convertScaleAbs(frame, alpha=1.6, beta=-60)
        for img in (frame, boosted):
            _, faces = det.detect(img)
            if faces is not None:
                for f in faces:
                    x, y, bw, bh = map(float, f[:4])
                    if y + bh / 2 > h * TOP_IGNORE:
                        found.append((x, y, bw, bh))
        frames.append(frame)
        hits.append(found)
    cap.release()
    return frames, hits, w, h


def center(b):
    return b[0] + b[2] / 2, b[1] + b[3] / 2


def build_tracks(hits):
    """Greedy linking: each hit joins the track whose last hit is near in space and time."""
    tracks = []  # each: list of (frame, box)
    for i, found in enumerate(hits):
        for b in found:
            cx, cy = center(b)
            best = None
            for t in tracks:
                fi, fb = t[-1]
                if 0 < i - fi <= GAP or (i == fi and b is not fb):
                    tx, ty = center(fb)
                    d = ((cx - tx) ** 2 + (cy - ty) ** 2) ** 0.5
                    if d < LINK_DIST and (best is None or d < best[0]):
                        best = (d, t)
            if best:
                best[1].append((i, b))
            else:
                tracks.append([(i, b)])
    return tracks


def track_boxes(tracks, n):
    per_frame = [[] for _ in range(n)]
    for t in tracks:
        t.sort(key=lambda p: p[0])
        for (f0, b0), (f1, b1) in zip(t, t[1:]):
            for f in range(f0, f1 + 1):
                k = (f - f0) / max(1, f1 - f0)
                per_frame[f].append(tuple(b0[j] + (b1[j] - b0[j]) * k for j in range(4)))
        first, last = t[0], t[-1]
        for f in range(max(0, first[0] - HOLD), first[0]):
            per_frame[f].append(first[1])
        for f in range(last[0], min(n, last[0] + HOLD + 1)):
            per_frame[f].append(last[1])
    return per_frame


def blur(frame, boxes, w, h):
    if not boxes:
        return frame
    mask = np.zeros((h, w), np.float32)
    for x, y, bw, bh in boxes:
        cx, cy = x + bw / 2, y + bh / 2
        rx, ry = bw * (0.5 + PAD), bh * (0.5 + PAD)
        cv2.ellipse(mask, (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, 1.0, -1)
    mask = cv2.GaussianBlur(mask, (0, 0), 10)[..., None]
    small = cv2.resize(frame, (w // 28, h // 28), interpolation=cv2.INTER_AREA)
    heavy = cv2.GaussianBlur(cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR), (0, 0), 10)
    return (frame * (1 - mask) + heavy * mask).astype(np.uint8)


def main():
    src, model, debug_dir, manual_path, start = sys.argv[1:6]
    start = int(start)
    manual = json.load(open(manual_path))
    frames, hits, w, h = detect_all(src, model)
    tracked = track_boxes(build_tracks(hits), len(frames))
    sheet = []
    for i in range(start, len(frames)):
        boxes = tracked[i] + [tuple(m["box"]) for m in manual if m["from"] <= i <= m["to"]]
        out = blur(frames[i], boxes, w, h)
        sys.stdout.buffer.write(out.tobytes())
        if (i - start) % 4 == 0:
            dbg = out.copy()
            cv2.putText(dbg, str(i), (10, 60), cv2.FONT_HERSHEY_SIMPLEX, 2, (0, 255, 255), 4)
            sheet.append(cv2.resize(dbg[400:1280], (w // 4, 880 // 4)))
    cols = 12
    rows = [np.hstack(sheet[k:k + cols] + [np.zeros_like(sheet[0])] * (cols - len(sheet[k:k + cols]))) for k in range(0, len(sheet), cols)]
    cv2.imwrite(f"{debug_dir}/blur-debug2.jpg", np.vstack(rows))
    sys.stderr.write(f"frames written {len(frames) - start}, tracks {len(build_tracks(hits))}\n")


if __name__ == "__main__":
    main()
