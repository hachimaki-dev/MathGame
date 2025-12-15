/**
 * ArithmeticWorld.js
 * 
 * Configuración de los 18 niveles del Mundo Aritmético.
 * Cada nivel define operadores permitidos, rangos y restricciones.
 * 
 * Estructura de Zonas:
 * - Zona 1 (Niveles 1-3): Sumas
 * - Zona 2 (Niveles 4-6): Restas (introduce negativos)
 * - Zona 3 (Niveles 7-9): Multiplicación
 * - Zona 4 (Niveles 10-12): División exacta
 * - Zona 5 (Niveles 13-15): Potencias y Raíces
 * - Zona 6 (Niveles 16-18): Módulo y PAMUDAS
 */

export const ARITHMETIC_WORLD = {
    id: 'arithmetic_integers',
    name: 'Mundo Aritmético',
    description: 'Domina las operaciones fundamentales con enteros',

    // Configuración de niveles
    levels: {
        // ═══════════════════════════════════════════════════════════════
        // ZONA 1: SUMAS
        // ═══════════════════════════════════════════════════════════════
        1: {
            id: 1,
            zone: 'sumas',
            name: 'Primeros Pasos',
            description: 'Sumas simples de un dígito',
            operators: ['+'],
            maxOperand: 9,
            minOperand: 0,
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 2,
            roomSize: 'small'
        },
        2: {
            id: 2,
            zone: 'sumas',
            name: 'Sumando Más',
            description: 'Sumas con dos dígitos',
            operators: ['+'],
            maxOperand: 20,
            minOperand: 0,
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 3,
            roomSize: 'small'
        },
        3: {
            id: 3,
            zone: 'sumas',
            name: 'Maestro de Sumas',
            description: 'Sumas con tres dígitos',
            operators: ['+'],
            maxOperand: 100,
            minOperand: 0,
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 4,
            roomSize: 'medium'
        },

        // ═══════════════════════════════════════════════════════════════
        // ZONA 2: RESTAS (Introduce Negativos)
        // ═══════════════════════════════════════════════════════════════
        4: {
            id: 4,
            zone: 'restas',
            name: 'Restando',
            description: 'Restas simples, resultados positivos',
            operators: ['-'],
            maxOperand: 15,
            minOperand: 0,
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 3,
            roomSize: 'small'
        },
        5: {
            id: 5,
            zone: 'restas',
            name: 'Bajo Cero',
            description: 'Introducción a resultados negativos',
            operators: ['-'],
            maxOperand: 20,
            minOperand: 0,
            resultMin: -9,
            resultMax: 9,
            allowNegativeTiles: true,
            negativeRatio: 0.3, // 30% de tiles serán negativos
            enemyCount: 4,
            roomSize: 'medium'
        },
        6: {
            id: 6,
            zone: 'restas',
            name: 'Mezcla Suma-Resta',
            description: 'Combina sumas y restas',
            operators: ['+', '-'],
            maxOperand: 25,
            minOperand: 0,
            resultMin: -9,
            resultMax: 9,
            allowNegativeTiles: true,
            negativeRatio: 0.4,
            enemyCount: 5,
            roomSize: 'medium'
        },

        // ═══════════════════════════════════════════════════════════════
        // ZONA 3: MULTIPLICACIÓN
        // ═══════════════════════════════════════════════════════════════
        7: {
            id: 7,
            zone: 'multiplicacion',
            name: 'Tablas Básicas',
            description: 'Multiplicación con tablas del 2 al 5',
            operators: ['×'],
            maxOperand: 5,
            minOperand: 1,
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 4,
            roomSize: 'medium'
        },
        8: {
            id: 8,
            zone: 'multiplicacion',
            name: 'Tablas Avanzadas',
            description: 'Multiplicación con tablas del 6 al 9',
            operators: ['×'],
            maxOperand: 9,
            minOperand: 1,
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 5,
            roomSize: 'medium'
        },
        9: {
            id: 9,
            zone: 'multiplicacion',
            name: 'Productos Negativos',
            description: 'Multiplicación con factores negativos',
            operators: ['×'],
            maxOperand: 9,
            minOperand: -9,
            resultMin: -9,
            resultMax: 9,
            allowNegativeTiles: true,
            negativeRatio: 0.5,
            enemyCount: 5,
            roomSize: 'large'
        },

        // ═══════════════════════════════════════════════════════════════
        // ZONA 4: DIVISIÓN EXACTA
        // ═══════════════════════════════════════════════════════════════
        10: {
            id: 10,
            zone: 'division',
            name: 'Dividiendo',
            description: 'División exacta con divisores 2-5',
            operators: ['÷'],
            minDivisor: 2,
            maxDivisor: 5,
            resultMin: 1,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 4,
            roomSize: 'medium'
        },
        11: {
            id: 11,
            zone: 'division',
            name: 'División Avanzada',
            description: 'División exacta con divisores 2-9',
            operators: ['÷'],
            minDivisor: 2,
            maxDivisor: 9,
            resultMin: 1,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 5,
            roomSize: 'medium'
        },
        12: {
            id: 12,
            zone: 'division',
            name: 'Mezcla Mult-Div',
            description: 'Combina multiplicación y división',
            operators: ['×', '÷'],
            maxOperand: 9,
            minDivisor: 2,
            maxDivisor: 9,
            resultMin: -9,
            resultMax: 9,
            allowNegativeTiles: true,
            negativeRatio: 0.3,
            enemyCount: 6,
            roomSize: 'large'
        },

        // ═══════════════════════════════════════════════════════════════
        // ZONA 5: POTENCIAS Y RAÍCES
        // ═══════════════════════════════════════════════════════════════
        13: {
            id: 13,
            zone: 'potencias',
            name: 'Cuadrados Perfectos',
            description: 'Potencias al cuadrado',
            operators: ['^'],
            maxBase: 9,
            resultMin: 0,
            resultMax: 9, // Solo 0, 1, 4, 9 son cuadrados perfectos en rango
            allowNegativeTiles: false,
            hint: 'Solo 0, 1, 4, 9 son cuadrados perfectos de un dígito',
            enemyCount: 4,
            roomSize: 'medium'
        },
        14: {
            id: 14,
            zone: 'potencias',
            name: 'Cubos y Más',
            description: 'Potencias al cubo, bases negativas',
            operators: ['^'],
            maxBase: 9,
            resultMin: -9,
            resultMax: 9, // -8, -1, 0, 1, 8 son cubos en rango
            allowNegativeTiles: true,
            negativeRatio: 0.4,
            enemyCount: 5,
            roomSize: 'medium'
        },
        15: {
            id: 15,
            zone: 'potencias',
            name: 'Raíces Cuadradas',
            description: 'Extrae la raíz cuadrada',
            operators: ['√', '^'],
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 5,
            roomSize: 'large'
        },

        // ═══════════════════════════════════════════════════════════════
        // ZONA 6: AVANZADO (Módulo y PAMUDAS)
        // ═══════════════════════════════════════════════════════════════
        16: {
            id: 16,
            zone: 'avanzado',
            name: 'El Resto',
            description: 'Encuentra el residuo de una división',
            operators: ['%'],
            resultMin: 0,
            resultMax: 9,
            allowNegativeTiles: false,
            enemyCount: 5,
            roomSize: 'medium'
        },
        17: {
            id: 17,
            zone: 'avanzado',
            name: 'Paréntesis',
            description: 'Operaciones con paréntesis',
            operators: ['PAMUDAS'],
            resultMin: -9,
            resultMax: 9,
            allowNegativeTiles: true,
            negativeRatio: 0.3,
            pamudasTypes: ['addMul', 'subMul'], // Solo tipos con paréntesis explícitos
            enemyCount: 6,
            roomSize: 'large'
        },
        18: {
            id: 18,
            zone: 'avanzado',
            name: 'Maestro PAMUDAS',
            description: '¡Cuidado con el orden de operaciones!',
            operators: ['PAMUDAS'],
            resultMin: -9,
            resultMax: 9,
            allowNegativeTiles: true,
            negativeRatio: 0.5,
            pamudasTypes: ['addMul', 'subMul', 'mulAdd', 'trap'], // Incluye trampas
            enemyCount: 8,
            roomSize: 'large',
            isFinal: true
        }
    }
};

/**
 * Obtener configuración de nivel por ID
 * @param {number} levelId 
 * @returns {Object} Level configuration
 */
export function getLevelConfig(levelId) {
    return ARITHMETIC_WORLD.levels[levelId] || ARITHMETIC_WORLD.levels[1];
}

/**
 * Obtener todos los niveles de una zona
 * @param {string} zoneName 
 * @returns {Object[]} Array of level configs
 */
export function getLevelsByZone(zoneName) {
    return Object.values(ARITHMETIC_WORLD.levels)
        .filter(level => level.zone === zoneName);
}

/**
 * Obtener lista de zonas únicas
 * @returns {string[]}
 */
export function getZones() {
    const zones = new Set();
    Object.values(ARITHMETIC_WORLD.levels).forEach(level => zones.add(level.zone));
    return Array.from(zones);
}

/**
 * Validar que un resultado es alcanzable dado un nivel
 * @param {number} result 
 * @param {number} levelId 
 * @returns {boolean}
 */
export function isValidResultForLevel(result, levelId) {
    const config = getLevelConfig(levelId);
    return result >= config.resultMin && result <= config.resultMax;
}
