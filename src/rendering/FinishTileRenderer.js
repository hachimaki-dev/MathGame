/**
 * FinishTileRenderer
 * Renders a magical portal effect on the finish tile.
 */
export default class FinishTileRenderer {
    constructor(entityManager, isoRenderSystem) {
        this.entityManager = entityManager;
        this.isoRenderSystem = isoRenderSystem;
        this.time = 0;
    }

    update(dt) {
        this.time += dt;
    }

    render(ctx) {
        const finishTiles = this.entityManager.query('FinishTile', 'IsoPosition');

        for (const entityId of finishTiles) {
            const isoPos = this.entityManager.getComponent(entityId, 'IsoPosition');
            const screenPos = this.isoRenderSystem.isoToScreen(isoPos.gridX, isoPos.gridY, isoPos.gridZ);

            if (!screenPos) continue;

            const x = screenPos.x;
            const y = screenPos.y;

            // Create pulsing portal effect
            const pulse = Math.sin(this.time * 3) * 0.2 + 1; // 0.8 to 1.2
            const radius = 20 * pulse;
            const innerRadius = 10 * pulse;

            ctx.save();
            ctx.translate(x, y);

            // Squash for isometric perspective
            ctx.scale(1, 0.5);

            // Outer Glow
            const gradient = ctx.createRadialGradient(0, 0, innerRadius, 0, 0, radius + 10);
            gradient.addColorStop(0, 'rgba(0, 255, 255, 0)');
            gradient.addColorStop(0.5, 'rgba(0, 255, 255, 0.5)');
            gradient.addColorStop(1, 'rgba(0, 255, 255, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
            ctx.fill();

            // Inner Ring
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#00ffff';
            ctx.shadowBlur = 10;

            ctx.beginPath();
            ctx.arc(0, 0, radius, 0, Math.PI * 2);
            ctx.stroke();

            // Core
            ctx.fillStyle = '#ccffff';
            ctx.globalAlpha = 0.8;
            ctx.beginPath();
            ctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
            ctx.fill();

            // Particles
            this._renderParticles(ctx, radius);

            ctx.restore();
        }
    }

    _renderParticles(ctx, radius) {
        // Simple orbiting particles
        const particleCount = 4;
        for (let i = 0; i < particleCount; i++) {
            const angle = (this.time * 2) + (i * (Math.PI * 2 / particleCount));
            const px = Math.cos(angle) * radius;
            const py = Math.sin(angle) * radius;

            ctx.beginPath();
            ctx.fillStyle = '#fff';
            ctx.arc(px, py, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
}
