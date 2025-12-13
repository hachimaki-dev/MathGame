/**
 * LevelConfig - Pre-defined Level Presets
 * 
 * Defines 5 distinctive levels with fixed difficulty, map types, and operator sets.
 */

import { MAP_TYPES } from './MapTypeConfig.js';
import { DIFFICULTY_TIERS } from './DifficultyManager.js';

export const PREDEFINED_LEVELS = [
    {
        id: 'level_1',
        name: 'Nivel 1: El Comienzo',
        description: 'Cueva básica. Solo sumas simples.',
        config: {
            difficulty: 1,
            mapType: MAP_TYPES.BASIC_CAVE.id, // Basic Cave
            mapSize: 20,
            operators: ['+']
        }
    },
    {
        id: 'level_2',
        name: 'Nivel 2: Obstáculos',
        description: 'Cueva con rocas. Sumas y restas.',
        config: {
            difficulty: 2,
            mapType: MAP_TYPES.CAVE_OBSTACLES.id, // Cave with Obstacles
            mapSize: 25,
            operators: ['+', '-']
        }
    },
    {
        id: 'level_3',
        name: 'Nivel 3: El Laberinto',
        description: 'Laberinto denso. Multiplicaciones.',
        config: {
            difficulty: 5,
            mapType: MAP_TYPES.DENSE_MAZE.id, // Dense Maze
            mapSize: 30,
            operators: ['+', '×'] // Mixing + and *
        }
    },
    {
        id: 'level_4',
        name: 'Nivel 4: Campo Abierto',
        description: 'Gran espacio abierto. Operaciones mixtas.',
        config: {
            difficulty: 7,
            mapType: MAP_TYPES.WIDE_OPEN.id, // Wide Open
            mapSize: 35,
            operators: ['+', '-', '×', '^'] // Power introduced
        }
    },
    {
        id: 'level_5',
        name: 'Nivel 5: Caos Total',
        description: 'El desafío final. Todo permitido.',
        config: {
            difficulty: 10,
            mapType: MAP_TYPES.DENSE_MAZE.id, // Chaotic Map
            mapSize: 40,
            operators: ['+', '-', '×', '/', '^', 'sqrt', '%'] // All operators
        }
    }
];

export const GET_LEVEL_BY_ID = (id) => {
    return PREDEFINED_LEVELS.find(l => l.id === id) || PREDEFINED_LEVELS[0];
};
