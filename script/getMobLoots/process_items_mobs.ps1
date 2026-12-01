# ================================================================
#   SCRAPER WAKFU - TRAITEMENT DES ITEMS ET MOBS QUI LES DROP
# ================================================================
# Script pour extraire les IDs des mobs depuis les pages des items
# et enrichir les drops des monstres existants.

$ErrorActionPreference = 'Stop'
$dataDir      = Join-Path $PSScriptRoot "data_items"
$itemIdsFile  = Join-Path $dataDir "item_ids.json"
$outputFile   = Join-Path $PSScriptRoot "items_mobs_mapping.json"
$monstersFile = Join-Path $PSScriptRoot "monstres_drops_gfx_names.json"

# Regex pour extraire les IDs des mobs depuis les URLs
$mobLinkRegex = "/encyclopedie/monstres/([0-9]+)"
$itemNameRegex = '<h1\s+class="ak-return-link"[^>]*>(.*?)</h1>'


# ================================================================
#   VERIFICATIONS PRELIMINAIRES
# ================================================================

if (-not (Test-Path $dataDir)) {
    Write-Host "[ERREUR] Dossier 'data_items' introuvable : $dataDir"
    Write-Host "[INFO] Lancez d'abord download_items_mobs.ps1"
    exit 1
}

if (-not (Test-Path $itemIdsFile)) {
    Write-Host "[ERREUR] Fichier item_ids.json introuvable : $itemIdsFile"
    Write-Host "[INFO] Lancez d'abord download_items_mobs.ps1"
    exit 1
}

if (-not (Test-Path $monstersFile)) {
    throw "Fichier de monstres introuvable : $monstersFile"
}

$monsters = @(Get-Content $monstersFile -Raw -Encoding UTF8 | ConvertFrom-Json)
# ConvertFrom-Json peut renvoyer le tableau JSON comme un seul objet.
if ($monsters.Count -eq 1 -and $monsters[0] -is [array]) {
    $monsters = $monsters[0]
}
$monstersById = @{}
foreach ($monster in $monsters) {
    if ($null -eq $monster.idMob -or $null -eq $monster.idsDrop -or $monster.idsDrop -isnot [array]) {
        throw "Entree de monstre invalide dans $monstersFile"
    }
    $id = [int]$monster.idMob
    if ($monstersById.ContainsKey($id)) {
        throw "ID de monstre en double : $id"
    }
    $monstersById[$id] = $monster
}

Write-Host "[INIT] Chargement des IDs depuis $itemIdsFile ..."
$allItemIds = @(Get-Content $itemIdsFile -Raw -Encoding UTF8 | ConvertFrom-Json)
if ($allItemIds.Count -eq 1 -and $allItemIds[0] -is [array]) {
    $allItemIds = $allItemIds[0]
}
$total = $allItemIds.Count
Write-Host "[INIT] OK - $total items a traiter"


# ================================================================
#   TRAITEMENT DES ITEMS
# ================================================================

$finalResult = [System.Collections.Generic.List[PSCustomObject]]::new()
$counter     = 0
$processed   = 0
$skipped     = 0
$warnings    = 0
$added       = 0
$unknownMobs = @{}
$startTime   = Get-Date

function Get-TimeInfo {
    $elapsed = (Get-Date) - $startTime
    if ($processed -lt 1) { 
        return "Temps ecoule : $($elapsed.ToString('hh\:mm\:ss'))"
    }

    $avgSeconds = $elapsed.TotalSeconds / $processed
    $remaining  = [timespan]::FromSeconds($avgSeconds * ($total - $processed))
    $eta        = (Get-Date) + $remaining
    
    $elapsedStr = $elapsed.ToString('hh\:mm\:ss')
    $remainStr  = "$([math]::Floor($remaining.TotalHours))h$($remaining.ToString('mm\:ss'))"
    $etaStr     = $eta.ToString('dd/MM HH:mm')
    
    return "Ecoule: $elapsedStr | Restant: $remainStr | ETA: $etaStr"
}

Write-Host "`n[TRAITEMENT] Debut de l'extraction des mobs par item..."

foreach ($itemId in $allItemIds) {
    $counter++
    $itemDir = Join-Path $dataDir "item_$itemId"
    $htmlFile = Join-Path $itemDir "item.html"

    Write-Host "`n[TRAITEMENT] [$counter / $total] Item $itemId"

    # Verifier que le fichier HTML existe
    if (-not (Test-Path $htmlFile)) {
        Write-Host "  Avertissement : Fichier manquant - item ignore"
        $warnings++
        $skipped++
        continue
    }

    try {
        $htmlContent = Get-Content $htmlFile -Raw -Encoding UTF8
    } catch {
        Write-Host "  ERREUR : Erreur de lecture du fichier : $_"
        $warnings++
        $skipped++
        continue
    }

    # ---- EXTRACTION DU NOM DE L'ITEM ----
    $nameMatch = [regex]::Match($htmlContent, $itemNameRegex, [System.Text.RegularExpressions.RegexOptions]::Singleline)
    $itemName = ""
    
    if ($nameMatch.Success) {
        $innerHtml = $nameMatch.Groups[1].Value
        $textOnly  = [regex]::Replace($innerHtml, '<[^>]+>', '')
        $textOnly  = [System.Net.WebUtility]::HtmlDecode($textOnly)
        $itemName  = ($textOnly -replace '[\r\n\t]', ' ') -replace '\s{2,}', ' '
        $itemName  = $itemName.Trim()
        Write-Host "  Nom         : $itemName"
    } else {
        Write-Host "  Avertissement : Nom introuvable"
        $warnings++
    }

    # ---- EXTRACTION DES IDS DES MOBS ----
    $mobIds = @()
    $mobMatches = [regex]::Matches($htmlContent, $mobLinkRegex)
    
    foreach ($match in $mobMatches) {
        $mobId = [int]$match.Groups[1].Value
        # Eviter les doublons
        if ($mobIds -notcontains $mobId) {
            $mobIds += $mobId
        }
    }

    # Trier les IDs des mobs
    $mobIds = @($mobIds | Sort-Object)
    
    if ($mobIds.Count -eq 0) {
        Write-Host "  Avertissement : Aucun mob trouve pour cet item"
        $warnings++
    } else {
        Write-Host "  Mobs drop   : $($mobIds.Count) mob(s) -> $($mobIds -join ', ')"
    }

    foreach ($mobId in $mobIds) {
        if (-not $monstersById.ContainsKey($mobId)) {
            $unknownMobs[$mobId] = $true
            Write-Warning "Monstre $mobId absent de $monstersFile : item $itemId non ajoute."
            continue
        }

        $monster = $monstersById[$mobId]
        if ($monster.idsDrop -notcontains [int]$itemId) {
            $monster.idsDrop = @($monster.idsDrop + [int]$itemId | Sort-Object -Unique)
            $added++
        }
    }

    # Ajouter a l'entree finale
    $finalResult.Add([PSCustomObject]@{
        itemId   = $itemId
        name     = $itemName
        mobIds   = $mobIds
    })

    $processed++
    Write-Host "  -> $(Get-TimeInfo)"
}


# ================================================================
#   EXPORT JSON
# ================================================================

Write-Host "`n[EXPORT] Ecriture de $($finalResult.Count) entrees -> $outputFile ..."

try {
    ConvertTo-Json -InputObject @($finalResult.ToArray()) -Depth 15 | Set-Content $outputFile -Encoding UTF8
    
    $fileSizeKo = [math]::Round((Get-Item $outputFile).Length / 1024, 1)
    Write-Host "[OK EXPORT] Fichier ecrit ($fileSizeKo Ko)"
} catch {
    Write-Host "[ERREUR EXPORT] Erreur lors de l'ecriture : $_"
    exit 1
}

if ($added -gt 0) {
    $tempFile = Join-Path $PSScriptRoot ("monstres_drops_gfx_names." + [guid]::NewGuid().ToString('N') + ".tmp")
    $backupFile = "$tempFile.bak"
    try {
        ConvertTo-Json -InputObject @($monsters) -Depth 15 | Set-Content $tempFile -Encoding UTF8
        [System.IO.File]::Replace($tempFile, $monstersFile, $backupFile)
        Remove-Item $backupFile
    } finally {
        if (Test-Path $tempFile) {
            Remove-Item $tempFile
        }
    }
    Write-Host "[EXPORT] Fichier des monstres enrichi : $monstersFile"
} else {
    Write-Host "[EXPORT] Aucun nouveau drop ; fichier des monstres inchange."
}


# ================================================================
#   RESUME
# ================================================================

$totalDuration = (Get-Date) - $startTime

Write-Host "`n================================================================"
Write-Host "                     RESUME TRAITEMENT"
Write-Host "================================================================"
Write-Host "Items parcourus              : $total"
Write-Host "Items traites                : $processed"
Write-Host "Items ignores                : $skipped"
Write-Host "Avertissements               : $warnings"
Write-Host "Drops ajoutes                : $added"
Write-Host "Monstres absents             : $($unknownMobs.Count)"
$durationDisplay = "$([math]::Floor($totalDuration.TotalHours))h$($totalDuration.ToString('mm\:ss'))"
Write-Host "Duree totale                 : $durationDisplay"
Write-Host "================================================================"

Write-Host "`nFichier de sortie       : $outputFile"
Write-Host "Entrees dans le fichier : $($finalResult.Count)"

# Afficher quelques stats supplementaires
$totalMobsDropping = 0
foreach ($entry in $finalResult) {
    $totalMobsDropping += $entry.mobIds.Count
}

$avgMobsPerItem = if ($processed -gt 0) { [math]::Round($totalMobsDropping / $processed, 2) } else { 0 }

Write-Host "`nSTATISTIQUES SUPPLEMENTAIRES"
Write-Host "   - Nombre de liens mobs trouves : $totalMobsDropping"
Write-Host "   - Mobs en moyenne par item    : $avgMobsPerItem"
