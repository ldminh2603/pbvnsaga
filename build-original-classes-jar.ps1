$root = Split-Path -Parent $PSScriptRoot
$classes = Join-Path $root 'WEB-INF\classes'
$outputDirectory = Join-Path $PSScriptRoot 'lib'
$outputJar = Join-Path $outputDirectory 'saga-original-application-classes.jar'

if (-not (Test-Path -LiteralPath $classes)) {
    throw "Original classes folder not found: $classes"
}

New-Item -ItemType Directory -Path $outputDirectory -Force | Out-Null
& jar cf $outputJar -C $classes 'oracle\fsgbu'
if ($LASTEXITCODE -ne 0) {
    throw 'Unable to build saga-original-classes.jar.'
}

Write-Host "Created $outputJar"
