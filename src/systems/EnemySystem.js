import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';
import { ISO_CONFIG } from '../rendering/IsoRenderer.js';

export default class EnemySystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['EnemyComponent', 'IsoPosition'];
        this.priority = 10; // Logic priority

        this.playerEntity = null; // ID jugador

        // Lógica de turnos / eventos
        // EventBus.on('math:wrong', this.handleWrongAnswer.bind(this)); // Deprecated for Mana Eater
    }

    setPlayer(id) {
        this.playerEntity = id;
    }

    update(dt) {
        if (!this.playerEntity) return;

        const entities = this.entityManager.query(...this.requiredComponents);

        // === ACTUALIZAR ANIMACIONES (Visual only) ===
        entities.forEach(entityId => {
            const enemy = this.entityManager.getComponent(entityId, 'EnemyComponent');
            const pos = this.entityManager.getComponent(entityId, 'IsoPosition');

            // Interpolación Visual
            if (enemy.isMoving && enemy.targetGridX !== null) {
                enemy.moveProgress += dt / enemy.moveDuration;
                if (enemy.moveProgress >= 1) {
                    pos.gridX = enemy.targetGridX;
                    pos.gridY = enemy.targetGridY;
                    pos.offsetX = 0;
                    pos.offsetY = 0;
                    enemy.targetGridX = null;
                    enemy.targetGridY = null;
                    enemy.isMoving = false;
                    enemy.moveProgress = 0;
                    enemy.visualSquash = 1.0;
                    enemy.setAnimation('idle');
                } else {
                    const t = this.easeOutQuad(enemy.moveProgress);
                    const dx = enemy.targetGridX - pos.gridX;
                    const dy = enemy.targetGridY - pos.gridY;
                    pos.offsetX = (dx - dy) * (ISO_CONFIG.TILE_WIDTH / 2) * t;
                    pos.offsetY = (dx + dy) * (ISO_CONFIG.TILE_HEIGHT / 2) * t;
                    enemy.visualSquash = 1.0 + (0.15 * Math.sin(enemy.moveProgress * Math.PI));
                }
            } else {
                // Combat/Idle Anims
                const combat = this.entityManager.getComponent(entityId, 'CombatComponent');
                if (combat) combat.update(dt); // Just for flash/shake timers
            }
        });
    }

    /**
     * Easing function
     */
    easeOutQuad(t) {
        return t * (2 - t);
    }

    setIsoRenderSystem(isoRenderSystem) {
        this.isoRenderSystem = isoRenderSystem;
    }

    // === TURN BASED LOGIC ===
    async doTurn(isCinematic = false) {
        if (!this.playerEntity) return;
        const playerPos = this.entityManager.getComponent(this.playerEntity, 'IsoPosition');
        if (!playerPos) return;

        const enemies = this.entityManager.query(...this.requiredComponents);

        if (isCinematic) {
            console.log("🎬 Starting Cinematic Enemy Turn...");
            if (this.isoRenderSystem) {
                // Remove focus from player temporarily
                this.isoRenderSystem.setFollowTarget(null);
            }
        }

        // Processing function for a single enemy
        const processEnemy = async (entityId) => {
            const enemyPos = this.entityManager.getComponent(entityId, 'IsoPosition');
            const enemyComp = this.entityManager.getComponent(entityId, 'EnemyComponent');
            const combatComp = this.entityManager.getComponent(entityId, 'CombatComponent'); // Might be null for some?

            if (!enemyComp.isAwake) {
                // Check Aggro
                const dist = Math.abs(playerPos.gridX - enemyPos.gridX) + Math.abs(playerPos.gridY - enemyPos.gridY);
                if (dist <= enemyComp.aggroRange) {
                    this.wakeUpEnemy(entityId, enemyComp);
                }
                return;
            }

            // Cinematic Focus
            if (isCinematic && this.isoRenderSystem) {
                this.isoRenderSystem.setFollowTarget(entityId, false); // Snap or smooth? False usually implies direct snap or new target
                await this._wait(600); // Focus delay
            }

            // Logic
            const dx = playerPos.gridX - enemyPos.gridX;
            const dy = playerPos.gridY - enemyPos.gridY;
            const dist = Math.abs(dx) + Math.abs(dy);

            // SPECIAL MECHANICS
            if (enemyComp.variant && enemyComp.variant.special === 'laser_beam') {
                const isAlignedX = playerPos.gridX === enemyPos.gridX;
                const isAlignedY = playerPos.gridY === enemyPos.gridY;

                if (combatComp.isAiming) {
                    this._fireLaser(entityId, enemyPos, combatComp.aimTarget, combatComp);
                    combatComp.isAiming = false;
                    combatComp.aimTarget = null;
                    if (isCinematic) await this._wait(600);
                    return;
                }

                if ((isAlignedX || isAlignedY) && dist <= enemyComp.aggroRange && dist > 1) {
                    combatComp.isAiming = true;
                    combatComp.aimTarget = { x: playerPos.gridX, y: playerPos.gridY };
                    console.log(`👁️ Sniper Aiming at ${playerPos.gridX},${playerPos.gridY}`);
                    VisualEffects.showToast("⚡ CHARGING LASER!", "warning");
                    EventBus.emit('effect:laser_aim', {
                        x1: enemyPos.gridX, y1: enemyPos.gridY,
                        x2: playerPos.gridX, y2: playerPos.gridY
                    });
                    if (isCinematic) await this._wait(500);
                    return;
                }
            }

            if (enemyComp.variant && enemyComp.variant.isBoss) {
                if (Math.random() < 0.3) {
                    if (enemyComp.variant.special === 'summon_and_warp') {
                        EventBus.emit('boss:action', { type: 'summon', bossId: entityId });
                        if (isCinematic) await this._wait(500);
                        return;
                    }
                }
            }

            if (enemyComp.variant && enemyComp.variant.special === 'void_trail') {
                EventBus.emit('boss:action', { type: 'void_trail', x: enemyPos.gridX, y: enemyPos.gridY });
            }

            // D. MINION EXPLOSIVE (Plant Bomb)
            if (enemyComp.variant && enemyComp.variant.id === 'MINION_EXPLOSIVE') {
                if (dist <= 3 && Math.random() < 0.4) {
                    EventBus.emit('enemy:action', { type: 'plant_bomb', x: enemyPos.gridX, y: enemyPos.gridY, ownerId: entityId });
                    VisualEffects.showToast("BOMB PLANTED!", "warning");
                    if (isCinematic) await this._wait(400);
                    return;
                }
            }

            // Attack or Move
            const weaponRange = 1.5;

            if (enemyComp.variant && enemyComp.variant.special === 'aoe_attack' && dist <= 2.5) {
                this._performAttack(entityId, enemyComp, combatComp, 'aoe');
                if (isCinematic) await this._wait(400);
                return;
            }

            if (dist <= weaponRange) {
                this._performAttack(entityId, enemyComp, combatComp, 'normal');
                if (isCinematic) await this._wait(400);
            } else {
                // Move
                if (enemyComp.isMoving) {
                    // skip 
                } else {
                    let nextX = enemyPos.gridX;
                    let nextY = enemyPos.gridY;

                    if (Math.abs(dx) > Math.abs(dy)) {
                        nextX += Math.sign(dx);
                    } else if (Math.abs(dy) > 0) {
                        nextY += Math.sign(dy);
                    }

                    if (nextX === playerPos.gridX && nextY === playerPos.gridY) return;

                    if (enemyComp.variant && enemyComp.variant.special === 'wall_break') {
                        EventBus.emit('enemy:attempt_move', { entityId, x: nextX, y: nextY, canBreakWalls: true });
                    }

                    if (nextX !== enemyPos.gridX || nextY !== enemyPos.gridY) {
                        this.moveEnemy(entityId, enemyPos, enemyComp, nextX, nextY);
                        if (isCinematic) await this._wait(enemyComp.moveDuration * 1000 + 100);
                    }
                }
            }
        };

        if (isCinematic) {
            // Sequential Turn
            // Filter only awake enemies? Or all? Usually only awake act.
            // But if we want to show 'waking up', we might iterate all.
            // Optimized: Iterate all, but sleep is fast.
            for (const entityId of enemies) {
                await processEnemy(entityId);
            }
            // Restore Camera
            if (this.isoRenderSystem) {
                this.isoRenderSystem.setFollowTarget(this.playerEntity, false);
            }
        } else {
            // Parallel Turn (Standard)
            enemies.forEach(entityId => {
                processEnemy(entityId); // Fire and forget (it returns promise but we don't await)
            });
        }
    }

    _wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    _performAttack(entityId, enemyComp, combatComp, type) {
        if (!combatComp) return;
        const dmg = combatComp.attackDamage;
        console.log(`💥 Enemy ${entityId} Attacking Player! (${type})`);

        enemyComp.setAnimation('attack');
        combatComp.flashTimer = 0.2;

        let finalDmg = dmg;
        let attackType = 'enemy_attack';

        // LIFE STEAL
        if (enemyComp.variant && enemyComp.variant.special === 'life_steal') {
            const heal = Math.floor(dmg * 0.5);
            combatComp.heal(heal);
            VisualEffects.showToast(`+${heal} HP`, 'success');
        }

        // AOE
        if (type === 'aoe') {
            finalDmg = Math.ceil(dmg * 0.7);
            attackType = 'hydra_breath';
        }

        EventBus.emit('player:damage', {
            amount: finalDmg,
            source: entityId,
            type: attackType
        });
    }

    _fireLaser(entityId, enemyPos, playerPos, combatComp) {
        console.log(`⚡ Laser fired by ${entityId}`);
        // Emit event for visual beam (handled by a renderer or visual effect system)
        EventBus.emit('effect:laser', {
            x1: enemyPos.gridX, y1: enemyPos.gridY,
            x2: playerPos.gridX, y2: playerPos.gridY
        });

        // Instant Damage
        if (combatComp) {
            EventBus.emit('player:damage', {
                amount: Math.ceil(combatComp.attackDamage * 1.5), // Laser hurts more
                source: entityId,
                type: 'laser'
            });
        }
    }

    moveEnemy(entityId, pos, enemy, x, y) {
        enemy.targetGridX = x;
        enemy.targetGridY = y;
        enemy.moveProgress = 0;
        enemy.isMoving = true;
        enemy.visualSquash = 0.8;
        enemy.setAnimation('walk');
        enemy.moveDuration = 0.3; // Fast hop

        // Update facing
        if (x > pos.gridX) enemy.facing = 'RIGHT';
        if (x < pos.gridX) enemy.facing = 'LEFT';
        if (y > pos.gridY) enemy.facing = 'DOWN';
        if (y < pos.gridY) enemy.facing = 'UP';
    }

    wakeUpEnemy(entityId, enemyComp) {
        enemyComp.wake();
        EventBus.emit('enemy:wake', { enemyId: entityId });
    }

    // Deprecated helpers
    getCombatTarget() { return null; }
}
