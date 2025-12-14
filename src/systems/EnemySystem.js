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

    // === TURN BASED LOGIC ===
    // Called by GameController after Player Action (Move/Eat or Attack)
    doTurn() {
        if (!this.playerEntity) return;
        const playerPos = this.entityManager.getComponent(this.playerEntity, 'IsoPosition');
        if (!playerPos) return;

        // console.log("🔄 Enemy Turn Start");

        const enemies = this.entityManager.query(...this.requiredComponents);

        enemies.forEach(entityId => {
            const enemyPos = this.entityManager.getComponent(entityId, 'IsoPosition');
            const enemyComp = this.entityManager.getComponent(entityId, 'EnemyComponent');
            const combatComp = this.entityManager.getComponent(entityId, 'CombatComponent');

            if (!enemyComp.isAwake) {
                // Check Aggro
                const dist = Math.abs(playerPos.gridX - enemyPos.gridX) + Math.abs(playerPos.gridY - enemyPos.gridY);
                if (dist <= enemyComp.aggroRange) {
                    this.wakeUpEnemy(entityId, enemyComp);
                }
                return; // Sleep this turn
            }

            // === LOGICA DE TURNO ===
            // 1. Check Range to Player
            const dx = playerPos.gridX - enemyPos.gridX;
            const dy = playerPos.gridY - enemyPos.gridY;
            const dist = Math.abs(dx) + Math.abs(dy);

            // SPECIAL MECHANICS
            // A. CENTINELA (Laser Beam)
            if (enemyComp.variant && enemyComp.variant.special === 'laser_beam') {
                // Check Orthogonal Line of Sight
                const isAlignedX = playerPos.gridX === enemyPos.gridX;
                const isAlignedY = playerPos.gridY === enemyPos.gridY;

                // Dispara si está alineado y a menos de aggroRange
                if ((isAlignedX || isAlignedY) && dist <= enemyComp.aggroRange && dist > 1) {
                    this._fireLaser(entityId, enemyPos, playerPos, combatComp);
                    return; // Consumes turn
                }
            }

            // B. BOSS SUMMONER (Teleport/Summon)
            if (enemyComp.variant && enemyComp.variant.isBoss) {
                // BOSS LOGIC
                if (Math.random() < 0.3) {
                    // 30% chance to do special boss action
                    if (enemyComp.variant.special === 'summon_and_warp') {
                        EventBus.emit('boss:action', { type: 'summon', bossId: entityId });
                        return;
                    }
                }
            }

            // C. VOID DEVOURER (Void Trail)
            if (enemyComp.variant && enemyComp.variant.special === 'void_trail') {
                // Leave void tile at current position before moving
                EventBus.emit('boss:action', { type: 'void_trail', x: enemyPos.gridX, y: enemyPos.gridY });
            }

            // 2. Attack or Move
            const weaponRange = 1.5;
            let forceAttack = false;

            // HYDRA AOE CHECK
            if (enemyComp.variant && enemyComp.variant.special === 'aoe_attack' && dist <= 2.5) {
                this._performAttack(entityId, enemyComp, combatComp, 'aoe');
                return;
            }

            if (dist <= weaponRange) {
                // === ATTACK ===
                this._performAttack(entityId, enemyComp, combatComp, 'normal');
            } else {
                // === MOVE ===
                // Simple AI: Move towards player

                // Do not move if already moving (visual safety)
                if (enemyComp.isMoving) {
                    // Assume visual lag, but logic continues.
                }

                let nextX = enemyPos.gridX;
                let nextY = enemyPos.gridY;

                // Simple pathfinding (Manhattan greedy)
                if (Math.abs(dx) > Math.abs(dy)) {
                    nextX += Math.sign(dx);
                } else if (Math.abs(dy) > 0) {
                    nextY += Math.sign(dy);
                }

                // Avoid standing on Player (should be caught by Attack check above, but safe check)
                if (nextX === playerPos.gridX && nextY === playerPos.gridY) return;

                // JUGGERNAUT WALL BREAK
                if (enemyComp.variant && enemyComp.variant.special === 'wall_break') {
                    EventBus.emit('enemy:attempt_move', {
                        entityId, x: nextX, y: nextY,
                        canBreakWalls: true
                    });
                    // Assume handled or allow standard move try below
                }

                // Check collisions or walls done by moveEnemy logic implicitly/explicitly? 
                // moveEnemy is visual, assumes valid. We should check emptiness here but keeping simple for MVP logic.

                if (nextX !== enemyPos.gridX || nextY !== enemyPos.gridY) {
                    this.moveEnemy(entityId, enemyPos, enemyComp, nextX, nextY);
                }
            }
        });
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
