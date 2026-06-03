# NitroMetrics 🚀

A premium, frameless glassmorphic system monitor for Windows built with Electron. NitroMetrics provides real-time CPU, GPU, RAM, Disk, and Network telemetry along with system optimization tools.

![NitroMetrics Screenshot](icon.png)

## Features

- 💻 **Real-time Telemetry**: Monitoring for CPU, GPU (NVIDIA), RAM, Storage Disk, and Network speed.
- 📉 **Smooth Data Visualizations**: High-performance HTML5 Canvas rendering for live graph history.
- ⚡ **Game Boost Mode**: 
  - Switch power scheme to High Performance (`f645d458-c652-4305-88c1-1002b1b080d5`).
  - Automatically detect the highest CPU consumer (excluding system processes) and assign `High` scheduling priority.
  - Down-prioritize background application resource hogs (Chrome, Edge, Discord, Steam, Spotify, etc.) to `BelowNormal` to prevent gaming stutters.
- 🧹 **System Cleaners**:
  - **RAM Optimizer**: Leverages Windows `EmptyWorkingSet` API to immediately reclaim system memory.
  - **Storage Cleaner**: Safely removes temporary files from User and System directories.
- ⚙️ **Process Manager**: Real-time process listing with the ability to terminate background hogs instantly.
- 🎛️ **Floating Widget / Compact Mode**: Resize to a minimal, screen-pinned widgets layout for ambient monitoring.
- 🛠️ **Customizer & Settings**: 
  - Run on startup / minimize to tray on close.
  - Set polling update interval (500ms - 5s).
  - Temperature unit selection (°C / °F).
  - Built-in theme color palettes (Cyan, Amber, Crimson, etc.) and Light/Dark mode toggling.
  - Automatic memory cleaning threshold (runs RAM optimizer when usage > 85%).

---

## Technical Stack

- **Framework**: [Electron](https://www.electronjs.org/)
- **Frontend**: Vanilla HTML5, CSS3 (with theme variables and animations), and JS (Canvas engine).
- **Backend Services**: Node.js & Windows PowerShell scripting for Native WMI/CIM/Process management queries.

---

## Prerequisites

- **OS**: Windows 10 / 11
- **Node.js**: v16 or higher (v20+ recommended)
- **NVIDIA GPU (Optional)**: Required for NVIDIA GPU telemetry (uses `nvidia-smi`).
- **Administrator Privileges (Optional)**: Required for CPU Temperature monitoring (WMI `MSAcpi_ThermalZoneTemperature` query) and Game Boost Powercfg adjustments.

---

## Getting Started

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd NitroMetrics
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Run the Application**:
   ```bash
   npm start
   ```

4. **Package the Application**:
   To generate a standalone `.exe` for Windows:
   ```bash
   npm run package
   ```
   *(Ensure you have `electron-packager` configured in scripts)*

---

## File Structure

```text
NitroMetrics/
├── main.js                  # Main electron process (lifecycle, IPC controllers)
├── preload.js               # IPC Renderer bridge exposing secure APIs
├── renderer.js              # Frontend UI controllers & Canvas rendering loop
├── index.html               # Glassmorphic layout
├── style.css                # Visual themes & layouts
├── get_network_speed.ps1    # PowerShell script querying network adapter traffic
├── get_top_cpu.ps1          # PowerShell script querying top process usages
├── clear_ram.ps1            # PowerShell script running RAM EmptyWorkingSet
├── clear_temp.ps1           # PowerShell script cleaning temporary directories
├── optimize_game_mode.ps1   # PowerShell script toggling game priorities
├── icon.ico                 # App Icon
└── package.json             # Manifest and dependencies
```

---

## License

This project is licensed under the ISC License.
