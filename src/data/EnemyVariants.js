/**
 * EnemyVariants - Definiciones de tipos de enemigos
 * 
 * Cada variante tiene su propia paleta, stats, y comportamiento.
 */

export const ENEMY_TYPES = {
    // === 5 FINAL ENEMIES (Prefijo *) ===
    // Estos son los enemigos finales del juego con HP y daño balanceados

    '*SPARK': {
        id: '*SPARK',
        name: '*Spark',
        description: 'Chispa básica. Débil pero rápida.',
        palette: {
            primary: { r: 255, g: 255, b: 100 },   // Bright Yellow
            secondary: { r: 255, g: 200, b: 50 },  // Gold
            highlight: { r: 255, g: 255, b: 200 }, // Pale Yellow
            eye: { r: 0, g: 0, b: 0 }              // Black
        },
        shape: 'blob',
        size: 16,
        hp: 5,
        attackDamage: 1,
        numberCount: { min: 1, max: 2 },
        numberRange: { min: 1, max: 5 },
        moveFrequency: 1,
        speed: 1.3,
        aggroRange: 5,
        special: null,
        animationSpeed: 0.12
    },

    '*NIBBLER': {
        id: '*NIBBLER',
        name: '*Nibbler',
        description: 'Gusanito curioso. Se mueve con cautela.',
        palette: {
            primary: { r: 180, g: 255, b: 100 },   // Lime Green
            secondary: { r: 255, g: 180, b: 200 }, // Pink segments
            highlight: { r: 220, g: 255, b: 180 }, // Pale Lime
            eye: { r: 50, g: 50, b: 50 }           // Dark Grey
        },
        shape: 'segmented',
        size: 16,
        hp: 8,
        attackDamage: 1,
        numberCount: { min: 2, max: 3 },
        numberRange: { min: 2, max: 6 },
        moveFrequency: 2,
        speed: 0.8,
        aggroRange: 6,
        special: null,
        animationSpeed: 0.18
    },

    '*BOUNCER': {
        id: '*BOUNCER',
        name: '*Bouncer',
        description: 'Rana saltarina. Ataca con impulso.',
        palette: {
            primary: { r: 0, g: 200, b: 255 },     // Cyan
            secondary: { r: 255, g: 255, b: 150 }, // Yellow Belly
            highlight: { r: 200, g: 255, b: 255 }, // Pale Cyan
            eye: { r: 20, g: 20, b: 20 }           // Near Black
        },
        shape: 'frog',
        size: 16,
        hp: 10,
        attackDamage: 2,
        numberCount: { min: 2, max: 4 },
        numberRange: { min: 3, max: 8 },
        moveFrequency: 2,
        speed: 0.6,
        aggroRange: 7,
        special: 'long_jump',
        animationSpeed: 0.2
    },

    '*LURKER': {
        id: '*LURKER',
        name: '*Lurker',
        description: 'Sombra acechante. Ataca desde lejos.',
        palette: {
            primary: { r: 80, g: 0, b: 120 },      // Deep Purple
            secondary: { r: 40, g: 0, b: 60 },     // Dark Purple
            highlight: { r: 200, g: 100, b: 255 }, // Bright Purple
            eye: { r: 255, g: 50, b: 100 }         // Red-Pink
        },
        shape: 'pointed',
        size: 16,
        hp: 15,
        attackDamage: 2,
        numberCount: { min: 3, max: 5 },
        numberRange: { min: 4, max: 12 },
        moveFrequency: 2,
        speed: 0.9,
        aggroRange: 8,
        special: 'long_shot',
        animationSpeed: 0.15
    },

    '*CHOMPER': {
        id: '*CHOMPER',
        name: '*Chomper',
        description: 'Depredador agresivo. Persigue sin descanso.',
        palette: {
            primary: { r: 255, g: 100, b: 50 },    // Orange-Red
            secondary: { r: 255, g: 255, b: 240 }, // White (Teeth/Belly)
            highlight: { r: 50, g: 50, b: 50 },    // Black (Details)
            eye: { r: 50, g: 255, b: 50 }          // Green Glint
        },
        shape: 'fox',
        size: 16,
        hp: 20,
        attackDamage: 3,
        numberCount: { min: 4, max: 6 },
        numberRange: { min: 5, max: 15 },
        moveFrequency: 1,
        speed: 1.1,
        aggroRange: 9,
        special: 'diagonal_chase',
        animationSpeed: 0.1
    },

    // === ORIGINAL ENEMIES ===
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
        size: 20, // BOSS SIZE

        numberCount: { min: 8, max: 10 },
        numberRange: { min: -20, max: 30 },
        moveFrequency: 3,

        speed: 0.3,
        aggroRange: 12,
        special: 'summon_and_warp', // Lógica en EnemySystem / GameController

        animationSpeed: 0.08,
        isBoss: true
    },

    // === STANDARD ENEMIES (16x16) ===

    VAMPIRE: {
        id: 'VAMPIRE',
        name: 'Vampiro',
        description: 'Drena vida del jugador al atacar.',
        palette: { primary: { r: 80, g: 0, b: 80 }, secondary: { r: 20, g: 0, b: 20 }, highlight: { r: 200, g: 0, b: 0 }, eye: { r: 255, g: 255, b: 0 } },
        shape: 'winged',
        size: 16,
        numberCount: { min: 3, max: 4 }, numberRange: { min: 1, max: 12 }, moveFrequency: 1,
        speed: 1.0, aggroRange: 6, special: 'life_steal', animationSpeed: 0.15
    },
    SHIELD: {
        id: 'SHIELD',
        name: 'Acorazado',
        description: 'Tanque blindado. Muy resistente.',
        palette: { primary: { r: 50, g: 80, b: 50 }, secondary: { r: 30, g: 50, b: 30 }, highlight: { r: 100, g: 150, b: 100 }, eye: { r: 200, g: 200, b: 0 } },
        shape: 'shell',
        size: 16,
        numberCount: { min: 6, max: 8 }, numberRange: { min: 10, max: 30 }, moveFrequency: 3,
        speed: 0.5, aggroRange: 5, special: null, animationSpeed: 0.2
    },
    WISP: {
        id: 'WISP',
        name: 'Fuego Fatuo',
        description: 'Errático. Se puede teletransportar.',
        palette: { primary: { r: 0, g: 200, b: 255 }, secondary: { r: 0, g: 100, b: 200 }, highlight: { r: 200, g: 255, b: 255 }, eye: { r: 255, g: 255, b: 255 } },
        shape: 'wispy',
        size: 16,
        numberCount: { min: 1, max: 3 }, numberRange: { min: -5, max: 5 }, moveFrequency: 1,
        speed: 1.5, aggroRange: 4, special: 'blink', animationSpeed: 0.1
    },
    SNIPER: {
        id: 'SNIPER',
        name: 'Ojo Preciso',
        description: 'Ataca desde muy lejos. Frágil.',
        palette: { primary: { r: 200, g: 50, b: 50 }, secondary: { r: 100, g: 20, b: 20 }, highlight: { r: 255, g: 100, b: 100 }, eye: { r: 0, g: 255, b: 255 } },
        shape: 'eye',
        size: 16,
        numberCount: { min: 2, max: 2 }, numberRange: { min: 1, max: 5 }, moveFrequency: 2,
        speed: 0.8, aggroRange: 9, special: 'long_shot', animationSpeed: 0.25
    },

    // === CUTE ANIMALS (Levels 1-5) ===

    CATERPILLAR: { // Levels 1-2
        id: 'CATERPILLAR',
        name: 'Oruga Saltarina',
        description: 'Tierno pero determinado. Se nueve linealmente.',
        palette: {
            primary: { r: 180, g: 255, b: 100 },   // Lime Green
            secondary: { r: 255, g: 180, b: 200 }, // Pink Pastel (Segments)
            highlight: { r: 220, g: 255, b: 180 }, // Pale Lime
            eye: { r: 50, g: 50, b: 50 }           // Black/Dark Grey Cute Eyes
        },
        shape: 'segmented',
        size: 16,
        numberCount: { min: 2, max: 3 }, numberRange: { min: 1, max: 6 }, moveFrequency: 2,
        speed: 0.5, aggroRange: 6, special: 'meander', animationSpeed: 0.15
    },

    FROG: { // Levels 2-4
        id: 'FROG',
        name: 'Rana Burbuja',
        description: 'Salta lejos e infla sus cachetes.',
        palette: {
            primary: { r: 0, g: 255, b: 255 },     // Cyan
            secondary: { r: 255, g: 255, b: 150 }, // Pastel Yellow (Belly)
            highlight: { r: 200, g: 255, b: 255 }, // Pale Cyan
            eye: { r: 0, g: 0, b: 0 }              // Black (Closed when jumping)
        },
        shape: 'frog',
        size: 16,
        numberCount: { min: 3, max: 4 }, numberRange: { min: 2, max: 8 }, moveFrequency: 2,
        speed: 1.0, aggroRange: 7, special: 'long_jump', animationSpeed: 0.2
    },

    FOX: { // Levels 3-5
        id: 'FOX',
        name: 'Zorro Pixelado',
        description: 'Astuto. Persigue diagonalmente.',
        palette: {
            primary: { r: 255, g: 140, b: 50 },    // Warm Orange
            secondary: { r: 255, g: 255, b: 255 }, // White (Chest/Tail tip)
            highlight: { r: 40, g: 40, b: 40 },    // Black (Ears/Paws)
            eye: { r: 50, g: 255, b: 50 }          // Green Glint
        },
        shape: 'fox',
        size: 16,
        numberCount: { min: 4, max: 5 }, numberRange: { min: 3, max: 12 }, moveFrequency: 1,
        speed: 1.2, aggroRange: 8, special: 'diagonal_chase', animationSpeed: 0.12
    },

    // === BOSSES (20x20) ===

    JUGGERNAUT: {
        id: 'JUGGERNAUT',
        name: 'El Juggernaut',
        description: 'BOSS - Imparable. Destruye paredes.',
        palette: { primary: { r: 150, g: 150, b: 160 }, secondary: { r: 80, g: 80, b: 90 }, highlight: { r: 200, g: 200, b: 210 }, eye: { r: 255, g: 50, b: 0 } },
        shape: 'blocky',
        size: 20,
        numberCount: { min: 10, max: 12 }, numberRange: { min: -30, max: 50 }, moveFrequency: 3,
        speed: 0.3, aggroRange: 8, special: 'wall_break', animationSpeed: 0.3, isBoss: true
    },
    NECROMANCER: {
        id: 'NECROMANCER',
        name: 'Nigromante',
        description: 'BOSS - Levanta a los muertos.',
        palette: { primary: { r: 60, g: 0, b: 60 }, secondary: { r: 20, g: 0, b: 20 }, highlight: { r: 150, g: 0, b: 150 }, eye: { r: 0, g: 255, b: 100 } },
        shape: 'pointed', // Reusing pointed for sinister look
        size: 20,
        numberCount: { min: 5, max: 6 }, numberRange: { min: 1, max: 15 }, moveFrequency: 2,
        speed: 0.5, aggroRange: 10, special: 'summon_skeleton', animationSpeed: 0.15, isBoss: true
    },
    TIME_KEEPER: {
        id: 'TIME_KEEPER',
        name: 'Cronos',
        description: 'BOSS - Actúa dos veces por turno.',
        palette: { primary: { r: 200, g: 180, b: 50 }, secondary: { r: 100, g: 90, b: 20 }, highlight: { r: 255, g: 255, b: 150 }, eye: { r: 0, g: 150, b: 255 } },
        shape: 'hourglass',
        size: 20,
        numberCount: { min: 8, max: 8 }, numberRange: { min: -10, max: 20 }, moveFrequency: 1,
        speed: 0.7, aggroRange: 15, special: 'double_action', animationSpeed: 0.1, isBoss: true
    },

    // === INTERDIMENSIONAL BEASTS (24x24) ===

    VOID_DEVOURER: {
        id: 'VOID_DEVOURER',
        name: 'Devorador de Vacío',
        description: 'BESTIA - Deja rastro de muerte.',
        palette: { primary: { r: 20, g: 20, b: 40 }, secondary: { r: 0, g: 0, b: 10 }, highlight: { r: 100, g: 0, b: 255 }, eye: { r: 255, g: 255, b: 255 } },
        shape: 'void',
        size: 24,
        numberCount: { min: 15, max: 20 }, numberRange: { min: -99, max: 99 }, moveFrequency: 2,
        speed: 0.4, aggroRange: 20, special: 'void_trail', animationSpeed: 0.05, isBoss: true
    },
    CHAOS_HYDRA: {
        id: 'CHAOS_HYDRA',
        name: 'Hidra del Caos',
        description: 'BESTIA - Ataque de área múltiple.',
        palette: { primary: { r: 0, g: 150, b: 50 }, secondary: { r: 0, g: 80, b: 20 }, highlight: { r: 200, g: 255, b: 0 }, eye: { r: 255, g: 0, b: 0 } },
        shape: 'hydra',
        size: 24,
        numberCount: { min: 12, max: 15 }, numberRange: { min: 1, max: 50 }, moveFrequency: 2,
        speed: 0.4, aggroRange: 12, special: 'aoe_attack', animationSpeed: 0.12, isBoss: true
    },
    QUANTUM_SHIFTER: {
        id: 'QUANTUM_SHIFTER',
        name: 'Falla Cuántica',
        description: 'BESTIA - Existe y no existe a la vez.',
        palette: { primary: { r: 255, g: 0, b: 100 }, secondary: { r: 0, g: 255, b: 255 }, highlight: { r: 255, g: 255, b: 255 }, eye: { r: 0, g: 0, b: 0 } },
        shape: 'glitch',
        size: 24,
        numberCount: { min: 8, max: 10 }, numberRange: { min: 0, max: 0 }, moveFrequency: 1, // Special numbers?
        speed: 1.0, aggroRange: 100, special: 'quantum_state', animationSpeed: 0.02, isBoss: true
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
    if (difficulty <= 1) return Math.random() > 0.4 ? ENEMY_TYPES.CATERPILLAR : ENEMY_TYPES.SLIME;
    if (difficulty <= 2) {
        const roll = Math.random();
        if (roll < 0.4) return ENEMY_TYPES.CATERPILLAR;
        if (roll < 0.7) return ENEMY_TYPES.FROG;
        return ENEMY_TYPES.SLIME;
    }
    if (difficulty <= 3) {
        const roll = Math.random();
        if (roll < 0.3) return ENEMY_TYPES.FROG;
        if (roll < 0.6) return ENEMY_TYPES.FOX;
        return ENEMY_TYPES.IMP;
    }
    if (difficulty <= 4) {
        const roll = Math.random();
        if (roll < 0.3) return ENEMY_TYPES.FOX;
        if (roll < 0.6) return ENEMY_TYPES.FROG;
        return ENEMY_TYPES.GOLEM;
    }
    if (difficulty <= 5) {
        const roll = Math.random();
        if (roll < 0.3) return ENEMY_TYPES.FOX;
        if (roll < 0.6) return ENEMY_TYPES.PHANTOM;
        return ENEMY_TYPES.SHIELD;
    }
    // Dificultad 6+
    return getRandomEnemyType();
}

export default ENEMY_TYPES;
