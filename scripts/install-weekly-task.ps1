# Ставит еженедельную задачу Windows: каждую пятницу запускать
# scripts/sync-releases.ps1 и выгружать новые релизы на сайт.
#
# Запусти один раз:
#   powershell -ExecutionPolicy Bypass -File scripts/install-weekly-task.ps1

$ErrorActionPreference = "Stop"
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}

$script = Join-Path $PSScriptRoot "sync-releases.ps1"
$action = New-ScheduledTaskAction `
  -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$script`""
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Friday -At "18:00"

Register-ScheduledTask `
  -TaskName "DENDOR bio - YouTube releases" `
  -Action $action `
  -Trigger $trigger `
  -Description "Раз в пятницу проверяет новые релизы YouTube и обновляет музыку на bio-странице." `
  -Force | Out-Null

Write-Host "Готово. Задача «DENDOR bio - YouTube releases» будет запускаться по пятницам в 18:00."
