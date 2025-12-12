/**
 * InputComponent - Marca entidad como controlable
 * 
 * Almacena el estado actual de los inputs.
 * Soporta control manual (teclado/touch) y automático (scripts).
 */

import Component from '../ecs/Component.js';

class InputComponent extends Component {
    static type = 'Input';

    constructor() {
        super();

        // Direcciones (pueden ser -1, 0, o 1)
        this.moveX = 0;
        this.moveY = 0;

        // Acciones
        this.jump = false;
        this.action = false;

        // Estado
        this.isPlayer = true;
        this.enabled = true;

        // Si true, el InputSystem NO sobreescribirá los valores
        // Usado por scripts como AutoplayTest
        this.isControlledByScript = false;
    }

    /**
     * Resetea todos los inputs
     */
    reset() {
        this.moveX = 0;
        this.moveY = 0;
        this.jump = false;
        this.action = false;
    }
}

export default InputComponent;
