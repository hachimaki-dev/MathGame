export default class PlayerRenderer {
    constructor(isoRenderSystem, testEngine) {
        this.isoRenderSystem = isoRenderSystem;
        this.testEngine = testEngine;
    }

    renderCursor(ctx, playerManager) {
        const playerPos = playerManager.getPosition();
        if (!playerPos) return;

        const screenPos = this.isoRenderSystem.gridToScreen(playerPos.gridX, playerPos.gridY, 0);
        const finalX = screenPos.x + this.isoRenderSystem.cameraX;
        const finalY = screenPos.y + this.isoRenderSystem.cameraY;

        // Pulsating Cursor
        const pulse = (Math.sin(Date.now() / 150) + 1) * 0.5;
        const alpha = 0.3 + pulse * 0.4;

        const gap = this.testEngine.getConfig('tileGap') || 2;
        const halfW = 12 - gap + 2;
        const halfH = 6 - (gap / 2) + 1;

        ctx.strokeStyle = `rgba(0, 255, 136, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(finalX, finalY - halfH);
        ctx.lineTo(finalX + halfW, finalY);
        ctx.lineTo(finalX, finalY + halfH);
        ctx.lineTo(finalX - halfW, finalY);
        ctx.closePath();
        ctx.stroke();
    }
}
