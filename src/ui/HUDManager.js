import EquationCardsUI from './EquationCardsUI.js';
import SoundManager from '../audio/SoundManager.js';

/* global gsap */

export default class HUDManager {
    constructor(entityManager, mathGameLogic, dialController) {
        this.entityManager = entityManager;
        this.mathGameLogic = mathGameLogic;
        this.dialController = dialController;
        this.equationCardsUI = new EquationCardsUI('equations-container');
        this.lastTimerWarningThreshold = 30;
    }

    create() {
        // ... (HTML injection basically)
        // Since we are refactoring, we assume the HTML might need to be created if not exists.
        // The original code injects HTML. We should do the same.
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
                <div class="timer-container">
                    <div class="timer-bar">
                        <div id="timer-fill"></div>
                    </div>
                </div>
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
        // ... Dial HTML logic from main.js ...
        // We can reconstruct it here or keep it simple.
        this._injectDialHTML(dialContainer);
        hud.appendChild(dialContainer);

        console.log('🎮 HUD Initialized');
    }

    _injectDialHTML(dialContainer) {
        // Inner Ring: -1 to -9 (9 items)
        const innerConfig = [];
        for (let i = 1; i <= 9; i++) {
            innerConfig.push({ n: -i, ang: (i - 1) * 40 }); // 360 / 9 = 40 deg
        }

        // Outer Ring: 1 to 9 (9 items)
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

        // Center: 0
        const centerHtml = `<div class="dial-number dial-center-number" style="--angle:0deg; --radius:0px" data-value="0" data-ring="center">0</div>`;

        dialContainer.innerHTML = `
            <div class="dial-track dial-track-outer"></div>
            <div class="dial-track dial-track-inner"></div>
            <div class="dial-numbers">
                ${outerHtml}
                ${innerHtml}
                ${centerHtml}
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
        this._updateTimer(math);

        // Score
        const scoreEl = document.getElementById('score');
        if (scoreEl) scoreEl.textContent = math.score;

        // Combo
        this._updateCombo(math);

        // Vignette
        const vignette = document.getElementById('vignette-overlay');
        if (vignette) {
            const lowTime = math.timeRemaining <= 10.0;
            vignette.classList.toggle('active', lowTime);
            if (lowTime) vignette.style.background = 'radial-gradient(circle, transparent 40%, rgba(255, 0, 85, 0.5) 100%)';
        }

        // Equation Cards
        this.equationCardsUI.render(math, (e, idx, card) => {
            if (this.dialController) this.dialController.start(e, idx, card);
        });
    }

    refresh() {
        this.update();
    }

    _updateTimer(math) {
        const timerFill = document.getElementById('timer-fill');
        if (timerFill) {
            const percent = (math.timeRemaining / math.timeLimit) * 100;
            timerFill.style.width = percent + '%';
            if (percent < 20) {
                timerFill.style.boxShadow = '0 0 15px var(--neon-pink)';
                timerFill.style.background = 'var(--neon-pink)';
            } else {
                timerFill.style.boxShadow = '0 0 10px var(--neon-lime)';
                timerFill.style.background = 'var(--neon-lime)';
            }

            // Warnings
            const currentTime = Math.ceil(math.timeRemaining);
            if (currentTime <= 10 && currentTime < this.lastTimerWarningThreshold) {
                if (currentTime <= 5) SoundManager.play('timer_critical');
                else SoundManager.play('timer_warning');
                this.lastTimerWarningThreshold = currentTime;
            }
            if (math.timeRemaining >= math.timeLimit - 1) {
                this.lastTimerWarningThreshold = 30;
            }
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
                const comboBg = document.getElementById('combo-bg');
                if (comboBg) comboBg.style.opacity = Math.min(math.multiplier * 0.2, 0.8);
            }
            comboText.textContent = math.multiplier > 1 ? `COMBO x${math.multiplier}` : "COMBO";
        } else if (comboDisplay) {
            comboDisplay.classList.remove('active');
            comboCount.textContent = 0;
        }
    }
}
