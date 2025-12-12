/**
 * PixelRenderer - Renderiza sprites de matrices de píxeles
 * 
 * Dibuja sprites 16x16 (o cualquier tamaño) usando la paleta de colores.
 */

import { getColor } from './Palette.js';

/**
 * Dibuja un sprite en el canvas
 * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
 * @param {number[][]} sprite - Matriz 2D de índices de color
 * @param {number} x - Posición X en pantalla
 * @param {number} y - Posición Y en pantalla
 * @param {number} [scale=1] - Escala del sprite
 */
export function drawSprite(ctx, sprite, x, y, scale = 1) {
    const height = sprite.length;
    const width = sprite[0]?.length || 0;

    for (let py = 0; py < height; py++) {
        for (let px = 0; px < width; px++) {
            const colorIndex = sprite[py][px];
            if (colorIndex > 0) {
                ctx.fillStyle = getColor(colorIndex);
                ctx.fillRect(
                    Math.floor(x + px * scale),
                    Math.floor(y + py * scale),
                    scale,
                    scale
                );
            }
        }
    }
}

/**
 * Dibuja un sprite con flip horizontal y/o vertical
 * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
 * @param {number[][]} sprite - Matriz 2D de índices de color
 * @param {number} x - Posición X en pantalla
 * @param {number} y - Posición Y en pantalla
 * @param {boolean} flipX - Voltear horizontalmente
 * @param {boolean} flipY - Voltear verticalmente
 * @param {number} [scale=1] - Escala del sprite
 */
export function drawSpriteFlipped(ctx, sprite, x, y, flipX = false, flipY = false, scale = 1) {
    const height = sprite.length;
    const width = sprite[0]?.length || 0;

    for (let py = 0; py < height; py++) {
        for (let px = 0; px < width; px++) {
            const sourceX = flipX ? (width - 1 - px) : px;
            const sourceY = flipY ? (height - 1 - py) : py;
            const colorIndex = sprite[sourceY][sourceX];

            if (colorIndex > 0) {
                ctx.fillStyle = getColor(colorIndex);
                ctx.fillRect(
                    Math.floor(x + px * scale),
                    Math.floor(y + py * scale),
                    scale,
                    scale
                );
            }
        }
    }
}

/**
 * Dibuja un sprite con un tinte de color (para efectos)
 * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
 * @param {number[][]} sprite - Matriz 2D de índices de color
 * @param {number} x - Posición X en pantalla
 * @param {number} y - Posición Y en pantalla
 * @param {string} tintColor - Color de tinte (CSS)
 * @param {number} [scale=1] - Escala del sprite
 */
export function drawSpriteTinted(ctx, sprite, x, y, tintColor, scale = 1) {
    const height = sprite.length;
    const width = sprite[0]?.length || 0;

    for (let py = 0; py < height; py++) {
        for (let px = 0; px < width; px++) {
            const colorIndex = sprite[py][px];
            if (colorIndex > 0) {
                ctx.fillStyle = tintColor;
                ctx.fillRect(
                    Math.floor(x + px * scale),
                    Math.floor(y + py * scale),
                    scale,
                    scale
                );
            }
        }
    }
}

/**
 * Objeto PixelRenderer para compatibilidad
 */
const PixelRenderer = {
    drawSprite,
    drawSpriteFlipped,
    drawSpriteTinted
};

export default PixelRenderer;
