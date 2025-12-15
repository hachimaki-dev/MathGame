export default class CombatComponent {
    constructor() {
        this.name = 'CombatComponent';
        this.active = false;

        // === SIMPLE HP SYSTEM ===
        this.hp = 20;
        this.maxHp = 20;

        // === ATTACK SYSTEM ===
        this.attackTimer = 0;
        this.attackDelay = 2.0;
        this.attackDamage = 5; // Daño al jugador si ataca

        // === VISUALS ===
        this.hitShake = 0;
        this.flashTimer = 0;

        // RO Style Feel
        this.freezeTimer = 0; // Hit Stop
        this.knockbackX = 0;
        this.knockbackY = 0;
        this.knockbackTimer = 0;
    }

    takeDamage(amount) {
        this.hp -= amount;
        this.hitShake = 0.5;
        this.flashTimer = 0.2; // Flash White
        this.freezeTimer = 0.1; // 100ms Freeze on Hit
        return this.hp <= 0;
    }

    update(dt) {
        if (this.freezeTimer > 0) {
            this.freezeTimer -= dt;
            return false; // Paused
        }

        if (this.hitShake > 0) this.hitShake -= dt;
        if (this.flashTimer > 0) this.flashTimer -= dt;

        if (this.knockbackTimer > 0) {
            this.knockbackTimer -= dt;
            // Lerp back to 0
            this.knockbackX *= 0.9;
            this.knockbackY *= 0.9;
            if (this.knockbackTimer <= 0) {
                this.knockbackX = 0;
                this.knockbackY = 0;
            }
        }

        if (this.active) {
            this.attackTimer += dt;
            if (this.attackTimer >= this.attackDelay) {
                this.attackTimer = 0;
                return true; // Attack Ready
            }
        }
        return false;
    }

    getType() {
        return 'CombatComponent';
    }
}
