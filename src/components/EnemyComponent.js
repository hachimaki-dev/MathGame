/**
 * EnemyComponent - Componente de datos para enemigos
 * 
 * Contiene toda la información de estado, animación y sprites.
 * Los sprites son 16x16 píxeles.
 * 
 * Estructura de Frames:
 * - Frames 0-4: Movimiento/Idle (5 frames)
 * - Frames 5-6: Ataque (2 frames)
 */

export default class EnemyComponent {
    constructor() {
        this.name = 'EnemyComponent';

        // Tipo de enemigo (referencia a ENEMY_TYPES)
        this.variantId = 'SLIME';

        // Estados
        this.state = 'IDLE'; // IDLE, CHASING, COMBAT, ATTACKING, HURT, DEAD
        this.facing = 'DOWN'; // UP, DOWN, LEFT, RIGHT
        this.isAwake = false; // Se activa cuando el jugador se acerca

        // === ANIMACIÓN ===
        // Frames totales: 7 (5 movement + 2 attack)
        this.frame = 0;
        this.animationTimer = 0;
        this.animationSpeed = 0.2; // Segundos por frame

        // Configuración de rangos de frames
        this.frameConfig = {
            idle: { start: 0, end: 1, loop: true },
            walk: { start: 0, end: 4, loop: true },
            attack: { start: 5, end: 6, loop: false }
        };
        this.currentAnimation = 'idle';

        // Sprite generado proceduralmente
        // Array de 7 matrices 16x16 (arrays de colores RGB)
        this.sprites = [];

        // === SPAWN ANIMATION ===
        this.spawnTimer = 0;
        this.spawnDuration = 1.0;
        this.scale = 0;

        // === COMBAT STATS (copiados de variant al crear) ===
        this.moveFrequency = 2;     // Cada cuántos errores se mueve
        this.moveCounter = 0;       // Contador de errores
        this.aggroRange = 5;        // Rango de detección
        this.speed = 1.0;           // Multiplicador de velocidad
        this.special = null;        // Habilidad especial

        // === MOVIMIENTO INTERPOLADO ===
        this.targetGridX = null;    // Destino X (null = no se está moviendo)
        this.targetGridY = null;    // Destino Y
        this.moveProgress = 0;      // 0-1 progreso de interpolación
        this.moveDuration = 0.3;    // Duración del movimiento en segundos
        this.isMoving = false;      // Flag de movimiento activo

        // === FEEDBACK VISUAL ===
        this.movesUntilAction = 2;  // Errores restantes para moverse (visual)
        this.visualSquash = 1.0;    // 1.0 = normal, <1 = squash, >1 = stretch

        // === VISUAL ===
        this.palette = null;        // Paleta de colores (del variant)
        this.shape = 'blob';        // Forma base del sprite

        // === FX ===
        this.flashTimer = 0;        // Para efecto de daño
        this.isFlashing = false;
    }

    /**
     * Aplica configuración de una variante
     */
    applyVariant(variant) {
        this.variantId = variant.id;
        this.palette = variant.palette;
        this.shape = variant.shape;
        this.moveFrequency = variant.moveFrequency;
        this.aggroRange = variant.aggroRange;
        this.speed = variant.speed;
        this.special = variant.special;
        this.animationSpeed = variant.animationSpeed;
    }

    /**
     * Cambia la animación actual
     */
    setAnimation(animName) {
        if (this.currentAnimation === animName) return;

        this.currentAnimation = animName;
        const config = this.frameConfig[animName];
        if (config) {
            this.frame = config.start;
            this.animationTimer = 0;
        }
    }

    /**
     * Actualiza el frame de animación
     * @returns {boolean} true si la animación terminó (para no-loop)
     */
    updateAnimation(dt) {
        this.animationTimer += dt;

        if (this.animationTimer >= this.animationSpeed) {
            this.animationTimer = 0;

            const config = this.frameConfig[this.currentAnimation];
            if (!config) return false;

            this.frame++;

            if (this.frame > config.end) {
                if (config.loop) {
                    this.frame = config.start;
                } else {
                    this.frame = config.end;
                    return true; // Animación terminada
                }
            }
        }

        return false;
    }

    /**
     * Obtiene el sprite del frame actual
     */
    getCurrentSprite() {
        return this.sprites[this.frame] || this.sprites[0];
    }

    /**
     * Registra que el jugador cometió un error
     * @returns {boolean} true si el enemigo debe moverse
     */
    registerPlayerError() {
        if (this.moveFrequency <= 0) return false;

        this.moveCounter++;
        if (this.moveCounter >= this.moveFrequency) {
            this.moveCounter = 0;
            return true;
        }
        return false;
    }

    /**
     * Activa el enemigo (despierta)
     */
    wake() {
        if (this.isAwake) return;
        this.isAwake = true;
        this.state = 'CHASING';
        this.setAnimation('walk');
    }

    /**
     * Inicia animación de ataque
     */
    attack() {
        this.state = 'ATTACKING';
        this.setAnimation('attack');
    }

    /**
     * Recibe daño (visual)
     */
    hurt() {
        this.isFlashing = true;
        this.flashTimer = 0.15;
    }

    getType() {
        return 'EnemyComponent';
    }
}
