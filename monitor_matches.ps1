param(
    [int]$UmpireId = 1
)

$prev = ""
while ($true) {
    try {
        $uri = "http://127.0.0.1:8000/api/umpire-matches/$UmpireId/"
        $r = Invoke-RestMethod -Uri $uri -Method GET -ErrorAction Stop
        if ($r.matches.Count -gt 0) {
            $first = $r.matches[0]
            $json = $first | ConvertTo-Json -Depth 8
            if ($json -ne $prev) {
                $prev = $json
                Write-Host '--- New top match for umpire ---'
                Write-Host $json
            }
        }
    } catch {
        Write-Host 'ERROR:' $_.Exception.Message
    }
    Start-Sleep -Seconds 1
}
