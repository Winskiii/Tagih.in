param(
  [string[]]$Names = @('01-prd','02-trd','03-app-flow','04-design-brief','05-backend-schema','06-implementation-plan')
)
# Renders docs/_visuals/*.html to docs/*.png using headless Chrome.
$ErrorActionPreference = 'Stop'
$Names = $Names | ForEach-Object { $_ -split ',' } | Where-Object { $_ }
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
if (-not (Test-Path $chrome)) { $chrome = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' }
$vis = $PSScriptRoot
$docs = Split-Path $vis -Parent
$out = @{ '01-prd'='01-PRD'; '02-trd'='02-TRD'; '03-app-flow'='03-App-Flow'; '04-design-brief'='04-Design-Brief'; '05-backend-schema'='05-Backend-Schema'; '06-implementation-plan'='06-Implementation-Plan' }
foreach ($n in $Names) {
  $html = Join-Path $vis "$n.html"
  $content = Get-Content $html -Raw
  $h = 2000
  if ($content -match 'body\s*\{\s*height:\s*(\d+)px') { $h = [int]$Matches[1] }
  $png = Join-Path $docs ($out[$n] + '.png')
  $url = 'file:///' + ($html -replace '\\','/')
  $cargs = @('--headless=new','--disable-gpu','--hide-scrollbars','--force-device-scale-factor=1',
            "--window-size=1600,$h",'--virtual-time-budget=8000',"--screenshot=$png",$url)
  $ErrorActionPreference = 'Continue'
  & $chrome @cargs 2>&1 | Out-Null
  $ErrorActionPreference = 'Stop'
  Start-Sleep -Milliseconds 300
  if (Test-Path $png) { "{0} -> {1} ({2} KB)" -f $n, $png, [math]::Round((Get-Item $png).Length/1KB) } else { "FAILED: $n" }
}
