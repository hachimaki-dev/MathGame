/**
 * RoomSelector.js
 * A simpler UI helper to choose a starting room.
 */

import { STATIC_ROOMS } from '../data/StaticRooms.js';

export default class RoomSelector {
    constructor(onSelect) {
        this.onSelect = onSelect;
        this.overlay = null;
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
        title.textContent = "Select Operation Zone";
        title.style.fontFamily = "'Courier New', monospace";
        title.style.textShadow = "0 0 10px cyan";
        this.overlay.appendChild(title);

        const list = document.createElement('div');
        list.style.display = 'flex';
        list.style.flexDirection = 'column';
        list.style.gap = '10px';
        list.style.marginTop = '20px';

        // Add "Procedural" Basic option
        this._addOption(list, "Standard Dungeon (Procedural)", () => this._handleSelect(null));

        // Add Static Rooms
        Object.values(STATIC_ROOMS).forEach(room => {
            this._addOption(list, `[STATIC] ${room.meta.name}`, () => this._handleSelect(room.id));
        });

        this.overlay.appendChild(list);
        document.body.appendChild(this.overlay);
    }

    _addOption(parent, text, callback) {
        const btn = document.createElement('button');
        btn.textContent = text;
        Object.assign(btn.style, {
            padding: '15px 30px',
            fontSize: '18px',
            backgroundColor: 'rgba(0, 255, 255, 0.1)',
            border: '1px solid cyan',
            color: 'cyan',
            cursor: 'pointer',
            fontFamily: 'monospace',
            transition: 'all 0.2s'
        });

        btn.onmouseover = () => {
            btn.style.backgroundColor = 'rgba(0, 255, 255, 0.3)';
            btn.style.transform = 'scale(1.05)';
        };
        btn.onmouseout = () => {
            btn.style.backgroundColor = 'rgba(0, 255, 255, 0.1)';
            btn.style.transform = 'scale(1.00)';
        };

        btn.onclick = callback;
        parent.appendChild(btn);
    }

    _handleSelect(roomId) {
        // Cleanup UI
        if (this.overlay) {
            this.overlay.remove();
            this.overlay = null;
        }
        // Trigger callback
        if (this.onSelect) this.onSelect(roomId);
    }
}
