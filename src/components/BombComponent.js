import Component from '../ecs/Component.js';

export default class BombComponent extends Component {
    static type = 'BombComponent';

    constructor(damage = 1, timer = 3, range = 1) {
        super();
        this.damage = damage;
        this.timer = timer; // Turns until explosion
        this.range = range;
        this.active = true;
    }

    tick() {
        this.timer--;
        return this.timer <= 0;
    }
}
