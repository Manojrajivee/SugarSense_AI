# Local PostgreSQL Backup Script (Windows PowerShell)
param(
    [string]$DbHost = "localhost",
    [string]$DbName = "sugarsense",
    [string]$DbUser = "sugarsense_app",
    [string]$PgBin = "C:\Program Files\PostgreSQL\16\bin"
)

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile = Join-Path $PSScriptRoot "sugarsense_$timestamp.dump"
& "$PgBin\pg_dump.exe" -h $DbHost -U $DbUser -F c -f $outFile $DbName
if ($LASTEXITCODE -eq 0) {
    Write-Output "Backup saved to $outFile"
} else {
    Write-Error "Backup failed with exit code $LASTEXITCODE"
}
