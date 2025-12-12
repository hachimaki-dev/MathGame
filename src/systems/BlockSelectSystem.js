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

        // Bind eventos
        this.bindEvents();
    }

    setPlayer(playerId, mathEntityId) {
        this.playerId = playerId;
        this.mathEntityId = mathEntityId;
    }

    bindEvents() {
        const canvasEl = document.getElementById('game-canvas');
        if (!canvasEl) return;

        // Click
        canvasEl.addEventListener('click', (e) => this.handleClick(e));

        // Touch
        canvasEl.addEventListener('touchend', (e) => {
            e.preventDefault();
            const touch = e.changedTouches[0];
            this.handleClick(touch);
        });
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
        const entities = this.getEntities();
        const playerPos = this.getComponent(this.playerId, 'IsoPosition');
        const playerRange = this.getComponent(this.playerId, 'Range');

        if (!playerPos || !playerRange) return;

        // Buscar el bloque más cercano al click
        let closestBlock = null;
        let closestDist = Infinity;

        for (const entityId of entities) {
            const blockPos = this.getComponent(entityId, 'IsoPosition');
            const numberBlock = this.getComponent(entityId, 'NumberBlock');

            if (!blockPos || !numberBlock) continue;

            // Verificar si está en rango
            if (!playerRange.isInRange(
                playerPos.gridX, playerPos.gridY, playerPos.gridZ,
                blockPos.gridX, blockPos.gridY, blockPos.gridZ
            )) continue;

            // Calcular posición en pantalla del bloque
            const blockScreen = this.isoRenderSystem.gridToScreen(
                blockPos.gridX, blockPos.gridY, blockPos.gridZ
            );

            // Aplicar offset de cámara
            const finalX = blockScreen.x + this.isoRenderSystem.cameraX;
            const finalY = blockScreen.y + this.isoRenderSystem.cameraY;

            // Distancia al click
            const dx = screenX - finalX;
            const dy = screenY - finalY;
            const dist = Math.sqrt(dx * dx + dy * dy);

            // Umbral de click (tamaño del tile)
            if (dist < 12 && dist < closestDist) {
                closestDist = dist;
                closestBlock = { entityId, numberBlock, blockPos };
            }
        }

        // Bloque encontrado
        if (closestBlock) {
            this.selectBlock(closestBlock);
        }
    }

    selectBlock(block) {
        const math = this.getComponent(this.mathEntityId, 'Math');
        if (!math) return;

        const selectedNumber = block.numberBlock.number;

        // Verificar respuesta
        if (selectedNumber === math.result) {
            // ¡Correcto! Teletransportar
            this.teleportTo(block.blockPos);
            math.correctCount++;
            math.generateNew();
            EventBus.emit('math:correct', { answer: selectedNumber });
        } else {
            // Incorrecto
            math.wrongCount++;
            block.numberBlock.isWrong = true;
            setTimeout(() => { block.numberBlock.isWrong = false; }, 300);
            EventBus.emit('math:wrong', { answer: selectedNumber });
        }
    }

    teleportTo(targetPos) {
        const playerPos = this.getComponent(this.playerId, 'IsoPosition');
        if (!playerPos) return;

        // Animación simple: mover directamente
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
