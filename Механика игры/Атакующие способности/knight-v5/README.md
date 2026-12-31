# Рендер анимации рыцаря

Для сборки нужны Node.js, пакет `@napi-rs/canvas@0.1.100` и FFmpeg. Скрипт использует два спрайта в этой папке и графику из папки `art` в корне репозитория.

Из этой папки выполните команду в Bash.

```bash
node v5.cjs run | ffmpeg -f image2pipe -framerate 30 -vcodec mjpeg -i - -pix_fmt yuv420p -c:v libx264 -threads 4 -preset veryfast -crf 15 -movflags +faststart preview.mp4
```
