import SoundManager from '../audio/SoundManager.js';
import VisualEffects from './VisualEffects.js';

/* global gsap */

export default class RadialDialController {
    constructor(mathGameLogic) {
        this.mathGameLogic = mathGameLogic; // Dependency for immediate validation
        this.state = {
            active: false,
            originX: 0,
            originY: 0,
            targetIndex: -1,
            selectedNumber: -1,
            selectedRing: null,
            lastSelectedRing: null,
            closeTimeout: null,
            hideTimeout: null
        };

        // Bind methods for event listeners
        this.handleMove = this.handleMove.bind(this);
        this.handleEnd = this.handleEnd.bind(this);
    }

    destroy() {
        this.resetState();
        this.removeGlobalListeners();
    }

    start(e, equationIndex, cardElement) {
        try {
            console.log("🖱️ Dial Start:", equationIndex);

            if (this.state.active) {
                console.warn("⚠️ Dial active, ignoring.");
                return;
            }

            this.state.active = true;

            // Clear timeouts
            if (this.state.closeTimeout) clearTimeout(this.state.closeTimeout);
            if (this.state.hideTimeout) clearTimeout(this.state.hideTimeout);
            this.state.closeTimeout = null;
            this.state.hideTimeout = null;

            this.closeDial(true); // Force reset visual state

            requestAnimationFrame(() => {
                this._continueStart(e, equationIndex, cardElement);
            });

        } catch (err) {
            console.error("Dial Start Error:", err);
            this.state.active = false;
            this.closeDial();
        }
    }

    _continueStart(e, equationIndex, cardElement) {
        try {
            // Resume audio
            try { SoundManager.resume(); } catch (e) { }

            this.state.active = true;
            this.state.targetIndex = equationIndex;
            this.state.selectedNumber = -1;
            this.state.selectedRing = null;
            this.state.lastSelectedRing = null;

            try { SoundManager.play('ui_dial_open'); } catch (e) { }

            // Position
            let dialX = window.innerWidth / 2;
            let dialY = window.innerHeight - 150;

            if (cardElement) {
                const rect = cardElement.getBoundingClientRect();
                dialX = rect.left + rect.width / 2;
                dialY = rect.top - 120;
            }

            this.state.originX = dialX;
            this.state.originY = dialY;

            // Layout
            const layout = this._getDialLayout(equationIndex);
            this.state.originX += layout.offsetX;
            this.state.originY += layout.offsetY;
            this.state.currentInnerMap = layout.innerMap;
            this.state.currentOuterMap = layout.outerMap;

            // DOM Visuals
            const dial = document.getElementById('radial-dial');
            if (dial) {
                dial.style.left = dialX + 'px';
                dial.style.top = dialY + 'px';
                dial.style.transform = `translate(-50%, -50%) translate(${layout.offsetX}px, ${layout.offsetY}px)`;

                dial.classList.remove('hidden');
                void dial.offsetWidth;
                dial.classList.add('active');

                // Update Numbers
                dial.querySelectorAll('.dial-number').forEach(el => {
                    el.classList.remove('active', 'wrong');

                    let mapItem = layout.outerMap.find(m => m.val == el.dataset.value) ||
                        layout.innerMap.find(m => m.val == el.dataset.value);

                    if (mapItem) {
                        el.style.setProperty('--angle', mapItem.ang + 'deg');
                        el.style.opacity = '1';
                        el.style.display = '';
                    }
                });
            }

            // Select Card in Logic
            const mathComp = this.mathGameLogic.getMathComponent();
            if (mathComp) mathComp.selectEquation(equationIndex);

            // Listeners
            window.addEventListener('pointermove', this.handleMove);
            window.addEventListener('pointerup', this.handleEnd);
            window.addEventListener('pointercancel', this.handleEnd);

            // Notify HUD refesh if needed (via event usually, but local logic handles selection)
            document.dispatchEvent(new CustomEvent('hud:refresh')); // simple bridge

        } catch (err) {
            console.error("Dial Continue Error:", err);
            this.state.active = false;
            this.closeDial();
        }
    }

    handleMove(e) {
        if (!this.state.active) return;

        const dx = e.clientX - this.state.originX;
        const dy = e.clientY - this.state.originY;
        const dist = Math.sqrt(dx * dx + dy * dy);

        // Connector
        const connector = document.getElementById('dial-connector');
        if (connector) {
            const centerOffset = 125;
            connector.setAttribute('x1', centerOffset);
            connector.setAttribute('y1', centerOffset);
            connector.setAttribute('x2', centerOffset + dx);
            connector.setAttribute('y2', centerOffset + dy);
            connector.style.opacity = Math.min(1, dist / 50);
        }

        // Ring Detection
        let angle = Math.atan2(dy, dx) * (180 / Math.PI);
        if (angle < 0) angle += 360;

        let selectedValue = -1;
        let selectedRing = null;

        if (dist > 25) {
            if (dist > 85) {
                // Outer
                selectedRing = 'outer';
                this._checkRing(this.state.currentOuterMap, angle, 20, (val) => selectedValue = val);
            } else {
                // Inner
                selectedRing = 'inner';
                this._checkRing(this.state.currentInnerMap, angle, 25, (val) => selectedValue = val);
            }
        }

        this.state.selectedRing = selectedRing;

        if (selectedValue !== this.state.selectedNumber || selectedRing !== this.state.lastSelectedRing) {
            this.state.selectedNumber = selectedValue;
            this.state.lastSelectedRing = selectedRing;

            if (selectedValue >= 0) {
                SoundManager.playWithPitch('ui_dial_hover', selectedValue);
            }

            this._updateHighlight(selectedValue, selectedRing);
        }
    }

    _checkRing(map, angle, threshold, callback) {
        let minDiff = Infinity;
        map.forEach(item => {
            let diff = Math.abs(angle - item.ang);
            if (diff > 180) diff = 360 - diff;
            if (diff < threshold && diff < minDiff) {
                minDiff = diff;
                callback(item.val);
            }
        });
    }

    _updateHighlight(val, ring) {
        const numbers = document.querySelectorAll('.dial-number');
        numbers.forEach(el => {
            const elValue = parseInt(el.dataset.value);
            const elRing = el.dataset.ring;
            if (elValue === val && elRing === ring) {
                el.classList.add('active');
            } else {
                el.classList.remove('active');
            }
        });
    }

    handleEnd(e) {
        if (!this.state.active) return;

        this.removeGlobalListeners();

        try {
            if (this.state.selectedNumber !== -1) {
                SoundManager.play('ui_dial_confirm');

                const selectedEl = document.querySelector(`.dial-number[data-value="${this.state.selectedNumber}"][data-ring="${this.state.selectedRing}"]`);

                // Validate
                const math = this.mathGameLogic.getMathComponent();
                const isCorrect = math && math.checkAnswer(this.state.selectedNumber);

                // Notify Main Game to handle results
                // We pass 'fromDial: true' logic here or via event
                // Ideally GameController listens to 'dial:input'
                // But for now we invoke a callback or event that GameController handles

                if (window.gameController) {
                    window.gameController.handleInput(this.state.selectedNumber, selectedEl || document.body, { fromDial: true });
                }

                if (!isCorrect && selectedEl) {
                    // Wrong Feedback
                    selectedEl.classList.add('wrong');
                    setTimeout(() => selectedEl.classList.remove('wrong'), 200);

                    this.state.hideTimeout = setTimeout(() => {
                        this.closeDial();
                    }, 250);

                    // Trigger Flee Animation
                    this._triggerFlee();

                    // Regenerate Logic
                    setTimeout(() => {
                        if (window.gameController) window.gameController.regenerateEquations();
                    }, 700);

                } else {
                    // Correct
                    this.closeDial();
                }

            } else {
                SoundManager.play('ui_cancel');
                this.closeDial();
            }
        } catch (err) {
            console.error("Dial End Error:", err);
            this.closeDial();
        } finally {
            this.state.active = false;
        }
    }

    _triggerFlee() {
        const equations = document.querySelectorAll('.equation-card');
        equations.forEach((eq, i) => {
            eq.style.pointerEvents = 'none';
            const angle = Math.random() * Math.PI * 2;
            const distance = 300 + Math.random() * 200;
            gsap.to(eq, {
                x: Math.cos(angle) * distance,
                y: Math.sin(angle) * distance,
                rotation: Math.random() * 90 - 45,
                opacity: 0,
                scale: 0.5,
                duration: 0.6,
                ease: "power2.in",
                delay: i * 0.05
            });
        });
    }

    closeDial(force = false) {
        console.log("🔒 closeDial");

        if (this.state.hideTimeout) clearTimeout(this.state.hideTimeout);
        if (this.state.closeTimeout) clearTimeout(this.state.closeTimeout);
        this.state.hideTimeout = null;
        this.state.closeTimeout = null;

        const dial = document.getElementById('radial-dial');
        if (dial) {
            dial.classList.remove('active');
            dial.classList.add('hidden');
            dial.style.transform = 'translate(-50%, -50%)';

            const numbers = dial.querySelectorAll('.dial-number');
            numbers.forEach(n => {
                n.classList.remove('active', 'wrong');
                n.style.opacity = '1';
                n.style.display = '';
            });

            const connector = document.getElementById('dial-connector');
            if (connector) connector.style.opacity = '0';
        }

        this.resetState();
        this.removeGlobalListeners();
    }

    resetState() {
        this.state.active = false;
        this.state.selectedNumber = -1;
        this.state.selectedRing = null;
        this.state.lastSelectedRing = null;
        this.state.targetIndex = -1;
    }

    removeGlobalListeners() {
        window.removeEventListener('pointermove', this.handleMove);
        window.removeEventListener('pointerup', this.handleEnd);
        window.removeEventListener('pointercancel', this.handleEnd);
    }

    _getDialLayout(index) {
        const baseInner = [
            { val: 1, ang: 225 }, { val: 2, ang: 255 },
            { val: 3, ang: 285 }, { val: 4, ang: 315 }
        ];
        const baseOuter = [
            { val: 5, ang: 200 }, { val: 6, ang: 228 },
            { val: 7, ang: 256 }, { val: 8, ang: 284 },
            { val: 9, ang: 312 }, { val: 0, ang: 340 }
        ];

        let offsetX = 0, offsetY = 0, rotationShift = 0;

        if (index === 0) {
            offsetX = 60; rotationShift = 30;
        } else if (index === 2) {
            offsetX = -60; rotationShift = -30;
        }

        const mapInner = baseInner.map(item => ({ val: item.val, ang: (item.ang + rotationShift + 360) % 360 }));
        const mapOuter = baseOuter.map(item => ({ val: item.val, ang: (item.ang + rotationShift + 360) % 360 }));

        return { offsetX, offsetY, innerMap: mapInner, outerMap: mapOuter };
    }
}
