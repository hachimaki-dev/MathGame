import EquationCardsUI from './EquationCardsUI.js';
import SoundManager from '../audio/SoundManager.js';

/* global gsap */

export default class HUDManager {
    constructor(entityManager, mathGameLogic, dialController, playerManager, levelTimerSystem) {
        this.entityManager = entityManager;
        this.mathGameLogic = mathGameLogic;
        this.dialController = dialController;
        this.playerManager = playerManager;
        this.levelTimerSystem = levelTimerSystem;

        this.equationCardsUI = new EquationCardsUI('equations-container');
        this.lastTimerWarningThreshold = 30;
    }

    create() {
        const container = document.getElementById('game-container');

        const hud = document.createElement('div');
        hud.id = 'math-hud';
        hud.innerHTML = `
            <div class="speed-lines"></div>
            <div class="combo-counter-bg" id="combo-bg"></div>
            <div class="hud-header">
                <div class="score-container">
                    <span class="label">PUNTOS</span>
                    <span id="score" class="value">0</span>
                </div>

                <div class="hp-container" id="player-health">
                    <div class="hp-bar-outer">
                        <div class="hp-bar-fill" id="hp-bar-fill"></div>
                    </div>
                    <span class="hp-text" id="hp-text">5/5</span>
                </div>
                
                <div class="charge-container" style="display: flex; flex-direction: column; align-items: center; background: rgba(0,0,0,0.5); padding: 5px 15px; border-radius: 8px; border: 1px solid var(--neon-lime);">
                    <span class="label" style="font-size: 10px; color: var(--neon-cyan); letter-spacing: 1px;">CARGA (DAÑO)</span>
                    <span id="player-charge" class="value" style="font-size: 24px; font-weight: bold; color: #fff;">0</span>
                </div>

            </div>

            <div class="level-timer-container">
                <span class="label" style="display:none">TIEMPO</span>
                <div id="level-timer-display" class="level-timer-text">00:00.000</div>
            </div>
            
            <div class="bounty-track" id="equations-container"></div>
            
            <div class="combo-display" id="combo-display">
                <span id="combo-text">COMBO</span>
                <span id="combo-count">0</span>
            </div>
        `;
        container.appendChild(hud);

        const vignette = document.createElement('div');
        vignette.id = 'vignette-overlay';
        container.appendChild(vignette);

        const flash = document.createElement('div');
        flash.id = 'flash-overlay';
        container.appendChild(flash);

        // Dial Container Setup
        const dialContainer = document.createElement('div');
        dialContainer.id = 'radial-dial';
        dialContainer.className = 'radial-dial hidden';
        this._injectDialHTML(dialContainer);
        hud.appendChild(dialContainer);

        console.log('🎮 HUD Initialized');
    }

    _injectDialHTML(dialContainer) {
        const innerConfig = [];
        for (let i = 1; i <= 9; i++) {
            innerConfig.push({ n: -i, ang: (i - 1) * 40 });
        }
        const outerConfig = [];
        for (let i = 1; i <= 9; i++) {
            outerConfig.push({ n: i, ang: (i - 1) * 40 });
        }

        const outerRadius = 120;
        const innerRadius = 60;

        const outerHtml = outerConfig.map(item =>
            `<div class="dial-number dial-outer" style="--angle:${item.ang}deg; --radius:${outerRadius}px" data-value="${item.n}" data-ring="outer">${item.n}</div>`
        ).join('');

        const innerHtml = innerConfig.map(item =>
            `<div class="dial-number dial-inner" style="--angle:${item.ang}deg; --radius:${innerRadius}px" data-value="${item.n}" data-ring="inner">${item.n}</div>`
        ).join('');
        const centerHtml = `<div class="dial-number dial-center-number" style="--angle:0deg; --radius:0px" data-value="0" data-ring="center">0</div>`;

        dialContainer.innerHTML = `
            <div class="dial-track dial-track-outer"></div>
            <div class="dial-track dial-track-inner"></div>
            <div class="dial-numbers">
                ${outerHtml} ${innerHtml} ${centerHtml}
            </div>
            <svg class="dial-svg-overlay">
                 <line id="dial-connector" x1="150" y1="150" x2="150" y2="150" stroke="var(--neon-lime)" stroke-width="2" />
            </svg>
        `;
    }

    update() {
        const math = this.mathGameLogic.getMathComponent();
        if (!math) return;

        // Timer
        this._updateLevelTimer();

        // Score
        const scoreEl = document.getElementById('score');
        if (scoreEl) scoreEl.textContent = math.score;

        // Health
        this._updateHealth();

        // CHARGE DISPLAY
        if (this.playerManager) {
            const chargeEl = document.getElementById('player-charge');
            const currentCharge = this.playerManager.accumulatedCharge || 0;
            if (chargeEl) {
                if (chargeEl.textContent != currentCharge) {
                    chargeEl.textContent = currentCharge;
                    gsap.fromTo(chargeEl, { scale: 1.5 }, { scale: 1, duration: 0.2 });

                    // Color change depending on charge power
                    if (currentCharge > 15) chargeEl.style.color = '#ff0055'; // Lethal
                    else if (currentCharge > 0) chargeEl.style.color = '#00ffcc'; // Charging
                    else chargeEl.style.color = '#fff';
                }
            }
        }

        // Combo
        this._updateCombo(math);

        // Vignette
        const vignette = document.getElementById('vignette-overlay');
        if (vignette) {
            // Deprecated logic
            // const lowTime = math.timeRemaining <= 10.0;
            // vignette.classList.toggle('active', lowTime);
            // if (lowTime) vignette.style.background = 'radial-gradient(circle, transparent 40%, rgba(255, 0, 85, 0.5) 100%)';
        }

        // Equation Cards
        this.equationCardsUI.render(math, (e, idx, card) => {
            if (this.dialController) {
                console.log("Opening Dial for card", idx);
                this.dialController.start(e, idx, card);
            }
        });
    }

    refresh() {
        this.update();
    }

    _updateHealth() {
        if (!this.playerManager) return;

        const playerId = this.playerManager.getPlayerId();
        if (playerId === null) return;

        const healthComp = this.entityManager.getComponent(playerId, 'PlayerHealth');
        if (!healthComp) return;

        const currentHP = healthComp.currentHP;
        const maxHP = healthComp.maxHP;
        const percentage = (currentHP / maxHP) * 100;

        // Update bar fill
        const barFill = document.getElementById('hp-bar-fill');
        if (barFill) {
            barFill.style.width = `${percentage}%`;

            // Color based on HP percentage
            if (percentage > 60) {
                barFill.style.background = 'linear-gradient(90deg, #00ff88, #00ffcc)';
            } else if (percentage > 30) {
                barFill.style.background = 'linear-gradient(90deg, #ffcc00, #ff9900)';
            } else {
                barFill.style.background = 'linear-gradient(90deg, #ff4444, #ff0055)';
            }
        }

        // Update text
        const hpText = document.getElementById('hp-text');
        if (hpText) {
            hpText.textContent = `${currentHP}/${maxHP}`;
        }
    }

    _updateLevelTimer() {
        if (!this.levelTimerSystem) return;
        const timerText = document.getElementById('level-timer-display');
        if (timerText) {
            timerText.textContent = this.levelTimerSystem.getTimeFormatted();
        }
    }

    _updateCombo(math) {
        const comboDisplay = document.getElementById('combo-display');
        const comboCount = document.getElementById('combo-count');
        const comboText = document.getElementById('combo-text');

        if (comboDisplay && math.combo > 0) {
            comboDisplay.classList.add('active');
            const currentVal = parseInt(comboCount.textContent);
            if (currentVal !== math.combo) {
                comboCount.textContent = math.combo;
                gsap.fromTo(comboCount,
                    { scale: 1.5, color: '#fff' },
                    { scale: 1, color: math.multiplier > 1 ? 'var(--neon-pink)' : 'var(--neon-lime)', duration: 0.3, ease: 'back.out(2)' }
                );
            }
            if (comboText) comboText.textContent = math.multiplier > 1 ? `COMBO x${math.multiplier}` : "COMBO";
        } else if (comboDisplay) {
            comboDisplay.classList.remove('active');
            comboCount.textContent = 0;
        }
    }
}
