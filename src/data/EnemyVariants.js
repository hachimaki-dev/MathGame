/**
 * EnemyVariants - Definiciones de tipos de enemigos
 * 
 * Cada variante tiene su propia paleta, stats, y comportamiento.
 */

export const ENEMY_TYPES = {
    SLIME: {
        id: 'SLIME',
        name: 'Slime',
        description: 'Enemigo básico, lento pero persistente.',

        // Visual
        palette: {
            primary: { r: 80, g: 200, b: 120 },    // Verde
            secondary: { r: 60, g: 160, b: 100 },  // Verde oscuro
            highlight: { r: 180, g: 255, b: 200 }, // Verde claro
            eye: { r: 255, g: 255, b: 255 }        // Blanco
        },
        shape: 'blob',

        // Stats
        numberCount: { min: 2, max: 3 },
        numberRange: { min: 1, max: 9 },
        moveFrequency: 2,  // Se mueve cada N errores del jugador

        // Behavior
        speed: 0.8,
        aggroRange: 5,
        special: null,

        // Animation timings
        animationSpeed: 0.25
    },

    IMP: {
        id: 'IMP',
        name: 'Imp',
        description: 'Pequeño demonio rápido y agresivo.',

        palette: {
            primary: { r: 220, g: 60, b: 60 },     // Rojo
            secondary: { r: 180, g: 40, b: 40 },   // Rojo oscuro
            highlight: { r: 255, g: 150, b: 100 }, // Naranja
            eye: { r: 255, g: 255, b: 0 }          // Amarillo
        },
        shape: 'pointed',

        numberCount: { min: 2, max: 2 },
        numberRange: { min: 1, max: 6 },
        moveFrequency: 1,

        speed: 1.5,
        aggroRange: 7,
        special: 'leap', // Salta 2 casillas si el jugador huye

        animationSpeed: 0.15
    },

    GOLEM: {
        id: 'GOLEM',
        name: 'Golem',
        description: 'Gigante de piedra, lento pero resistente.',

        palette: {
            primary: { r: 120, g: 100, b: 90 },    // Marrón piedra
            secondary: { r: 80, g: 70, b: 60 },    // Marrón oscuro
            highlight: { r: 180, g: 160, b: 140 }, // Beige
            eye: { r: 255, g: 100, b: 50 }         // Naranja brillante
        },
        shape: 'blocky',

        numberCount: { min: 5, max: 7 },
        numberRange: { min: 10, max: 20 },
        moveFrequency: 3,

        speed: 0.4,
        aggroRange: 4,
        special: 'stomp', // Ataque de área al llegar

        animationSpeed: 0.35
    },

    PHANTOM: {
        id: 'PHANTOM',
        name: 'Phantom',
        description: 'Espíritu elusivo que aparece y desaparece.',

        palette: {
            primary: { r: 200, g: 200, b: 255 },   // Azul pálido
            secondary: { r: 150, g: 150, b: 200 }, // Lavanda
            highlight: { r: 255, g: 255, b: 255 }, // Blanco
            eye: { r: 100, g: 200, b: 255 }        // Cyan
        },
        shape: 'wispy',

        numberCount: { min: 3, max: 3 },
        numberRange: { min: -9, max: 9 },
        moveFrequency: 2,

        speed: 1.0,
        aggroRange: 6,
        special: 'blink', // Se teletransporta aleatoriamente

        animationSpeed: 0.2
    },

    MIMIC: {
        id: 'MIMIC',
        name: 'Mimic',
        description: 'Cofre trampa que ataca si te equivocas.',

        palette: {
            primary: { r: 180, g: 140, b: 80 },    // Dorado/Madera
            secondary: { r: 120, g: 80, b: 40 },   // Marrón
            highlight: { r: 255, g: 220, b: 100 }, // Oro brillante
            eye: { r: 255, g: 0, b: 0 }            // Rojo (cuando revela)
        },
        shape: 'chest',

        numberCount: { min: 4, max: 4 },
        numberRange: { min: 5, max: 15 },
        moveFrequency: 0, // No se mueve hasta ser atacado

        speed: 0,
        aggroRange: 0, // No persigue
        special: 'duplicate', // Se duplica si lo atacas mal

        animationSpeed: 0.3
    },

    CALCULATOR: {
        id: 'CALCULATOR',
        name: 'The Calculator',
        description: 'BOSS - Manipula las ecuaciones del jugador.',

        palette: {
            primary: { r: 50, g: 50, b: 60 },      // Gris metálico
            secondary: { r: 30, g: 30, b: 40 },    // Negro
            highlight: { r: 0, g: 255, b: 200 },   // Cyan neón
            eye: { r: 255, g: 0, b: 100 }          // Magenta
        },
        shape: 'geometric',

        numberCount: { min: 6, max: 8 },
        numberRange: { min: -15, max: 20 },
        moveFrequency: 1,

        speed: 0.6,
        aggroRange: 10,
        special: 'scramble', // Cambia operadores de ecuaciones

        animationSpeed: 0.1,
        isBoss: true
    },
    MINION_EXPLOSIVE: {
        id: 'MINION_EXPLOSIVE',
        name: 'Chispa',
        description: 'Inestable. Explota al morir.',

        palette: {
            primary: { r: 255, g: 100, b: 0 },     // Orange
            secondary: { r: 200, g: 50, b: 0 },    // Dark Orange
            highlight: { r: 255, g: 255, b: 100 }, // Yellow
            eye: { r: 50, g: 0, b: 0 }             // Dark Red
        },
        shape: 'jagged',

        numberCount: { min: 2, max: 2 },
        numberRange: { min: 1, max: 10 },
        moveFrequency: 1,

        speed: 1.2,
        aggroRange: 8,
        special: 'explode_on_death', // Lógica en GameController

        animationSpeed: 0.1
    },

    CAPTAIN_RANGED: {
        id: 'CAPTAIN_RANGED',
        name: 'Centinela',
        description: 'Vigila desde lejos. Disparos láser.',

        palette: {
            primary: { r: 0, g: 200, b: 255 },     // Cyan
            secondary: { r: 0, g: 100, b: 150 },   // Dark Blue
            highlight: { r: 200, g: 255, b: 255 }, // White Cyan
            eye: { r: 255, g: 0, b: 50 }           // Red Laser Eye
        },
        shape: 'eye',

        numberCount: { min: 4, max: 5 },
        numberRange: { min: 5, max: 15 },
        moveFrequency: 2,

        speed: 0.6,
        aggroRange: 8,
        special: 'laser_beam', // Lógica en EnemySystem (Ranged Attack)

        animationSpeed: 0.2
    },

    BOSS_SUMMONER: {
        id: 'BOSS_SUMMONER',
        name: 'La Matriz',
        description: 'BOSS - Invoca errores y manipula el espacio.',

        palette: {
            primary: { r: 100, g: 0, b: 100 },     // Deep Purple
            secondary: { r: 50, g: 0, b: 50 },     // Dark Purple
            highlight: { r: 255, g: 0, b: 255 },   // Magenta Neon
            eye: { r: 0, g: 255, b: 0 }            // Green Glitch
        },
        shape: 'glitch',

        numberCount: { min: 8, max: 10 },
        numberRange: { min: -20, max: 30 },
        moveFrequency: 3,

        speed: 0.3,
        aggroRange: 12,
        special: 'summon_and_warp', // Lógica en EnemySystem / GameController

        animationSpeed: 0.08,
        isBoss: true
    }
};

/**
 * Obtiene un tipo de enemigo aleatorio (excluyendo bosses)
 */
export function getRandomEnemyType() {
    const types = Object.values(ENEMY_TYPES).filter(t => !t.isBoss);
    return types[Math.floor(Math.random() * types.length)];
}

/**
 * Obtiene un tipo basado en la dificultad del nivel
 */
export function getEnemyTypeByDifficulty(difficulty) {
    if (difficulty <= 1) return ENEMY_TYPES.SLIME;
    if (difficulty <= 2) return Math.random() > 0.5 ? ENEMY_TYPES.SLIME : ENEMY_TYPES.IMP;
    if (difficulty <= 3) return Math.random() > 0.5 ? ENEMY_TYPES.IMP : ENEMY_TYPES.GOLEM;
    if (difficulty <= 4) {
        const roll = Math.random();
        if (roll < 0.3) return ENEMY_TYPES.GOLEM;
        if (roll < 0.6) return ENEMY_TYPES.PHANTOM;
        return ENEMY_TYPES.IMP;
    }
    // Dificultad 5+
    return getRandomEnemyType();
}

export default ENEMY_TYPES;
