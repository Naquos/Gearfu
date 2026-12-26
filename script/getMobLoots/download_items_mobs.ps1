# ================================================================
#   SCRAPER WAKFU - Telechargement des items et mobs qui les drop
# ================================================================
# Script pour recuperer les items depuis l'encyclopedie et les mobs
# qui les drop en faisant le chemin inverse (item -> mobs)

$maxPages    = 13  # Pages disponibles pour les armures level 55-65 rare/epique
$dataDir     = Join-Path $PSScriptRoot "data_items"
$itemIdsFile = Join-Path $dataDir "item_ids.json"

# Parametres de la recherche
$baseListUrl = "https://www.wakfu.com/fr/mmorpg/encyclopedie/armures?text=&level_min=55&level_max=65&rarities[0]=2&rarities[1]=3&rarities[2]=5&rarities[3]=7&page="

# Creer le dossier data_items si necessaire
if (-not (Test-Path $dataDir)) {
    New-Item -ItemType Directory -Path $dataDir | Out-Null
    Write-Host "[INIT] Dossier 'data_items' cree : $dataDir"
} else {
    Write-Host "[INIT] Dossier 'data_items' existant : $dataDir"
}


# ================================================================
#   PHASE 1 - RECUPERATION DE TOUS LES ID DES ITEMS
# ================================================================

$allItemIds = @()

if (Test-Path $itemIdsFile) {
    Write-Host "`n[PHASE 1] item_ids.json deja present - chargement en cours..."
    $allItemIds = Get-Content $itemIdsFile -Encoding UTF8 | ConvertFrom-Json
    Write-Host "[PHASE 1] $($allItemIds.Count) IDs charges depuis le fichier, etape ignoree."
} else {
    Write-Host "`n[PHASE 1] Recuperation des IDs des items ($maxPages pages)..."

    for ($i = 1; $i -le $maxPages; $i++) {
        $url = "$baseListUrl$i"
        Write-Host "[PHASE 1] Page $i / $maxPages - GET $url"

        try {
            $response = Invoke-WebRequest -Uri $url -UseBasicParsing
        } catch {
            Write-Host "[PHASE 1] ERREUR sur la page $i : $_"
            continue
        }

        $foundOnPage = 0
        $links = $response.Links | Where-Object { $_.href -match "/encyclopedie/armures/[0-9]+" }

        foreach ($link in $links) {
            # Extraction du premier groupe de chiffres dans l'URL
            if ($link.href -match "/armures/([0-9]+)(?:-|$)") {
                $itemId = [int]$Matches[1]
                # Verifier que c'est pas deja dans la liste
                if ($allItemIds -notcontains $itemId) {
                    $allItemIds += $itemId
                    $foundOnPage++
                }
            }
        }

        Write-Host "[PHASE 1] Page $i / $maxPages - $foundOnPage IDs trouves (cumul : $($allItemIds.Count))"

        # Pause aleatoire entre 3 et 5 secondes
        Start-Sleep -Seconds (Get-Random -Minimum 3 -Maximum 5)
    }

    $allItemIds = $allItemIds | Sort-Object -Unique
    Write-Host "[PHASE 1] Termine - $($allItemIds.Count) items uniques trouves."

    $allItemIds | ConvertTo-Json | Set-Content $itemIdsFile -Encoding UTF8
    Write-Host "[PHASE 1] IDs sauvegardes -> $itemIdsFile"
}


# ================================================================
#   PHASE 2 - TELECHARGEMENT DES PAGES HTML PAR ITEM
# ================================================================

$total      = $allItemIds.Count
$counter    = 0
$downloaded = 0
$skipped    = 0
$errors     = 0
$startTime  = Get-Date

function Get-TimeInfo {
    $elapsed   = (Get-Date) - $startTime
    $processed = $counter - $skipped
    
    if ($processed -lt 1) { 
        return "Temps ecoule : $($elapsed.ToString('hh\:mm\:ss')) | Temps restant : calcul en cours..." 
    }

    $avgSeconds = $elapsed.TotalSeconds / $processed
    $remaining  = [timespan]::FromSeconds($avgSeconds * ($total - $counter))
    $eta        = (Get-Date) + $remaining
    
    $elapsedStr  = $elapsed.ToString('hh\:mm\:ss')
    $avgStr      = [math]::Round($avgSeconds, 2)
    $remainStr   = "$([math]::Floor($remaining.TotalHours))h$($remaining.ToString('mm\:ss'))"
    $etaStr      = $eta.ToString('dd/MM HH:mm')
    
    return "Ecoule: $elapsedStr | Moy/item: ${avgStr}s | Restant: $remainStr | ETA: $etaStr"
}

Write-Host "`n[PHASE 2] Telechargement des pages HTML pour $total items..."

foreach ($itemId in $allItemIds) {
    $counter++
    $itemDir = Join-Path $dataDir "item_$itemId"

    # Creer le dossier de l'item s'il n'existe pas
    if (-not (Test-Path $itemDir)) {
        New-Item -ItemType Directory -Path $itemDir | Out-Null
    }

    # Verifier si la page est deja telechargee
    $htmlFile = Join-Path $itemDir "item.html"
    if (Test-Path $htmlFile) {
        Write-Host "[PHASE 2] [$counter / $total] Item $itemId - deja present, ignore"
        $skipped++
        continue
    }

    $url = "https://www.wakfu.com/fr/mmorpg/encyclopedie/armures/$itemId"
    
    Write-Host "[PHASE 2] [$counter / $total] Item $itemId - GET $url"
    Write-Host "  -> $(Get-TimeInfo)"

    try {
        $resp = Invoke-WebRequest -Uri $url -UseBasicParsing
        $resp.Content | Set-Content $htmlFile -Encoding UTF8
        
        $sizeKo = [math]::Round($resp.Content.Length / 1024, 2)
        Write-Host "[PHASE 2] OK Item $itemId - ($sizeKo Ko)"
        $downloaded++
    } catch {
        Write-Host "[PHASE 2] ERREUR Item $itemId - $_"
        $errors++
    }

    # Pause aleatoire entre 3 et 5 secondes pour chaque requete
    Start-Sleep -Seconds (Get-Random -Minimum 3 -Maximum 5)
}


# ================================================================
#   RESUME
# ================================================================

$totalDuration = (Get-Date) - $startTime

Write-Host "`n================================================================"
Write-Host "                   RESUME PHASE 2"
Write-Host "================================================================"
Write-Host "Items parcourus              : $total"
Write-Host "Items ignores (deja presents): $skipped"
Write-Host "Fichiers telecharges         : $downloaded"
Write-Host "Erreurs                      : $errors"
$durationDisplay = "$([math]::Floor($totalDuration.TotalHours))h$($totalDuration.ToString('mm\:ss'))"
Write-Host "Duree totale                 : $durationDisplay"
Write-Host "================================================================"
Write-Host "`nDonnees brutes stockees dans : $dataDir"
Write-Host "Lancez process_items_mobs.ps1 pour extraire les donnees."
