# Complete les noms manquants sans regenerer les autres donnees des monstres.
$ErrorActionPreference = 'Stop'
$monstersFile = Join-Path $PSScriptRoot 'monstres_drops_gfx_names.json'
$dataDir = Join-Path $PSScriptRoot 'data'
$languageUrls = [ordered]@{
    fr = 'https://www.wakfu.com/fr/mmorpg/encyclopedie/monstres/{0}'
    en = 'https://www.wakfu.com/en/mmorpg/encyclopedia/monsters/{0}'
    es = 'https://www.wakfu.com/es/mmorpg/enciclopedia/monstruos/{0}'
    pt = 'https://www.wakfu.com/pt/mmorpg/enciclopedia/monstros/{0}'
}

function Get-MobName([string]$html) {
    $match = [regex]::Match($html, '<h1\s+class="ak-return-link"[^>]*>(.*?)</h1>', [System.Text.RegularExpressions.RegexOptions]::Singleline)
    if (-not $match.Success) { return '' }
    $text = [regex]::Replace($match.Groups[1].Value, '<[^>]+>', '')
    $text = [System.Net.WebUtility]::HtmlDecode($text)
    return ([regex]::Replace($text, '\s+', ' ')).Trim()
}

function Show-TimeInfo([int]$completed, [int]$total, [datetime]$startTime) {
    $elapsed = (Get-Date) - $startTime
    $remaining = [timespan]::FromSeconds((($elapsed.TotalSeconds + 4) / $completed) * ($total - $completed))
    Write-Host "[TEMPS] Ecoule : $([math]::Floor($elapsed.TotalHours))h$($elapsed.ToString('mm\:ss')) ; restant estime : $([math]::Floor($remaining.TotalHours))h$($remaining.ToString('mm\:ss'))"
}

if (-not (Test-Path -LiteralPath $monstersFile -PathType Leaf)) {
    throw "Fichier de monstres introuvable : $monstersFile"
}

$monsters = @(Get-Content -LiteralPath $monstersFile -Raw -Encoding UTF8 | ConvertFrom-Json)
if ($monsters.Count -eq 1 -and $monsters[0] -is [array]) {
    $monsters = $monsters[0]
}
$pending = [System.Collections.Generic.List[object]]::new()
$updated = 0
$cached = 0
$errors = 0

foreach ($monster in $monsters) {
    if ($null -eq $monster.idMob -or [int]$monster.idMob -le 0) {
        throw 'Entree de monstre sans ID valide.'
    }
    if ($null -eq $monster.name) {
        if ($monster.PSObject.Properties['name']) {
            $monster.name = [PSCustomObject]@{}
        } else {
            $monster | Add-Member -NotePropertyName 'name' -NotePropertyValue ([PSCustomObject]@{})
        }
    }
    foreach ($lang in $languageUrls.Keys) {
        $property = $monster.name.PSObject.Properties[$lang]
        if ($null -ne $property -and -not [string]::IsNullOrWhiteSpace([string]$property.Value)) {
            continue
        }

        $htmlFile = Join-Path (Join-Path $dataDir ([string]$monster.idMob)) "$lang.html"
        $name = ''
        if (Test-Path -LiteralPath $htmlFile -PathType Leaf) {
            $name = Get-MobName (Get-Content -LiteralPath $htmlFile -Raw -Encoding UTF8)
        }
        if (-not [string]::IsNullOrWhiteSpace($name)) {
            if ($null -eq $property) {
                $monster.name | Add-Member -NotePropertyName $lang -NotePropertyValue $name
            } else {
                $property.Value = $name
            }
            $updated++
            $cached++
            Write-Host "[LOCAL] Mob $($monster.idMob) [$lang] : $name"
        } else {
            $pending.Add([PSCustomObject]@{ monster = $monster; lang = $lang; htmlFile = $htmlFile })
        }
    }
}

Write-Host "[INIT] Noms trouves localement : $cached ; requetes necessaires : $($pending.Count)"
$startTime = Get-Date
$completed = 0
$requests = 0
foreach ($job in $pending) {
    if ($requests -gt 0) {
        $delay = Get-Random -Minimum 3000 -Maximum 5001
        Write-Host "[PAUSE] $([math]::Round($delay / 1000, 2)) secondes"
        Start-Sleep -Milliseconds $delay
    }
    $id = [int]$job.monster.idMob
    $url = $languageUrls[$job.lang] -f $id
    $requests++
    Write-Host "[WEB] [$requests / $($pending.Count)] Mob $id [$($job.lang)] : GET $url"
    try {
        $response = Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 60
    } catch {
        Write-Warning "Echec de la requete pour le monstre $id [$($job.lang)] : $_"
        $errors++
        $completed++
        Show-TimeInfo $completed $pending.Count $startTime
        continue
    }

    $expectedPath = [regex]::Escape(([uri]$url).AbsolutePath) + '(?:-|/|$)'
    if ($response.BaseResponse.ResponseUri.AbsolutePath -notmatch "^$expectedPath") {
        Write-Warning "Redirection inattendue pour le monstre $id [$($job.lang)] : $($response.BaseResponse.ResponseUri)"
        $errors++
    } else {
        $name = Get-MobName $response.Content
        if ([string]::IsNullOrWhiteSpace($name)) {
            Write-Warning "Nom absent de l'encyclopedie pour le monstre $id [$($job.lang)]."
            $errors++
        } else {
            $property = $job.monster.name.PSObject.Properties[$job.lang]
            if ($null -eq $property) {
                $job.monster.name | Add-Member -NotePropertyName $job.lang -NotePropertyValue $name
            } else {
                $property.Value = $name
            }
            $updated++
            Write-Host "[WEB] Nom trouve : $name"
            if (-not (Test-Path -LiteralPath $job.htmlFile)) {
                $directory = Split-Path -Parent $job.htmlFile
                New-Item -ItemType Directory -Path $directory -Force | Out-Null
                Set-Content -LiteralPath $job.htmlFile -Value $response.Content -Encoding UTF8
            }
        }
    }
    $completed++
    Show-TimeInfo $completed $pending.Count $startTime
}

if ($updated -gt 0) {
    $tempFile = Join-Path $PSScriptRoot ("monstres_drops_gfx_names." + [guid]::NewGuid().ToString('N') + '.tmp')
    $backupFile = "$tempFile.bak"
    try {
        ConvertTo-Json -InputObject @($monsters) -Depth 15 | Set-Content -LiteralPath $tempFile -Encoding UTF8
        [System.IO.File]::Replace($tempFile, $monstersFile, $backupFile)
        Remove-Item -LiteralPath $backupFile
    } finally {
        if (Test-Path -LiteralPath $tempFile) { Remove-Item -LiteralPath $tempFile }
    }
    Write-Host "[EXPORT] Fichier mis a jour : $monstersFile"
} else {
    Write-Host '[EXPORT] Aucun nom ajoute ; fichier inchange.'
}
Write-Host "[RESUME] Noms ajoutes : $updated (dont $cached locaux) ; noms non recuperes : $errors."
if ($errors -gt 0) { exit 1 }
