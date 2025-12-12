/**
 * System - Clase base para todos los sistemas del ECS
 * 
 * Los sistemas contienen la lógica del juego y procesan entidades
 * que tengan los componentes requeridos.
 * 
 * @example
 * class MovementSystem extends System {
 *     constructor(entityManager) {
 *         super(entityManager);
 *         this.requiredComponents = ['Position', 'Velocity'];
 *     }
 *     
 *     update(dt) {
 *         for (const entityId of this.getEntities()) {
 *             const pos = this.getComponent(entityId, 'Position');
 *             const vel = this.getComponent(entityId, 'Velocity');
 *             pos.x += vel.x * dt;
 *             pos.y += vel.y * dt;
 *         }
 *     }
 * }
 */

class System {
    /**
     * @param {import('./EntityManager.js').default} entityManager
     */
    constructor(entityManager) {
        /** @type {import('./EntityManager.js').default} */
        this.entityManager = entityManager;

        /**
         * Componentes requeridos para que una entidad sea procesada
         * @type {string[]}
         */
        this.requiredComponents = [];

        /**
         * Indica si el sistema está activo
         * @type {boolean}
         */
        this.enabled = true;

        /**
         * Prioridad del sistema (menor = se ejecuta primero)
         * @type {number}
         */
        this.priority = 0;
    }

    /**
     * Obtiene las entidades que tienen todos los componentes requeridos
     * @returns {number[]}
     */
    getEntities() {
        if (this.requiredComponents.length === 0) {
            return [];
        }
        return this.entityManager.query(...this.requiredComponents);
    }

    /**
     * Helper para obtener un componente de una entidad
     * @param {number} entityId
     * @param {string} type
     * @returns {import('./Component.js').default|null}
     */
    getComponent(entityId, type) {
        return this.entityManager.getComponent(entityId, type);
    }

    /**
     * Actualiza la lógica del sistema (llamado cada frame)
     * Debe ser sobrescrito por sistemas hijos
     * @param {number} dt - Delta time en segundos
     */
    update(dt) {
        // Implementar en clases hijas
    }

    /**
     * Renderiza el sistema (llamado cada frame después de update)
     * Debe ser sobrescrito por sistemas que necesiten renderizar
     * @param {import('../core/Canvas.js').default} canvas - Canvas manager
     */
    render(canvas) {
        // Implementar en clases hijas si es necesario
    }

    /**
     * Llamado cuando el sistema se agrega al juego
     */
    onAdd() {
        // Implementar en clases hijas si es necesario
    }

    /**
     * Llamado cuando el sistema se remueve del juego
     */
    onRemove() {
        // Implementar en clases hijas si es necesario
    }
}

export default System;
