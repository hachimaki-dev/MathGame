/**
 * DungeonGenerator - Generador procedural estilo Pokémon Mystery Dungeon
 * 
 * Crea habitaciones rectangulares conectadas por pasillos.
 */

class DungeonGenerator {
    constructor(width = 30, height = 30) {
        this.width = width;
        this.height = height;
        this.map = [];
        this.rooms = [];

        // Configuración por defecto
        this.defaultConfig = {
            minRoomSize: 4,
            maxRoomSize: 8,
            maxRooms: 8,
            corridorWidth: 1,
            obstacles: false,
            obstacleDensity: 0.1
        };

        this.config = { ...this.defaultConfig };
    }

    /**
     * Genera un nuevo dungeon
     * @param {Object} config - Configuración de generación
     * @returns {Object} { map: 2D array, rooms: array, playerStart: {x, y} }
     */
    generate(config = {}) {
        this.config = { ...this.defaultConfig, ...config };

        // Apply config dimensions if provided, else use constructor constraints
        // Actually dimension is usually fixed by ECS/Camera but map size can vary
        // We wont change this.width/height dynamically here to avoid breaking renderer bounds unexpectedly,
        // unless explicitly requested. For now, we stick to preset sizes or current size.

        // Inicializar con paredes
        this.map = [];
        for (let y = 0; y < this.height; y++) {
            const row = [];
            for (let x = 0; x < this.width; x++) {
                row.push(0); // 0 = pared
            }
            this.map.push(row);
        }

        this.rooms = [];

        // Generar habitaciones
        for (let i = 0; i < this.config.maxRooms; i++) {
            this.tryCreateRoom();
        }

        // Conectar habitaciones con pasillos
        for (let i = 1; i < this.rooms.length; i++) {
            this.createCorridor(this.rooms[i - 1], this.rooms[i]);
        }

        // Add obstacles if enabled
        if (this.config.obstacles) {
            this.addObstacles(this.config.obstacleDensity);
        }

        // Posición inicial del jugador (centro de primera habitación)
        const startRoom = this.rooms[0];
        const playerStart = {
            x: Math.floor(startRoom.x + startRoom.w / 2),
            y: Math.floor(startRoom.y + startRoom.h / 2)
        };

        return {
            map: this.map,
            rooms: this.rooms,
            playerStart: playerStart,
            width: this.width,
            height: this.height
        };
    }

    /**
     * Intenta crear una habitación sin solaparse
     */
    tryCreateRoom() {
        const min = this.config.minRoomSize;
        const max = this.config.maxRoomSize;
        const w = min + Math.floor(Math.random() * (max - min));
        const h = min + Math.floor(Math.random() * (max - min));
        const x = 1 + Math.floor(Math.random() * (this.width - w - 2));
        const y = 1 + Math.floor(Math.random() * (this.height - h - 2));

        const newRoom = { x, y, w, h };

        // Verificar solapamiento
        for (const room of this.rooms) {
            if (this.roomsOverlap(newRoom, room)) {
                return false;
            }
        }

        // Crear habitación
        this.carveRoom(newRoom);
        this.rooms.push(newRoom);
        return true;
    }

    /**
     * Verifica si dos habitaciones se solapan
     */
    roomsOverlap(a, b) {
        const padding = 2;
        return !(
            a.x + a.w + padding < b.x ||
            b.x + b.w + padding < a.x ||
            a.y + a.h + padding < b.y ||
            b.y + b.h + padding < a.y
        );
    }

    /**
     * Talla una habitación en el mapa
     */
    carveRoom(room) {
        for (let y = room.y; y < room.y + room.h; y++) {
            for (let x = room.x; x < room.x + room.w; x++) {
                if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
                    this.map[y][x] = 1; // 1 = piso
                }
            }
        }
    }

    /**
     * Crea un pasillo entre dos habitaciones
     */
    createCorridor(roomA, roomB) {
        const startX = Math.floor(roomA.x + roomA.w / 2);
        const startY = Math.floor(roomA.y + roomA.h / 2);
        const endX = Math.floor(roomB.x + roomB.w / 2);
        const endY = Math.floor(roomB.y + roomB.h / 2);

        // Pasillo en L
        if (Math.random() > 0.5) {
            this.carveHorizontalCorridor(startX, endX, startY);
            this.carveVerticalCorridor(startY, endY, endX);
        } else {
            this.carveVerticalCorridor(startY, endY, startX);
            this.carveHorizontalCorridor(startX, endX, endY);
        }
    }

    carveHorizontalCorridor(x1, x2, y) {
        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);

        for (let x = minX; x <= maxX; x++) {
            if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
                this.map[y][x] = 1;
            }
        }
    }

    carveVerticalCorridor(y1, y2, x) {
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);

        for (let y = minY; y <= maxY; y++) {
            if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
                this.map[y][x] = 1;
                // Widen corridor if configured
                if (this.config.corridorWidth > 1) {
                    if (x + 1 < this.width) this.map[y][x + 1] = 1;
                }
            }
        }
    }

    /**
     * Add random obstacles inside rooms
     */
    addObstacles(density) {
        for (const room of this.rooms) {
            // Skip start room to avoid blocking player
            if (room === this.rooms[0]) continue;

            const roomArea = room.w * room.h;
            const obstacleCount = Math.floor(roomArea * density);

            for (let i = 0; i < obstacleCount; i++) {
                const ox = room.x + Math.floor(Math.random() * room.w);
                const oy = room.y + Math.floor(Math.random() * room.h);

                this.map[oy][ox] = 0;
            }
        }
    }

    /**
     * Generates dungeon data directly from a JSON room configuration
     * @param {Object} roomConfig 
     */
    generateFromJSON(roomConfig) {
        const layout = roomConfig.layout;
        this.width = layout.width;
        this.height = layout.height;
        this.map = [];
        this.rooms = []; // Static rooms might not use 'rooms' concept for corridors, but we can treat the whole thing as one room or parse regions.

        // Initialize Map
        if (layout.grid) {
            // Use provided grid
            // Deep copy to avoid mutating the static config if we modify it later
            this.map = layout.grid.map(row => [...row]);
        } else if (layout.fillType === 'floor_box') {
            // Generate Box
            for (let y = 0; y < this.height; y++) {
                const row = [];
                for (let x = 0; x < this.width; x++) {
                    const padding = layout.padding || 1;
                    if (x < padding || x >= this.width - padding || y < padding || y >= this.height - padding) {
                        row.push(0); // Wall
                    } else {
                        row.push(1); // Floor
                    }
                }
                this.map.push(row);
            }
        }

        // Parse Standard Entities
        let playerStart = { x: 1, y: 1 };

        // Extract start pos from entities list for convenience
        const startEntity = roomConfig.entities.find(e => e.type === 'player_start');
        if (startEntity) {
            playerStart = { x: startEntity.x, y: startEntity.y };
        }

        // Handle Obstacles defined in entities
        roomConfig.entities.forEach(ent => {
            if (ent.type === 'obstacle') {
                if (ent.y < this.height && ent.x < this.width) {
                    this.map[ent.y][ent.x] = 0; // Turn into wall/obstacle
                }
            }
        });

        return {
            map: this.map,
            rooms: [], // No procedural rooms
            playerStart: playerStart,
            width: this.width,
            height: this.height,
            staticEntities: roomConfig.entities // Pass this through for Manager to handle
        };
    }
}

export default DungeonGenerator;
