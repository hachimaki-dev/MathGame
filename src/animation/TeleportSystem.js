import EventBus from '../core/EventBus.js';
import SoundManager from '../audio/SoundManager.js';

export default class TeleportSystem {
    constructor(entityManager) {
        this.entityManager = entityManager;
        this.state = {
            isAnimating: false,
            phase: 'idle', // 'charging', 'flash', 'arriving'
            timer: 0,
            startPos: null,
            targetPos: null,
            particles: []
        };
    }

    teleportTo(playerId, targetPos) {
        const playerPos = this.entityManager.getComponent(playerId, 'IsoPosition');
        if (!playerPos || this.state.isAnimating) return;

        // Normalize target position format (accept both {x,y} and {gridX,gridY})
        const tx = targetPos.gridX ?? targetPos.x;
        const ty = targetPos.gridY ?? targetPos.y;

        if (tx === undefined || ty === undefined) {
            console.error('TeleportSystem: Invalid targetPos', targetPos);
            return;
        }

        // Start animation
        this.state.isAnimating = true;
        this.state.phase = 'charging';
        this.state.timer = 0;
        this.state.startPos = { x: playerPos.gridX, y: playerPos.gridY };
        this.state.targetPos = { x: tx, y: ty };

        // Generate particles
        this.state.particles = [];
        for (let i = 0; i < 12; i++) {
            const angle = (i / 12) * Math.PI * 2;
            this.state.particles.push({
                angle: angle,
                dist: 30,
                size: 3 + Math.random() * 2,
                speed: 2 + Math.random()
            });
        }

        EventBus.emit('player:teleport:start');
    }

    update(dt, playerId) {
        if (!this.state.isAnimating) return;

        this.state.timer += dt;
        const playerPos = this.entityManager.getComponent(playerId, 'IsoPosition');

        switch (this.state.phase) {
            case 'charging':
                // Particles converge
                this.state.particles.forEach(p => {
                    p.dist = Math.max(0, p.dist - p.speed * dt * 200);
                });

                if (this.state.timer >= 0.25) {
                    this.state.phase = 'flash';
                    this.state.timer = 0;
                    SoundManager.play('teleport_flash');
                }
                break;

            case 'flash':
                // Move player logic
                if (this.state.timer >= 0.05 && playerPos) {
                    playerPos.gridX = this.state.targetPos.x;
                    playerPos.gridY = this.state.targetPos.y;
                }

                if (this.state.timer >= 0.1) {
                    this.state.phase = 'arriving';
                    this.state.timer = 0;
                    // Particles explode outwards
                    this.state.particles.forEach(p => {
                        p.dist = 0;
                    });
                }
                break;

            case 'arriving':
                // Particles expand
                this.state.particles.forEach(p => {
                    p.dist += p.speed * dt * 150;
                });

                if (this.state.timer >= 0.15) {
                    this.state.isAnimating = false;
                    this.state.phase = 'idle';
                    EventBus.emit('player:teleport:end');
                }
                break;
        }
    }

    render(ctx, isoRenderSystem, playerId) {
        if (!this.state.isAnimating) return;

        const playerPos = this.entityManager.getComponent(playerId, 'IsoPosition');
        if (!playerPos) return;

        // Screen position based on phase
        let screenPos;
        if (this.state.phase === 'charging') {
            screenPos = isoRenderSystem.gridToScreen(
                this.state.startPos.x, this.state.startPos.y, 0
            );
        } else {
            screenPos = isoRenderSystem.gridToScreen(
                this.state.targetPos.x, this.state.targetPos.y, 0
            );
        }

        const finalX = screenPos.x + isoRenderSystem.cameraX;
        const finalY = screenPos.y + isoRenderSystem.cameraY;

        // White flash
        if (this.state.phase === 'flash') {
            ctx.fillStyle = `rgba(255, 255, 255, ${0.8 - this.state.timer * 8})`;
            ctx.beginPath();
            ctx.arc(finalX, finalY - 10, 30, 0, Math.PI * 2);
            ctx.fill();
        }

        // Particles
        this.state.particles.forEach(p => {
            const px = finalX + Math.cos(p.angle) * p.dist;
            const py = finalY - 10 + Math.sin(p.angle) * p.dist * 0.5;

            // Color based on phase
            let color;
            if (this.state.phase === 'charging') {
                color = `rgba(155, 77, 202, ${1 - p.dist / 30})`;
            } else {
                color = `rgba(200, 150, 255, ${1 - p.dist / 50})`;
            }

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(px, py, p.size, 0, Math.PI * 2);
            ctx.fill();
        });

        // Energy Ring Logic
        if (this.state.phase === 'charging') {
            const ringRadius = 25 * (1 - this.state.timer * 4);
            ctx.strokeStyle = `rgba(155, 77, 202, ${this.state.timer * 4})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(finalX, finalY - 5, ringRadius, ringRadius * 0.5, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        if (this.state.phase === 'arriving') {
            const ringRadius = 5 + this.state.timer * 200;
            ctx.strokeStyle = `rgba(200, 150, 255, ${0.8 - this.state.timer * 5})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(finalX, finalY - 5, ringRadius, ringRadius * 0.5, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
}
