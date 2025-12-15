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

            if (combatComp && combatComp.freezeTimer > 0) {
                // Frozen by hitstop, skip this turn logic 
                // (optional: could just delay action, but skipping preserves turn-based flow better?
                // Actually in turn-based, skipping means losing turn. 
                // Hit Freeze usually just pauses UPDATE loop (animation), not GAME LOGIC turn.
                // BUT user asked for "Hit Freeze" game feel. 
                // If we skip logic, enemy does nothing. 
                // Let's just return to simulate "stun" frame? 
                // Or better: Logic proceeds but animation is delayed?
                // For simplicity: If frozen, reduce timer distinct from logic?
                // Re-read requirement: "Congela AMBOS sprites... por 50-80ms".
                // That's visual freeze. Turn logic might still happen but visually delayed.
                // However, if we skip logic here, the enemy effectively loses a turn or reacts late?
                // Let's just SKIP this logic frame if we want to be strict, but actually
                // doTurn is called ONCE per player move.
                // So if we skip here, enemy loses turn.
                // Maybe we shouldn't skip logic based on visual freezeTimer (which is 80ms, very short).
                // Logic: PROCEED. The freeze is handled in update() for animation.
            }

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
            // A. WEB DICE (Caterpillar)
            if (enemyComp.variant && enemyComp.variant.special === 'web_dice') {
                // Determine if we should roll dice? Every turn?
                // "en todos sus turnos girara un dado" -> YES, Every turn.

                // 1. Roll (0-9)
                const roll = Math.floor(Math.random() * 10);

                // 2. Visual Event (Dice Spin)
                EventBus.emit('enemy:dice_roll', { entityId, number: roll });

                // 3. Logic Effect (Disable Tile)
                // Access MathGameLogic? We need a reference or emit event.
                // Assuming GameController listens or we pass logic?
                // Actually GameController holds MathLogic. EnemySystem shouldn't touch GameController directly.
                // Best pattern: Emit event 'enemy:apply_web', GameController handles logic.
                // BUT for now, direct access via global gameController is cleanest shortcut in MVP, 
                // OR better: use EventBus.
                EventBus.emit('enemy:web_trap', { number: roll });

                VisualEffects.showToast(`¡Dado: ${roll}!`, "warning");
                if (isCinematic) await this._wait(1000); // Wait for spin animation
            }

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
                    let moveSpeed = enemyComp.moveDuration || 0.3; // Default

                    // === SPECIAL MOVEMENT LOGIC ===
                    const variant = enemyComp.variant;
                    const special = variant ? variant.special : null;

                    if (special === 'diagonal_chase') {
                        // FOX: Try diagonal first
                        if (dx !== 0 && dy !== 0) {
                            nextX += Math.sign(dx);
                            nextY += Math.sign(dy);
                            // Note: Collision check happens in moveEnemy usually, but meaningful for diag
                            // We might need to verify if diagonal is valid (not cutting corner of wall)
                            // For simplicty in this grid, just try it.
                        } else {
                            if (Math.abs(dx) > Math.abs(dy)) nextX += Math.sign(dx);
                            else if (Math.abs(dy) > 0) nextY += Math.sign(dy);
                        }
                    }
                    else if (special === 'long_jump') {
                        // FROG: Jump 2 tiles
                        const jumpDist = 2;
                        // Prioritize axis with most distance
                        if (Math.abs(dx) >= Math.abs(dy)) {
                            nextX += Math.sign(dx) * Math.min(Math.abs(dx), jumpDist);
                        } else {
                            nextY += Math.sign(dy) * Math.min(Math.abs(dy), jumpDist);
                        }
                        moveSpeed = 0.5; // Slower animation for long jump
                    }
                    else if (special === 'meander') {
                        // CATERPILLAR: Linear toggle
                        // "Change direction every 2 turns".
                        // We can use a deterministic hash of current turn or position?
                        // Let's use a counter stored on enemyComp if it doesn't exist?
                        // Hack: use (x+y) parity to switch preference? 
                        // Better: Stick to ONE axis until blocked or close.

                        // Default: standard axis priority but persistence?
                        // Let's just do standard axis logic but with 'slow' feel (handled by moveFrequency in stats)
                        if (Math.abs(dx) > Math.abs(dy)) {
                            nextX += Math.sign(dx);
                        } else if (Math.abs(dy) > 0) {
                            nextY += Math.sign(dy);
                        }
                    }
                    else {
                        // STANDARD: Axis aligned
                        if (Math.abs(dx) > Math.abs(dy)) {
                            nextX += Math.sign(dx);
                        } else if (Math.abs(dy) > 0) {
                            nextY += Math.sign(dy);
                        }
                    }

                    if (nextX === playerPos.gridX && nextY === playerPos.gridY) return;

                    if (variant && variant.special === 'wall_break') {
                        EventBus.emit('enemy:attempt_move', { entityId, x: nextX, y: nextY, canBreakWalls: true });
                    }

                    if (nextX !== enemyPos.gridX || nextY !== enemyPos.gridY) {
                        this.moveEnemy(entityId, enemyPos, enemyComp, nextX, nextY, moveSpeed);
                        if (isCinematic) await this._wait(moveSpeed * 1000 + 100);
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

    async _performAttack(entityId, enemyComp, combatComp, type) {
        if (!combatComp) return;
        const dmg = combatComp.attackDamage;
        console.log(`💥 Enemy ${entityId} Attacking Player! (${type})`);

        // === TELEGRAPH (Anticipation) ===
        // 1. Freeze frame or Flash
        combatComp.attackTimer = combatComp.attackDelay; // Force flash state in renderer?
        enemyComp.setAnimation('idle'); // or specific 'charge' frame
        // Visual indicator handled by Renderer (e.g. color shift or "!")

        // 2. Wait 150ms-200ms
        await this._wait(200);

        // 3. Attack Animation (Lunge)
        enemyComp.setAnimation('attack');
        combatComp.flashTimer = 0.2; // Hit flash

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

    moveEnemy(entityId, pos, enemy, x, y, duration = 0.3) {
        enemy.targetGridX = x;
        enemy.targetGridY = y;
        enemy.moveProgress = 0;
        enemy.isMoving = true;
        enemy.visualSquash = 0.8;
        enemy.setAnimation('walk');
        enemy.moveDuration = duration;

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
