# EmptyWorkingSet RAM Optimization
$code = @"
using System;
using System.Runtime.InteropServices;
public class MemoryOptimizer {
    [DllImport("psapi.dll", EntryPoint = "EmptyWorkingSet")]
    public static extern bool EmptyWorkingSet(IntPtr hProcess);
}
"@

try { 
    Add-Type -TypeDefinition $code -ErrorAction SilentlyContinue 
} catch {}

Get-Process -ErrorAction SilentlyContinue | ForEach-Object {
    try { 
        [MemoryOptimizer]::EmptyWorkingSet($_.Handle) | Out-Null 
    } catch {}
}

[System.GC]::Collect()
