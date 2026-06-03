const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  onStatsUpdate: (callback) => ipcRenderer.on('stats-update', (event, value) => callback(value)),
  minimize: () => ipcRenderer.send('window-minimize'),
  close: () => ipcRenderer.send('window-close'),
  toggleCompact: (isCompact) => ipcRenderer.send('window-toggle-compact', isCompact),
  optimizeRam: () => ipcRenderer.invoke('optimize-ram'),
  optimizeStorage: () => ipcRenderer.invoke('optimize-storage'),
  killProcess: (pid) => ipcRenderer.invoke('kill-process', pid),
  optimizeGameMode: (enable) => ipcRenderer.invoke('optimize-game-mode', enable),
  log: (msg) => ipcRenderer.send('log-message', msg),
  saveSettings: (settings) => ipcRenderer.send('save-settings', settings)
});
