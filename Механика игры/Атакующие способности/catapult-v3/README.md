# Катапульта v3

Для рендера нужны Node.js с @napi-rs/canvas 0.1.100, FFmpeg с libx264 и папка art в корне проекта. Из этой папки запустите в Bash

```bash
for mode in stand fall; do
  node cart3.cjs 0 768 "$mode" | ffmpeg -f image2pipe -framerate 60 -vcodec mjpeg -i - -pix_fmt yuv420p -c:v libx264 -preset veryfast -crf 15 -movflags faststart "preview-$mode.mp4"
done
```

Без аргумента режима скрипт выбирает исход один раз при запуске с вероятностью падения 10%.
