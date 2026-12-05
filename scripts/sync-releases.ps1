# Локальная синхронизация релизов YouTube с сайтом.
#
# Запускать на своём ПК: домашний IP YouTube не банит так, как IP GitHub
# Actions, поэтому скачивание работает без файла cookies.
#
# Если YouTube всё-таки попросит вход — раскомментируй строку с
# YOUTUBE_COOKIES_FROM_BROWSER: yt-dlp возьмёт куки из твоего браузера.

$ErrorActionPreference = "Stop"
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

Write-Host "-> обновляю yt-dlp…"
python -m pip install --quiet --upgrade yt-dlp
if ($LASTEXITCODE -ne 0) { throw "Не удалось обновить yt-dlp." }

# $env:YOUTUBE_COOKIES_FROM_BROWSER = "chrome"   # или "edge", "firefox"

Write-Host "-> проверяю релизы…"
node .github/scripts/update-youtube-releases.mjs
if ($LASTEXITCODE -ne 0) { throw "Импорт релизов завершился с ошибкой." }

git add -A -- "music/*.mp3" "music/releases.json"
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) {
  Write-Host "Новых релизов нет."
  exit 0
}

$stamp = Get-Date -Format "yyyy-MM-dd"
git commit -m "chore: sync YouTube releases ($stamp)"
if ($LASTEXITCODE -ne 0) { throw "Не удалось создать коммит." }

git push
if ($LASTEXITCODE -ne 0) { throw "Не удалось отправить изменения на GitHub." }

Write-Host "Готово: релизы загружены и отправлены на сайт."
