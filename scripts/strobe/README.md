# Strobe clip with blurred faces

`public/media/strobe.mp4` comes from `20261018_023139.mp4` (5.3 s to 16.3 s, minus the first 40 frames).
Faces are found with OpenCV's YuNet detector, linked into tracks, and blurred; `manual.json` adds boxes
for faces the detector misses (mostly profiles lit by a single strobe flash).

```bash
M=path/to/scratch            # anywhere outside the project
curl -L -o $M/yunet.onnx https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx
ffmpeg -ss 5.3 -t 11 -i ~/Videos/SchuweLichtenMedia/20261018_023139.mp4 -vf "scale=720:-2,fps=30" -an -c:v libx264 -crf 8 $M/inter.mp4
uv run --no-project --with opencv-python-headless --with numpy python -I scripts/strobe/blur_faces.py \
  $M/inter.mp4 $M/yunet.onnx $M scripts/strobe/manual.json 40 > $M/raw.bgr
ffmpeg -f rawvideo -pix_fmt bgr24 -s 720x1280 -r 30 -i $M/raw.bgr -an -c:v libx264 -preset slow \
  -pix_fmt yuv420p -movflags +faststart -crf 24 public/media/strobe.mp4
# Poster (shown until someone presses play): frame 145, mid-flash.
ffmpeg -i public/media/strobe.mp4 -vf "select=eq(n\,145)" -fps_mode passthrough -frames:v 1 \
  -c:v libwebp -quality 78 public/media/strobe.webp
```

Check every flash frame before publishing (`$M/blur-debug2.jpg` shows every fourth frame): a face is often
visible for only one frame, exactly when the strobe fires.

The clip flashes far more than three times per second, so the site never autoplays it (WCAG 2.3.1).
