$samples = (Get-Counter -Counter '\Network Interface(*)\Bytes Received/sec', '\Network Interface(*)\Bytes Sent/sec' -ErrorAction SilentlyContinue).CounterSamples
$rx = 0
$tx = 0
foreach ($s in $samples) {
    if ($s.Path -like "*received*") {
        $rx += $s.CookedValue
    } elseif ($s.Path -like "*sent*") {
        $tx += $s.CookedValue
    }
}
$result = [PSCustomObject]@{
    RxBytes = [Math]::Round($rx)
    TxBytes = [Math]::Round($tx)
}
Write-Output ($result | ConvertTo-Json -Compress)
