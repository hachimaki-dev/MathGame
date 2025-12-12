/**
 * Game - Loop principal del juego
 * 
 * Gestiona el ciclo update/render con delta time consistente.
 * Emite eventos del ciclo de vida a través del EventBus.
 */

import EventBus from './EventBus.js';

class Game {
    /**
     * @param {import('./Canvas.js').default} canvasManager - Instancia del canvas manager
     */
    constructor(canvasManager) {
        this.canvas = canvasManager;
        this.isRunning = false;

        // Timing
        this.lastTime = 0;
        this.deltaTime = 0;
        this.targetFPS = 60;
        this.targetFrameTime = 1000 / this.targetFPS;

        // Estadísticas
        this.fps = 0;
        this.frameCount = 0;
        this.fpsUpdateTime = 0;

        // Bind del loop para preservar contexto
        this.loop = this.loop.bind(this);

        // Sistemas registrados (para ECS)
        /** @type {Array<{update: Function, render: Function}>} */
        this.systems = [];
    }

    /**
     * Inicia el game loop
     */
    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.lastTime = performance.now();
        this.fpsUpdateTime = this.lastTime;

        EventBus.emit('game:start');
        requestAnimationFrame(this.loop);
    }

    /**
     * Detiene el game loop
     */
    stop() {
        this.isRunning = false;
        EventBus.emit('game:stop');
    }

    /**
     * Loop principal del juego
     * @param {number} currentTime - Timestamp actual
     */
    loop(currentTime) {
        if (!this.isRunning) return;

        // Calcular delta time en segundos
        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        // Limitar delta time para evitar saltos grandes
        if (this.deltaTime > 0.1) {
            this.deltaTime = 0.1;
        }

        // Actualizar FPS cada segundo
        this.frameCount++;
        if (currentTime - this.fpsUpdateTime >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.fpsUpdateTime = currentTime;
            EventBus.emit('game:fps', this.fps);
        }

        // Ciclo principal
        this.update(this.deltaTime);
        this.render();

        // Siguiente frame
        requestAnimationFrame(this.loop);
    }

    /**
     * Actualiza la lógica del juego
     * @param {number} dt - Delta time en segundos
     */
    update(dt) {
        EventBus.emit('game:update', dt);

        // Actualizar todos los sistemas registrados
        for (const system of this.systems) {
            if (system.update) {
                system.update(dt);
            }
        }
    }

    /**
     * Renderiza el frame actual
     */
    render() {
        // Limpiar canvas
        this.canvas.clear();

        EventBus.emit('game:render', this.canvas);

        // Renderizar todos los sistemas registrados
        for (const system of this.systems) {
            if (system.render) {
                system.render(this.canvas);
            }
        }
    }

    /**
     * Registra un sistema en el game loop
     * @param {{update?: Function, render?: Function}} system - Sistema a registrar
     */
    addSystem(system) {
        this.systems.push(system);
        EventBus.emit('game:system:added', system);
    }

    /**
     * Remueve un sistema del game loop
     * @param {{update?: Function, render?: Function}} system - Sistema a remover
     */
    removeSystem(system) {
        const index = this.systems.indexOf(system);
        if (index !== -1) {
            this.systems.splice(index, 1);
            EventBus.emit('game:system:removed', system);
        }
    }
}

export default Game;
