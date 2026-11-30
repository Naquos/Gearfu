param(
    [Parameter(Mandatory = $true)]
    [string] $WakfuRoot,

    [Parameter(Mandatory = $true)]
    [string] $ResourcesRoot,

    [string] $OutputDirectory = $ResourcesRoot
)

$ErrorActionPreference = 'Stop'
$WakfuRoot = [System.IO.Path]::GetFullPath($WakfuRoot)
$ResourcesRoot = [System.IO.Path]::GetFullPath($ResourcesRoot)
$OutputDirectory = [System.IO.Path]::GetFullPath($OutputDirectory)
$scriptDirectory = Split-Path -Parent $MyInvocation.MyCommand.Path
$javaSource = Join-Path $scriptDirectory 'ExportWakfuSpells.java'
$buildDirectory = Join-Path $env:TEMP 'gearfu-wakfu-spell-export-classes'

if (-not (Test-Path -LiteralPath (Join-Path $WakfuRoot 'lib'))) {
    throw "Wakfu lib directory not found: $WakfuRoot"
}
if (-not (Test-Path -LiteralPath (Join-Path $ResourcesRoot 'sorts_1.91.json.gz'))) {
    throw "Gearfu resource file not found: $ResourcesRoot"
}

New-Item -ItemType Directory -Force -Path $buildDirectory | Out-Null
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$classpath = Join-Path $WakfuRoot 'lib\*'

& javac -encoding UTF-8 -cp $classpath -d $buildDirectory $javaSource
if ($LASTEXITCODE -ne 0) {
    throw "Could not compile the local Wakfu spell exporter (exit code $LASTEXITCODE)"
}

& java -cp "$classpath;$buildDirectory" ExportWakfuSpells $WakfuRoot $ResourcesRoot $OutputDirectory
if ($LASTEXITCODE -ne 0) {
    throw "Wakfu spell export failed (exit code $LASTEXITCODE)"
}
