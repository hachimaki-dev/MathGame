import EnemyComponent from '../components/EnemyComponent.js';
import CombatComponent from '../components/CombatComponent.js';
import IsoPositionComponent from '../components/IsoPositionComponent.js';
import SpriteComponent from '../components/SpriteComponent.js'; // Placeholder si hace falta, pero usaremos custom renderer
import RangeComponent from '../components/RangeComponent.js'; // Si lo necesitamos para colisiones

export default class EnemyFactory {
    constructor(entityManager) {
        this.entityManager = entityManager;
    }

    createEnemy(x, y, difficulty = 1) {
        const id = this.entityManager.createEntity();

        // 1. Enemy Component
        const enemyComp = new EnemyComponent();
        enemyComp.sprites = this._generateProceduralSprites();
        this.entityManager.addComponent(id, enemyComp);

        console.log(`👾 Enemy Spawned at (${x}, ${y}) with ID: ${id}`);
        console.log('Sprite sample:', enemyComp.sprites[0][8][8]); // Log center pixel of first frame

        // 2. Combat Component
        const combatComp = new CombatComponent();
        combatComp.headNumbers = this._generateCombatNumbers(difficulty);
        combatComp.targetNumbers = [...combatComp.headNumbers];
        this.entityManager.addComponent(id, combatComp);

        // 3. Position Component
        const isoPos = new IsoPositionComponent(x, y);
        this.entityManager.addComponent(id, isoPos);

        return id;
    }

    _generateCombatNumbers(difficulty) {
        // Dificultad 1: 3 números, Dif 2: 5 números, Dif 3: 7 números
        let count = 3;
        if (difficulty > 3) count = 5;
        if (difficulty > 7) count = 7;

        const numbers = [];
        for (let i = 0; i < count; i++) {
            // Generar entre -9 y 9, evitando 0 quizás? De momento permitimos 0.
            const num = Math.floor(Math.random() * 19) - 9;
            numbers.push(num);
        }
        return numbers;
    }

    _generateProceduralSprites() {
        // Genera 3 frames de animación (16x16)
        // Por ahora, generamos ruido/patrones simples
        const frames = [];
        const baseColor = this._randomColor();

        for (let f = 0; f < 3; f++) {
            const matrix = [];
            for (let i = 0; i < 16; i++) {
                const row = [];
                for (let j = 0; j < 16; j++) {
                    // Simple forma de "blob" centrado
                    const dist = Math.sqrt(Math.pow(i - 7.5, 2) + Math.pow(j - 7.5, 2));
                    if (dist < 6 + Math.sin(f + i * 0.5) * 1) { // Animación de "respiración"
                        // Variación de color
                        row.push(this._varyColor(baseColor, 20));
                    } else {
                        row.push(null); // Transparente
                    }
                }
                matrix.push(row);
            }
            frames.push(matrix);
        }
        return frames;
    }

    _randomColor() {
        return {
            r: Math.floor(Math.random() * 55) + 200, // High Red
            g: Math.floor(Math.random() * 50),       // Low Green
            b: Math.floor(Math.random() * 50)        // Low Blue
        };
    }

    _varyColor(color, amount) {
        return {
            r: Math.min(255, Math.max(0, color.r + (Math.random() * amount * 2 - amount))),
            g: Math.min(255, Math.max(0, color.g + (Math.random() * amount * 2 - amount))),
            b: Math.min(255, Math.max(0, color.b + (Math.random() * amount * 2 - amount)))
        };
    }
}
