import React, { useState, useEffect } from 'react';

// --- Constants & Data ---
const EFFECTS = [
    { id: 0, name: 'Static Light' },
    { id: 1, name: 'Breathing' },
    { id: 2, name: 'Fade In/Out' },
    { id: 6, name: 'Wave Animation' },
    { id: 7, name: 'Neon Cycle' },
    { id: 9, name: 'Ripple Effect' },
];

const PRESETS = [
    { name: 'Firefly', colors: ['#FF3B30', '#FF9500', '#FFCC00', '#FF3B30', '#FF9500', '#FFCC00', '#FF3B30'] },
    { name: 'Oceanic', colors: ['#00F260', '#0575E6', '#00F260', '#0575E6', '#00F260', '#0575E6', '#00F260'] },
    { name: 'Cyberpunk', colors: ['#FF00CC', '#333399', '#00FFCC', '#FF00CC', '#333399', '#00FFCC', '#FF00CC'] },
    { name: 'Whiteout', colors: ['#FFFFFF', '#DDDDDD', '#BBBBBB', '#FFFFFF', '#DDDDDD', '#BBBBBB', '#FFFFFF'] },
];

// Simplified TKL Layout for Visualization
const KB_ROWS = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], // F-Row
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1], // Numbers
    [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5, 1, 1, 1], // QWERTY
    [1.8, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.2], // ASDF
    [2.3, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.7, 1], // ZXCV
    [1.2, 1.2, 1.2, 6.2, 1.2, 1.2, 1.2, 1, 1, 1]  // Space
];

// --- Components ---

const KeyboardPreview = ({ colors, activeEffect }) => {
    // Map the 7 colors across the keyboard rows/zones roughly
    const getKeyColor = (rowIndex, keyIndex) => {
        // Simple mapping: Use colors based on horizontal position or active effect
        if (activeEffect === 0) { // Static
            // Distribute 7 colors across the width roughly
            const totalKeysInRow = KB_ROWS[rowIndex].length;
            const colorIdx = Math.floor((keyIndex / totalKeysInRow) * 7);
            return colors[colorIdx % 7];
        }
        // For other effects, show a preview animation color or just the first color
        return activeEffect === 6 ? colors[Math.floor((Date.now() / 500) % 7)] : colors[0];
    };

    // Force re-render for animation simulation (simple effect)
    const [, setTick] = useState(0);
    useEffect(() => {
        if (activeEffect !== 0) {
            const interval = setInterval(() => setTick(t => t + 1), 200);
            return () => clearInterval(interval);
        }
    }, [activeEffect]);

    return (
        <div className="keyboard-preview-container">
            <div className="keyboard-grid">
                {KB_ROWS.map((row, r) => (
                    <div key={r} className="kb-row">
                        {row.map((width, k) => (
                            <div
                                key={k}
                                className={`key ${activeEffect !== 0 ? 'lit' : 'lit'}`}
                                style={{
                                    flexGrow: width,
                                    minWidth: `${width * 30}px`,
                                    color: getKeyColor(r, k)
                                }}
                            />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
};

function App() {
    const [isConnected, setIsConnected] = useState(false);
    const [colors, setColors] = useState(PRESETS[0].colors);
    const [activeEffect, setActiveEffect] = useState(0);
    const [error, setError] = useState(null);

    // --- Actions ---

    const connect = async () => {
        try {
            const res = await fetch('http://localhost:3001/api/connect', { method: 'POST' });
            const data = await res.json();

            if (data.connected) {
                setIsConnected(true);
                setError(null);
            } else {
                setError(data.error);
            }
        } catch (err) {
            setError("Bridge unreachable. Is 'node server.js' running?");
        }
    };

    const applySettings = async () => {
        try {
            const res = await fetch('http://localhost:3001/api/apply', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ colors, activeEffect })
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setError(null);
        } catch (err) {
            setError("Failed to apply: " + err.message);
        }
    };

    const handleColorChange = (index, val) => {
        const newColors = [...colors];
        newColors[index] = val;
        setColors(newColors);
    };

    const applyPreset = (presetColors) => {
        setColors([...presetColors]);
    };

    const addColor = () => {
        if (colors.length < 7) {
            setColors([...colors, '#FFFFFF']);
        }
    };

    const removeColor = (index) => {
        if (colors.length > 1) {
            const newColors = colors.filter((_, i) => i !== index);
            setColors(newColors);
        }
    };

    const resetToDefault = () => {
        setColors(PRESETS[0].colors);
        setActiveEffect(0);
    };

    return (
        <div className="app-container">
            <header>
                <div>
                    <h1>Firefly Web</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Cosmic Byte Control Center</p>
                </div>
                <div className="status-badge">
                    <span className={`status-dot ${isConnected ? 'connected' : ''}`}></span>
                    {isConnected ? 'Connected' : 'Disconnected'}
                </div>
            </header>

            <main className="main-content">
                {/* Left: Controls */}
                <section className="control-panel">

                    {/* 0. Connection Prompt (Overlay style if desired, or just top button) */}
                    {!isConnected && (
                        <div className="panel-section" style={{ borderColor: '#FF453A' }}>
                            <p style={{ marginBottom: '1rem', color: '#ffaaa5' }}>Device is offline</p>
                            <button className="btn-connect" onClick={connect}>
                                Connect to Device
                            </button>
                            {error && <p style={{ color: '#FF453A', marginTop: '10px', fontSize: '0.85rem' }}>{error}</p>}
                        </div>
                    )}

                    {/* 1. Presets */}
                    <div className="panel-section">
                        <h3 className="section-title">Quick Presets</h3>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {PRESETS.map(p => (
                                <button
                                    key={p.name}
                                    onClick={() => applyPreset(p.colors)}
                                    style={{
                                        padding: '8px 16px',
                                        borderRadius: '20px',
                                        border: '1px solid var(--panel-border)',
                                        background: 'rgba(255,255,255,0.05)',
                                        color: 'white',
                                        cursor: 'pointer',
                                        fontSize: '0.8rem'
                                    }}
                                >
                                    {p.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* 2. Custom Palette - with visible color buttons */}
                    <div className="panel-section">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                            <h3 className="section-title" style={{ margin: 0 }}>Custom Palette</h3>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>CLICK TO CHANGE</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {colors.map((c, i) => (
                                <div key={i} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '12px',
                                    padding: '8px 12px',
                                    background: 'rgba(255,255,255,0.03)',
                                    borderRadius: '10px',
                                    border: '1px solid var(--panel-border)'
                                }}>
                                    <span style={{
                                        fontSize: '0.75rem',
                                        color: 'var(--text-secondary)',
                                        width: '60px'
                                    }}>Zone {i + 1}</span>

                                    {/* Color Preview Box */}
                                    <div style={{
                                        width: '36px',
                                        height: '36px',
                                        borderRadius: '8px',
                                        background: c,
                                        boxShadow: `0 0 12px ${c}`,
                                        border: '2px solid rgba(255,255,255,0.2)'
                                    }} />

                                    {/* Color Code Display */}
                                    <span style={{
                                        fontFamily: 'monospace',
                                        fontSize: '0.85rem',
                                        color: 'var(--text-primary)',
                                        flex: 1
                                    }}>{c.toUpperCase()}</span>

                                    {/* Color Picker Button */}
                                    <label style={{
                                        padding: '6px 12px',
                                        background: 'var(--text-primary)',
                                        color: '#000',
                                        borderRadius: '6px',
                                        fontSize: '0.75rem',
                                        fontWeight: '600',
                                        cursor: 'pointer'
                                    }}>
                                        EDIT
                                        <input
                                            type="color"
                                            value={c}
                                            onChange={(e) => handleColorChange(i, e.target.value)}
                                            style={{
                                                position: 'absolute',
                                                visibility: 'hidden',
                                                width: 0,
                                                height: 0
                                            }}
                                        />
                                    </label>

                                    {/* Remove Button */}
                                    {colors.length > 1 && (
                                        <button
                                            onClick={() => removeColor(i)}
                                            style={{
                                                width: '28px',
                                                height: '28px',
                                                borderRadius: '6px',
                                                border: '1px solid #FF453A',
                                                background: 'transparent',
                                                color: '#FF453A',
                                                cursor: 'pointer',
                                                fontSize: '1rem',
                                                fontWeight: 'bold',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center'
                                            }}
                                        >
                                            ×
                                        </button>
                                    )}
                                </div>
                            ))}

                            {/* Add Color Button */}
                            {colors.length < 7 && (
                                <button
                                    onClick={addColor}
                                    style={{
                                        padding: '12px',
                                        borderRadius: '10px',
                                        border: '1px dashed var(--panel-border)',
                                        background: 'transparent',
                                        color: 'var(--text-secondary)',
                                        cursor: 'pointer',
                                        fontSize: '0.85rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px'
                                    }}
                                >
                                    <span style={{ fontSize: '1.2rem' }}>+</span> Add Color Zone
                                </button>
                            )}
                        </div>
                    </div>

                    {/* 3. Effects */}
                    <div className="panel-section" style={{ flex: 1 }}>
                        <h3 className="section-title">Lighting Mode</h3>
                        <div className="effect-list">
                            {EFFECTS.map(e => (
                                <button
                                    key={e.id}
                                    className={`effect-item ${activeEffect === e.id ? 'active' : ''}`}
                                    onClick={() => setActiveEffect(e.id)}
                                >
                                    {e.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Right: Preview & Actions */}
                <section className="preview-panel" style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                    <KeyboardPreview colors={colors} activeEffect={activeEffect} />

                    <div style={{ marginTop: 'auto' }}>
                        <button
                            className="btn-apply"
                            disabled={!isConnected}
                            onClick={applySettings}
                        >
                            {isConnected ? 'Apply Changes to Device' : 'Connect to Apply'}
                        </button>
                    </div>

                </section>
            </main>

            <footer>
                <p>Firefly Web Utility v1.0 • Running on Local Bridge</p>
            </footer>
        </div>
    );
}

export default App;
