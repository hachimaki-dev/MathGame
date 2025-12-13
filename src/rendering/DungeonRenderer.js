export default class DungeonRenderer {
    constructor(entityManager, dungeonManager, isoRenderSystem, testEngine) {
        this.entityManager = entityManager;
        this.dungeonManager = dungeonManager;
        this.isoRenderSystem = isoRenderSystem;
        this.testEngine = testEngine;
    }

    render(ctx, playerManager) {
        const dungeonData = this.dungeonManager.getDungeonData();
        if (!dungeonData) return;

        const playerPos = playerManager.getPosition();
        const playerRange = playerManager.getRange();

        // Render Walls (Dark)
        for (let y = 0; y < dungeonData.height; y++) {
            for (let x = 0; x < dungeonData.width; x++) {
                if (dungeonData.map[y][x] === 0) { // Wall
                    const screenPos = this.isoRenderSystem.gridToScreen(x, y, 0);
                    const finalX = screenPos.x + this.isoRenderSystem.cameraX;
                    const finalY = screenPos.y + this.isoRenderSystem.cameraY;

                    this.drawIsoTile(ctx, finalX, finalY, '#1a0a2e', false);
                }
            }
        }

        // Render Number Blocks
        const blocks = this.entityManager.query('NumberBlock', 'IsoPosition');
        if (!playerPos || !playerRange) return;

        for (const blockId of blocks) {
            const blockPos = this.entityManager.getComponent(blockId, 'IsoPosition');
            const numberBlock = this.entityManager.getComponent(blockId, 'NumberBlock');

            if (!blockPos || !numberBlock) continue;

            const screenPos = this.isoRenderSystem.gridToScreen(blockPos.gridX, blockPos.gridY, 0);
            const finalX = screenPos.x + this.isoRenderSystem.cameraX;
            const finalY = screenPos.y + this.isoRenderSystem.cameraY;

            const inRange = playerRange.isInRange(
                playerPos.gridX, playerPos.gridY, 0,
                blockPos.gridX, blockPos.gridY, 0
            );

            // Visual Feedback
            let tileY = finalY;
            let color = '#3d1a5c';
            let numColor = '#888';

            if (inRange) {
                color = '#6b2d8a';
                numColor = '#fff';

                // Alive Animation
                const floatOffset = Math.sin((Date.now() / 300) + blockPos.gridX * 0.5 + blockPos.gridY * 0.5) * 3;
                tileY += floatOffset;
            }

            this.drawIsoTile(ctx, finalX, tileY, color, true);

            // Text
            ctx.fillStyle = numColor;
            ctx.font = inRange ? 'bold 8px monospace' : '6px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(numberBlock.number.toString(), finalX, tileY + 2);
        }
    }

    drawIsoTile(ctx, x, y, color, hasNumber) {
        const gap = this.testEngine.getConfig('tileGap') || 2;
        const halfW = 12 - gap;
        const halfH = 6 - (gap / 2);

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, y - halfH);
        ctx.lineTo(x + halfW, y);
        ctx.lineTo(x, y + halfH);
        ctx.lineTo(x - halfW, y);
        ctx.closePath();
        ctx.fill();

        if (hasNumber) {
            ctx.strokeStyle = 'rgba(155,77,202,0.4)';
            ctx.lineWidth = 1;
            ctx.stroke();
        }
    }
}
