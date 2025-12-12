/**
 * SpriteComponent - Componente para sprites de entidades
 * 
 * Almacena la matriz de píxeles del sprite.
 */

import Component from '../ecs/Component.js';

class SpriteComponent extends Component {
    static type = 'Sprite';

    /**
     * @param {number[][]} pixels - Matriz 2D de índices de color
     * @param {number} [offsetX=0] - Offset X para centrar el sprite
     * @param {number} [offsetY=0] - Offset Y para centrar el sprite
     */
    constructor(pixels = [], offsetX = 0, offsetY = 0) {
        super();
        this.pixels = pixels;
        this.width = pixels[0]?.length || 0;
        this.height = pixels.length;
        this.offsetX = offsetX;
        this.offsetY = offsetY;
        this.visible = true;
    }
}

export default SpriteComponent;
