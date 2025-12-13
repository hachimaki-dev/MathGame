import SoundManager from '../audio/SoundManager.js';

/* global gsap */

export default class VisualEffects {
    static createLaserEffect(startEl, endEl, onComplete) {
        if (!startEl || !endEl) return;

        const startRect = startEl.getBoundingClientRect();
        const endRect = endEl.getBoundingClientRect();

        const startX = startRect.left + startRect.width / 2;
        const startY = startRect.top + startRect.height / 2;
        const endX = endRect.left + endRect.width / 2;
        const endY = endRect.top + endRect.height / 2;

        const laser = document.createElement('div');
        laser.style.position = 'fixed';
        laser.style.top = '0';
        laser.style.left = '0';
        laser.style.width = '100%';
        laser.style.height = '100%';
        laser.style.pointerEvents = 'none';
        laser.style.zIndex = '999';

        laser.innerHTML = `
            <svg width="100%" height="100%">
                <line x1="${startX}" y1="${startY}" x2="${startX}" y2="${startY}" 
                      stroke="#ccff00" stroke-width="10" stroke-linecap="round" 
                      style="filter: drop-shadow(0 0 10px #ccff00);">
                    <animate attributeName="x2" from="${startX}" to="${endX}" dur="0.1s" fill="freeze" />
                    <animate attributeName="y2" from="${startY}" to="${endY}" dur="0.1s" fill="freeze" />
                </line>
            </svg>
        `;

        document.body.appendChild(laser);

        gsap.to(laser, {
            opacity: 0, duration: 0.2, delay: 0.1, onComplete: () => {
                laser.remove();
                if (onComplete) onComplete();
            }
        });

        const impact = document.createElement('div');
        impact.style.position = 'fixed';
        impact.style.left = (endX - 20) + 'px';
        impact.style.top = (endY - 20) + 'px';
        impact.style.width = '40px';
        impact.style.height = '40px';
        impact.style.background = '#fff';
        impact.style.borderRadius = '50%';
        impact.style.zIndex = '1000';
        impact.style.pointerEvents = 'none';

        document.body.appendChild(impact);

        SoundManager.play('laser_hit');

        gsap.to(impact, { scale: 2, opacity: 0, duration: 0.2, delay: 0.1, onComplete: () => impact.remove() });
    }

    static triggerShatterEffect() {
        const hud = document.getElementById('math-hud');

        SoundManager.play('impact_shake');

        gsap.to(document.body, {
            filter: "drop-shadow(-5px 0 0 #ff0055) drop-shadow(5px 0 0 #00ffff)",
            duration: 0.05,
            yoyo: true,
            repeat: 3,
            onComplete: () => {
                document.body.style.filter = '';
            }
        });

        if (hud) {
            gsap.fromTo(hud,
                { rotate: -2, scale: 1.02 },
                { rotate: 0, scale: 1, duration: 0.5, ease: "elastic.out(1, 0.3)" }
            );
        }
    }

    static showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `game-toast ${type}`;
        toast.textContent = message;

        // Inline styles for now, but should ideally move to CSS
        Object.assign(toast.style, {
            position: 'absolute',
            top: '80%',
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '10px 20px',
            background: 'rgba(0, 0, 0, 0.8)',
            color: '#fff',
            borderRadius: '20px',
            border: '2px solid #fff',
            fontFamily: 'monospace',
            fontSize: '16px',
            zIndex: '2000',
            textAlign: 'center',
            boxShadow: '0 0 10px rgba(255, 255, 255, 0.5)',
            pointerEvents: 'none'
        });

        document.body.appendChild(toast);

        gsap.fromTo(toast,
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.3, ease: 'back.out(1.7)' }
        );

        gsap.to(toast, {
            y: -20,
            opacity: 0,
            duration: 0.3,
            delay: 1.5,
            onComplete: () => toast.remove()
        });
    }
}
