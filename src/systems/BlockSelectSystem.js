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

        // Highlight candidates (simple flag for now, renderer handles visuals if updated)
        // Ideally we emit an event so other systems can show effects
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
        const canvasEl = document.getElementById('game-container'); // Keep for mouse clicks
        if (!canvasEl) return;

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
        // Delta from start
        const dx = endX - this.touchStartX;
        const dy = endY - this.touchStartY;

        // Min swipe distance
        const minSwipe = 40;

        // Only trigger if significant movement
        if (Math.abs(dx) > minSwipe || Math.abs(dy) > minSwipe) {

            if (Math.abs(dx) > Math.abs(dy)) {
                // Horizontal Swipe - Cycle Selection
                if (dx > 0) {
                    this.cycleSelection(-1); // Right -> Prev
                } else {
                    this.cycleSelection(1);  // Left -> Next
                }
            } else {
                // Vertical Swipe
                if (dy < 0) {
                    // Swipe UP -> CONFIRM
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
        // If in selection mode, use ONLY candidates
        const entitiesToCheck = this.isSelectionMode
            ? this.selectionCandidates.map(c => c.entityId)
            : this.getEntities();

        // If NOT in selection mode, we verify range usually.
        // If IN selection mode, candidates are already pre-validated by GameController.

        const playerPos = this.getComponent(this.playerId, 'IsoPosition');
        const playerRange = this.getComponent(this.playerId, 'Range');

        if (!playerPos) return;

        let closestBlock = null;
        let closestDist = Infinity;

        // Iterate over entities (or candidates)
        for (const entityId of entitiesToCheck) {
            const blockPos = this.getComponent(entityId, 'IsoPosition');
            const numberBlock = this.getComponent(entityId, 'NumberBlock');

            if (!blockPos || !numberBlock) continue;

            // In normal mode, verify range. In selection mode, assume valid.
            if (!this.isSelectionMode && playerRange) {
                if (!playerRange.isInRange(
                    playerPos.gridX, playerPos.gridY, playerPos.gridZ,
                    blockPos.gridX, blockPos.gridY, blockPos.gridZ
                )) continue;
            }

            // Calculate screen pos
            const blockScreen = this.isoRenderSystem.gridToScreen(
                blockPos.gridX, blockPos.gridY, blockPos.gridZ
            );
            const finalX = blockScreen.x + this.isoRenderSystem.cameraX;
            const finalY = blockScreen.y + this.isoRenderSystem.cameraY;

            const dx = screenX - finalX;
            const dy = screenY - finalY;
            // Adjust hit area for selection mode (account for arrow height roughly?)
            const hitY = this.isSelectionMode ? dy + 15 : dy;
            const dist = Math.sqrt(dx * dx + hitY * hitY);

            const hitRadius = this.isSelectionMode ? 30 : 14;

            if (dist < hitRadius && dist < closestDist) { // larger hit area
                closestDist = dist;
                closestBlock = { entityId, numberBlock, blockPos };
            }
        }

        if (closestBlock) {
            if (this.isSelectionMode) {
                this.handleSelection(closestBlock);
            } else {
                // Determine logic for normal click? 
                // Currently normal click does "selectBlock" which tries to solve math.
                // But the user asked for teleport choice AFTER solving.
                // So maybe normal clicks are just for movement?
                // The original code used clicks to SOLVE equations directly by clicking tiles?
                // "Si el número coincide con el resultado, el jugador se teletransporta"
                this.selectBlock(closestBlock);
            }
        }
    }

    handleSelection(block) {
        // Switch Active Selection instead of confirming
        this.selectedBlock = block;

        // Update index to match manual selection
        const index = this.selectionCandidates.findIndex(c => c.entityId === block.entityId);
        if (index !== -1) {
            this.selectedIndex = index;
        }

        console.log('🎯 Switched selection to:', block.blockPos);

        // Notify Renderer to update arrow
        EventBus.emit('selection:changed', { entityId: block.entityId });
    }

    /**
     * Confirms the currently selected block and executes callback
     */
    confirmCurrentSelection() {
        if (this.isSelectionMode && this.selectedBlock && this.onSelectCallback) {
            console.log('✅ Confirming selection:', this.selectedBlock.blockPos);
            this.onSelectCallback(this.selectedBlock);
            this.disableSelectionMode();
        }
    }

    selectBlock(block) {
        const math = this.getComponent(this.mathEntityId, 'Math');
        if (!math) return;

        // Logic for "Clicking a tile to answer" (Legacy/Alternate input)
        const selectedNumber = block.numberBlock.number;

        if (selectedNumber === math.result) {
            // Check if there are multiple options?
            // If the user manually CLICKED a tile, they made a choice!
            // So we should just teleport to THAT tile.

            this.teleportTo(block.blockPos);
            math.correctCount++;
            math.generateNew();
            EventBus.emit('math:correct', { answer: selectedNumber });
        } else {
            math.wrongCount++;
            block.numberBlock.isWrong = true;
            setTimeout(() => { block.numberBlock.isWrong = false; }, 300);
            EventBus.emit('math:wrong', { answer: selectedNumber });
        }
    }

    teleportTo(targetPos) {
        const playerPos = this.getComponent(this.playerId, 'IsoPosition');
        if (!playerPos) return;

        playerPos.gridX = targetPos.gridX;
        playerPos.gridY = targetPos.gridY;
        playerPos.gridZ = targetPos.gridZ;

        EventBus.emit('player:teleport', {
            x: targetPos.gridX,
            y: targetPos.gridY,
            z: targetPos.gridZ
        });
    }
}

export default BlockSelectSystem;
