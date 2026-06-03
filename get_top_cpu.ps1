$cores = (Get-CimInstance Win32_ComputerSystem).NumberOfLogicalProcessors
if (!$cores) { $cores = 1 }

$p1 = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.CPU -ne $null }
Start-Sleep -Milliseconds 400
$p2 = Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.CPU -ne $null }

$top = $p2 | ForEach-Object {
    $proc2 = $_
    $proc1 = $p1 | Where-Object { $_.Id -eq $proc2.Id }
    if ($proc1) {
        $cpuTimeDiff = $proc2.CPU - $proc1.CPU
        $cpuPercent = [math]::Round(($cpuTimeDiff / 0.4) * 100 / $cores, 1)
        [PSCustomObject]@{
            Name = $proc2.ProcessName
            Id = $proc2.Id
            Cpu = $cpuPercent
            Mem = [math]::Round($proc2.WorkingSet64 / 1024 / 1024, 0)
        }
    }
} | Sort-Object Cpu -Descending | Select-Object -First 5

if ($top) {
    $top | ConvertTo-Json -Compress
} else {
    "[]"
}
