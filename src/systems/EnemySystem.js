import System from '../ecs/System.js';
import EventBus from '../core/EventBus.js';

export default class EnemySystem extends System {
    constructor(entityManager) {
        super(entityManager);
        this.requiredComponents = ['EnemyComponent', 'IsoPosition'];
        this.priority = 10; // Logic priority

        this.playerEntity = null; // ID jugador

        // Lógica de turnos / eventos
        EventBus.on('math:wrong', this.handleWrongAnswer.bind(this));
    }

    setPlayer(id) {
        this.playerEntity = id;
    }

    update(dt) {
        if (!this.playerEntity) return;

        const entities = this.entityManager.query(...this.requiredComponents);
        // Aquí podríamos animar el movimiento suave (interpolación) si quisiéramos
        // De momento es movimiento por pasos (evento)

        // Detección de combate continua
        this.checkCombatState(entities);
    }

    handleWrongAnswer() {
        // Mover enemigos hacia el jugador
        if (!this.playerEntity) return;
        const playerPos = this.entityManager.getComponent(this.playerEntity, 'IsoPosition');
        if (!playerPos) return;

        const enemies = this.entityManager.query(...this.requiredComponents);

        enemies.forEach(entityId => {
            const enemyPos = this.entityManager.getComponent(entityId, 'IsoPosition');
            const enemyComp = this.entityManager.getComponent(entityId, 'EnemyComponent');

            // IA Simple: Perseguir en eje con mayor distancia
            // Evitar colisiones entre enemigos sería ideal, pero MVP permite superposición o check simple

            const dx = playerPos.gridX - enemyPos.gridX;
            const dy = playerPos.gridY - enemyPos.gridY;

            let nextX = enemyPos.gridX;
            let nextY = enemyPos.gridY;

            // Priorizar el eje más lejano
            if (Math.abs(dx) > Math.abs(dy)) {
                nextX += Math.sign(dx);
            } else {
                nextY += Math.sign(dy);
            }

            // TODO: Verificar si la casilla destino es válida (no es pared, no es otro enemigo)
            // Por ahora asumimos movimiento libre en el grid
            enemyPos.gridX = nextX;
            enemyPos.gridY = nextY;

            // Actualizar facing
            if (nextX > enemyPos.gridX) enemyComp.facing = 'RIGHT'; // Isometric Right (down-right screen)
            if (nextX < enemyPos.gridX) enemyComp.facing = 'LEFT';
            if (nextY > enemyPos.gridY) enemyComp.facing = 'DOWN'; // Isometric Down (down-left screen) ?? 
            // Nota: El sistema isómetrico de "Facing" depende de tu convención, ajustaremos visualmente luego.
        });
    }

    checkCombatState(enemies) {
        const playerPos = this.entityManager.getComponent(this.playerEntity, 'IsoPosition');
        // Necesitamos saber hacia donde mira el jugador también
        // Asumo que existe algún componente o estado en Player/Input que dice el 'lastFacing'
        // Si no, tendremos que inferirlo o guardar 'lastMoveDirection'

        // TODO: Implementar lógica "Frente a Frente" estricta
        // Por ahora, distancia <= 1 activa combate simple

        enemies.forEach(entityId => {
            const enemyPos = this.entityManager.getComponent(entityId, 'IsoPosition');
            const combatComp = this.entityManager.getComponent(entityId, 'CombatComponent');

            if (!combatComp) return;

            const dist = Math.abs(playerPos.gridX - enemyPos.gridX) + Math.abs(playerPos.gridY - enemyPos.gridY);

            if (dist === 1) {
                // Adyacente.
                // TODO: Verificar encaramiento (Jugador mira enemigo, Enemigo mira jugador)
                if (!combatComp.active) {
                    combatComp.active = true;
                    console.log(`[EnemySystem] Combat STARTED with Enemy ${entityId}`);
                    EventBus.emit('combat:start', { enemyId: entityId });
                }
            } else {
                if (combatComp.active) {
                    combatComp.active = false;
                    console.log(`[EnemySystem] Combat ENDED with Enemy ${entityId}`);
                    EventBus.emit('combat:end', { enemyId: entityId });
                }
            }
        });
    }

    getCombatTarget() {
        if (!this.playerEntity) return null;
        const enemies = this.entityManager.query(...this.requiredComponents);
        // Retorna el primer enemigo con combate activo (asumiendo 1v1)
        for (const id of enemies) {
            const combat = this.entityManager.getComponent(id, 'CombatComponent');
            if (combat && combat.active) return id;
        }
        return null;
    }
}
