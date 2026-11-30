# ================================================================
#       WAKFU - EXTRACTION LOCALE DES ICONES D'ITEMS
# ================================================================

[CmdletBinding(SupportsShouldProcess)]
param(
    [string]$WakfuDirectory = "D:\Users\Maxence\jeux\Wakfu",
    [string]$OutputDirectory = (Join-Path $PSScriptRoot "items")
)

$archivePath = Join-Path $WakfuDirectory "contents\gui_jar\gui.jar"


function Add-TgaConverter {
    if ("WakfuItemImageConverter" -as [type]) {
        return
    }

    Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Runtime.InteropServices;

public static class WakfuItemImageConverter
{
    public static void ConvertToPng(Stream source, string destinationPath)
    {
        var header = ReadExactly(source, 18);
        var imageIdLength = header[0];
        var colorMapType = header[1];
        var imageType = header[2];
        var width = BitConverter.ToUInt16(header, 12);
        var height = BitConverter.ToUInt16(header, 14);
        var pixelDepth = header[16];
        var descriptor = header[17];

        if (colorMapType != 0 || imageType != 2 || (pixelDepth != 24 && pixelDepth != 32) ||
            width == 0 || height == 0)
        {
            throw new InvalidDataException("Format TGA d'item non pris en charge.");
        }

        if (imageIdLength > 0)
        {
            ReadExactly(source, imageIdLength);
        }

        var bytesPerPixel = pixelDepth / 8;
        var pixelCount = checked(width * height);
        var sourcePixels = ReadExactly(source, checked(pixelCount * bytesPerPixel));
        var topOrigin = (descriptor & 0x20) != 0;
        var rightOrigin = (descriptor & 0x10) != 0;

        using (var bitmap = new Bitmap(width, height, PixelFormat.Format32bppArgb))
        {
            var bitmapData = bitmap.LockBits(
                new Rectangle(0, 0, width, height),
                ImageLockMode.WriteOnly,
                PixelFormat.Format32bppArgb);

            try
            {
                var outputPixels = new byte[checked(bitmapData.Stride * height)];
                for (var sourceY = 0; sourceY < height; sourceY++)
                {
                    var destinationY = topOrigin ? sourceY : height - sourceY - 1;
                    for (var sourceX = 0; sourceX < width; sourceX++)
                    {
                        var destinationX = rightOrigin ? width - sourceX - 1 : sourceX;
                        var sourceOffset = (sourceY * width + sourceX) * bytesPerPixel;
                        var destinationOffset = destinationY * bitmapData.Stride + destinationX * 4;

                        outputPixels[destinationOffset] = sourcePixels[sourceOffset];
                        outputPixels[destinationOffset + 1] = sourcePixels[sourceOffset + 1];
                        outputPixels[destinationOffset + 2] = sourcePixels[sourceOffset + 2];
                        outputPixels[destinationOffset + 3] =
                            bytesPerPixel == 4 ? sourcePixels[sourceOffset + 3] : (byte)255;
                    }
                }

                Marshal.Copy(outputPixels, 0, bitmapData.Scan0, outputPixels.Length);
            }
            finally
            {
                bitmap.UnlockBits(bitmapData);
            }

            bitmap.Save(destinationPath, ImageFormat.Png);
        }
    }

    private static byte[] ReadExactly(Stream source, int length)
    {
        var buffer = new byte[length];
        var offset = 0;

        while (offset < length)
        {
            var bytesRead = source.Read(buffer, offset, length - offset);
            if (bytesRead == 0)
            {
                throw new EndOfStreamException("Fichier TGA incomplet.");
            }

            offset += bytesRead;
        }

        return buffer;
    }
}
"@
}


if (-not (Test-Path -LiteralPath $archivePath -PathType Leaf)) {
    throw "Archive Wakfu introuvable : $archivePath. Vérifiez le chemin avec -WakfuDirectory."
}

if (-not (Test-Path -LiteralPath $OutputDirectory -PathType Container)) {
    New-Item -ItemType Directory -Path $OutputDirectory -Force -ErrorAction Stop | Out-Null
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-TgaConverter

$archive = [System.IO.Compression.ZipFile]::OpenRead($archivePath)
$stopwatch = [System.Diagnostics.Stopwatch]::StartNew()
$extracted = 0
$skipped = 0
$errors = 0

try {
    $itemEntries = @(
        $archive.Entries |
            Where-Object { $_.FullName -match '^icons/items/64/([0-9]+)\.tga$' } |
            Sort-Object { [Int64]([regex]::Match($_.FullName, '[0-9]+').Value) }
    )
    $total = $itemEntries.Count

    if ($total -eq 0) {
        throw "Aucune icône d'item trouvée dans l'archive : $archivePath"
    }

    Write-Host "[INIT] Icônes trouvées dans le client Wakfu : $total"
    Write-Host "[INIT] Dossier de sortie : $OutputDirectory"

    for ($index = 0; $index -lt $total; $index++) {
        $entry = $itemEntries[$index]
        $itemId = [regex]::Match($entry.FullName, '^icons/items/64/([0-9]+)\.tga$').Groups[1].Value
        $destinationPath = Join-Path $OutputDirectory "$itemId.png"
        $temporaryPath = Join-Path $OutputDirectory ".$itemId.$([guid]::NewGuid().ToString('N')).tmp"
        $progress = $index + 1

        if (Test-Path -LiteralPath $destinationPath -PathType Leaf) {
            $skipped++
            continue
        }

        if (-not $PSCmdlet.ShouldProcess($destinationPath, "Extraire l'icône locale de l'item $itemId")) {
            continue
        }

        try {
            $source = $entry.Open()
            try {
                [WakfuItemImageConverter]::ConvertToPng($source, $temporaryPath)
            } finally {
                $source.Dispose()
            }

            Move-Item -LiteralPath $temporaryPath -Destination $destinationPath -ErrorAction Stop
            $extracted++
        } catch {
            $errors++
            Write-Host "[$progress / $total] Item $itemId - [ERREUR] $($_.Exception.Message)"
        } finally {
            if (Test-Path -LiteralPath $temporaryPath -PathType Leaf) {
                Remove-Item -LiteralPath $temporaryPath -Force -ErrorAction Stop
            }
        }

        if ($progress % 250 -eq 0 -or $progress -eq $total) {
            Write-Progress -Activity "Extraction des icônes Wakfu" -Status "$progress / $total" -PercentComplete (($progress / $total) * 100)
        }
    }
} finally {
    $archive.Dispose()
    $stopwatch.Stop()
    Write-Progress -Activity "Extraction des icônes Wakfu" -Completed
}

Write-Host "`n[RÉSUMÉ]"
Write-Host "  Icônes trouvées          : $total"
Write-Host "  Images extraites         : $extracted"
Write-Host "  Images déjà présentes    : $skipped"
Write-Host "  Erreurs                  : $errors"
Write-Host "  Temps total              : $($stopwatch.Elapsed.ToString('hh\:mm\:ss'))"
Write-Host "  Archive source           : $archivePath"
Write-Host "  Dossier de sortie        : $OutputDirectory"

if ($errors -gt 0) {
    exit 1
}
