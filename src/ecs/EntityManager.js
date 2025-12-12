/**
 * EntityManager - Gestiona entidades y sus componentes
 * 
 * Implementa el patrón ECS (Entity-Component-System).
 * Las entidades son simples IDs numéricos.
 * Los componentes se almacenan en mapas indexados por tipo.
 * 
 * @example
 * const em = new EntityManager();
 * const playerId = em.createEntity();
 * em.addComponent(playerId, new PositionComponent(100, 100));
 * const entities = em.query('Position', 'Sprite');
 */

import EventBus from '../core/EventBus.js';

class EntityManager {
    constructor() {
        /** @type {number} Contador para IDs únicos */
        this.nextEntityId = 1;

        /** @type {Set<number>} Entidades activas */
        this.entities = new Set();

        /** 
         * Componentes indexados por tipo y luego por entityId
         * @type {Map<string, Map<number, import('./Component.js').default>>} 
         */
        this.componentsByType = new Map();

        /**
         * Componentes indexados por entityId
         * @type {Map<number, Map<string, import('./Component.js').default>>}
         */
        this.componentsByEntity = new Map();
    }

    /**
     * Crea una nueva entidad
     * @returns {number} ID de la entidad creada
     */
    createEntity() {
        const id = this.nextEntityId++;
        this.entities.add(id);
        this.componentsByEntity.set(id, new Map());

        EventBus.emit('entity:created', { entityId: id });
        return id;
    }

    /**
     * Destruye una entidad y todos sus componentes
     * @param {number} entityId - ID de la entidad a destruir
     * @returns {boolean} true si la entidad existía
     */
    destroyEntity(entityId) {
        if (!this.entities.has(entityId)) {
            return false;
        }

        // Remover todos los componentes de esta entidad
        const entityComponents = this.componentsByEntity.get(entityId);
        if (entityComponents) {
            for (const [type, component] of entityComponents) {
                const typeMap = this.componentsByType.get(type);
                if (typeMap) {
                    typeMap.delete(entityId);
                }
            }
        }

        this.componentsByEntity.delete(entityId);
        this.entities.delete(entityId);

        EventBus.emit('entity:destroyed', { entityId });
        return true;
    }

    /**
     * Agrega un componente a una entidad
     * @param {number} entityId - ID de la entidad
     * @param {import('./Component.js').default} component - Componente a agregar
     * @returns {boolean} true si se agregó correctamente
     */
    addComponent(entityId, component) {
        if (!this.entities.has(entityId)) {
            console.warn(`Entity ${entityId} no existe`);
            return false;
        }

        const type = component.getType();
        component.entityId = entityId;

        // Indexar por tipo
        if (!this.componentsByType.has(type)) {
            this.componentsByType.set(type, new Map());
        }
        this.componentsByType.get(type).set(entityId, component);

        // Indexar por entidad
        this.componentsByEntity.get(entityId).set(type, component);

        EventBus.emit('component:added', { entityId, type, component });
        return true;
    }

    /**
     * Remueve un componente de una entidad
     * @param {number} entityId - ID de la entidad
     * @param {string} type - Tipo del componente a remover
     * @returns {boolean} true si se removió correctamente
     */
    removeComponent(entityId, type) {
        if (!this.entities.has(entityId)) {
            return false;
        }

        const entityComponents = this.componentsByEntity.get(entityId);
        if (!entityComponents || !entityComponents.has(type)) {
            return false;
        }

        const component = entityComponents.get(type);
        component.entityId = null;

        entityComponents.delete(type);

        const typeMap = this.componentsByType.get(type);
        if (typeMap) {
            typeMap.delete(entityId);
        }

        EventBus.emit('component:removed', { entityId, type });
        return true;
    }

    /**
     * Obtiene un componente de una entidad
     * @param {number} entityId - ID de la entidad
     * @param {string} type - Tipo del componente
     * @returns {import('./Component.js').default|null} El componente o null
     */
    getComponent(entityId, type) {
        const entityComponents = this.componentsByEntity.get(entityId);
        if (!entityComponents) {
            return null;
        }
        return entityComponents.get(type) || null;
    }

    /**
     * Verifica si una entidad tiene un componente
     * @param {number} entityId - ID de la entidad
     * @param {string} type - Tipo del componente
     * @returns {boolean}
     */
    hasComponent(entityId, type) {
        const entityComponents = this.componentsByEntity.get(entityId);
        return entityComponents ? entityComponents.has(type) : false;
    }

    /**
     * Verifica si una entidad tiene todos los componentes especificados
     * @param {number} entityId - ID de la entidad
     * @param {...string} types - Tipos de componentes requeridos
     * @returns {boolean}
     */
    hasComponents(entityId, ...types) {
        return types.every(type => this.hasComponent(entityId, type));
    }

    /**
     * Consulta entidades que tengan TODOS los componentes especificados
     * @param {...string} componentTypes - Tipos de componentes requeridos
     * @returns {number[]} Array de IDs de entidades que cumplen
     */
    query(...componentTypes) {
        if (componentTypes.length === 0) {
            return Array.from(this.entities);
        }

        const result = [];

        // Empezar con el tipo que tenga menos entidades (optimización)
        let smallestSet = null;
        let smallestType = componentTypes[0];

        for (const type of componentTypes) {
            const typeMap = this.componentsByType.get(type);
            if (!typeMap || typeMap.size === 0) {
                return []; // Si algún tipo no tiene entidades, resultado vacío
            }
            if (!smallestSet || typeMap.size < smallestSet.size) {
                smallestSet = typeMap;
                smallestType = type;
            }
        }

        // Filtrar por entidades que tengan todos los componentes
        for (const entityId of smallestSet.keys()) {
            if (this.hasComponents(entityId, ...componentTypes)) {
                result.push(entityId);
            }
        }

        return result;
    }

    /**
     * Obtiene todos los componentes de una entidad
     * @param {number} entityId - ID de la entidad
     * @returns {Map<string, import('./Component.js').default>|null}
     */
    getAllComponents(entityId) {
        return this.componentsByEntity.get(entityId) || null;
    }

    /**
     * Cuenta el número de entidades activas
     * @returns {number}
     */
    getEntityCount() {
        return this.entities.size;
    }

    /**
     * Limpia todas las entidades y componentes
     */
    clear() {
        for (const entityId of this.entities) {
            EventBus.emit('entity:destroyed', { entityId });
        }
        this.entities.clear();
        this.componentsByType.clear();
        this.componentsByEntity.clear();
        this.nextEntityId = 1;
    }
}

export default EntityManager;
