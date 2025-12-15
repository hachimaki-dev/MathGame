import Component from '../ecs/Component.js';

/**
 * PlayerHealthComponent - Sistema de HP numérico dinámico
 * 
 * HP Base: 5
 * Fórmula MaxHP: 5 + floor(tilesConsumedValue / 4)
 * Full heal cuando MaxHP aumenta (reward feedback)
 */
export default class PlayerHealthComponent extends Component {
    static type = 'PlayerHealth';

    constructor(baseHP = 5) {
        super();
        this.baseHP = baseHP;
        this.maxHP = baseHP;
        this.currentHP = baseHP;
        this.isInvulnerable = false;
        this.invulnerabilityTime = 0;
        this.lastMaxHP = baseHP; // Track for growth detection
    }

    /**
     * Recalcula MaxHP basado en tiles consumidos
     * @param {number} tilesConsumedValue - Suma total de valores de tiles consumidos
     * @returns {boolean} true si MaxHP aumentó (para trigger de feedback)
     */
    updateMaxHP(tilesConsumedValue) {
        const newMax = this.baseHP + Math.floor(tilesConsumedValue / 4);

        if (newMax > this.maxHP) {
            this.maxHP = newMax;
            this.currentHP = newMax; // Full heal on growth!
            const didGrow = newMax > this.lastMaxHP;
            this.lastMaxHP = newMax;
            return didGrow;
        }
        return false;
    }

    /**
     * Recibe daño (sin mitigación)
     * @param {number} amount - Cantidad de daño
     * @returns {number} Daño real aplicado
     */
    takeDamage(amount) {
        if (this.isInvulnerable) return 0;

        const actualDamage = Math.min(this.currentHP, amount);
        this.currentHP = Math.max(0, this.currentHP - amount);
        return actualDamage;
    }

    /**
     * Curar HP (para items u otros efectos futuros)
     */
    heal(amount) {
        this.currentHP = Math.min(this.maxHP, this.currentHP + amount);
    }

    /**
     * Verifica si el jugador está muerto
     */
    isDead() {
        return this.currentHP <= 0;
    }

    /**
     * Reset completo (para nuevo juego)
     */
    reset() {
        this.maxHP = this.baseHP;
        this.currentHP = this.baseHP;
        this.lastMaxHP = this.baseHP;
    }
}
