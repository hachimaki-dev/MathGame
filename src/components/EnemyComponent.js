export default class EnemyComponent {
    constructor() {
        this.name = 'EnemyComponent';
        this.type = 'BASIC'; // BASIC, TANK, etc.
        this.state = 'IDLE'; // IDLE, CHASING, COMBAT
        this.facing = 'DOWN'; // UP, DOWN, LEFT, RIGHT

        // Animación
        this.frame = 0;
        this.totalFrames = 3;
        this.animationTimer = 0;
        this.animationSpeed = 0.2; // Segundos por frame

        // Sprite generado proceduralmente (se llenará en Factory)
        // Array de 3 matrices 16x16 (arrays de colores)
        this.sprites = [[], [], []];

        // Animación de Spawn
        this.spawnTimer = 0;
        this.spawnDuration = 1.0; // 1 segundo de aparición
        this.scale = 0;
    }

    getType() {
        return 'EnemyComponent';
    }
}
