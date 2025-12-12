/**
 * Canvas - Gestión del canvas responsivo para pixel art
 * 
 * Mantiene una resolución lógica fija que se escala al tamaño del contenedor
 * preservando el aspect ratio y el renderizado pixel-perfect.
 */

import EventBus from './EventBus.js';

class CanvasManager {
    /**
     * @param {string} canvasId - ID del elemento canvas
     * @param {number} logicalWidth - Ancho lógico en píxeles del juego
     * @param {number} logicalHeight - Alto lógico en píxeles del juego
     */
    constructor(canvasId, logicalWidth = 240, logicalHeight = 320) {
        /** @type {HTMLCanvasElement} */
        this.canvas = document.getElementById(canvasId);

        if (!this.canvas) {
            throw new Error(`Canvas con id '${canvasId}' no encontrado`);
        }

        /** @type {CanvasRenderingContext2D} */
        this.ctx = this.canvas.getContext('2d');

        // Resolución lógica (tamaño del mundo del juego)
        this.logicalWidth = logicalWidth;
        this.logicalHeight = logicalHeight;

        // Factor de escala actual
        this.scale = 1;

        // Configurar pixel-perfect rendering
        this.ctx.imageSmoothingEnabled = false;

        // Configurar tamaño inicial y listener de resize
        this.resize();
        window.addEventListener('resize', () => this.resize());

        // Paleta de colores
        this.palette = {
            0: 'transparent',
            1: '#1a0a2e',  // Morado muy oscuro
            2: '#3d1a5c',  // Morado oscuro
            3: '#6b2d8a',  // Morado medio
            4: '#9b4dca'   // Morado claro
        };
    }

    /**
     * Ajusta el canvas al tamaño del contenedor manteniendo aspect ratio
     */
    resize() {
        const container = this.canvas.parentElement;
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;

        // Calcular escala manteniendo aspect ratio
        const scaleX = containerWidth / this.logicalWidth;
        const scaleY = containerHeight / this.logicalHeight;
        this.scale = Math.min(scaleX, scaleY);

        // Aplicar tamaño al canvas (redondeado para evitar subpíxeles)
        this.canvas.width = Math.floor(this.logicalWidth * this.scale);
        this.canvas.height = Math.floor(this.logicalHeight * this.scale);

        // Escalar el contexto para que las coordenadas lógicas funcionen
        this.ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);

        // Mantener pixel-perfect después del resize
        this.ctx.imageSmoothingEnabled = false;

        // Emitir evento de resize
        EventBus.emit('canvas:resize', {
            width: this.logicalWidth,
            height: this.logicalHeight,
            scale: this.scale
        });
    }

    /**
     * Limpia el canvas con el color de fondo
     * @param {string} [color='#1a0a2e'] - Color de fondo
     */
    clear(color = '#1a0a2e') {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }

    /**
     * Dibuja un rectángulo de color sólido
     * @param {number} x - Posición X
     * @param {number} y - Posición Y
     * @param {number} width - Ancho
     * @param {number} height - Alto
     * @param {string} color - Color de relleno
     */
    fillRect(x, y, width, height, color) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(Math.floor(x), Math.floor(y), width, height);
    }

    /**
     * Dibuja un píxel individual
     * @param {number} x - Posición X
     * @param {number} y - Posición Y
     * @param {string|number} color - Color o índice de paleta
     */
    drawPixel(x, y, color) {
        if (typeof color === 'number') {
            color = this.palette[color] || 'transparent';
        }
        if (color === 'transparent' || color === this.palette[0]) return;

        this.ctx.fillStyle = color;
        this.ctx.fillRect(Math.floor(x), Math.floor(y), 1, 1);
    }

    /**
     * Obtiene el ancho lógico
     * @returns {number}
     */
    get width() {
        return this.logicalWidth;
    }

    /**
     * Obtiene el alto lógico
     * @returns {number}
     */
    get height() {
        return this.logicalHeight;
    }
}

export default CanvasManager;
