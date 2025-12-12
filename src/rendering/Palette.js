/**
 * Palette - Paleta de colores del juego
 * 
 * Paleta de 4 colores morados oscuros para el estilo visual.
 * Basado en restricciones tipo Game Boy con tonos morados.
 */

/**
 * Índices de colores para usar en sprites
 */
export const COLOR_INDEX = {
    TRANSPARENT: 0,
    DARK: 1,
    MID_DARK: 2,
    MID: 3,
    LIGHT: 4
};

/**
 * Colores hexadecimales de la paleta
 */
export const COLORS = {
    [COLOR_INDEX.TRANSPARENT]: 'transparent',
    [COLOR_INDEX.DARK]: '#1a0a2e',      // Morado muy oscuro (fondo)
    [COLOR_INDEX.MID_DARK]: '#3d1a5c',  // Morado oscuro (sombras)
    [COLOR_INDEX.MID]: '#6b2d8a',       // Morado medio (base)
    [COLOR_INDEX.LIGHT]: '#9b4dca'      // Morado claro (highlights)
};

/**
 * Nombres semánticos para los colores
 */
export const SEMANTIC_COLORS = {
    BACKGROUND: COLORS[COLOR_INDEX.DARK],
    SHADOW: COLORS[COLOR_INDEX.MID_DARK],
    BASE: COLORS[COLOR_INDEX.MID],
    HIGHLIGHT: COLORS[COLOR_INDEX.LIGHT]
};

/**
 * Obtiene el color hexadecimal para un índice
 * @param {number} index - Índice del color (0-4)
 * @returns {string} Color hexadecimal o 'transparent'
 */
export function getColor(index) {
    return COLORS[index] || 'transparent';
}

/**
 * Paleta como objeto para compatibilidad
 */
const Palette = {
    COLOR_INDEX,
    COLORS,
    SEMANTIC_COLORS,
    getColor
};

export default Palette;
