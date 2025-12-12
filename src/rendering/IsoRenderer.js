/**
 * IsoRenderer - Renderizado isométrico
 * 
 * Convierte coordenadas de grid a coordenadas de pantalla
 * usando perspectiva isométrica 2:1 (como Pokémon Mystery Dungeon).
 * 
 * En isométrico 2:1:
 * - El eje X va hacia abajo-derecha
 * - El eje Y va hacia abajo-izquierda
 * - Por cada 2 píxeles horizontales, hay 1 píxel vertical
 */

/**
 * Configuración del renderizado isométrico
 */
export const ISO_CONFIG = {
    TILE_WIDTH: 16,      // Ancho del tile en píxeles
    TILE_HEIGHT: 8,      // Alto del tile (mitad del ancho para 2:1)
    TILE_DEPTH: 16,      // Profundidad visual del tile (para paredes)
    ORIGIN_X: 120,       // Origen X en pantalla (centro del canvas 240px)
    ORIGIN_Y: 40         // Origen Y en pantalla (arriba para ver más mapa)
};

/**
 * Convierte coordenadas de grid a coordenadas de pantalla
 * @param {number} gridX - Posición X en el grid
 * @param {number} gridY - Posición Y en el grid
 * @param {number} [gridZ=0] - Altura (para objetos elevados)
 * @returns {{x: number, y: number}} Coordenadas de pantalla
 */
export function toScreen(gridX, gridY, gridZ = 0) {
    const x = ISO_CONFIG.ORIGIN_X + (gridX - gridY) * (ISO_CONFIG.TILE_WIDTH / 2);
    const y = ISO_CONFIG.ORIGIN_Y + (gridX + gridY) * (ISO_CONFIG.TILE_HEIGHT / 2) - gridZ * ISO_CONFIG.TILE_DEPTH;

    return { x: Math.floor(x), y: Math.floor(y) };
}

/**
 * Convierte coordenadas de pantalla a coordenadas de grid
 * @param {number} screenX - Posición X en pantalla
 * @param {number} screenY - Posición Y en pantalla
 * @returns {{gridX: number, gridY: number}} Coordenadas de grid (redondeadas)
 */
export function toGrid(screenX, screenY) {
    // Ajustar por el origen
    const relX = screenX - ISO_CONFIG.ORIGIN_X;
    const relY = screenY - ISO_CONFIG.ORIGIN_Y;

    // Invertir la transformación isométrica
    const gridX = (relX / (ISO_CONFIG.TILE_WIDTH / 2) + relY / (ISO_CONFIG.TILE_HEIGHT / 2)) / 2;
    const gridY = (relY / (ISO_CONFIG.TILE_HEIGHT / 2) - relX / (ISO_CONFIG.TILE_WIDTH / 2)) / 2;

    return {
        gridX: Math.floor(gridX),
        gridY: Math.floor(gridY)
    };
}

/**
 * Calcula la profundidad para ordenamiento (painter's algorithm)
 * Valores mayores = se dibujan después (encima)
 * @param {number} gridX - Posición X en el grid
 * @param {number} gridY - Posición Y en el grid
 * @param {number} [gridZ=0] - Altura
 * @returns {number} Valor de profundidad
 */
export function getDepth(gridX, gridY, gridZ = 0) {
    // La profundidad aumenta hacia abajo-derecha del mapa
    // gridZ agrega más profundidad para objetos elevados
    return (gridX + gridY) * 100 + gridZ * 10;
}

/**
 * Obtiene los límites del tile en pantalla (para debug/colisiones)
 * @param {number} gridX - Posición X en el grid
 * @param {number} gridY - Posición Y en el grid
 * @returns {{top: {x,y}, right: {x,y}, bottom: {x,y}, left: {x,y}}} Vértices del rombo
 */
export function getTileBounds(gridX, gridY) {
    const center = toScreen(gridX, gridY);
    const halfW = ISO_CONFIG.TILE_WIDTH / 2;
    const halfH = ISO_CONFIG.TILE_HEIGHT / 2;

    return {
        top: { x: center.x, y: center.y - halfH },
        right: { x: center.x + halfW, y: center.y },
        bottom: { x: center.x, y: center.y + halfH },
        left: { x: center.x - halfW, y: center.y }
    };
}

/**
 * Dibuja un tile isométrico (rombo) de un solo color
 * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
 * @param {number} gridX - Posición X en el grid
 * @param {number} gridY - Posición Y en el grid
 * @param {string} color - Color de relleno
 */
export function drawIsoTile(ctx, gridX, gridY, color) {
    const bounds = getTileBounds(gridX, gridY);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(bounds.top.x, bounds.top.y);
    ctx.lineTo(bounds.right.x, bounds.right.y);
    ctx.lineTo(bounds.bottom.x, bounds.bottom.y);
    ctx.lineTo(bounds.left.x, bounds.left.y);
    ctx.closePath();
    ctx.fill();
}

/**
 * Dibuja el contorno de un tile (para debug)
 * @param {CanvasRenderingContext2D} ctx - Contexto del canvas
 * @param {number} gridX - Posición X en el grid
 * @param {number} gridY - Posición Y en el grid
 * @param {string} color - Color del contorno
 */
export function drawIsoTileOutline(ctx, gridX, gridY, color) {
    const bounds = getTileBounds(gridX, gridY);

    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bounds.top.x, bounds.top.y);
    ctx.lineTo(bounds.right.x, bounds.right.y);
    ctx.lineTo(bounds.bottom.x, bounds.bottom.y);
    ctx.lineTo(bounds.left.x, bounds.left.y);
    ctx.closePath();
    ctx.stroke();
}

/**
 * Objeto IsoRenderer para compatibilidad
 */
const IsoRenderer = {
    ISO_CONFIG,
    toScreen,
    toGrid,
    getDepth,
    getTileBounds,
    drawIsoTile,
    drawIsoTileOutline
};

export default IsoRenderer;
