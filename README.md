# Firefly Web

A cross-platform web-based RGB controller for the **Cosmic Byte CB-GK-34 Firefly** mechanical keyboard.


## Features

-  **7-Zone Custom RGB** – Full control over all 7 color zones
-  **6 Lighting Effects** – Static, Breathing, Fade, Wave, Neon, Ripple
-  **Quick Presets** – One-click themes (Firefly, Oceanic, Cyberpunk, Whiteout)
-  **Live Preview** – Real-time keyboard visualization
-  **Modern UI** – Premium glassmorphism dark theme
-  **No Proprietary Software** – Works without Windows-only manufacturer tools

##  Screenshot

```
┌─────────────────────────────────────────────────────────────┐
│  Firefly Web                                    ● Connected │
│  Cosmic Byte Control Center                                 │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  QUICK PRESETS          ┌─────────────────────────────────┐ │
│  [Firefly] [Oceanic]    │  ████████████████████████████   │ │
│  [Cyberpunk] [Whiteout] │  ████████████████████████████   │ │
│                         │  ████████████████████████████   │ │
│  CUSTOM PALETTE         │  ████████████████████████████   │ │
│  Zone 1  ■ #FF3B30 EDIT │  ████████████████████████████   │ │
│  Zone 2  ■ #00F260 EDIT │  ████████████████████████████   │ │
│  ...                    └─────────────────────────────────┘ │
│                                                             │
│  LIGHTING MODE          ┌─────────────────────────────────┐ │
│  [Static Light]         │    Apply Changes to Device      │ │
│  [Breathing]            └─────────────────────────────────┘ │
│  [Wave Animation]                                           │
└─────────────────────────────────────────────────────────────┘
```

##  Quick Start

### Prerequisites

- **Node.js** v18 or higher
- **Linux** (tested on Ubuntu 24.04) or **macOS**
- Cosmic Byte CB-GK-34 Firefly keyboard

### Installation

```bash
# Clone or download the project
cd firefly-web

# Install dependencies
npm install
```

### Linux: Set Up USB Permissions

Create a udev rule to allow non-root USB access:

```bash
# Create rules file
sudo nano /etc/udev/rules.d/99-firefly.rules
```

Paste this content:
```
SUBSYSTEM=="usb", ATTRS{idVendor}=="04d9", ATTRS{idProduct}=="a1cd", MODE="0666", TAG+="uaccess"
```

Apply the rule:
```bash
sudo udevadm control --reload-rules && sudo udevadm trigger
```

**Unplug and replug your keyboard.**

### Running

You need **two terminal windows**:

**Terminal 1 – Start the Bridge Server:**
```bash
node server.js
```
You should see: `Firefly Bridge running on http://localhost:3001`

**Terminal 2 – Start the Web App:**
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

##  Usage

1. **Connect** – Click "Connect to Device"
2. **Customize Colors** – Use presets or edit individual zones
3. **Select Effect** – Choose a lighting mode
4. **Apply** – Click "Apply Changes to Device"

##  Tech Stack

| Component | Technology |
|-----------|------------|
| Frontend | React + Vite |
| Backend Bridge | Node.js + Express |
| USB Communication | `usb` npm package (libusb bindings) |
| Styling | Vanilla CSS (Glassmorphism) |

##  Protocol Details

The keyboard uses the Holtek HT68FB560 controller with a custom USB HID protocol:

| Packet | Method | Description |
|--------|--------|-------------|
| Header | Control Transfer (0x21, 0x09, wValue=0x0330) | Initialize color update |
| Colors | Interrupt Transfer (EP 0x04) | 64 bytes: 7 RGB values (scaled 0-63) |
| Effect | Control Transfer (0x21, 0x09, wValue=0x0308) | Set lighting effect |

Based on reverse-engineering work from [firefly-cli](https://github.com/Arjun31415/Firefly-cli).

## 🔧 Troubleshooting

### "Device not found"
- Ensure the keyboard is plugged in
- Check that `node server.js` is running
- On Linux: Verify udev rules are applied (unplug/replug keyboard)

### Colors not changing, only effects work
- This was fixed by using raw USB interrupt transfers instead of HID writes
- Make sure you're using the latest `server.js`

### "Permission denied" errors
- Run `sudo node server.js` (not recommended for production)
- Or properly configure udev rules (see above)

##  Project Structure

```
firefly-web/
├── server.js          # Node.js USB bridge server
├── src/
│   ├── App.jsx        # Main React component
│   ├── index.css      # Glassmorphism styles
│   └── main.jsx       # React entry point
├── index.html         # HTML template
├── package.json       # Dependencies
├── vite.config.js     # Vite configuration
└── 99-firefly.rules   # Linux udev rules
```

##  Credits

- **[firefly-cli](https://github.com/Arjun31415/Firefly-cli)** by Arjun31415 – Original USB protocol reverse-engineering
- **Cosmic Byte** – For making an affordable mechanical keyboard

## 📄 License

MIT License – Feel free to use, modify, and distribute.

---

Made with ❤️ for the Cosmic Byte Firefly community
