/**
 * MapTypeConfig - Presets for dungeon generation
 */

export const MAP_TYPES = {
    BASIC_CAVE: {
        id: 'basic_cave',
        name: 'Basic Cave',
        description: 'Standard dungeon with connected rooms',
        minRoomSize: 4,
        maxRoomSize: 8,
        maxRooms: 10,
        corridorWidth: 1,
        obstacles: false,
        openness: 0.1 // Standard walls
    },
    CAVE_OBSTACLES: {
        id: 'cave_obstacles',
        name: 'Cave with Obstacles',
        description: 'Rooms contain random obstacles',
        minRoomSize: 5,
        maxRoomSize: 10,
        maxRooms: 8,
        corridorWidth: 1,
        obstacles: true,
        obstacleDensity: 0.15,
        openness: 0.1
    },
    WIDE_OPEN: {
        id: 'wide_open',
        name: 'Wide Open',
        description: 'Large rooms and wide corridors',
        minRoomSize: 6,
        maxRoomSize: 12,
        maxRooms: 6,
        corridorWidth: 2,
        obstacles: false,
        openness: 0.0
    },
    DENSE_MAZE: {
        id: 'dense_maze',
        name: 'Dense Maze',
        description: 'Many small rooms closely packed',
        minRoomSize: 3,
        maxRoomSize: 5,
        maxRooms: 20,
        corridorWidth: 1,
        obstacles: false,
        openness: 0.0
    }
};

export const DEFAULT_MAP_SIZE = { width: 25, height: 25 };
