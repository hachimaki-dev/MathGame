import Component from '../ecs/Component.js';

export default class PlayerHealthComponent extends Component {
    static type = 'PlayerHealth';

    constructor(maxHearts = 3) {
        super();
        this.maxHearts = maxHearts;
        this.currentHearts = maxHearts;
        this.isInvulnerable = false;
        this.invulnerabilityTime = 0;
    }

    takeDamage(amount) {
        if (this.isInvulnerable) return 0;

        // Always 1 heart per hit for now
        this.currentHearts = Math.max(0, this.currentHearts - amount);
        return amount;
    }

    heal(amount) {
        this.currentHearts = Math.min(this.maxHearts, this.currentHearts + amount);
    }
}
