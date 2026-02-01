import express from 'express';
import cors from 'cors';
import usb from 'usb';

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

// Logging Middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// Root Route
app.get('/', (req, res) => {
    res.send("Firefly Bridge is Running! 🟢");
});

const VID = 0x04D9;
const PID = 0xA1CD;
const INTERFACE = 2;

let device = null;
let iface = null;
let outEndpoint = null;

function getDevice() {
    if (device && iface) return { device, iface, outEndpoint };

    try {
        device = usb.findByIds(VID, PID);
        if (!device) {
            console.log("Device not found");
            return null;
        }

        device.open();

        // Detach kernel driver if necessary (Linux)
        iface = device.interface(INTERFACE);
        if (iface.isKernelDriverActive()) {
            iface.detachKernelDriver();
        }
        iface.claim();

        // Find the OUT endpoint (for interrupt transfers)
        // Endpoint 0x04 is OUT (bit 7 = 0 means OUT)
        outEndpoint = iface.endpoint(0x04);
        if (!outEndpoint) {
            console.log("Could not find OUT endpoint 0x04");
            // Try to find any OUT endpoint
            for (const ep of iface.endpoints) {
                if (ep.direction === 'out') {
                    outEndpoint = ep;
                    console.log("Using OUT endpoint:", ep.address);
                    break;
                }
            }
        }

        console.log("✅ Device opened and interface claimed!");
        return { device, iface, outEndpoint };

    } catch (e) {
        console.error("Error opening device:", e.message);
        device = null;
        iface = null;
        return null;
    }
}

function closeDevice() {
    try {
        if (iface) iface.release(true);
        if (device) device.close();
    } catch (e) {
        // Ignore
    }
    device = null;
    iface = null;
    outEndpoint = null;
}

app.post('/api/connect', (req, res) => {
    const conn = getDevice();
    if (conn) {
        res.json({ connected: true, name: "Cosmic Byte Firefly" });
    } else {
        res.status(404).json({ connected: false, error: "Device not found. Is it plugged in?" });
    }
});

app.post('/api/apply', async (req, res) => {
    const { colors, activeEffect } = req.body;
    const conn = getDevice();

    if (!conn) {
        return res.status(404).json({ error: "Device disconnected" });
    }

    const { device: dev } = conn;

    console.log("\n========== APPLYING SETTINGS ==========");
    console.log("Colors:", colors);
    console.log("Effect ID:", activeEffect);

    try {
        // --- 1. HEADER ---
        // Control transfer: bmRequestType=0x21 (Host to Device, Class, Interface)
        // bRequest=0x09 (SET_REPORT), wValue=0x0300 (Feature Report, ID 0x30), wIndex=interface
        const headerData = Buffer.from([0x30, 0x00, 0x00, 0x00, 0x00, 0x55, 0xaa, 0x00]);
        console.log("1. Header:", [...headerData]);

        await new Promise((resolve, reject) => {
            dev.controlTransfer(
                0x21,           // bmRequestType: Host-to-device, Class, Interface
                0x09,           // bRequest: SET_REPORT
                0x0330,         // wValue: Report Type (Feature=0x03) << 8 | Report ID (0x30)
                INTERFACE,      // wIndex: Interface number
                headerData,     // data
                (err) => err ? reject(err) : resolve()
            );
        });

        // Small delay
        await new Promise(r => setTimeout(r, 10));

        // --- 2. COLORS ---
        // Interrupt transfer to endpoint 0x04
        const colorBuf = Buffer.alloc(64);
        for (let i = 0; i < colors.length && i < 7; i++) {
            const hex = colors[i];
            colorBuf[i * 3 + 0] = Math.floor(parseInt(hex.slice(1, 3), 16) / 4);
            colorBuf[i * 3 + 1] = Math.floor(parseInt(hex.slice(3, 5), 16) / 4);
            colorBuf[i * 3 + 2] = Math.floor(parseInt(hex.slice(5, 7), 16) / 4);
        }
        console.log("2. Colors (first 21 bytes):", [...colorBuf.slice(0, 21)]);

        if (outEndpoint) {
            await new Promise((resolve, reject) => {
                outEndpoint.transfer(colorBuf, (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
            console.log("   Interrupt transfer to EP 0x04: SUCCESS");
        } else {
            console.log("   WARNING: No OUT endpoint found, skipping color transfer");
        }

        // Small delay
        await new Promise(r => setTimeout(r, 10));

        // --- 3. EFFECT ---
        // Control transfer for effect
        const effectData = Buffer.from([0x08, activeEffect, 0x3f, 0x01, 0x00, 0x07, 0xc4, 0x3b]);
        console.log("3. Effect:", [...effectData]);

        await new Promise((resolve, reject) => {
            dev.controlTransfer(
                0x21,           // bmRequestType
                0x09,           // bRequest: SET_REPORT
                0x0308,         // wValue: Report Type (Feature=0x03) << 8 | Report ID (0x08)
                INTERFACE,      // wIndex
                effectData,     // data
                (err) => err ? reject(err) : resolve()
            );
        });

        console.log("========== SUCCESS ==========\n");
        res.json({ success: true });

    } catch (e) {
        console.error("========== FAILED ==========");
        console.error("Error:", e.message);
        closeDevice();
        res.status(500).json({ error: e.message });
    }
});

// Cleanup on exit
process.on('SIGINT', () => {
    console.log("\nClosing device...");
    closeDevice();
    process.exit();
});

app.listen(port, () => {
    console.log(`Firefly Bridge running on http://localhost:${port}`);
});
