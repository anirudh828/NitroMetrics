const { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');

// Disable hardware acceleration to resolve GPU rendering/composition issues under Admin privileges (UIPI)
app.disableHardwareAcceleration();

let mainWindow;
let tray;
let lastCpuMetrics = getCPUUsage();
let isAdmin = false;
let minimizeToTrayOnClose = false;

// Polling timers
let metricsInterval;
let topProcsInterval;
let currentUpdateInterval = 1000;

// Standard window size: 850x650
// Compact widget size: 320x450
let isCompactMode = false;

function getCPUUsage() {
  const cpus = os.cpus();
  let idle = 0;
  let total = 0;
  if (!cpus) return { idle: 0, total: 0 };
  cpus.forEach(core => {
    for (const type in core.times) {
      total += core.times[type];
    }
    idle += core.times.idle;
  });
  return { idle, total };
}

function calculateCpuLoad() {
  const current = getCPUUsage();
  const idleDiff = current.idle - lastCpuMetrics.idle;
  const totalDiff = current.total - lastCpuMetrics.total;
  lastCpuMetrics = current;
  if (totalDiff === 0) return 0;
  return Math.round((1 - (idleDiff / totalDiff)) * 100);
}

// Executes terminal commands asynchronously and returns stdout
function runCommand(command) {
  return new Promise((resolve) => {
    exec(command, (error, stdout) => {
      if (error) {
        resolve(null);
      } else {
        resolve(stdout.trim());
      }
    });
  });
}

let currentTopProcesses = [];

// Gathers all system metrics
async function getSystemMetrics() {
  const metrics = {
    cpu: {
      load: calculateCpuLoad(),
      speed: Math.round(os.cpus()[0]?.speed || 0),
      cores: os.cpus().length,
      model: os.cpus()[0]?.model.replace(/\s+/g, ' ').trim() || 'Unknown CPU',
      temp: null,
      isAdmin: isAdmin
    },
    topProcesses: currentTopProcesses,
    gpu: {
      name: 'NVIDIA GPU',
      utilization: 0,
      temp: 0,
      memoryUsed: 0,
      memoryTotal: 0,
      hasNvidia: false
    },
    ram: {
      total: os.totalmem(),
      free: os.freemem(),
      used: os.totalmem() - os.freemem(),
      percentage: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100)
    },
    disks: [],
    uptime: os.uptime(),
    network: { rx: 0, tx: 0 }
  };

  const netScriptPath = path.join(__dirname, 'get_network_speed.ps1');

  const [gpuRaw, disksJson, cpuTempRaw, netSpeedRaw] = await Promise.all([
    runCommand('nvidia-smi --query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total --format=csv,noheader,nounits'),
    runCommand('powershell -Command "Get-CimInstance -ClassName Win32_LogicalDisk | Where-Object {$_.DriveType -eq 3} | ForEach-Object { [PSCustomObject]@{ DeviceID=$_.DeviceID; FreeSpace=$_.FreeSpace; Size=$_.Size } } | ConvertTo-Json -Compress"'),
    runCommand('powershell -Command "Get-CimInstance -Namespace root/wmi -ClassName MSAcpi_ThermalZoneTemperature | Select-Object -ExpandProperty CurrentTemperature"'),
    runCommand(`powershell -ExecutionPolicy Bypass -File "${netScriptPath}"`)
  ]);

  if (gpuRaw) {
    const firstLine = gpuRaw.split('\n')[0];
    const parts = firstLine.split(',');
    if (parts.length >= 5) {
      metrics.gpu.name = parts[0].trim();
      metrics.gpu.utilization = parseInt(parts[1].trim()) || 0;
      metrics.gpu.temp = parseInt(parts[2].trim()) || 0;
      metrics.gpu.memoryUsed = parseInt(parts[3].trim()) || 0;
      metrics.gpu.memoryTotal = parseInt(parts[4].trim()) || 0;
      metrics.gpu.hasNvidia = true;
    }
  }

  if (disksJson) {
    try {
      let parsed = JSON.parse(disksJson);
      if (!Array.isArray(parsed)) {
        parsed = [parsed];
      }
      metrics.disks = parsed.map(d => ({
        drive: d.DeviceID,
        size: parseInt(d.Size),
        free: parseInt(d.FreeSpace),
        used: parseInt(d.Size) - parseInt(d.FreeSpace),
        percentage: Math.round(((parseInt(d.Size) - parseInt(d.FreeSpace)) / parseInt(d.Size)) * 100)
      }));
    } catch (e) {
      // JSON parse error fallback
    }
  }

  if (cpuTempRaw) {
    const tempK = parseFloat(cpuTempRaw);
    if (tempK > 0) {
      const tempC = Math.round((tempK / 10) - 273.15);
      if (tempC > -20 && tempC < 120) {
        metrics.cpu.temp = tempC;
      }
    }
  }

  if (netSpeedRaw) {
    try {
      const parsed = JSON.parse(netSpeedRaw);
      metrics.network.rx = parsed.RxBytes || 0;
      metrics.network.tx = parsed.TxBytes || 0;
    } catch (e) {
      // JSON parse error fallback
    }
  }

  return metrics;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 850,
    height: 650,
    frame: false,
    transparent: true,
    resizable: true,
    hasShadow: true,
    show: !process.argv.includes('--hidden'),
    icon: nativeImage.createFromPath(path.join(__dirname, 'icon.png')),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  startPolling(currentUpdateInterval);

  mainWindow.on('close', (e) => {
    if (minimizeToTrayOnClose && !app.isQuiting) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.on('closed', () => {
    stopPolling();
  });
}

function startPolling(interval) {
  stopPolling();
  
  let isFetchingMetrics = false;
  metricsInterval = setInterval(async () => {
    if (mainWindow && !mainWindow.isDestroyed() && !isFetchingMetrics) {
      isFetchingMetrics = true;
      const stats = await getSystemMetrics();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('stats-update', stats);
      }
      isFetchingMetrics = false;
    }
  }, interval);

  let isFetchingTopProcs = false;
  topProcsInterval = setInterval(async () => {
    if (mainWindow && !mainWindow.isDestroyed() && !isFetchingTopProcs) {
      isFetchingTopProcs = true;
      const scriptPath = path.join(__dirname, 'get_top_cpu.ps1');
      const stdout = await runCommand(`powershell -ExecutionPolicy Bypass -File "${scriptPath}"`);
      if (stdout) {
        try {
          currentTopProcesses = JSON.parse(stdout);
        } catch (e) {
          currentTopProcesses = [];
        }
      }
      isFetchingTopProcs = false;
    }
  }, Math.max(interval * 2, 3000)); // Don't fetch procs faster than 3s
}

function stopPolling() {
  if (metricsInterval) clearInterval(metricsInterval);
  if (topProcsInterval) clearInterval(topProcsInterval);
}

// Window control listeners
ipcMain.on('window-minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.on('window-close', () => {
  if (mainWindow) {
    if (minimizeToTrayOnClose) {
      mainWindow.hide();
    } else {
      app.isQuiting = true;
      mainWindow.close();
    }
  }
});

ipcMain.on('window-toggle-compact', (event, targetCompact) => {
  if (!mainWindow) return;
  isCompactMode = targetCompact;
  
  if (isCompactMode) {
    mainWindow.setSize(140, 300);
    mainWindow.setResizable(false);
    mainWindow.setAlwaysOnTop(true);
    mainWindow.setPosition(20, 20); // Move to the top-left corner
  } else {
    mainWindow.setSize(850, 650);
    mainWindow.setResizable(true);
    mainWindow.setAlwaysOnTop(false);
  }
  // Center window on screen after resize
  mainWindow.center();
});

ipcMain.handle('optimize-ram', async () => {
  const before = os.freemem();
  const scriptPath = path.join(__dirname, 'clear_ram.ps1');
  await runCommand(`powershell -ExecutionPolicy Bypass -File "${scriptPath}"`);
  const after = os.freemem();
  const freedBytes = after - before;
  return freedBytes > 0 ? freedBytes : 0;
});

ipcMain.handle('optimize-storage', async () => {
  const scriptPath = path.join(__dirname, 'clear_temp.ps1');
  const freedBytesRaw = await runCommand(`powershell -ExecutionPolicy Bypass -File "${scriptPath}"`);
  const freedBytes = parseInt(freedBytesRaw) || 0;
  return freedBytes;
});

ipcMain.handle('kill-process', async (event, pid) => {
  const res = await runCommand(`taskkill /F /PID ${pid}`);
  return res !== null;
});

let originalPowerSchemeGuid = null;

ipcMain.handle('optimize-game-mode', async (event, enable) => {
  const scriptPath = path.join(__dirname, 'optimize_game_mode.ps1');
  if (enable) {
    // 1. Get current active power scheme
    const activeSchemeRaw = await runCommand('powercfg /getactivescheme');
    if (activeSchemeRaw) {
      const match = activeSchemeRaw.match(/GUID:\s*([a-fA-F0-9-]+)/);
      if (match) {
        originalPowerSchemeGuid = match[1];
      }
    }
    
    // 2. Set active power plan to Performance (GUID: f645d458-c652-4305-88c1-1002b1b080d5)
    await runCommand('powercfg /setactive f645d458-c652-4305-88c1-1002b1b080d5');

    // 3. Trigger Game Optimization script (RAM, Temp, process priorities, game prioritization)
    runCommand(`powershell -ExecutionPolicy Bypass -File "${scriptPath}" -Enable $true`);
    
    return true;
  } else {
    // 1. Restore background tasks to normal priority
    runCommand(`powershell -ExecutionPolicy Bypass -File "${scriptPath}" -Enable $false`);

    // 2. Restore original power plan (default to Balanced: 381b4222-f694-41f0-9685-ff5bb260df2e)
    const targetGuid = originalPowerSchemeGuid || '381b4222-f694-41f0-9685-ff5bb260df2e';
    await runCommand(`powercfg /setactive ${targetGuid}`);
    return false;
  }
});

ipcMain.on('log-message', (event, msg) => {
  const fs = require('fs');
  const logPath = path.join(__dirname, 'debug.log');
  fs.appendFileSync(logPath, `[${new Date().toISOString()}] [renderer] ${msg}\n`);
});

// App lifecycle
app.whenReady().then(() => {
  app.setAppUserModelId("NitroMetrics");
  
  // Check if running as Admin asynchronously (so we don't block window creation)
  runCommand('net session').then(check => {
    isAdmin = (check !== null);
  });

  createWindow();

  ipcMain.on('save-settings', (event, settings) => {
    if (settings.startOnBoot !== undefined) {
      try {
        app.setLoginItemSettings({
          openAtLogin: settings.startOnBoot,
          args: settings.startMinimized ? ['--hidden'] : []
        });
      } catch (err) {
        console.error('Failed to set login item settings:', err);
      }
    }
    
    if (settings.minimizeToTrayOnClose !== undefined) {
      minimizeToTrayOnClose = settings.minimizeToTrayOnClose;
    }
    
    if (settings.updateInterval !== undefined) {
      currentUpdateInterval = parseInt(settings.updateInterval);
      startPolling(currentUpdateInterval);
    }
  });

  // Create Tray Icon using our custom logo resized to 16x16
  const trayImg = nativeImage.createFromPath(path.join(__dirname, 'icon.png')).resize({ width: 16, height: 16 });
  
  tray = new Tray(trayImg);
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show Dashboard', click: () => {
        mainWindow.show();
        ipcMain.emit('window-toggle-compact', null, false);
      }
    },
    { label: 'Show Floating Widget', click: () => {
        mainWindow.show();
        ipcMain.emit('window-toggle-compact', null, true);
      }
    },
    { type: 'separator' },
    { label: 'Exit', click: () => {
        app.quit();
      }
    }
  ]);
  
  tray.setToolTip('NitroMetrics');
  tray.setContextMenu(contextMenu);

  tray.on('click', () => {
    if (mainWindow.isVisible()) {
      mainWindow.hide();
    } else {
      mainWindow.show();
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
