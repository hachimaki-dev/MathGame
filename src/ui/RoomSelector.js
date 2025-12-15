/**
 * RoomSelector.js
 * A simpler UI helper to choose a starting room or Arithmetic World.
 */

import { STATIC_ROOMS } from '../data/StaticRooms.js';

export default class RoomSelector {
    constructor(onSelect) {
        this.onSelect = onSelect;
        this.onArithmeticWorld = null; // Callback for Arithmetic World
        this.overlay = null;
    }

    /**
     * Set callback for Arithmetic World selection
     */
    setArithmeticWorldCallback(callback) {
        this.onArithmeticWorld = callback;
    }

    show() {
        // Create full screen overlay
        if (document.getElementById('room-selector')) return;

        this.overlay = document.createElement('div');
        this.overlay.id = 'room-selector';
        Object.assign(this.overlay.style, {
            position: 'absolute',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            backgroundColor: 'rgba(10, 10, 15, 0.95)',
            zIndex: '2000',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white'
        });

        const title = document.createElement('h1');
        title.textContent = "🎮 Math RPG Dungeon";
        title.style.fontFamily = "'Courier New', monospace";
        title.style.textShadow = "0 0 10px cyan";
        title.style.marginBottom = '10px';
        this.overlay.appendChild(title);

        const subtitle = document.createElement('p');
        subtitle.textContent = "Selecciona un modo de juego";
        subtitle.style.color = '#888';
        subtitle.style.marginBottom = '20px';
        this.overlay.appendChild(subtitle);

        const list = document.createElement('div');
        list.style.display = 'flex';
        list.style.flexDirection = 'column';
        list.style.gap = '10px';

        // === ARITHMETIC WORLD - MAIN OPTION ===
        this._addArithmeticWorldButton(list);

        // Separator
        const separator = document.createElement('div');
        separator.textContent = '── Otros Modos ──';
        separator.style.color = '#666';
        separator.style.margin = '15px 0 5px';
        separator.style.fontSize = '12px';
        separator.style.textAlign = 'center';
        list.appendChild(separator);

        // Add "Procedural" Basic option
        this._addOption(list, "🏰 Mazmorra Procedural", () => this._handleSelect(null));

        // Add Static Rooms
        Object.values(STATIC_ROOMS).forEach(room => {
            this._addOption(list, `📍 ${room.meta.name}`, () => this._handleSelect(room.id));
        });

        this.overlay.appendChild(list);
        document.body.appendChild(this.overlay);
    }

    _addArithmeticWorldButton(parent) {
        const btn = document.createElement('button');
        btn.innerHTML = `
            <div style="font-size: 24px; margin-bottom: 5px;">🔢</div>
            <div style="font-size: 18px; font-weight: bold;">Mundo Aritmético</div>
            <div style="font-size: 12px; opacity: 0.8;">18 Niveles • Suma a PAMUDAS</div>
        `;
        Object.assign(btn.style, {
            padding: '20px 40px',
            fontSize: '18px',
            background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
            border: '2px solid #f472b6',
            color: 'white',
            cursor: 'pointer',
            fontFamily: 'monospace',
            transition: 'all 0.3s',
            borderRadius: '12px',
            boxShadow: '0 4px 20px rgba(236, 72, 153, 0.4)',
            textAlign: 'center'
        });

        btn.onmouseover = () => {
            btn.style.transform = 'scale(1.05)';
            btn.style.boxShadow = '0 6px 30px rgba(236, 72, 153, 0.6)';
        };
        btn.onmouseout = () => {
            btn.style.transform = 'scale(1.00)';
            btn.style.boxShadow = '0 4px 20px rgba(236, 72, 153, 0.4)';
        };

        btn.onclick = () => {
            this._hide();
            if (this.onArithmeticWorld) {
                this.onArithmeticWorld();
            }
        };

        parent.appendChild(btn);
    }

    _addOption(parent, text, callback) {
        const btn = document.createElement('button');
        btn.textContent = text;
        Object.assign(btn.style, {
            padding: '12px 25px',
            fontSize: '14px',
            backgroundColor: 'rgba(0, 255, 255, 0.1)',
            border: '1px solid rgba(0, 255, 255, 0.3)',
            color: 'cyan',
            cursor: 'pointer',
            fontFamily: 'monospace',
            transition: 'all 0.2s',
            borderRadius: '6px'
        });

        btn.onmouseover = () => {
            btn.style.backgroundColor = 'rgba(0, 255, 255, 0.2)';
            btn.style.transform = 'scale(1.02)';
        };
        btn.onmouseout = () => {
            btn.style.backgroundColor = 'rgba(0, 255, 255, 0.1)';
            btn.style.transform = 'scale(1.00)';
        };

        btn.onclick = callback;
        parent.appendChild(btn);
    }

    _hide() {
        if (this.overlay) {
            this.overlay.remove();
            this.overlay = null;
        }
    }

    _handleSelect(roomId) {
        this._hide();
        if (this.onSelect) this.onSelect(roomId);
    }
}
