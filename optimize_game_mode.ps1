param (
    [bool]$Enable
)

# Helper: EmptyWorkingSet for RAM Optimization
function Optimize-Ram {
    $code = @"
using System;
using System.Runtime.InteropServices;
public class MemoryOptimizer {
    [DllImport("psapi.dll", EntryPoint = "EmptyWorkingSet")]
    public static extern bool EmptyWorkingSet(IntPtr hProcess);
}
"@
    try { Add-Type -TypeDefinition $code -ErrorAction SilentlyContinue } catch {}
    Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
        try { [MemoryOptimizer]::EmptyWorkingSet($_.Handle) | Out-Null } catch {}
    }
    [System.GC]::Collect()
}

# Helper: Clean Temp files
function Clean-Temp {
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
                try { Remove-Item $_.FullName -Force -Recurse -ErrorAction SilentlyContinue } catch {}
            }
        }
    }
    Clean-Dir $env:TEMP
    Clean-Dir "C:\Windows\Temp"
}

# Common background application processes that consume CPU/RAM
$backgroundHogs = @("chrome", "msedge", "firefox", "spotify", "discord", "steamwebhelper", "epicgameslauncher", "teams")

if ($Enable) {
    # 1. Clean RAM & Temp storage
    Optimize-Ram
    Clean-Temp

    # 2. Lower CPU Priority of background hogs to "BelowNormal" to prevent stutters
    foreach ($name in $backgroundHogs) {
        $procs = Get-Process -Name $name -ErrorAction SilentlyContinue
        foreach ($p in $procs) {
            try {
                if ($p.PriorityClass -eq "Normal") {
                    $p.PriorityClass = "BelowNormal"
                }
            } catch {}
        }
    }

    # 3. Detect the game (highest CPU user process that isn't system or browser)
    # Give it "High" priority for improved CPU scheduling
    $excluded = @("idle", "system", "powershell", "electron", "nitrometrics", "node", "explorer", "dwm", "chrome", "msedge", "firefox", "discord", "spotify", "steamwebhelper")
    $topProc = Get-Process | 
        Where-Object { $_.CPU -ne $null -and $_.ProcessName -notIn $excluded } | 
        Sort-Object CPU -Descending | 
        Select-Object -First 1

    if ($topProc) {
        try {
            $topProc.PriorityClass = "High"
        } catch {}
    }

    Write-Output "Game Boost applied: Memory freed, background tasks minimized, game priority elevated."
} else {
    # Restore background applications priority to "Normal"
    foreach ($name in $backgroundHogs) {
        $procs = Get-Process -Name $name -ErrorAction SilentlyContinue
        foreach ($p in $procs) {
            try {
                if ($p.PriorityClass -eq "BelowNormal") {
                    $p.PriorityClass = "Normal"
                }
            } catch {}
        }
    }
    Write-Output "Game Boost restored: Background tasks set back to normal."
}
