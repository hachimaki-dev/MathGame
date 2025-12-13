export default class RangeRenderer {
    constructor(isoRenderSystem) {
        this.isoRenderSystem = isoRenderSystem;
    }

    render(ctx, playerManager) {
        const playerPos = playerManager.getPosition();
        const playerRange = playerManager.getRange();

        if (!playerPos || !playerRange) return;

        const screenPos = this.isoRenderSystem.gridToScreen(playerPos.gridX, playerPos.gridY, 0);
        const finalX = screenPos.x + this.isoRenderSystem.cameraX;
        const finalY = screenPos.y + this.isoRenderSystem.cameraY;

        ctx.strokeStyle = 'rgba(155, 77, 202, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(finalX, finalY, playerRange.radius * 20, playerRange.radius * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
    }
}
