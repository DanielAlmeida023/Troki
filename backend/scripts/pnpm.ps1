# Keep native flags intact: an advanced PowerShell parameter block consumes -D as -Debug.
$TaskArguments = $args
$packageManager = Get-Command pnpm -ErrorAction SilentlyContinue
if ($packageManager) {
    & $packageManager.Source @TaskArguments
    exit $LASTEXITCODE
}
$nodeExecutable = (Get-Command node -ErrorAction Stop).Source
$bundledManager = [IO.Path]::GetFullPath((Join-Path (Split-Path $nodeExecutable) '../node_modules/pnpm/bin/pnpm.cjs'))
if (Test-Path -LiteralPath $bundledManager) {
    & $nodeExecutable $bundledManager @TaskArguments
    exit $LASTEXITCODE
}
throw 'Instala pnpm 11.25.0 o añádelo al PATH para ejecutar el proyecto.'
