# Небесный дракон · версия 6

Эталонный файл `dragon-v6.mp4` содержит 960 кадров без звука. Размер кадра 1280 × 768, частота 60 кадров/с.

Для повторной сборки нужны Node.js с пакетом `@napi-rs/canvas@0.1.100`, FFmpeg с libx264, спрайты `dragon.png` и `turns.png` из этой папки и фон с блоками из папки `art` в корне репозитория.

Запустите из этой папки в Bash. Результат сохранится в `preview.mp4`.

```bash
set -eu
work=$(mktemp -d)
for i in 0 1 2 3; do
  node neck6.cjs "$((240*i))" "$((240*i+240))" | ffmpeg -loglevel error -f image2pipe -framerate 60 -vcodec mjpeg -i - -pix_fmt yuv420p -c:v libx264 -threads 2 -preset veryfast -crf 15 "$work/part$i.mp4"
  echo "file part$i.mp4" >> "$work/list.txt"
done
ffmpeg -loglevel error -f concat -safe 0 -i "$work/list.txt" -c copy -movflags faststart preview.mp4
rm "$work"/part*.mp4 "$work/list.txt"
rmdir "$work"
```
