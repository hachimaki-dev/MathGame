/**
 * Component - Clase base para todos los componentes del ECS
 * 
 * Los componentes son contenedores de datos puros, sin lógica.
 * Cada tipo de componente debe extender esta clase y definir su propio `type`.
 * 
 * @example
 * class PositionComponent extends Component {
 *     static type = 'Position';
 *     constructor(x = 0, y = 0) {
 *         super();
 *         this.x = x;
 *         this.y = y;
 *     }
 * }
 */

class Component {
    /**
     * Identificador único del tipo de componente.
     * Debe ser sobrescrito por clases hijas.
     * @type {string}
     */
    static type = 'Component';

    /**
     * Referencia a la entidad propietaria (asignada por EntityManager)
     * @type {number|null}
     */
    entityId = null;

    constructor() {
        // Las clases hijas deben llamar super() y definir sus propiedades
    }

    /**
     * Obtiene el tipo del componente
     * @returns {string}
     */
    getType() {
        return this.constructor.type;
    }

    /**
     * Clona el componente (útil para templates)
     * @returns {Component}
     */
    clone() {
        const cloned = new this.constructor();
        Object.assign(cloned, this);
        cloned.entityId = null;
        return cloned;
    }
}

export default Component;
