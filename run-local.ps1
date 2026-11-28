param(
    [string]$ApiUrl = 'http://localhost:8080/api'
)

$originalLocation = Get-Location
$hadApiUrl = Test-Path Env:VITE_API_URL
$originalApiUrl = $env:VITE_API_URL

try {
    $env:VITE_API_URL = $ApiUrl
    Set-Location -LiteralPath $PSScriptRoot
    npm run dev
}
finally {
    Set-Location -LiteralPath $originalLocation

    if ($hadApiUrl) {
        $env:VITE_API_URL = $originalApiUrl
    }
    else {
        Remove-Item Env:VITE_API_URL -ErrorAction SilentlyContinue
    }
}
