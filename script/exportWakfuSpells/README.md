# Export Wakfu spell data

This Windows script reads the local Wakfu BData and translation archives, exports all 19 playable classes, and writes candidate Gearfu resources. Spell names and descriptions prefer the current client translations over existing Gearfu values. It does not replace `sorts_1.91.json.gz` or `sortsLevel.json.gz`.
For effects whose rendered text changes structure by level, it stores the exact rendered text in a single RLE string value so the existing spell-level UI can display each level faithfully.

Run it from PowerShell:

```powershell
.\script\exportWakfuSpells\export-wakfu-spells.ps1 `
  -WakfuRoot 'D:\path\to\Wakfu' `
  -ResourcesRoot 'C:\path\to\Gearfu-resources'
```

By default, the candidates and `sorts-export-report.json` are written beside the existing resources. An optional `-OutputDirectory` can select a separate destination.
