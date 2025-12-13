export default class DungeonRenderer {
    constructor(entityManager, dungeonManager, isoRenderSystem, testEngine) {
        this.entityManager = entityManager;
        this.dungeonManager = dungeonManager;
        this.isoRenderSystem = isoRenderSystem;
        this.testEngine = testEngine;
        this.selectionCandidates = new Set(); // Stores entityIds
    }

    setSelectionCandidates(candidates) {
        if (!this.selectionCandidates) this.selectionCandidates = new Set();
        this.selectionCandidates.clear();
        // Ensure we store numbers to match entity IDs
        candidates.forEach(c => this.selectionCandidates.add(Number(c.entityId)));
        this.activeCandidateId = null; // Reset active
    }

    setActiveCandidate(id) {
        this.activeCandidateId = Number(id);
        console.log('🎨 DungeonRenderer: Active candidate set to', this.activeCandidateId);
    }

    clearSelectionCandidates() {
        if (this.selectionCandidates) this.selectionCandidates.clear();
        this.activeCandidateId = null;
    }

    render(ctx, playerManager) {
        if (!this.selectionCandidates) {
            this.selectionCandidates = new Set();
        }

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

        // Sort blocks by depth (back to front) to allow correct layering
        // We need to map to objects first to access components for sorting
        const renderList = blocks.map(id => ({
            id,
            iso: this.entityManager.getComponent(id, 'IsoPosition'),
            num: this.entityManager.getComponent(id, 'NumberBlock')
        })).sort((a, b) => {
            const depthA = a.iso.gridX + a.iso.gridY;
            const depthB = b.iso.gridX + b.iso.gridY;
            return depthA - depthB;
        });

        const overlays = [];

        for (const item of renderList) {
            const blockId = item.id;
            const blockPos = item.iso;
            const numberBlock = item.num;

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
            let isCandidate = this.selectionCandidates.has(blockId);
            let isActive = Number(blockId) === this.activeCandidateId;

            if (isCandidate) {
                // SELECTION HIGHLIGHT
                // Pulse color
                const pulse = Math.sin(Date.now() / 150);
                // Active gets Magenta, others get dimmer Orange/Gold
                if (isActive) {
                    color = pulse > 0 ? '#ff00ff' : '#00ffff'; // Magenta <-> Cyan
                } else {
                    color = '#ffaa00'; // Static Gold for non-active options
                }
                numColor = '#fff';

                // Collect for second pass
                overlays.push({ x: finalX, y: finalY, isActive });
            }
            else if (inRange) {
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

        // Second Pass: Render Overlays (Always on top)
        if (overlays.length > 0) {
            // console.log(`🎨 Rendering ${overlays.length} overlays`);
            for (const overlay of overlays) {
                // Always draw ring for candidates
                this.drawSelectionRing(ctx, overlay.x, overlay.y, overlay.isActive);

                // Only draw arrow for the ACTIVE one
                if (overlay.isActive) {
                    this.drawSelectorArrow(ctx, overlay.x, overlay.y);
                }
            }
        }
    }

    drawSelectionRing(ctx, x, y, isActive) {
        const pulse = Math.abs(Math.sin(Date.now() / 300));

        // Active = Bright Gold, Inactive = Dimmer
        const baseAlpha = isActive ? 0.6 : 0.2;
        ctx.strokeStyle = `rgba(255, 215, 0, ${baseAlpha + pulse * (isActive ? 0.4 : 0.1)})`;
        ctx.lineWidth = isActive ? 2 : 1;

        ctx.beginPath();
        // Iso circle approximation (ellipse)
        ctx.ellipse(x, y, 16 + pulse * 4, 10 + pulse * 2, 0, 0, Math.PI * 2);
        ctx.stroke();
    }

    drawSelectorArrow(ctx, x, y) {
        const bounce = Math.abs(Math.sin(Date.now() / 150)) * 8;
        const arrowY = y - 25 - bounce; // Higher up

        ctx.fillStyle = '#ff0055';
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;

        ctx.beginPath();
        // Larger Down Arrow
        ctx.moveTo(x, arrowY + 14);
        ctx.lineTo(x + 10, arrowY);
        ctx.lineTo(x, arrowY + 4); // Indent
        ctx.lineTo(x - 10, arrowY);
        ctx.closePath();

        ctx.fill();
        ctx.stroke();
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
