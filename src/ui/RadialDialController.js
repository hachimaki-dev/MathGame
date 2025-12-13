import SoundManager from '../audio/SoundManager.js';
import VisualEffects from './VisualEffects.js';

/* global gsap */

export default class RadialDialController {
    constructor(mathGameLogic) {
        this.mathGameLogic = mathGameLogic;
        this.state = {
            active: false,
            originX: 0,
            originY: 0,
            targetIndex: -1,
            selectedNumber: -1,
            selectedRing: null,
            lastSelectedRing: null,
            lastSelectedRing: null,
            closeTimeout: null,
            hideTimeout: null,
            isNegative: false,
            canToggleSign: false
        };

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

            if (this.state.closeTimeout) clearTimeout(this.state.closeTimeout);
            if (this.state.hideTimeout) clearTimeout(this.state.hideTimeout);
            this.state.closeTimeout = null;
            this.state.hideTimeout = null;

            this.closeDial(true);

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
            try { SoundManager.resume(); } catch (e) { }

            this.state.active = true;
            this.state.targetIndex = equationIndex;
            this.state.selectedNumber = -1;
            this.state.selectedRing = null;
            this.state.lastSelectedRing = null;

            try { SoundManager.play('ui_dial_open'); } catch (e) { }

            // Posición fija en CSS - solo guardamos para cálculos de ángulo
            this.state.originX = window.innerWidth / 2;
            this.state.originY = window.innerHeight - 220;

            // Check difficulty for negative support
            const diffManager = window.gameController?.difficultyManager;
            this.state.canToggleSign = diffManager ? diffManager.allowsNegativeResults() : false;
            this.state.isNegative = false;
            this._updateSignVisuals();

            const layout = this._getDialLayout();
            this.state.currentInnerMap = layout.innerMap;
            this.state.currentOuterMap = layout.outerMap;

            // DOM - NO TOCAR POSICIÓN (es fija en CSS)
            const dial = document.getElementById('radial-dial');
            if (dial) {

                dial.classList.remove('hidden');
                void dial.offsetWidth;
                dial.classList.add('active');

                // Configurar todos los números con el layout estándar
                dial.querySelectorAll('.dial-number').forEach(el => {
                    el.classList.remove('active', 'wrong', 'confirmed');
                    el.style.opacity = '0';
                    el.style.display = 'none';
                });

                // MANGA TEXTS - Diferentes efectos por número
                const mangaTexts = ['DON!!', 'BAM!!', 'POW!!', 'WHAM!!', 'BOOM!!', 'ZAP!!', 'BANG!!', 'CRASH!!', 'SMASH!!', 'KAPOW!!'];

                // Mostrar solo los números del layout con EFECTOS MANGA
                dial.querySelectorAll('.dial-number').forEach(el => {
                    let mapItem = layout.outerMap.find(m => m.val == el.dataset.value) ||
                        layout.innerMap.find(m => m.val == el.dataset.value);

                    if (mapItem) {
                        // Asignar texto manga aleatorio pero consistente
                        const mangaIndex = parseInt(el.dataset.value);
                        el.setAttribute('data-manga-text', mangaTexts[mangaIndex % mangaTexts.length]);

                        el.style.setProperty('--angle', mapItem.ang + 'deg');
                        el.style.opacity = '1';
                        el.style.display = 'flex';
                    }
                });
            }

            const mathComp = this.mathGameLogic.getMathComponent();
            if (mathComp) mathComp.selectEquation(equationIndex);

            window.addEventListener('pointermove', this.handleMove);
            window.addEventListener('pointerup', this.handleEnd);
            window.addEventListener('pointercancel', this.handleEnd);

            // Add click listener for toggle
            const toggleBtn = document.getElementById('dial-toggle-btn');
            if (toggleBtn) {
                toggleBtn.onclick = (e) => {
                    e.stopPropagation();
                    this._toggleSign();
                };
            }

            document.dispatchEvent(new CustomEvent('hud:refresh'));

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

        const connector = document.getElementById('dial-connector');
        if (connector) {
            const centerOffset = 150;
            connector.setAttribute('x1', centerOffset);
            connector.setAttribute('y1', centerOffset);
            connector.setAttribute('x2', centerOffset + dx);
            connector.setAttribute('y2', centerOffset + dy);
            connector.style.opacity = Math.min(1, dist / 50);
        }

        let angle = Math.atan2(dy, dx) * (180 / Math.PI);
        if (angle < 0) angle += 360;

        let selectedValue = -1;
        let selectedRing = null;

        if (dist > 25) {
            if (dist > 85) {
                selectedRing = 'outer';
                this._checkRing(this.state.currentOuterMap, angle, 20, (val) => selectedValue = val);
            } else {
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

            // Apply sign to value for logic, but highlight logic expects positive 0-9 index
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

    _updateHighlight(selectedVal, selectedRing) {
        const numbers = document.querySelectorAll('.dial-number');
        numbers.forEach(el => {
            const elValue = parseInt(el.dataset.value);
            const elRing = el.dataset.ring;

            if (elValue === selectedVal && elRing === selectedRing && el.style.display !== 'none') {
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

                // MEGA EXPLOSION EFFECT
                if (selectedEl) {
                    selectedEl.classList.add('confirmed');

                    // Screen shake
                    const hud = document.getElementById('math-hud');
                    if (hud) {
                        hud.classList.add('shake-screen');
                        setTimeout(() => hud.classList.remove('shake-screen'), 400);
                    }

                    // Flash overlay
                    const flash = document.getElementById('flash-overlay');
                    if (flash) {
                        flash.classList.add('flash');
                        setTimeout(() => flash.classList.remove('flash'), 100);
                    }
                }

                const math = this.mathGameLogic.getMathComponent();

                // FINAL VALUE CALCULATION
                let finalValue = this.state.selectedNumber;
                if (this.state.isNegative && finalValue !== 0) {
                    finalValue = -finalValue;
                }

                const isCorrect = math && math.checkAnswer(finalValue);

                if (window.gameController) {
                    window.gameController.handleInput(finalValue, selectedEl || document.body, { fromDial: true });
                }

                if (!isCorrect) {
                    // Esperar a que termine la explosión
                    this.state.hideTimeout = setTimeout(() => {
                        this.closeDial();
                    }, 650);

                    this._triggerFlee();

                    setTimeout(() => {
                        if (window.gameController) window.gameController.regenerateEquations();
                    }, 700);

                } else {
                    // Correcta - explosión y cierre
                    setTimeout(() => {
                        this.closeDial();
                    }, 650);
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
            // Sin manipulación de posición - es 100% fija en CSS

            const numbers = dial.querySelectorAll('.dial-number');
            numbers.forEach(n => {
                n.classList.remove('active', 'wrong', 'confirmed');
                n.style.opacity = '1';
                n.style.display = 'flex';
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

    _getDialLayout() {
        const baseInner = [
            { val: 1, ang: 225 },
            { val: 2, ang: 270 },
            { val: 3, ang: 315 },
            { val: 4, ang: 180 }
        ];

        const baseOuter = [
            { val: 5, ang: 200 },
            { val: 6, ang: 228 },
            { val: 7, ang: 256 },
            { val: 8, ang: 284 },
            { val: 9, ang: 312 },
            { val: 0, ang: 340 }
        ];

        return { innerMap: baseInner, outerMap: baseOuter };
    }

    _toggleSign() {
        if (!this.state.canToggleSign) return;

        this.state.isNegative = !this.state.isNegative;
        SoundManager.play('ui_dial_confirm'); // Click sound
        this._updateSignVisuals();
    }

    _updateSignVisuals() {
        const dial = document.getElementById('radial-dial');
        const signEl = document.querySelector('.sign-indicator');
        const centerBtn = document.getElementById('dial-toggle-btn');

        if (dial) {
            if (this.state.isNegative) {
                dial.classList.add('negative-mode');
            } else {
                dial.classList.remove('negative-mode');
            }
        }

        if (signEl) {
            signEl.textContent = this.state.isNegative ? '-' : '+';
        }

        if (centerBtn) {
            if (this.state.canToggleSign) {
                centerBtn.classList.add('interactive');
            } else {
                centerBtn.classList.remove('interactive');
            }
        }
    }
}