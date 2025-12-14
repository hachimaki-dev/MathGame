
import System from '../ecs/System.js';

export default class LevelTimerSystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.elapsedTime = 0;
        this.isRunning = false;
    }

    start() {
        this.isRunning = true;
    }

    stop() {
        this.isRunning = false;
        return {
            time: this.getTimeFormatted()
        };
    }

    reset() {
        this.elapsedTime = 0;
        this.isRunning = false;
    }

    update(dt) {
        if (this.isRunning) {
            this.elapsedTime += dt;
        }
    }

    getTimeFormatted() {
        const totalMs = Math.floor(this.elapsedTime * 1000);

        const ms = totalMs % 1000;
        const totalSeconds = Math.floor(totalMs / 1000);
        const seconds = totalSeconds % 60;
        const minutes = Math.floor(totalSeconds / 60);

        const mm = String(minutes).padStart(2, '0');
        const ss = String(seconds).padStart(2, '0');
        const mmm = String(ms).padStart(3, '0');

        return `${mm}:${ss}.${mmm}`;
    }
}
