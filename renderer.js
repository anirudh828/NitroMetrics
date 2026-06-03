// DOM Elements
window.addEventListener('error', function(e) {
  if (window.api && window.api.log) window.api.log(e.filename + ':' + e.lineno + ' ' + e.message);
});
const txtCpuModel = document.getElementById('txt-cpu-model');
const txtGpuModel = document.getElementById('txt-gpu-model');
const txtUptime = document.getElementById('txt-uptime');

const valCpuLoad = document.getElementById('val-cpu-load');
const gaugeCpu = document.getElementById('gauge-cpu');
const lblCpuSpeed = document.getElementById('lbl-cpu-speed');
const lblCpuCores = document.getElementById('lbl-cpu-cores');
const lblCpuTemp = document.getElementById('lbl-cpu-temp');

const valGpuLoad = document.getElementById('val-gpu-load');
const gaugeGpu = document.getElementById('gauge-gpu');
const lblGpuVram = document.getElementById('lbl-gpu-vram');
const lblGpuVramPct = document.getElementById('lbl-gpu-vram-pct');
const lblGpuTemp = document.getElementById('lbl-gpu-temp');

const valRamPct = document.getElementById('val-ram-pct');
const barRamFill = document.getElementById('bar-ram-fill');
const lblRamUsed = document.getElementById('lbl-ram-used');
const lblRamTotal = document.getElementById('lbl-ram-total');
const lblRamFree = document.getElementById('lbl-ram-free');

const diskList = document.getElementById('disk-list');
const cpuProcessList = document.getElementById('cpu-process-list');
const btnOptimizeRam = document.getElementById('btn-optimize-ram');
const lblOptimizeStatus = document.getElementById('lbl-optimize-status');
const btnClearTemp = document.getElementById('btn-clear-temp');
const lblClearTempStatus = document.getElementById('lbl-clear-temp-status');
const lblTotalTempFreed = document.getElementById('lbl-total-temp-freed');

// Compact Mode Elements
const widgetCpuLoad = document.getElementById('widget-cpu-load');
const widgetCpuTemp = document.getElementById('widget-cpu-temp');
const widgetCpuSparkline = document.getElementById('widget-cpu-sparkline');

const widgetGpuLoad = document.getElementById('widget-gpu-load');
const widgetGpuTemp = document.getElementById('widget-gpu-temp');
const widgetGpuSparkline = document.getElementById('widget-gpu-sparkline');

const widgetRamPct = document.getElementById('widget-ram-pct');
const widgetRamVal = document.getElementById('widget-ram-val');

// Controls
const btnMinimize = document.getElementById('btn-minimize');
const btnCompact = document.getElementById('btn-compact');
const btnClose = document.getElementById('btn-close');

// Admin Banner
const adminTip = document.getElementById('admin-tip');
const btnCloseBanner = document.getElementById('btn-close-banner');

// New Premium Features Elements
// Settings Elements
const btnSettings = document.getElementById('btn-settings');
const settingsModal = document.getElementById('settings-modal');
const btnCloseSettings = document.getElementById('btn-close-settings');
const setBoot = document.getElementById('set-boot');
const setMinStart = document.getElementById('set-min-start');
const setTray = document.getElementById('set-tray');
const setIntervalSelect = document.getElementById('set-interval');
const setTemp = document.getElementById('set-temp');
const setThemeModal = document.getElementById('set-theme-modal');
const setAutoclean = document.getElementById('set-autoclean');

const chkGameBoost = document.getElementById('chk-game-boost');
const lblNetDown = document.getElementById('lbl-net-down');
const lblNetUp = document.getElementById('lbl-net-up');
const netSparklineCanvas = document.getElementById('net-sparkline');

// Chart Setup
const canvas = document.getElementById('chart-canvas');
const ctx = canvas.getContext('2d');
const MAX_HISTORY = 60; // 60 seconds of history
const history = [];

// Load persisted history from localStorage
try {
  const cachedHistory = localStorage.getItem('pulse-history');
  if (cachedHistory) {
    const parsed = JSON.parse(cachedHistory);
    if (Array.isArray(parsed)) {
      history.push(...parsed);
      while (history.length > MAX_HISTORY) {
        history.shift();
      }
    }
  }
} catch (e) {
  console.error('Error loading history cache', e);
}

// Load persisted cumulative RAM freed statistics
let totalRamFreedBytes = parseInt(localStorage.getItem('pulse-total-ram-freed')) || 0;

function updateTotalFreedDisplay() {
  const lblTotalFreed = document.getElementById('lbl-total-freed');
  if (!lblTotalFreed) return;
  if (totalRamFreedBytes > 0) {
    const mb = totalRamFreedBytes / (1024 * 1024);
    const gb = totalRamFreedBytes / (1024 * 1024 * 1024);
    lblTotalFreed.textContent = `Total freed: ${mb >= 1000 ? gb.toFixed(1) + ' GB' : mb.toFixed(0) + ' MB'}`;
  } else {
    lblTotalFreed.textContent = 'Total freed: 0 MB';
  }
}

// Load persisted cumulative Temp Files freed statistics
let totalTempFreedBytes = parseInt(localStorage.getItem('pulse-total-temp-freed')) || 0;

function updateTotalTempFreedDisplay() {
  const lblTotalTempFreed = document.getElementById('lbl-total-temp-freed');
  if (!lblTotalTempFreed) return;
  if (totalTempFreedBytes > 0) {
    const mb = totalTempFreedBytes / (1024 * 1024);
    const gb = totalTempFreedBytes / (1024 * 1024 * 1024);
    lblTotalTempFreed.textContent = `Total freed: ${mb >= 1000 ? gb.toFixed(1) + ' GB' : mb.toFixed(0) + ' MB'}`;
  } else {
    lblTotalTempFreed.textContent = 'Total freed: 0 MB';
  }
}

// Settings Manager & State
let currentSettings = {
  startOnBoot: localStorage.getItem('nitrometrics-boot') === 'true',
  startMinimized: localStorage.getItem('nitrometrics-min-start') === 'true',
  minimizeToTrayOnClose: localStorage.getItem('nitrometrics-tray') === 'true',
  updateInterval: localStorage.getItem('nitrometrics-interval') || '1000',
  tempUnit: localStorage.getItem('nitrometrics-temp') || 'C',
  theme: localStorage.getItem('nitrometrics-theme') || 'cyan',
  autoClean: localStorage.getItem('nitrometrics-autoclean') === 'true'
};

function saveAndApplySettings() {
  if (setBoot) localStorage.setItem('nitrometrics-boot', setBoot.checked);
  if (setMinStart) localStorage.setItem('nitrometrics-min-start', setMinStart.checked);
  if (setTray) localStorage.setItem('nitrometrics-tray', setTray.checked);
  if (setIntervalSelect) localStorage.setItem('nitrometrics-interval', setIntervalSelect.value);
  if (setTemp) localStorage.setItem('nitrometrics-temp', setTemp.value);
  if (setThemeModal) localStorage.setItem('nitrometrics-theme', setThemeModal.value);
  if (setAutoclean) localStorage.setItem('nitrometrics-autoclean', setAutoclean.checked);

  currentSettings = {
    startOnBoot: setBoot ? setBoot.checked : false,
    startMinimized: setMinStart ? setMinStart.checked : false,
    minimizeToTrayOnClose: setTray ? setTray.checked : false,
    updateInterval: setIntervalSelect ? setIntervalSelect.value : '1000',
    tempUnit: setTemp ? setTemp.value : 'C',
    theme: setThemeModal ? setThemeModal.value : 'cyan',
    autoClean: setAutoclean ? setAutoclean.checked : false
  };

  applyTheme(currentSettings.theme);
  
  if (window.api && window.api.saveSettings) {
    window.api.saveSettings(currentSettings);
  }
}

// Initialize UI from state
if (btnSettings) {
  if (setBoot) setBoot.checked = currentSettings.startOnBoot;
  if (setMinStart) setMinStart.checked = currentSettings.startMinimized;
  if (setTray) setTray.checked = currentSettings.minimizeToTrayOnClose;
  if (setIntervalSelect) setIntervalSelect.value = currentSettings.updateInterval;
  if (setTemp) setTemp.value = currentSettings.tempUnit;
  if (setThemeModal) setThemeModal.value = currentSettings.theme;
  if (setAutoclean) setAutoclean.checked = currentSettings.autoClean;

  applyTheme(currentSettings.theme);
  // Send initial settings to main process
  if (window.api && window.api.saveSettings) window.api.saveSettings(currentSettings);

  btnSettings.addEventListener('click', () => {
    if (settingsModal) settingsModal.classList.remove('hidden');
  });

  if (btnCloseSettings) {
    btnCloseSettings.addEventListener('click', () => {
      if (settingsModal) settingsModal.classList.add('hidden');
    });
  }

  [setBoot, setMinStart, setTray, setIntervalSelect, setTemp, setThemeModal, setAutoclean].forEach(el => {
    if (el) {
      el.addEventListener('change', saveAndApplySettings);
    }
  });
}

function applyTheme(themeName) {
  document.body.className = document.body.className.replace(/\btheme-\S+/g, '');
  if (themeName !== 'cyan') {
    document.body.classList.add(`theme-${themeName}`);
  }
}

// Light/Dark Mode Manager
const btnThemeToggle = document.getElementById('btn-theme-toggle');
const iconSun = document.getElementById('icon-sun');
const iconMoon = document.getElementById('icon-moon');

const isLightMode = localStorage.getItem('nitrometrics-light-mode') === 'true';
if (isLightMode) {
  document.body.classList.add('light-mode');
  iconSun.classList.remove('hidden');
  iconMoon.classList.add('hidden');
}

if (btnThemeToggle) {
  btnThemeToggle.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-mode');
    localStorage.setItem('nitrometrics-light-mode', isLight.toString());
    if (isLight) {
      iconSun.classList.remove('hidden');
      iconMoon.classList.add('hidden');
    } else {
      iconSun.classList.add('hidden');
      iconMoon.classList.remove('hidden');
    }
  });
}

// Network Sparkline Setup
const netHistoryMax = 20;
const netHistory = Array(netHistoryMax).fill(0);

function drawNetworkSparkline(currentRxSpeedBytes) {
  if (!netSparklineCanvas) return;
  const sCtx = netSparklineCanvas.getContext('2d');
  const w = netSparklineCanvas.width;
  const h = netSparklineCanvas.height;
  
  netHistory.push(currentRxSpeedBytes);
  if (netHistory.length > netHistoryMax) {
    netHistory.shift();
  }
  
  sCtx.clearRect(0, 0, w, h);
  
  const max = Math.max(...netHistory) || 1024;
  const themeColor = getComputedStyle(document.body).getPropertyValue('--accent-net').trim() || '#ff00ff';
  
  sCtx.beginPath();
  sCtx.strokeStyle = themeColor;
  sCtx.lineWidth = 1.5;
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';
  
  const step = w / (netHistoryMax - 1);
  for (let i = 0; i < netHistory.length; i++) {
    const x = i * step;
    const y = h - ((netHistory[i] / max) * (h - 4)) - 2;
    if (i === 0) {
      sCtx.moveTo(x, y);
    } else {
      sCtx.lineTo(x, y);
    }
  }
  sCtx.stroke();
  
  sCtx.lineTo((netHistory.length - 1) * step, h);
  sCtx.lineTo(0, h);
  sCtx.closePath();
  const grad = sCtx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, themeColor + '20');
  grad.addColorStop(1, themeColor + '00');
  sCtx.fillStyle = grad;
  sCtx.fill();
}

// Game Boost logic
if (chkGameBoost) {
  const isBoosted = localStorage.getItem('nitrometrics-game-boost') === 'true';
  chkGameBoost.checked = isBoosted;
  if (isBoosted) {
    setGameBoostActive(true);
  }
  
  chkGameBoost.addEventListener('change', async (e) => {
    const checked = e.target.checked;
    localStorage.setItem('nitrometrics-game-boost', checked.toString());
    
    const label = chkGameBoost.parentElement.querySelector('span span');
    label.textContent = checked ? 'BOOSTING...' : 'RESTORING...';
    chkGameBoost.disabled = true;
    
    try {
      const active = await window.api.optimizeGameMode(checked);
      setGameBoostActive(active);
    } catch (err) {
      console.error(err);
      chkGameBoost.checked = !checked;
    } finally {
      label.textContent = checked ? 'BOOST ACTIVE' : 'GAME BOOST';
      chkGameBoost.disabled = false;
    }
  });
}

function setGameBoostActive(active) {
  if (active) {
    document.body.classList.add('game-boost-active');
  } else {
    document.body.classList.remove('game-boost-active');
  }
}

// Initial display updates
setTimeout(() => {
  updateTotalFreedDisplay();
  updateTotalTempFreedDisplay();
}, 50);

// Radial gauge constants
const GAUGE_CIRCUMFERENCE = 314.15; // 2 * Math.PI * r (r=50)

// Helper: Format Uptime (seconds -> HH:MM:SS)
function formatUptime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return [h, m, s].map(v => v.toString().padStart(2, '0')).join(':');
}

// Update Radial Gauges
function setGaugeValue(gaugeElement, percentage) {
  const offset = GAUGE_CIRCUMFERENCE - (percentage / 100) * GAUGE_CIRCUMFERENCE;
  gaugeElement.style.strokeDashoffset = offset;
}

// Window control event listeners
btnMinimize.addEventListener('click', () => {
  window.api.minimize();
});

btnClose.addEventListener('click', () => {
  window.api.close();
});

btnCompact.addEventListener('click', () => {
  const isCompact = document.body.classList.toggle('compact');
  window.api.toggleCompact(isCompact);
  // Trigger resizing check for canvas if we go back to dashboard mode
  if (!isCompact) {
    setTimeout(resizeCanvas, 50);
  }
});

// Admin Banner close
btnCloseBanner.addEventListener('click', () => {
  adminTip.classList.add('hidden');
  localStorage.setItem('hide-admin-tip', 'true');
});

// RAM Optimizer Button
btnOptimizeRam.addEventListener('click', async () => {
  btnOptimizeRam.disabled = true;
  lblOptimizeStatus.textContent = 'Optimizing...';
  lblOptimizeStatus.style.color = 'var(--text-secondary)';
  
  // Spin the SVG icon
  const svgIcon = btnOptimizeRam.querySelector('svg');
  svgIcon.classList.add('rotating');

  try {
    const freedBytes = await window.api.optimizeRam();
    svgIcon.classList.remove('rotating');
    
    if (freedBytes > 0) {
      // Accumulate to total RAM freed cache
      totalRamFreedBytes += freedBytes;
      localStorage.setItem('pulse-total-ram-freed', totalRamFreedBytes.toString());
      updateTotalFreedDisplay();

      const mbVal = freedBytes / (1024 * 1024);
      const gbVal = freedBytes / (1024 * 1024 * 1024);
      const displayVal = mbVal >= 1000 ? `${gbVal.toFixed(1)} GB` : `${mbVal.toFixed(0)} MB`;
      
      lblOptimizeStatus.textContent = `Freed ${displayVal}!`;
      lblOptimizeStatus.style.color = 'var(--accent-gpu)';
    } else {
      lblOptimizeStatus.textContent = 'RAM is clean!';
      lblOptimizeStatus.style.color = 'var(--accent-cpu)';
    }
  } catch (err) {
    svgIcon.classList.remove('rotating');
    lblOptimizeStatus.textContent = 'Failed!';
    lblOptimizeStatus.style.color = 'var(--accent-warning)';
  }

  setTimeout(() => {
    lblOptimizeStatus.textContent = '';
    btnOptimizeRam.disabled = false;
  }, 3000);
});

// Temp Storage Cleaner Button
btnClearTemp.addEventListener('click', async () => {
  btnClearTemp.disabled = true;
  lblClearTempStatus.textContent = 'Cleaning...';
  lblClearTempStatus.style.color = 'var(--text-secondary)';
  
  // Spin the SVG icon
  const svgIcon = btnClearTemp.querySelector('svg');
  svgIcon.classList.add('rotating');

  try {
    const freedBytes = await window.api.optimizeStorage();
    svgIcon.classList.remove('rotating');
    
    if (freedBytes > 0) {
      // Accumulate to total storage freed cache
      totalTempFreedBytes += freedBytes;
      localStorage.setItem('pulse-total-temp-freed', totalTempFreedBytes.toString());
      updateTotalTempFreedDisplay();

      const mbVal = freedBytes / (1024 * 1024);
      const gbVal = freedBytes / (1024 * 1024 * 1024);
      const displayVal = mbVal >= 1000 ? `${gbVal.toFixed(1)} GB` : `${mbVal.toFixed(0)} MB`;
      
      lblClearTempStatus.textContent = `Freed ${displayVal}!`;
      lblClearTempStatus.style.color = 'var(--accent-gpu)';
    } else {
      lblClearTempStatus.textContent = 'Storage is clean!';
      lblClearTempStatus.style.color = 'var(--accent-cpu)';
    }
  } catch (err) {
    svgIcon.classList.remove('rotating');
    lblClearTempStatus.textContent = 'Failed!';
    lblClearTempStatus.style.color = 'var(--accent-warning)';
  }

  setTimeout(() => {
    lblClearTempStatus.textContent = '';
    btnClearTemp.disabled = false;
  }, 3000);
});

// High-Performance Canvas Chart Engine
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
}

// Initial Canvas setup
window.addEventListener('resize', resizeCanvas);
setTimeout(resizeCanvas, 100);

function drawChart() {
  // If in compact mode, don't waste CPU rendering the chart
  if (document.body.classList.contains('compact')) return;

  const width = canvas.width / window.devicePixelRatio;
  const height = canvas.height / window.devicePixelRatio;
  
  ctx.clearRect(0, 0, width, height);

  if (history.length === 0) return;

  const padding = 15;
  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const step = chartWidth / (MAX_HISTORY - 1);

  // 1. Draw Grid Lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.lineWidth = 1;
  
  // Horizontal grid lines
  const gridRows = 4;
  for (let i = 0; i <= gridRows; i++) {
    const y = padding + (chartHeight / gridRows) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();

    // Draw percentage markers (100%, 75%, 50%, 25%, 0%)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.font = '8px Orbitron';
    ctx.fillText(`${100 - (100 / gridRows) * i}%`, padding - 12, y + 3);
  }

  // Helper function to draw a line plot
  function drawPlotLine(dataKey, strokeColor, shadowColor, fillGradientStart) {
    ctx.beginPath();
    
    // Start drawing
    for (let i = 0; i < MAX_HISTORY; i++) {
      const idx = history.length - MAX_HISTORY + i;
      const val = idx >= 0 ? history[idx][dataKey] : 0;
      const x = padding + i * step;
      const y = padding + chartHeight - (val / 100) * chartHeight;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        // Curve to for smooth graph
        const prevIdx = idx - 1;
        const prevVal = prevIdx >= 0 ? history[prevIdx][dataKey] : 0;
        const prevX = padding + (i - 1) * step;
        const prevY = padding + chartHeight - (prevVal / 100) * chartHeight;
        
        const cpX = prevX + step / 2;
        ctx.bezierCurveTo(cpX, prevY, cpX, y, x, y);
      }
    }

    // Save path for stroke
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = 6;
    ctx.stroke();
    
    // Draw fill gradient below line
    ctx.shadowBlur = 0; // Reset shadow for fill
    ctx.lineTo(padding + (MAX_HISTORY - 1) * step, padding + chartHeight);
    ctx.lineTo(padding, padding + chartHeight);
    ctx.closePath();
    
    const gradient = ctx.createLinearGradient(0, padding, 0, padding + chartHeight);
    gradient.addColorStop(0, fillGradientStart);
    gradient.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient;
    ctx.fill();
  }

  // Draw CPU Line (Electric Cyan)
  drawPlotLine('cpu', '#00f0ff', 'rgba(0, 240, 255, 0.3)', 'rgba(0, 240, 255, 0.08)');
  
  // Draw GPU Line (Cyber Lime)
  drawPlotLine('gpu', '#39ff14', 'rgba(57, 255, 20, 0.3)', 'rgba(57, 255, 20, 0.08)');
}

function formatNetworkSpeed(bytesPerSec) {
  if (bytesPerSec === undefined || bytesPerSec === null) return '0.0 KB/s';
  const kb = bytesPerSec / 1024;
  if (kb < 1000) {
    return `${kb.toFixed(1)} KB/s`;
  }
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB/s`;
}

function drawMiniSparkline(canvasElement, dataArray) {
  if (!canvasElement) return;
  const ctx = canvasElement.getContext('2d');
  
  const dpr = window.devicePixelRatio || 1;
  const rect = canvasElement.getBoundingClientRect();
  
  // Ensure internal resolution matches physical pixels
  if (canvasElement.width !== Math.floor(rect.width * dpr) || canvasElement.height !== Math.floor(rect.height * dpr)) {
    canvasElement.width = Math.floor(rect.width * dpr);
    canvasElement.height = Math.floor(rect.height * dpr);
  }
  
  const width = canvasElement.width;
  const height = canvasElement.height;
  
  ctx.clearRect(0, 0, width, height);
  if (!dataArray || dataArray.length === 0) return;
  
  const step = width / (MAX_HISTORY - 1);
  const paddingY = 2 * dpr;
  const chartHeight = height - paddingY * 2;
  
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 1.5 * dpr;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  
  for (let i = 0; i < MAX_HISTORY; i++) {
    const idx = dataArray.length - MAX_HISTORY + i;
    const val = idx >= 0 ? dataArray[idx] : 0;
    
    const x = i * step;
    const y = paddingY + chartHeight - (val / 100) * chartHeight;
    
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.stroke();
}

let lastRamCleanTime = 0;

function formatTemp(c) {
  if (c === null || isNaN(c)) return null;
  return currentSettings.tempUnit === 'F' ? Math.round((c * 9/5) + 32) : c;
}

// Receive Real-time metrics
window.api.onStatsUpdate((stats) => {
  const tUnit = currentSettings.tempUnit === 'F' ? '°F' : '°C';
  // Update Network Speeds
  if (stats.network) {
    if (lblNetDown) lblNetDown.textContent = formatNetworkSpeed(stats.network.rx);
    if (lblNetUp) lblNetUp.textContent = formatNetworkSpeed(stats.network.tx);
    drawNetworkSparkline(stats.network.rx);
  }

  // Update system banner
  txtCpuModel.textContent = stats.cpu.model;
  txtGpuModel.textContent = stats.gpu.name;
  txtUptime.textContent = formatUptime(stats.uptime);

  // Update CPU elements
  const cpuSpeedGHz = (stats.cpu.speed / 1000).toFixed(2);
  lblCpuSpeed.textContent = `${cpuSpeedGHz} GHz`;
  lblCpuCores.textContent = `${stats.cpu.cores} Cores`;
  valCpuLoad.textContent = `${stats.cpu.load}%`;
  setGaugeValue(gaugeCpu, stats.cpu.load);

  if (stats.cpu.temp !== null) {
    lblCpuTemp.textContent = `${formatTemp(stats.cpu.temp)}${tUnit}`;
    lblCpuTemp.classList.remove('warning-text');
    adminTip.classList.add('hidden');
  } else {
    if (stats.cpu.isAdmin) {
      lblCpuTemp.textContent = 'N/A';
      lblCpuTemp.classList.remove('warning-text');
      adminTip.classList.add('hidden');
    } else {
      lblCpuTemp.textContent = 'Locked 🔒';
      lblCpuTemp.classList.add('warning-text');
      
      // Check if we should show the admin warning banner
      const hideAdminBanner = localStorage.getItem('hide-admin-tip') === 'true';
      if (!hideAdminBanner) {
        adminTip.classList.remove('hidden');
      }
    }
  }

  // Update CPU Processes list (Process Manager)
  if (stats.topProcesses && stats.topProcesses.length > 0) {
    cpuProcessList.innerHTML = '';
    stats.topProcesses.forEach(proc => {
      const row = document.createElement('div');
      row.className = 'process-row';
      row.innerHTML = `
        <span class="proc-name" title="${proc.Name}">${proc.Name}</span>
        <div class="proc-meta">
          <span class="proc-cpu-pct tech-font">${proc.Cpu}%</span>
          <span class="proc-mem tech-font">${proc.Mem}M</span>
          <button class="proc-kill-btn" data-pid="${proc.Id}">KILL</button>
        </div>
      `;
      row.querySelector('.proc-kill-btn').addEventListener('click', async (e) => {
        const pid = e.target.getAttribute('data-pid');
        e.target.textContent = '...';
        e.target.disabled = true;
        const success = await window.api.killProcess(pid);
        if (success) {
          row.style.opacity = '0.3';
          row.style.pointerEvents = 'none';
        } else {
          e.target.textContent = 'FAIL';
          setTimeout(() => { e.target.textContent = 'KILL'; e.target.disabled = false; }, 1000);
        }
      });
      cpuProcessList.appendChild(row);
    });
  } else {
    if (cpuProcessList.children.length === 0 || cpuProcessList.querySelector('.proc-row-placeholder')) {
      cpuProcessList.innerHTML = '<div class="proc-row-placeholder">Gathering tasks...</div>';
    }
  }

  // Update GPU elements
  const vramUsedGB = (stats.gpu.memoryUsed / 1024).toFixed(1);
  const vramTotalGB = (stats.gpu.memoryTotal / 1024).toFixed(1);
  const vramPct = stats.gpu.memoryTotal > 0 ? Math.round((stats.gpu.memoryUsed / stats.gpu.memoryTotal) * 100) : 0;
  
  lblGpuVram.textContent = `${vramUsedGB} GB / ${vramTotalGB} GB`;
  lblGpuVramPct.textContent = `${vramPct}%`;
  valGpuLoad.textContent = `${stats.gpu.utilization}%`;
  setGaugeValue(gaugeGpu, stats.gpu.utilization);
  lblGpuTemp.textContent = `${formatTemp(stats.gpu.temp)}${tUnit}`;

  // Update RAM elements
  const ramTotalGB = (stats.ram.total / (1024**3)).toFixed(1);
  const ramUsedGB = (stats.ram.used / (1024**3)).toFixed(1);
  const ramFreeGB = (stats.ram.free / (1024**3)).toFixed(1);
  
  valRamPct.textContent = `${stats.ram.percentage}%`;
  barRamFill.style.width = `${stats.ram.percentage}%`;
  lblRamUsed.textContent = `${ramUsedGB} GB`;
  lblRamTotal.textContent = `${ramTotalGB} GB`;
  lblRamFree.textContent = `${ramFreeGB} GB`;

  if (currentSettings.autoClean && stats.ram.percentage > 85) {
    if (Date.now() - lastRamCleanTime > 5 * 60 * 1000) {
      lastRamCleanTime = Date.now();
      if (window.api.optimizeRam) {
        window.api.optimizeRam().then(freed => {
          if (freed > 0 && window.api.log) window.api.log(`Auto-cleaned RAM (Threshold > 85%): freed ${Math.round(freed/1024/1024)}MB`);
        });
      }
    }
  }

  // Update Disk Storage Cards
  if (stats.disks && stats.disks.length > 0) {
    diskList.innerHTML = '';
    stats.disks.forEach(disk => {
      const diskSizeGB = Math.round(disk.size / (1024**3));
      const diskUsedGB = Math.round(disk.used / (1024**3));
      
      const diskItem = document.createElement('div');
      diskItem.className = 'disk-item';
      diskItem.innerHTML = `
        <div class="disk-info">
          <div>
            <span class="disk-name">Drive ${disk.drive}</span>
            <span class="text-muted">(${diskUsedGB} GB / ${diskSizeGB} GB)</span>
          </div>
          <div class="tech-font">${disk.percentage}%</div>
        </div>
        <div class="bar-bg">
          <div class="bar-fill disk-fill" style="width: ${disk.percentage}%"></div>
        </div>
      `;
      diskList.appendChild(diskItem);
    });
  } else {
    diskList.innerHTML = `<div class="disk-item-placeholder">No active storage drives detected.</div>`;
  }

  // Update Compact Widget Mode DOM
  if (widgetCpuLoad) widgetCpuLoad.textContent = `${stats.cpu.load}%`;
  if (widgetCpuTemp) {
    widgetCpuTemp.textContent = stats.cpu.temp !== null ? `${formatTemp(stats.cpu.temp)}${tUnit}` : (stats.cpu.isAdmin ? 'N/A' : `--${tUnit}`);
  }

  if (widgetGpuLoad) widgetGpuLoad.textContent = `${stats.gpu.utilization}%`;
  if (widgetGpuTemp) widgetGpuTemp.textContent = `${formatTemp(stats.gpu.temp)}${tUnit}`;

  if (widgetRamPct) widgetRamPct.textContent = `${stats.ram.percentage}%`;
  if (widgetRamVal) widgetRamVal.textContent = `${ramUsedGB} / ${ramTotalGB} GB`;

  // Push values to history array and draw the chart
  history.push({ cpu: stats.cpu.load, gpu: stats.gpu.utilization });
  if (history.length > MAX_HISTORY) {
    history.shift();
  }
  
  if (document.body.classList.contains('compact')) {
    drawMiniSparkline(widgetCpuSparkline, history.map(h => h.cpu));
    drawMiniSparkline(widgetGpuSparkline, history.map(h => h.gpu));
  } else {
    drawChart();
  }

  // Cache history to localStorage
  try {
    localStorage.setItem('pulse-history', JSON.stringify(history));
  } catch (e) {}
  
  drawChart();
});
