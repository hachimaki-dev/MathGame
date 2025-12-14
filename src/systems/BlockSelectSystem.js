/**
 * BlockSelectSystem - Sistema de selección de bloques por click/touch
 * 
 * Detecta clicks en bloques, verifica si están en rango,
 * y dispara teletransporte.
 */

import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';
import { ISO_CONFIG } from '../rendering/IsoRenderer.js';

class BlockSelectSystem extends System {
    constructor(entityManager, canvas, isoRenderSystem) {
        super(entityManager);
        this.requiredComponents = ['NumberBlock', 'IsoPosition'];
        this.priority = 3;

        this.canvas = canvas;
        this.isoRenderSystem = isoRenderSystem;

        // Estado del jugador (se setea desde main)
        this.playerId = null;
        this.mathEntityId = null;

        // Selection Mode
        this.isSelectionMode = false;
        this.selectionCandidates = []; // Array of { entityId, blockPos }
        this.selectedBlock = null;     // The currently highlighted candidate
        this.selectedIndex = 0;
        this.onSelectCallback = null;

        // Touch tracking
        this.touchStartX = 0;
        this.touchStartY = 0;

        // Bind eventos
        this.bindEvents();
    }

    setPlayer(playerId, mathEntityId) {
        this.playerId = playerId;
        this.mathEntityId = mathEntityId;
    }

    /**
     * Enables selection mode for specific candidate blocks
     * @param {Array} candidates - Array of objects with { entityId, blockPos }
     * @param {Function} callback - Called with (selectedBlock) when user chooses
     */
    enableSelectionMode(candidates, callback) {
        this.isSelectionMode = true;
        this.selectionCandidates = candidates;
        this.onSelectCallback = callback;

        // Auto-select the first candidate (closest)
        this.selectedIndex = 0;
        if (candidates.length > 0) {
            this.selectedBlock = candidates[0];
        }

        EventBus.emit('selection:started', {
            candidates: candidates,
            initialSelection: this.selectedBlock ? this.selectedBlock.entityId : null
        });
    }

    cycleSelection(direction) {
        if (!this.isSelectionMode || this.selectionCandidates.length === 0) return;

        this.selectedIndex += direction;

        // Wrap around
        if (this.selectedIndex < 0) {
            this.selectedIndex = this.selectionCandidates.length - 1;
        } else if (this.selectedIndex >= this.selectionCandidates.length) {
            this.selectedIndex = 0;
        }

        this.selectedBlock = this.selectionCandidates[this.selectedIndex];
        console.log('🔄 Cycling selection to index', this.selectedIndex);

        EventBus.emit('selection:changed', { entityId: this.selectedBlock.entityId });
    }

    disableSelectionMode() {
        this.isSelectionMode = false;
        this.selectionCandidates = [];
        this.selectedBlock = null;
        this.onSelectCallback = null;
        EventBus.emit('selection:ended');
    }

    bindEvents() {
        const canvasEl = document.getElementById('game-container') || document.body;

        // Click (Mouse & Touch Tap)
        canvasEl.addEventListener('click', (e) => this.handleClick(e));

        // --- GLOBAL GESTURES (Mouse & Touch) ---
        const onInputStart = (x, y) => {
            this.touchStartX = x;
            this.touchStartY = y;
        };

        const onInputEnd = (x, y) => {
            if (this.isSelectionMode) {
                this.handleSwipe(x, y);
            }
        };

        // Touch
        document.addEventListener('touchstart', (e) => {
            if (e.changedTouches.length > 0) {
                onInputStart(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            }
        }, { passive: true });

        document.addEventListener('touchmove', (e) => {
            if (this.isSelectionMode) {
                e.preventDefault(); // Prevent scroll
            }
        }, { passive: false });

        document.addEventListener('touchend', (e) => {
            if (e.changedTouches.length > 0) {
                onInputEnd(e.changedTouches[0].clientX, e.changedTouches[0].clientY);
            }
        });

        // Mouse (Simulate Swipe)
        document.addEventListener('mousedown', (e) => {
            onInputStart(e.clientX, e.clientY);
        });

        document.addEventListener('mouseup', (e) => {
            onInputEnd(e.clientX, e.clientY);
        });
    }

    handleSwipe(endX, endY) {
        const dx = endX - this.touchStartX;
        const dy = endY - this.touchStartY;
        const minSwipe = 40;

        if (Math.abs(dx) > minSwipe || Math.abs(dy) > minSwipe) {
            if (Math.abs(dx) > Math.abs(dy)) {
                if (dx > 0) this.cycleSelection(-1);
                else this.cycleSelection(1);
            } else {
                if (dy < 0) {
                    console.log('👆 Swipe UP Detected - Confirming');
                    this.confirmCurrentSelection();
                }
            }
        }
    }

    handleClick(e) {
        if (!this.playerId) return;

        // Obtener posición del canvas
        const canvasEl = document.getElementById('game-canvas');
        const rect = canvasEl.getBoundingClientRect();

        // Escala del canvas
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;

        // Posición en coordenadas del canvas lógico
        const canvasX = (e.clientX - rect.left) * scaleX;
        const canvasY = (e.clientY - rect.top) * scaleY;

        // Buscar bloque clickeado
        this.findClickedBlock(canvasX, canvasY);
    }

    findClickedBlock(screenX, screenY) {
        // En V2 Mana Eater, también queremos detectar enemigos
        // Así que 'findClickedBlock' puede ser un poco misnomer, pero buscaremos entidades clickeables cercanas.

        const playerPos = this.getComponent(this.playerId, 'IsoPosition');
        if (!playerPos) return;

        let closestEntity = null;
        let closestDist = Infinity;
        let type = null; // 'block' or 'enemy'

        // 1. Check Enemies
        const enemies = this.entityManager.query('EnemyComponent', 'IsoPosition');
        for (const entityId of enemies) {
            const pos = this.getComponent(entityId, 'IsoPosition');
            const hit = this.checkHit(screenX, screenY, pos, 20); // Bigger hit area for enemies
            if (hit.isHit && hit.dist < closestDist) {
                closestDist = hit.dist;
                closestEntity = { entityId, pos };
                type = 'enemy';
            }
        }

        // 2. Check Blocks (only if no enemy on top, or prioritizing closest)
        const blocks = this.entityManager.query('NumberBlock', 'IsoPosition');
        for (const entityId of blocks) {
            const pos = this.getComponent(entityId, 'IsoPosition');
            const hit = this.checkHit(screenX, screenY, pos, 14);
            if (hit.isHit && hit.dist < closestDist) {
                closestDist = hit.dist;
                closestEntity = { entityId, pos, numberBlock: this.getComponent(entityId, 'NumberBlock') };
                type = 'block';
            }
        }

        if (closestEntity) {
            // DELEGATE TO GAME CONTROLLER
            if (window.gameController) {
                if (type === 'enemy') {
                    window.gameController.handleInput(null, null, {
                        isEnemy: true,
                        enemyId: closestEntity.entityId
                    });
                } else {
                    // It's a block
                    window.gameController.handleInput(
                        closestEntity.numberBlock.number,
                        { // Mock Element-like object for position data
                            dataset: {
                                x: closestEntity.pos.gridX,
                                y: closestEntity.pos.gridY
                            }
                        },
                        {}
                    );
                }
            }
        }
    }

    checkHit(screenX, screenY, pos, radius) {
        const blockScreen = this.isoRenderSystem.gridToScreen(
            pos.gridX, pos.gridY, pos.gridZ || 0
        );
        const finalX = blockScreen.x + this.isoRenderSystem.cameraX;
        const finalY = blockScreen.y + this.isoRenderSystem.cameraY;

        // Adjust for tile center/height
        const centerY = finalY + (ISO_CONFIG.TILE_HEIGHT / 2);

        const dx = screenX - finalX;
        const dy = screenY - centerY;

        // Simple circle check
        const dist = Math.sqrt(dx * dx + dy * dy);

        return { isHit: dist < radius, dist };
    }

    handleSelection(block) {
        this.selectedBlock = block;
        const index = this.selectionCandidates.findIndex(c => c.entityId === block.entityId);
        if (index !== -1) this.selectedIndex = index;
        console.log('🎯 Switched selection to:', block.blockPos);
        EventBus.emit('selection:changed', { entityId: block.entityId });
    }

    confirmCurrentSelection() {
        if (this.isSelectionMode && this.selectedBlock && this.onSelectCallback) {
            console.log('✅ Confirming Swipe Up Selection:', this.selectedBlock);
            this.onSelectCallback(this.selectedBlock);
            this.disableSelectionMode();
        }
    }
}

export default BlockSelectSystem;
