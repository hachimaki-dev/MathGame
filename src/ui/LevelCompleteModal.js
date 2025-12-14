export default class LevelCompleteModal {
    constructor(onNextLevel, onRestart) {
        this.onNextLevel = onNextLevel;
        this.onRestart = onRestart;
        this.element = null;
    }

    show(stats) {
        // Remove existing if any
        if (this.element) this.element.remove();

        this.element = document.createElement('div');
        this.element.className = 'level-complete-modal'; // See styles

        // Content
        this.element.innerHTML = `
            <div class="modal-content">
                <h2>LEVEL COMPLETE!</h2>
                <div class="stats-grid">
                    <div class="stat-item">
                        <span class="label">Time</span>
                        <span class="value">${stats.time}</span>
                    </div>
                    <div class="stat-item">
                        <span class="label">Bonus</span>
                        <span class="value">${stats.bonuses || 0}</span>
                    </div>
                    <div class="stat-item">
                        <span class="label">Score</span>
                        <span class="value">${stats.score || 0}</span>
                    </div>
                </div>
                
                <div class="actions">
                    <button id="btn-next-level" class="primary-btn">Next Level ➔</button>
                    <button id="btn-restart-level" class="secondary-btn">Replay ↺</button>
                </div>
            </div>
        `;

        document.body.appendChild(this.element);

        // Bind events
        this.element.querySelector('#btn-next-level').onclick = () => {
            this.hide();
            if (this.onNextLevel) this.onNextLevel();
        };

        this.element.querySelector('#btn-restart-level').onclick = () => {
            this.hide();
            if (this.onRestart) this.onRestart();
        };

        // Animate in
        requestAnimationFrame(() => this.element.classList.add('visible'));
    }

    hide() {
        if (this.element) {
            this.element.classList.remove('visible');
            setTimeout(() => {
                if (this.element) this.element.remove();
                this.element = null;
            }, 300);
        }
    }
}
