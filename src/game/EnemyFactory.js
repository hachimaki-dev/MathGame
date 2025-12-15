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

        // Apply HP and damage from variant (new fields)
        combatComp.hp = variant.hp ?? 20;
        combatComp.maxHp = variant.hp ?? 20;
        combatComp.attackDamage = variant.attackDamage ?? 1;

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
     * Generates frames of sprites for the enemy (5 move + 2 attack)
     * Now supports variable sizes defined in variant.size (default 16)
     */
    _generateSprites(variant) {
        const frames = [];
        const palette = variant.palette;
        const shape = variant.shape;
        const size = variant.size || 16; // Default to 16x16

        // Generate move frames (0-4)
        for (let f = 0; f < 5; f++) {
            frames.push(this._generateFrame(palette, shape, 'move', f, size));
        }

        // Generate attack frames (5-6)
        for (let f = 0; f < 2; f++) {
            frames.push(this._generateFrame(palette, shape, 'attack', f, size));
        }

        return frames;
    }

    /**
     * Generates an individual frame of size x size
     */
    _generateFrame(palette, shape, animType, frameIndex, size) {
        const matrix = [];

        for (let y = 0; y < size; y++) {
            const row = [];
            for (let x = 0; x < size; x++) {
                const pixel = this._getPixelForShape(x, y, shape, palette, animType, frameIndex, size);
                row.push(pixel);
            }
            matrix.push(row);
        }

        return matrix;
    }

    /**
     * Determines pixel color based on shape and size
     */
    _getPixelForShape(x, y, shape, palette, animType, frameIndex, size) {
        const center = (size - 1) / 2;
        const dist = Math.sqrt((x - center) ** 2 + (y - center) ** 2);

        // Animation offset
        const breathe = Math.sin(frameIndex * 0.8) * 0.5;
        const bounce = animType === 'move' ? Math.sin(frameIndex * 1.5) * 1.5 : 0;

        // Context object for generators
        const ctx = { x, y, dist, center, size, breathe, bounce, frameIndex, animType, palette };

        switch (shape) {
            case 'blob': return this._generateBlobPixel(ctx);
            case 'pointed': return this._generatePointedPixel(ctx);
            case 'blocky': return this._generateBlockyPixel(ctx);
            case 'wispy': return this._generateWispyPixel(ctx);
            case 'chest': return this._generateChestPixel(ctx);
            case 'geometric': return this._generateGeometricPixel(ctx);
            case 'jagged': return this._generateJaggedPixel(ctx);
            case 'eye': return this._generateEyePixel(ctx);
            case 'glitch': return this._generateGlitchPixel(ctx);

            // New Shapes
            case 'winged': return this._generateWingedPixel(ctx);
            case 'shell': return this._generateShellPixel(ctx);
            case 'hourglass': return this._generateHourglassPixel(ctx);
            case 'void': return this._generateVoidPixel(ctx);
            case 'hydra': return this._generateHydraPixel(ctx);
            // Cute Animals
            case 'segmented': return this._generateSegmentedPixel(ctx);
            case 'frog': return this._generateFrogPixel(ctx);
            case 'fox': return this._generateFoxPixel(ctx);

            default: return this._generateBlobPixel(ctx);
        }
    }

    // === SHAPE GENERATORS ===

    _generateBlobPixel({ x, y, dist, center, palette, breathe, bounce }) {
        const adjustedY = y - bounce * 0.3;
        const adjustedDist = Math.sqrt((x - center) ** 2 + (adjustedY - center) ** 2);
        const radius = center * 0.7; // ~5.25 for 16x16

        if (adjustedDist < radius + breathe) {
            if (adjustedDist < radius * 0.6) return this._varyColor(palette.secondary, 15);
            if (adjustedDist < radius * 0.9 + breathe) return this._varyColor(palette.primary, 20);
            return this._varyColor(palette.highlight, 10);
        }

        // Eyes (relative)
        const eyeY = Math.floor(center * 0.7);
        const eyeX1 = Math.floor(center * 0.7);
        const eyeX2 = Math.ceil(center * 1.3);

        if ((x === eyeX1 || x === eyeX2) && y === eyeY) return palette.eye;

        return null;
    }

    _generatePointedPixel({ x, y, dist, center, size, palette }) {
        // Triangle shape
        const triangleBase = size - 2 - y;
        // Simple conic check: |x - center| < (y from bottom factor)
        // Let's upscale the logic:
        const widthAtY = (y / size) * (size * 0.8) + 1; // Wider at bottom

        // Inverted triangle / cone
        // Actually original was "triangleBase = 14 - y", so wider at bottom?
        // Let's do a simple cone pointing up.

        const relY = y / size; // 0 to 1
        const maxW = size * 0.4;
        const currW = relY * maxW + 1;

        // Custom shape for "Imp" style
        const inShape = Math.abs(x - center) < ((y * 0.6) + 1) && y < size - 2;

        if (!inShape) return null;

        // Horns
        if (y < size * 0.25 && (Math.abs(x - center) > size * 0.15)) {
            return palette.highlight;
        }

        if (dist < size * 0.2) return palette.secondary;

        // Eyes
        if (Math.abs(y - size * 0.45) < 1 && Math.abs(x - center - size * 0.15) < 1.5 && x > center) return palette.eye;
        if (Math.abs(y - size * 0.45) < 1 && Math.abs(x - center + size * 0.15) < 1.5 && x < center) return palette.eye;

        return this._varyColor(palette.primary, 15);
    }

    _generateBlockyPixel({ x, y, size, palette }) {
        const margin = size * 0.15;
        if (x < margin || x > size - margin || y < margin || y > size - margin) return null;

        const crack = ((x * 7 + y * 13) % 7) === 0;
        if (crack) return palette.secondary;

        // Eyes
        const eyeY = Math.floor(size * 0.4);
        if ((Math.abs(x - size * 0.35) < 1 || Math.abs(x - size * 0.65) < 1) && Math.abs(y - eyeY) < 1) {
            return palette.eye;
        }

        // Borders
        if (x < margin + 1 || x > size - margin - 1 || y < margin + 1 || y > size - margin - 1) {
            return palette.secondary;
        }

        return this._varyColor(palette.primary, 25);
    }

    _generateWispyPixel({ x, y, center, size, palette, frameIndex }) {
        const wave = Math.sin(x * 0.5 + frameIndex * 2) * (size * 0.1);
        const adjustedY = y + wave;
        const wispDist = Math.sqrt((x - center) ** 2 + (adjustedY - center) ** 2);

        if (wispDist > size * 0.45) return null;

        const fade = 1 - (wispDist / (size * 0.45));
        const faded = {
            r: Math.floor(palette.primary.r * fade + palette.highlight.r * (1 - fade)),
            g: Math.floor(palette.primary.g * fade + palette.highlight.g * (1 - fade)),
            b: Math.floor(palette.primary.b * fade + palette.highlight.b * (1 - fade))
        };

        // Eyes
        if (Math.abs(y - center * 0.8) < 1 && Math.abs(Math.abs(x - center) - size * 0.15) < 1) {
            return palette.eye;
        }

        return this._varyColor(faded, 30);
    }

    _generateChestPixel({ x, y, size, palette }) {
        const margin = size * 0.15;
        if (x < margin || x > size - margin || y < size * 0.25 || y > size - margin) return null;

        // Lid
        if (y < size * 0.45) {
            if (y > size * 0.25 && (x < margin + 1 || x > size - margin - 1 || Math.abs(y - size * 0.45) < 1)) return palette.secondary;
            return palette.primary;
        }

        // Lock
        if (Math.abs(x - size / 2) < size * 0.1 && Math.abs(y - size * 0.5) < size * 0.1) return palette.highlight;

        return this._varyColor(palette.primary, 15);
    }

    _generateGeometricPixel({ x, y, size, palette, frameIndex }) {
        const glow = Math.sin(frameIndex * 3) > 0;
        const margin = size * 0.2;

        // Rect body
        if (x < margin || x > size - margin || y < margin || y > size - margin) return null;

        // Screen
        if (x > size * 0.3 && x < size * 0.7 && y > size * 0.25 && y < size * 0.45) {
            return glow ? palette.highlight : palette.eye;
        }

        // Buttons
        if (y > size * 0.55 && y < size * 0.8) {
            if ((Math.floor(x) % 2 === 0) && (Math.floor(y) % 2 === 0)) return palette.highlight;
        }

        if (x < margin + 1 || x > size - margin - 1) return palette.secondary;
        return palette.primary;
    }

    _generateJaggedPixel({ x, y, dist, center, size, palette, frameIndex }) {
        const angle = Math.atan2(y - center, x - center);
        const spikes = Math.sin(angle * 5 + frameIndex) * (size * 0.15);

        if (dist > (size * 0.35) + spikes) return null;
        if (dist < size * 0.15) return palette.highlight;

        // Eyes
        if (Math.abs(y - center * 0.8) < 1 && Math.abs(Math.abs(x - center) - size * 0.15) < 1) {
            if (Math.random() > 0.9) return palette.highlight;
            return palette.eye;
        }

        if ((Math.floor(x + y + frameIndex)) % 3 === 0) return palette.secondary;
        return palette.primary;
    }

    _generateEyePixel({ x, y, center, size, palette, breathe }) {
        // Pyramid
        const triY = y + (Math.sin(breathe) * 1);
        if (triY < size * 0.1) return null;

        const widthAtY = (triY - size * 0.1) * 0.9;
        if (Math.abs(x - center) > widthAtY) return null;

        // Eye
        const eyeDist = Math.sqrt((x - center) ** 2 + (triY - center) ** 2);
        if (triY > size * 0.3 && triY < size * 0.7 && eyeDist < size * 0.25) {
            if (eyeDist < size * 0.08) return palette.eye;
            if (eyeDist < size * 0.20) return palette.highlight;
            return palette.secondary;
        }

        if (triY > size * 0.85) return palette.secondary;
        if (Math.floor(triY) % 3 === 0) return palette.highlight;
        return palette.primary;
    }

    _generateGlitchPixel({ x, y, size, palette, frameIndex }) {
        let sx = x;
        if (Math.random() < 0.1 * (size / 16)) sx += Math.floor(Math.random() * 4 - 2); // More glitch on bigger?

        const margin = size * 0.15;
        if (sx < margin || sx > size - margin || y < margin || y > size - margin) return null;

        const noise = (Math.floor(sx * y * frameIndex)) % 7;
        if (noise === 0) return null;

        if (Math.abs(x - size / 2) < size * 0.15 && Math.abs(y - size / 2) < size * 0.15) {
            return Math.random() > 0.5 ? palette.highlight : palette.eye;
        }

        if (noise < 3) return palette.secondary;
        return palette.primary;
    }

    // === NEW SHAPES ===

    _generateWingedPixel({ x, y, size, center, palette, breathe }) {
        // VAMPIRE Bat-like shape
        const flap = Math.sin(breathe * 2) * (size * 0.2); // Wing flap

        // Body (Circle)
        const bodyDist = Math.sqrt((x - center) ** 2 + (y - center) ** 2);
        if (bodyDist < size * 0.2) return palette.secondary;

        // Wings
        const wingY = y - flap;
        const wingX = Math.abs(x - center);

        // Wings are roughly parabolic archs
        const wingTop = center - (wingX * 0.5);
        const wingBot = center + (wingX * 0.2);

        if (wingX > size * 0.2 && wingX < size * 0.45) {
            if (y > wingTop && y < wingBot) return palette.primary;
        }

        // Eyes
        if (Math.abs(y - center) < 1 && Math.abs(wingX - size * 0.1) < 1) return palette.eye;

        return null;
    }

    _generateShellPixel({ x, y, size, center, palette }) {
        // SHIELD Turtle/Beetle
        const dist = Math.sqrt((x - center) ** 2 + (y - center) ** 2);

        // Shell outline
        if (dist > size * 0.45) return null;

        // Shell pattern (hexagons or grid)
        if (dist < size * 0.35) {
            const pattern = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
            if (pattern) return palette.primary;
            return palette.secondary;
        }

        // Rim
        return palette.highlight;
    }

    _generateHourglassPixel({ x, y, size, center, palette, frameIndex }) {
        // HOURGLASS
        const width = size * 0.7; // Width at top/bottom
        const half = size / 2;
        const relY = Math.abs(y - half); // Distance from equator

        const allowedWidth = (relY / half) * width * 0.8 + (width * 0.2);

        if (Math.abs(x - center) > allowedWidth) return null;
        if (y < size * 0.1 || y > size * 0.9) return palette.secondary; // Caps

        // Sand falling
        const sandFlow = (Math.floor(y + frameIndex) % 4 === 0);
        if (Math.abs(x - center) < 1 && sandFlow) return palette.highlight;

        // Glass
        if (Math.abs(x - center) > allowedWidth * 0.8) return palette.highlight; // Glass glint

        return palette.primary;
    }

    _generateVoidPixel({ x, y, size, center, palette, frameIndex }) {
        // VOID DEVOURER - Spinning singularity
        const angle = Math.atan2(y - center, x - center);
        const dist = Math.sqrt((x - center) ** 2 + (y - center) ** 2);

        const spiral = angle + dist * 0.5 - frameIndex * 0.2;

        if (dist > size * 0.45) return null;

        if (dist < size * 0.15) return palette.eye; // The singularity eye

        if (Math.sin(spiral * 3) > 0) return palette.primary;
        return palette.secondary;
    }

    _generateHydraPixel({ x, y, size, center, palette, breathe }) {
        // CHAOS HYDRA - Multi-headed serpent blob
        // Main body
        if (y > size * 0.6) {
            const bodyW = (size * 0.3) * Math.sin((y / size) * Math.PI);
            if (Math.abs(x - center) < bodyW + size * 0.1) return palette.primary;
        }

        // Heads (3 heads)
        const headY = size * 0.3 + Math.sin(breathe) * 2;

        // Left, Center, Right
        const heads = [-0.25, 0, 0.25];

        for (const h of heads) {
            const hx = center + (h * size);
            const hDist = Math.sqrt((x - hx) ** 2 + (y - headY) ** 2);
            if (hDist < size * 0.12) {
                if (hDist < size * 0.04) return palette.eye;
                return palette.secondary;
            }
            // Necks
            if (y > headY && y < size * 0.7 && Math.abs(x - hx) < size * 0.05) return palette.primary;
        }

        return null;
    }

    // === CUTE ANIMAL GENERATORS ===

    _generateSegmentedPixel({ x, y, size, center, palette, frameIndex, animType }) {
        // CATERPILLAR - Undulating balls
        // Body is 3-4 segments depending on size
        const segments = 3;
        const wave = Math.sin(frameIndex * 0.5) * (size * 0.1); // Slow heavy undulation

        let isBody = false;
        let isHead = false;

        // Iterate segments
        for (let i = 0; i < segments; i++) {
            const segX = center - (size * 0.3) + (i * size * 0.3);
            const segY = center + Math.sin((i * 2) + frameIndex) * (size * 0.1) - (size * 0.1);

            // Head is the last one (facing right usually, but let's assume head is rightmost for now)
            const isThisHead = i === segments - 1;
            const radius = isThisHead ? size * 0.22 : size * 0.18;

            const dist = Math.sqrt((x - segX) ** 2 + (y - segY) ** 2);
            if (dist < radius) {
                isBody = true;
                if (isThisHead) isHead = true;
                // Palette swap for segments? No, used unified pastel.
            }
        }

        if (!isBody) {
            // Antennas on head
            const headX = center + (size * 0.3); // Rough head pos
            const headY = center - (size * 0.1);
            if (Math.abs(x - headX) < size * 0.1 && y < headY && y > headY - size * 0.25) {
                if (Math.abs(x - headX) > size * 0.05) return palette.highlight; // Forked
            }
            return null;
        }

        if (isHead) {
            // Big cute eyes
            const eyeY = center - (size * 0.15);
            const eyeX = center + (size * 0.35); // Front of head
            if (Math.abs(y - eyeY) < 1.5 && Math.abs(x - eyeX) < 1.5) return palette.eye;

            // Blush?
            if (Math.abs(y - (center)) < 1 && Math.abs(x - (eyeX - 1)) < 1) return palette.secondary;
        }

        return isHead ? palette.primary : palette.secondary;
    }

    _generateFrogPixel({ x, y, size, center, palette, breathe, animType, frameIndex }) {
        // RANA - Squat body, big legs
        const jumpY = animType === 'move' ? -Math.abs(Math.sin(frameIndex)) * (size * 0.2) : 0;
        const bodyY = y - jumpY;

        // Main Body (Wide Oval)
        const dx = (x - center) * 1.0;
        const dy = (bodyY - center) * 1.2; // Squashed vertically
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < size * 0.35 + breathe) {
            // Belly
            if (bodyY > center + size * 0.1) return palette.secondary;
            return palette.primary;
        }

        // Eyes (Top of head)
        const eyeY = center - size * 0.25 + jumpY;
        const eyeXL = center - size * 0.15;
        const eyeXR = center + size * 0.15;

        // Eye Bulges
        if (Math.sqrt((x - eyeXL) ** 2 + (y - eyeY) ** 2) < size * 0.12) return palette.primary;
        if (Math.sqrt((x - eyeXR) ** 2 + (y - eyeY) ** 2) < size * 0.12) return palette.primary;

        // Eye Pupils (Closed if jumping)
        if (animType !== 'move') {
            if (Math.sqrt((x - eyeXL) ** 2 + (y - eyeY) ** 2) < size * 0.05) return palette.eye;
            if (Math.sqrt((x - eyeXR) ** 2 + (y - eyeY) ** 2) < size * 0.05) return palette.eye;
        }

        // Inflated Cheeks (Breathe)
        if (breathe > 0.2 && bodyY > center) {
            const cheekDist = Math.sqrt((x - center) ** 2 + (bodyY - (center + size * 0.1)) ** 2);
            if (cheekDist < size * 0.4) return palette.highlight; // Bubbles/Cheeks
        }

        // Legs (simplified)
        if (bodyY > center + size * 0.2 && Math.abs(x - center) > size * 0.3 && Math.abs(x - center) < size * 0.5) return palette.primary;

        return null;
    }

    _generateFoxPixel({ x, y, size, center, palette, frameIndex, animType }) {
        // ZORRO - Agile, pointy ears, big tail

        // Body
        const runOffset = animType === 'move' ? Math.sin(frameIndex) * 2 : 0;

        // Head
        const headX = center + (animType === 'move' ? 1 : 0);
        const headY = center - size * 0.1 + (runOffset * 0.5);

        // Head shape (Diamond-ish)
        const headDist = Math.abs(x - headX) + Math.abs(y - headY);
        if (headDist < size * 0.25) return palette.primary;

        // Ears
        const earY = headY - size * 0.25;
        if (Math.abs(x - headX) > size * 0.1 && Math.abs(x - headX) < size * 0.25 && y > earY && y < headY) return palette.highlight; // Black ears

        // Body
        if (x < headX && x > headX - size * 0.4 && y > headY && y < headY + size * 0.3) return palette.primary;

        // Tail (Bushy)
        const tailX = headX - size * 0.45;
        const tailY = headY + size * 0.1;
        const tailWag = Math.sin(frameIndex * 2) * 2;
        const tailDist = Math.sqrt((x - tailX) ** 2 + (y - (tailY + tailWag)) ** 2);

        if (tailDist < size * 0.15) return palette.secondary; // White tip
        if (tailDist < size * 0.25) return palette.primary;

        // Legs
        if (y > headY + 2 && (Math.abs(x - headX) < 2 || Math.abs(x - (headX - size * 0.3)) < 2)) {
            // Legs moving
            if ((y + frameIndex) % 4 < 2) return palette.highlight;
        }

        // Eyes
        if (Math.abs(y - headY) < 1 && Math.abs(x - (headX + size * 0.1)) < 1) return palette.eye;

        return null;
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
