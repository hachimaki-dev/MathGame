import Component from '../ecs/Component.js';

export default class FinishTileComponent extends Component {
    static type = 'FinishTile';

    constructor() {
        super();
        this.isActive = true;
    }
}
