/**
 * EnemyFactory - Crea enemigos con sprites procedurales y variantes
 * 
 * Genera enemigos basados en tipos definidos en EnemyVariants.
 * Los sprites son 16x16 píxeles con 7 frames de animación.
 */

import EnemyComponent from '../components/EnemyComponent.js';
import CombatComponent from '../components/CombatComponent.js';
import IsoPositionComponent from '../components/IsoPositionComponent.js';
import ENEMY_TYPES, { getEnemyTypeByDifficulty, getRandomEnemyType } from '../data/EnemyVariants.js';

export default class EnemyFactory {
    constructor(entityManager) {
        this.entityManager = entityManager;
    }

    /**
     * Crea un enemigo en la posición especificada
     * @param {number} x - Posición X en el grid
     * @param {number} y - Posición Y en el grid
     * @param {number} difficulty - Nivel de dificultad (1-10)
     * @param {string} [forceType] - Forzar tipo específico (ej: 'SLIME')
     */
    createEnemy(x, y, difficulty = 1, forceType = null) {
        const id = this.entityManager.createEntity();

        // Obtener variante
        const variant = forceType
            ? ENEMY_TYPES[forceType]
            : getEnemyTypeByDifficulty(difficulty);

        // 1. Enemy Component
        const enemyComp = new EnemyComponent();
        enemyComp.applyVariant(variant);
        enemyComp.sprites = this._generateSprites(variant);
        this.entityManager.addComponent(id, enemyComp);

        console.log(`👾 ${variant.name} spawned at (${x}, ${y}) with ID: ${id}`);

        // 2. Combat Component
        const combatComp = new CombatComponent();
        combatComp.headNumbers = this._generateCombatNumbers(variant, difficulty);
        combatComp.targetNumbers = [...combatComp.headNumbers];
        this.entityManager.addComponent(id, combatComp);

        // 3. Position Component
        const isoPos = new IsoPositionComponent(x, y);
        this.entityManager.addComponent(id, isoPos);

        return id;
    }

    /**
     * Crea un enemigo de tipo específico
     */
    createEnemyOfType(x, y, typeName) {
        return this.createEnemy(x, y, 1, typeName);
    }

    /**
     * Genera números de combate basados en la variante
     */
    _generateCombatNumbers(variant, difficulty) {
        const count = this._randomRange(variant.numberCount.min, variant.numberCount.max);
        const numbers = [];

        // Escalar rango por dificultad
        const minNum = variant.numberRange.min;
        const maxNum = Math.min(
            variant.numberRange.max,
            variant.numberRange.max + Math.floor(difficulty / 2)
        );

        for (let i = 0; i < count; i++) {
            let num = this._randomRange(minNum, maxNum);
            // Evitar duplicados cercanos
            while (numbers.includes(num) && numbers.length < (maxNum - minNum)) {
                num = this._randomRange(minNum, maxNum);
            }
            numbers.push(num);
        }

        return numbers;
    }

    /**
     * Genera 7 frames de sprites para el enemigo (5 movimiento + 2 ataque)
     */
    _generateSprites(variant) {
        const frames = [];
        const palette = variant.palette;
        const shape = variant.shape;

        // Generar frames de movimiento (0-4)
        for (let f = 0; f < 5; f++) {
            frames.push(this._generateFrame(palette, shape, 'move', f));
        }

        // Generar frames de ataque (5-6)
        for (let f = 0; f < 2; f++) {
            frames.push(this._generateFrame(palette, shape, 'attack', f));
        }

        return frames;
    }

    /**
     * Genera un frame individual de 16x16
     */
    _generateFrame(palette, shape, animType, frameIndex) {
        const matrix = [];

        for (let y = 0; y < 16; y++) {
            const row = [];
            for (let x = 0; x < 16; x++) {
                const pixel = this._getPixelForShape(x, y, shape, palette, animType, frameIndex);
                row.push(pixel);
            }
            matrix.push(row);
        }

        return matrix;
    }

    /**
     * Determina el color del pixel basado en la forma
     */
    _getPixelForShape(x, y, shape, palette, animType, frameIndex) {
        const cx = 7.5; // Centro X
        const cy = 7.5; // Centro Y
        const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);

        // Offset de animación
        const breathe = Math.sin(frameIndex * 0.8) * 0.5;
        const bounce = animType === 'move' ? Math.sin(frameIndex * 1.5) * 1.5 : 0;

        switch (shape) {
            case 'blob':
                return this._generateBlobPixel(x, y, dist, palette, breathe, bounce);
            case 'pointed':
                return this._generatePointedPixel(x, y, dist, palette, breathe, animType);
            case 'blocky':
                return this._generateBlockyPixel(x, y, palette, breathe);
            case 'wispy':
                return this._generateWispyPixel(x, y, dist, palette, frameIndex);
            case 'chest':
                return this._generateChestPixel(x, y, palette, animType);
            case 'geometric':
                return this._generateGeometricPixel(x, y, dist, palette, frameIndex);
            case 'jagged':
                return this._generateJaggedPixel(x, y, dist, palette, breathe, frameIndex);
            case 'eye':
                return this._generateEyePixel(x, y, dist, palette, breathe, animType);
            case 'glitch':
                return this._generateGlitchPixel(x, y, palette, frameIndex);
            default:
                return this._generateBlobPixel(x, y, dist, palette, breathe, bounce);
        }
    }

    // === GENERADORES DE FORMA ===

    _generateBlobPixel(x, y, dist, palette, breathe, bounce) {
        const adjustedY = y - bounce * 0.3;
        const adjustedDist = Math.sqrt((x - 7.5) ** 2 + (adjustedY - 7.5) ** 2);

        if (adjustedDist < 5 + breathe) {
            // Núcleo
            if (adjustedDist < 3) {
                return this._varyColor(palette.secondary, 15);
            }
            // Cuerpo principal
            if (adjustedDist < 4.5 + breathe) {
                return this._varyColor(palette.primary, 20);
            }
            // Borde con highlight
            return this._varyColor(palette.highlight, 10);
        }

        // Ojos (posición 5,5 y 10,5)
        if ((x === 5 || x === 10) && y === 5) {
            return palette.eye;
        }

        return null;
    }

    _generatePointedPixel(x, y, dist, palette, breathe, animType) {
        // Forma triangular con cuernos
        const triangleBase = 14 - y;
        const inTriangle = Math.abs(x - 7.5) < triangleBase / 2.5;

        if (!inTriangle) return null;

        // Cuernos
        if (y < 4 && (x === 4 || x === 11)) {
            return palette.highlight;
        }

        // Cuerpo
        if (y > 3 && y < 14) {
            if (dist < 3) return palette.secondary;
            return this._varyColor(palette.primary, 15);
        }

        // Ojos brillantes
        if ((x === 6 || x === 9) && y === 7) {
            return palette.eye;
        }

        return null;
    }

    _generateBlockyPixel(x, y, palette, breathe) {
        // Forma cuadrada con bordes irregulares
        if (x < 3 || x > 12 || y < 2 || y > 13) return null;

        // Grietas aleatorias
        const crack = ((x * 7 + y * 13) % 5) === 0;
        if (crack && (x + y) % 3 === 0) {
            return palette.secondary;
        }

        // Ojos
        if ((x === 5 || x === 10) && y === 6) {
            return palette.eye;
        }

        // Bordes más oscuros
        if (x === 3 || x === 12 || y === 2 || y === 13) {
            return palette.secondary;
        }

        return this._varyColor(palette.primary, 25);
    }

    _generateWispyPixel(x, y, dist, palette, frameIndex) {
        // Forma etérea con transparencia simulada
        const wave = Math.sin(x * 0.5 + frameIndex * 2) * 2;
        const adjustedY = y + wave;

        const wispDist = Math.sqrt((x - 7.5) ** 2 + (adjustedY - 8) ** 2);

        if (wispDist > 7) return null;

        // Gradiente de opacidad (simulado con variación de color)
        const fade = 1 - (wispDist / 7);
        const faded = {
            r: Math.floor(palette.primary.r * fade + palette.highlight.r * (1 - fade)),
            g: Math.floor(palette.primary.g * fade + palette.highlight.g * (1 - fade)),
            b: Math.floor(palette.primary.b * fade + palette.highlight.b * (1 - fade))
        };

        // Ojos
        if ((x === 6 || x === 9) && y === 6) {
            return palette.eye;
        }

        return this._varyColor(faded, 30);
    }

    _generateChestPixel(x, y, palette, animType) {
        // Forma de cofre
        if (x < 2 || x > 13 || y < 4 || y > 12) return null;

        // Tapa del cofre
        if (y < 7) {
            if (y === 4 || x === 2 || x === 13) {
                return palette.secondary;
            }
            return palette.primary;
        }

        // Cerradura dorada
        if (x >= 6 && x <= 9 && y >= 7 && y <= 9) {
            return palette.highlight;
        }

        // Base
        return this._varyColor(palette.primary, 15);
    }

    _generateGeometricPixel(x, y, dist, palette, frameIndex) {
        // Forma de calculadora/robot
        const glow = Math.sin(frameIndex * 3) > 0;

        // Cuerpo rectangular
        if (x < 4 || x > 11 || y < 2 || y > 13) return null;

        // Pantalla
        if (x >= 5 && x <= 10 && y >= 3 && y <= 6) {
            return glow ? palette.highlight : palette.eye;
        }

        // Botones (calculadora)
        if (y >= 8 && y <= 12) {
            if ((x - 5) % 2 === 0 && (y - 8) % 2 === 0) {
                return palette.highlight;
            }
        }

        // Cuerpo
        if (x === 4 || x === 11 || y === 2 || y === 13) {
            return palette.secondary;
        }

        return palette.primary;
    }

    _generateJaggedPixel(x, y, dist, palette, breathe, frameIndex) {
        // CHISPA: Bola de pinchos errática
        const angle = Math.atan2(y - 7.5, x - 7.5);
        const spikes = Math.sin(angle * 5 + frameIndex) * 2;

        // Base irregular
        if (dist > 6 + spikes) return null;

        // Centro caliente
        if (dist < 2.5) return palette.highlight;

        // Ojos locos
        if ((x === 5 || x === 10) && y === 6) {
            // Parpadeo aleatorio
            if (Math.random() > 0.9) return palette.highlight;
            return palette.eye;
        }

        // Cuerpo agrietado
        if ((x + y + frameIndex) % 3 === 0) return palette.secondary;

        return palette.primary;
    }

    _generateEyePixel(x, y, dist, palette, breathe, animType) {
        // CENTINELA: Pirámide con ojo flotante

        // Forma triangular (Pirámide)
        const triY = y + (Math.sin(breathe) * 1); // Hover effect
        if (triY < 2) return null; // Top invisible

        const widthAtY = (triY - 2) * 0.9;
        if (Math.abs(x - 7.5) > widthAtY) return null;

        // El gran ojo
        const eyeDist = Math.sqrt((x - 7.5) ** 2 + (triY - 8) ** 2);
        if (triY > 5 && triY < 11 && eyeDist < 3.5) {
            if (eyeDist < 1.0) return palette.eye; // Pupila
            if (eyeDist < 2.5) return palette.highlight; // Esclerótica
            return palette.secondary; // Borde del ojo
        }

        // Cuerpo base
        if (triY > 12) return palette.secondary; // Base oscura

        // Rayas tecnológicas
        if (Math.floor(triY) % 3 === 0) return palette.highlight;

        return palette.primary;
    }

    _generateGlitchPixel(x, y, palette, frameIndex) {
        // LA MATRIZ: Cuadrado corrupto cambiante

        // Desplazamiento aleatorio de filas (glitch effect)
        let shiftedX = x;
        if (Math.random() < 0.1) shiftedX += Math.floor(Math.random() * 4 - 2);

        if (shiftedX < 2 || shiftedX > 13 || y < 2 || y > 13) return null;

        // Ruido digital
        const noise = (shiftedX * y * frameIndex) % 7;

        if (noise === 0) return null; // Pixel muerto (transparente)

        // Núcleo inestable
        if (x > 5 && x < 10 && y > 5 && y < 10) {
            const coreNoise = Math.random();
            if (coreNoise > 0.8) return palette.highlight;
            if (coreNoise > 0.5) return palette.eye;
        }

        // Marco corrupto
        if (x === 2 || x === 13 || y === 2 || y === 13) {
            if (frameIndex % 2 === 0) return palette.highlight;
            return palette.secondary;
        }

        if (noise < 3) return palette.secondary;
        return palette.primary;
    }

    // === UTILIDADES ===

    _varyColor(color, amount) {
        return {
            r: Math.min(255, Math.max(0, color.r + (Math.random() * amount * 2 - amount))),
            g: Math.min(255, Math.max(0, color.g + (Math.random() * amount * 2 - amount))),
            b: Math.min(255, Math.max(0, color.b + (Math.random() * amount * 2 - amount)))
        };
    }

    _randomRange(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }
}
