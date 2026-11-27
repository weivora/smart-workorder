Write-Host "Starting Smart Work Order server..." -ForegroundColor Cyan
$java = "D:\java\bin\java.exe"
if (-not (Test-Path $java)) {
    $java = "java"
}
$jar = Join-Path $PSScriptRoot "server\target\workorder-server-1.0.0.jar"
if (-not (Test-Path $jar)) {
    $jar = Join-Path $PSScriptRoot "server\workorder-server-1.0.0.jar"
}
Push-Location (Join-Path $PSScriptRoot "server")
& $java -jar $jar
Pop-Location
