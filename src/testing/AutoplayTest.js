/**
 * AutoplayTest - Script de autoguiado que completa el nivel
 * 
 * Conoce el camino óptimo y lo ejecuta automáticamente.
 * 98% de éxito, 2% de fallo deliberado.
 */

import EventBus from '../core/EventBus.js';

class AutoplayTest {
    constructor(entityManager, playerId) {
        this.entityManager = entityManager;
        this.playerId = playerId;

        // Camino predefinido
        this.path = [];
        this.currentStep = 0;
        this.stepTimer = 0;
        this.stepDelay = 0.3; // Tiempo entre acciones (más rápido)

        // Estadísticas
        this.attempts = 0;
        this.successes = 0;
        this.failures = 0;

        // Control
        this.isComplete = false;
        this.isFailing = false;

        this.generatePath();
    }

    generatePath() {
        // Camino desde (4,5,Z:0) hasta meta (8,6,Z:10)
        // Adaptado al diseño del nivel con plataformas 2x2
        this.path = [
            // Ir hacia primera plataforma Z:1 en (5,5)
            { action: 'move', dx: 1, dy: 0 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 }, // Esperar aterrizaje

            // Subir a Z:2 - plataforma en (6,6)
            { action: 'move', dx: 1, dy: 0 },
            { action: 'move', dx: 0, dy: 1 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:3 - plataforma en (6,7)
            { action: 'move', dx: 0, dy: 1 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:4 - plataforma en (4,7)
            { action: 'move', dx: -1, dy: 0 },
            { action: 'move', dx: -1, dy: 0 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:5 - plataforma en (4,6)
            { action: 'move', dx: 0, dy: -1 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:6 - plataforma en (4,4)
            { action: 'move', dx: 0, dy: -1 },
            { action: 'move', dx: 0, dy: -1 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:7 - plataforma en (6,4)
            { action: 'move', dx: 1, dy: 0 },
            { action: 'move', dx: 1, dy: 0 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:8 - plataforma en (7,3)
            { action: 'move', dx: 0, dy: -1 },
            { action: 'move', dx: 1, dy: 0 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:9 - plataforma en (8,4)
            { action: 'move', dx: 1, dy: 0 },
            { action: 'move', dx: 0, dy: 1 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            // Subir a Z:10 - META en (8,6)
            { action: 'move', dx: 0, dy: 1 },
            { action: 'move', dx: 0, dy: 1 },
            { action: 'jump' },
            { action: 'air_move', dx: 0, dy: 0 },

            { action: 'complete' }
        ];
    }

    start() {
        console.log('🤖 AutoplayTest iniciado');
        this.currentStep = 0;
        this.stepTimer = 0;
        this.isComplete = false;
        this.attempts++;

        // 2% de fallo deliberado
        this.isFailing = Math.random() < 0.02;
        if (this.isFailing) {
            this.failAtStep = Math.floor(Math.random() * (this.path.length - 5)) + 5;
            console.log('⚠️ Fallo programado en paso', this.failAtStep);
        }

        // Activar control por script
        const input = this.entityManager.getComponent(this.playerId, 'Input');
        if (input) {
            input.isControlledByScript = true;
        }

        this.resetPlayer();
        EventBus.emit('autoplay:start', { attempt: this.attempts });
    }

    resetPlayer() {
        const isoPos = this.entityManager.getComponent(this.playerId, 'IsoPosition');
        const movement = this.entityManager.getComponent(this.playerId, 'Movement');
        const input = this.entityManager.getComponent(this.playerId, 'Input');

        if (isoPos) {
            isoPos.gridX = 4;
            isoPos.gridY = 5;
            isoPos.gridZ = 0;
            isoPos.offsetX = 0;
            isoPos.offsetY = 0;
        }

        if (movement) {
            movement.state = 'idle';
            movement.visualHeight = 0;
            movement.canJump = true;
        }

        if (input) {
            input.moveX = 0;
            input.moveY = 0;
            input.jump = false;
        }
    }

    update(dt) {
        if (this.isComplete) return;

        this.stepTimer += dt;

        if (this.stepTimer >= this.stepDelay) {
            this.stepTimer = 0;
            this.executeStep();
        }
    }

    executeStep() {
        if (this.currentStep >= this.path.length) {
            this.isComplete = true;
            return;
        }

        // Fallo deliberado
        if (this.isFailing && this.currentStep === this.failAtStep) {
            console.log('💥 Fallo deliberado!');
            this.executeFailure();
            return;
        }

        const step = this.path[this.currentStep];
        const input = this.entityManager.getComponent(this.playerId, 'Input');
        const movement = this.entityManager.getComponent(this.playerId, 'Movement');

        // Primero limpiar inputs anteriores
        if (input) {
            input.moveX = 0;
            input.moveY = 0;
            input.jump = false;
        }

        switch (step.action) {
            case 'move':
                if (input && movement && movement.state === 'idle') {
                    input.moveX = step.dx || 0;
                    input.moveY = step.dy || 0;
                    console.log(`🚶 Move: ${step.dx}, ${step.dy}`);
                    this.currentStep++;
                } else {
                    // Esperar a que termine de moverse
                    this.stepDelay = 0.1;
                }
                break;

            case 'jump':
                if (input && movement && movement.state === 'idle' && movement.canJump) {
                    input.jump = true;
                    console.log('🦘 Jump!');
                    this.currentStep++;
                    this.stepDelay = 0.1;
                } else {
                    this.stepDelay = 0.1;
                }
                break;

            case 'air_move':
                if (movement && (movement.state === 'jumping' || movement.state === 'falling')) {
                    if (input) {
                        input.moveX = step.dx || 0;
                        input.moveY = step.dy || 0;
                    }
                    this.stepDelay = 0.1;
                } else if (movement && movement.state === 'idle') {
                    // Ya aterrizó
                    this.currentStep++;
                    this.stepDelay = 0.2;
                } else {
                    this.stepDelay = 0.1;
                }
                break;

            case 'complete':
                this.isComplete = true;
                this.successes++;
                console.log('🎉 ¡Nivel completado!');
                console.log(`📊 Stats: ${this.successes}/${this.attempts} éxitos`);

                // Desactivar control por script
                if (input) {
                    input.isControlledByScript = false;
                }

                EventBus.emit('autoplay:complete', {
                    attempts: this.attempts,
                    successes: this.successes
                });
                break;
        }
    }

    executeFailure() {
        const input = this.entityManager.getComponent(this.playerId, 'Input');

        if (input) {
            input.moveX = 1;
            input.moveY = 1;
            input.jump = true;
        }

        this.failures++;
        this.isComplete = true;

        console.log('💀 Caída deliberada');
        EventBus.emit('autoplay:fail', { attempts: this.attempts, failures: this.failures });

        setTimeout(() => {
            this.start();
        }, 2000);
    }

    stop() {
        this.isComplete = true;

        const input = this.entityManager.getComponent(this.playerId, 'Input');
        if (input) {
            input.isControlledByScript = false;
            input.moveX = 0;
            input.moveY = 0;
            input.jump = false;
        }

        console.log('🛑 AutoplayTest detenido');
        console.log(`📊 Stats: ${this.successes}/${this.attempts} éxitos, ${this.failures} fallos`);
    }
}

export default AutoplayTest;
