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

        // Configuración
        this.minRoomSize = 4;
        this.maxRoomSize = 8;
        this.maxRooms = 8;
    }

    /**
     * Genera un nuevo dungeon
     * @returns {Object} { map: 2D array, rooms: array, playerStart: {x, y} }
     */
    generate() {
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
        for (let i = 0; i < this.maxRooms; i++) {
            this.tryCreateRoom();
        }

        // Conectar habitaciones con pasillos
        for (let i = 1; i < this.rooms.length; i++) {
            this.createCorridor(this.rooms[i - 1], this.rooms[i]);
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
        const w = this.minRoomSize + Math.floor(Math.random() * (this.maxRoomSize - this.minRoomSize));
        const h = this.minRoomSize + Math.floor(Math.random() * (this.maxRoomSize - this.minRoomSize));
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
            }
        }
    }
}

export default DungeonGenerator;
