/**
 * NumberBlockComponent - Bloque con número 0-9
 */

import Component from '../ecs/Component.js';

class NumberBlockComponent extends Component {
    static type = 'NumberBlock';

    constructor(number = 0) {
        super();

        // Número del bloque (-9 a 9)
        this.number = number;

        // Estado visual
        this.isHighlighted = false;  // Dentro del radio
        this.isSelected = false;     // Siendo clickeado
        this.isCorrect = false;      // Es la respuesta correcta
        this.isWrong = false;        // Respuesta incorrecta
    }
}

export default NumberBlockComponent;
