/**
 * StompAttackSystem - Sistema de ataque por pisotón/caída
 * 
 * Maneja la animación y lógica del ataque cuando el jugador cae sobre
 * o cerca de un enemigo.
 * 
 * - Caída en casilla adyacente (8 dirs): 100% daño
 * - Caída directamente sobre enemigo: 200% daño + knockback 3 casillas
 */

import EventBus from '../core/EventBus.js';
import SoundManager from '../audio/SoundManager.js';

export default class StompAttackSystem {
    constructor(entityManager) {
        this.entityManager = entityManager;

        // Estado de animación
        this.state = {
            isAnimating: false,
            phase: 'idle', // 'impact', 'knockback', 'settling'
            timer: 0,

            // Datos del ataque
            isCritical: false,      // true = sobre enemigo (200%)
            damageAmount: 0,
            targetEnemyId: null,

            // Knockback
            knockbackDirection: { x: 0, y: 0 },
            knockbackDistance: 3,
            knockbackProgress: 0,
            knockbackStartPos: { x: 0, y: 0 },
            knockbackEndPos: { x: 0, y: 0 },

            // Partículas de impacto
            particles: [],

            // Screen effects
            screenShake: 0,
            flashIntensity: 0
        };

        // Duración de fases (segundos)
        this.phaseDurations = {
            impact: 0.15,
            knockback: 0.35,
            settling: 0.2
        };

        // Referencia al jugador para rebote
        this.playerId = null;
    }

    setPlayer(playerId) {
        this.playerId = playerId;
    }

    /**
     * Inicia una secuencia de ataque stomp
     * @param {number} enemyId - ID de la entidad enemiga
     * @param {number} damage - Cantidad de daño a aplicar
     * @param {boolean} isCritical - Si es golpe crítico (sobre el enemigo)
     * @param {Object} playerPos - Posición del jugador {x, y}
     */
    triggerStomp(enemyId, damage, isCritical, playerPos) {
        if (this.state.isAnimating) return false;

        const enemyPos = this.entityManager.getComponent(enemyId, 'IsoPosition');
        const combat = this.entityManager.getComponent(enemyId, 'CombatComponent');
        const enemyComp = this.entityManager.getComponent(enemyId, 'EnemyComponent');

        if (!enemyPos || !combat) return false;

        // Configurar estado
        this.state.isAnimating = true;
        this.state.phase = 'impact';
        this.state.timer = 0;
        this.state.isCritical = isCritical;
        this.state.damageAmount = damage;
        this.state.targetEnemyId = enemyId;

        // Calcular dirección de knockback (desde jugador hacia enemigo)
        if (isCritical && playerPos) {
            const dx = enemyPos.gridX - playerPos.x;
            const dy = enemyPos.gridY - playerPos.y;
            const len = Math.sqrt(dx * dx + dy * dy) || 1;

            this.state.knockbackDirection = {
                x: Math.round(dx / len),
                y: Math.round(dy / len)
            };

            // Calcular posición final del knockback
            this.state.knockbackStartPos = {
                x: enemyPos.gridX,
                y: enemyPos.gridY
            };

            // Calcular cuántas casillas puede moverse (máximo 3)
            const finalPos = this._calculateKnockbackEnd(
                enemyPos.gridX,
                enemyPos.gridY,
                this.state.knockbackDirection,
                3
            );

            this.state.knockbackEndPos = finalPos;
            this.state.knockbackProgress = 0;
        }

        // Generar partículas de impacto
        this._createImpactParticles(isCritical);

        // Aplicar daño inmediatamente
        const isDead = combat.takeDamage(damage);

        // Efectos visuales en el enemigo
        if (enemyComp) {
            enemyComp.hurt();
        }

        // Screen effects
        this.state.screenShake = isCritical ? 12 : 5;
        this.state.flashIntensity = isCritical ? 1.0 : 0.4;

        // Sonido
        if (isCritical) {
            SoundManager.play('stomp_critical');
        } else {
            SoundManager.play('stomp_impact');
        }

        // Eventos
        EventBus.emit('stomp:hit', {
            enemyId,
            damage,
            isCritical,
            isDead
        });

        if (isDead) {
            EventBus.emit('enemy:death', { enemyId });
        }

        console.log(`💥 STOMP ${isCritical ? 'CRITICAL' : 'HIT'}! Damage: ${damage}`);

        return true;
    }

    /**
     * Calcula hasta dónde puede llegar el knockback
     */
    _calculateKnockbackEnd(startX, startY, direction, maxDistance) {
        let endX = startX;
        let endY = startY;

        for (let i = 1; i <= maxDistance; i++) {
            const testX = startX + direction.x * i;
            const testY = startY + direction.y * i;

            // Verificar límites del mapa (asumiendo 0-15 como rango típico)
            // TODO: Obtener límites reales del DungeonManager
            if (testX < 0 || testX > 15 || testY < 0 || testY > 15) {
                break;
            }

            // Verificar si hay otro enemigo en esa posición
            if (this._isPositionBlocked(testX, testY)) {
                break;
            }

            endX = testX;
            endY = testY;
        }

        return { x: endX, y: endY };
    }

    /**
     * Verifica si una posición está bloqueada por otra entidad
     */
    _isPositionBlocked(x, y) {
        const enemies = this.entityManager.query('EnemyComponent', 'IsoPosition');

        for (const entityId of enemies) {
            if (entityId === this.state.targetEnemyId) continue;

            const pos = this.entityManager.getComponent(entityId, 'IsoPosition');
            if (pos && pos.gridX === x && pos.gridY === y) {
                return true;
            }
        }

        // También verificar si el jugador está ahí
        if (this.playerId) {
            const playerPos = this.entityManager.getComponent(this.playerId, 'IsoPosition');
            if (playerPos && playerPos.gridX === x && playerPos.gridY === y) {
                return true;
            }
        }

        return false;
    }

    /**
     * Crea partículas de impacto
     */
    _createImpactParticles(isCritical) {
        this.state.particles = [];
        const count = isCritical ? 20 : 8;

        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            const speed = isCritical ?
                (80 + Math.random() * 60) :
                (40 + Math.random() * 30);

            this.state.particles.push({
                x: 0,
                y: 0,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed * 0.5 - (isCritical ? 50 : 20), // Arco hacia arriba
                size: isCritical ? (3 + Math.random() * 3) : (2 + Math.random() * 2),
                life: 1.0,
                color: isCritical ?
                    `hsl(${Math.random() * 30 + 10}, 100%, 60%)` :  // Naranjas/rojos
                    `hsl(${Math.random() * 60 + 30}, 80%, 70%)`,   // Amarillos
                gravity: 200
            });
        }

        // Agregar estrellas/chispas si es crítico
        if (isCritical) {
            for (let i = 0; i < 6; i++) {
                const angle = Math.random() * Math.PI * 2;
                this.state.particles.push({
                    x: 0,
                    y: -10,
                    vx: Math.cos(angle) * 100,
                    vy: Math.sin(angle) * 50 - 80,
                    size: 5,
                    life: 1.0,
                    color: '#ffffff',
                    gravity: 100,
                    isStar: true
                });
            }
        }
    }

    /**
     * Actualiza el sistema cada frame
     */
    update(dt) {
        if (!this.state.isAnimating) return;

        this.state.timer += dt;

        // Actualizar partículas
        this._updateParticles(dt);

        // Reducir efectos de pantalla
        this.state.screenShake *= 0.9;
        this.state.flashIntensity *= 0.85;

        // Máquina de estados
        switch (this.state.phase) {
            case 'impact':
                if (this.state.timer >= this.phaseDurations.impact) {
                    if (this.state.isCritical) {
                        this.state.phase = 'knockback';
                        this.state.timer = 0;
                        SoundManager.play('enemy_knockback');
                    } else {
                        this.state.phase = 'settling';
                        this.state.timer = 0;
                    }
                }
                break;

            case 'knockback':
                this._updateKnockback(dt);

                if (this.state.timer >= this.phaseDurations.knockback) {
                    this.state.phase = 'settling';
                    this.state.timer = 0;
                    this._finalizeKnockback();
                }
                break;

            case 'settling':
                if (this.state.timer >= this.phaseDurations.settling) {
                    this._endStomp();
                }
                break;
        }
    }

    /**
     * Actualiza la posición del enemigo durante knockback
     */
    _updateKnockback(dt) {
        const enemyPos = this.entityManager.getComponent(
            this.state.targetEnemyId,
            'IsoPosition'
        );

        if (!enemyPos) return;

        // Progreso del knockback (0-1)
        this.state.knockbackProgress = Math.min(
            1,
            this.state.timer / this.phaseDurations.knockback
        );

        // Easing: rápido al inicio, desacelera
        const t = this._easeOutQuad(this.state.knockbackProgress);

        // Interpolar posición visual
        const startX = this.state.knockbackStartPos.x;
        const startY = this.state.knockbackStartPos.y;
        const endX = this.state.knockbackEndPos.x;
        const endY = this.state.knockbackEndPos.y;

        // Calcular offset visual (sin cambiar gridX/Y aún)
        const dx = endX - startX;
        const dy = endY - startY;

        // El offset se calcula en píxeles isométricos
        // Asumiendo tiles de 16x8
        enemyPos.offsetX = dx * 8 * t;
        enemyPos.offsetY = dy * 4 * t;

        // Agregar "bounce" vertical
        const bounce = Math.sin(this.state.knockbackProgress * Math.PI) * 10;
        enemyPos.offsetY -= bounce;
    }

    /**
     * Finaliza el knockback moviendo la entidad a su posición final
     */
    _finalizeKnockback() {
        const enemyPos = this.entityManager.getComponent(
            this.state.targetEnemyId,
            'IsoPosition'
        );

        if (!enemyPos) return;

        // Actualizar posición real
        enemyPos.gridX = this.state.knockbackEndPos.x;
        enemyPos.gridY = this.state.knockbackEndPos.y;
        enemyPos.offsetX = 0;
        enemyPos.offsetY = 0;

        // Si el knockback fue corto (colisionó), efecto de crash
        const actualDist = Math.abs(
            this.state.knockbackEndPos.x - this.state.knockbackStartPos.x
        ) + Math.abs(
            this.state.knockbackEndPos.y - this.state.knockbackStartPos.y
        );

        if (actualDist < 3) {
            SoundManager.play('enemy_crash');
            this.state.screenShake = 6;
        }

        EventBus.emit('stomp:knockback_end', {
            enemyId: this.state.targetEnemyId,
            finalPos: this.state.knockbackEndPos
        });
    }

    /**
     * Finaliza la secuencia de stomp
     */
    _endStomp() {
        // Verificar si el enemigo murió
        const combat = this.entityManager.getComponent(
            this.state.targetEnemyId,
            'CombatComponent'
        );

        if (combat && combat.hp <= 0) {
            // Remover enemigo
            this.entityManager.removeEntity(this.state.targetEnemyId);
        }

        // Reset state
        this.state.isAnimating = false;
        this.state.phase = 'idle';
        this.state.particles = [];

        EventBus.emit('stomp:end');
    }

    /**
     * Actualiza las partículas
     */
    _updateParticles(dt) {
        for (const p of this.state.particles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += p.gravity * dt;
            p.life -= dt * 2;
        }

        // Remover partículas muertas
        this.state.particles = this.state.particles.filter(p => p.life > 0);
    }

    /**
     * Renderiza los efectos visuales
     */
    render(ctx, isoRenderSystem) {
        if (!this.state.isAnimating && this.state.particles.length === 0) return;

        const enemyPos = this.entityManager.getComponent(
            this.state.targetEnemyId,
            'IsoPosition'
        );

        if (!enemyPos) return;

        // Obtener posición en pantalla
        const screenPos = isoRenderSystem.gridToScreen(
            enemyPos.gridX,
            enemyPos.gridY,
            enemyPos.gridZ || 0
        );

        const centerX = screenPos.x + isoRenderSystem.cameraX + (enemyPos.offsetX || 0);
        const centerY = screenPos.y + isoRenderSystem.cameraY + (enemyPos.offsetY || 0) - 10;

        // Flash blanco
        if (this.state.flashIntensity > 0.1) {
            ctx.fillStyle = `rgba(255, 255, 255, ${this.state.flashIntensity * 0.3})`;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 30, 0, Math.PI * 2);
            ctx.fill();
        }

        // Partículas
        for (const p of this.state.particles) {
            const px = centerX + p.x;
            const py = centerY + p.y;

            ctx.globalAlpha = Math.max(0, p.life);

            if (p.isStar) {
                // Dibujar estrella
                this._drawStar(ctx, px, py, p.size, p.color);
            } else {
                // Partícula normal
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(px, py, p.size * p.life, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        ctx.globalAlpha = 1;

        // Anillo de impacto (crítico)
        if (this.state.isCritical && this.state.phase === 'impact') {
            const ringProgress = this.state.timer / this.phaseDurations.impact;
            const ringRadius = 10 + ringProgress * 40;
            const ringAlpha = 1 - ringProgress;

            ctx.strokeStyle = `rgba(255, 200, 50, ${ringAlpha})`;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(centerX, centerY, ringRadius, ringRadius * 0.5, 0, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Número de daño flotante
        if (this.state.phase === 'impact' || this.state.phase === 'knockback') {
            this._renderDamageNumber(ctx, centerX, centerY);
        }
    }

    /**
     * Dibuja una estrella decorativa
     */
    _drawStar(ctx, x, y, size, color) {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const angle = (i * 4 * Math.PI) / 5 - Math.PI / 2;
            const r = i === 0 ? size : size * 0.5;
            if (i === 0) {
                ctx.moveTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
            } else {
                ctx.lineTo(x + Math.cos(angle) * size, y + Math.sin(angle) * size);
            }
        }
        ctx.closePath();
        ctx.fill();
    }

    /**
     * Renderiza el número de daño flotante
     */
    _renderDamageNumber(ctx, centerX, centerY) {
        const floatOffset = -20 - (this.state.timer * 30);
        const dmgText = this.state.damageAmount.toString();

        ctx.font = this.state.isCritical ?
            'bold 18px monospace' :
            'bold 14px monospace';

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Sombra
        ctx.fillStyle = '#000';
        ctx.fillText(dmgText, centerX + 1, centerY + floatOffset + 1);

        // Texto
        ctx.fillStyle = this.state.isCritical ? '#ff3333' : '#ffcc00';
        ctx.fillText(dmgText, centerX, centerY + floatOffset);

        // Label "CRITICAL!" si aplica
        if (this.state.isCritical && this.state.timer < 0.3) {
            ctx.font = 'bold 10px monospace';
            ctx.fillStyle = '#ff0';
            ctx.fillText('CRITICAL!', centerX, centerY + floatOffset - 14);
        }
    }

    /**
     * Obtiene el screen shake actual para la cámara
     */
    getScreenShake() {
        if (this.state.screenShake < 0.5) return { x: 0, y: 0 };

        return {
            x: (Math.random() - 0.5) * this.state.screenShake,
            y: (Math.random() - 0.5) * this.state.screenShake
        };
    }

    /**
     * Función de easing
     */
    _easeOutQuad(t) {
        return t * (2 - t);
    }

    /**
     * Verifica si el sistema está activo
     */
    isActive() {
        return this.state.isAnimating;
    }
}
