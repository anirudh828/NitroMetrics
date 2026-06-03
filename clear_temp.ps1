# Clear Windows and User Temporary Storage and return the amount of bytes freed
$freed = 0

function Clean-Dir ($dirPath) {
    if (Test-Path $dirPath) {
        Get-ChildItem -Path $dirPath -File -Recurse -Force -ErrorAction SilentlyContinue | ForEach-Object {
            try {
                $len = $_.Length
                Remove-Item $_.FullName -Force -ErrorAction Stop
                $freed += $len
            } catch {}
        }
        Get-ChildItem -Path $dirPath -Directory -Recurse -Force -ErrorAction SilentlyContinue | ForEach-Object {
            try { 
                Remove-Item $_.FullName -Force -Recurse -ErrorAction SilentlyContinue 
            } catch {}
        }
    }
}

Clean-Dir $env:TEMP
Clean-Dir "C:\Windows\Temp"

Write-Output $freed
