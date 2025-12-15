/**
 * StaticRooms.js
 * Registry of pre-configured rooms defined in JSON format.
 */

export const STATIC_ROOMS = {
    // 1. Sala para testear jefes
    "boss_test_arena": {
        id: "boss_test_arena",
        meta: {
            name: "Boss Testing Arena",
            description: "A large 20x20 arena for testing boss mechanics.",
            version: 1
        },
        layout: {
            width: 20,
            height: 20,
            // 0: Wall, 1: Floor
            // We will fill this programmatically for the square arena to save space, 
            // but the structure supports explicit grids.
            fillType: "floor_box", // Special helper for empty box
            padding: 1 // 1 tile wall padding
        },
        entities: [
            { type: "player_start", x: 10, y: 18 },
            // Pillars for cover
            { type: "obstacle", x: 5, y: 5 },
            { type: "obstacle", x: 14, y: 5 },
            { type: "obstacle", x: 5, y: 14 },
            { type: "obstacle", x: 14, y: 14 }
        ],
        config: {
            uiOverlay: "boss_spawner", // Key to trigger specific UI
            music: "boss_theme"
        }
    },

    // 2. Sala de Nivel 1 Básico
    "level_1_tutorial": {
        id: "level_1_tutorial",
        meta: {
            name: "Nivel 1: Fundamentos",
            description: "Tutorial level introducing movement and combat.",
            version: 1
        },
        layout: {
            width: 15,
            height: 25,
            // Custom grid: 0=Wall, 1=Floor
            // Simple linear progression
            grid: [
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0], // Finish Area
                [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], // Corridor
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0], // Room 2
                [0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0, 0],
                [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], // Corridor
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0], // Room 1 (Combat Intro)
                [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
                [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
                [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], // Corridor
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0], // Start Area
                [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
            ]
        },
        entities: [
            { type: "player_start", x: 7, y: 20 },
            { type: "enemy", variant: "SLIME", x: 7, y: 13, properties: { hp: 50 } }, // First easy enemy
            { type: "enemy", variant: "MINION_EXPLOSIVE", x: 4, y: 7 }, // Threat
            { type: "enemy", variant: "MINION_EXPLOSIVE", x: 10, y: 7 }, // Threat
            { type: "interactive", variant: "finish_tile", x: 7, y: 3 }
        ],
        config: {
            uiOverlay: "standard",
            difficulty: 1, // Force low difficulty for math
            mapType: "preset" // Use custom type
        }
    }
};
