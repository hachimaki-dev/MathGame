import MathComponent from '../components/MathComponent.js';

export default class MathGameLogic {
    constructor(entityManager) {
        this.entityManager = entityManager;
        this.mathEntityId = null;
        this.availableNumbersProvider = null;
        this.disabledNumbers = new Set(); // CATERPILLAR Mechanic
    }

    /**
     * @param {Function} numbersProvider - Function that returns array of available numbers
     */
    initialize(numbersProvider) {
        this.numbersProvider = numbersProvider;
        this.mathEntityId = this.entityManager.createEntity();

        const mathComp = new MathComponent();
        mathComp.setNumbersProvider(this.numbersProvider);

        this.entityManager.addComponent(this.mathEntityId, mathComp);
        mathComp.initialize();
    }

    getMathComponent() {
        return this.entityManager.getComponent(this.mathEntityId, 'Math');
    }

    generateNew() {
        const math = this.getMathComponent();
        if (math) math.generateNew();
        this.clearDisabledNumbers();
    }

    // === DISABLED NUMBERS (WEB DICE) ===
    disableNumber(n) {
        this.disabledNumbers.clear();
        this.disabledNumbers.add(n);
    }

    isNumberDisabled(n) {
        return this.disabledNumbers.has(n);
    }

    clearDisabledNumbers() {
        this.disabledNumbers.clear();
    }

    /**
     * Logic to find available numbers by strategy
     */
    static getAvailableNumbersByStrategy(entityManager, playerId, strategy) {
        const playerPos = entityManager.getComponent(playerId, 'IsoPosition');
        const dungeonManager = window.gameController?.dungeonManager;

        if (!playerPos || !dungeonManager) return [];

        switch (strategy) {
            case 'ADJACENT':
                // 1-2 tiles (Walking/Close)
                return dungeonManager.getNumbersByDistance(playerPos, 1, 2.5);
            case 'NEAR':
                // 3-5 tiles (Teleport)
                return dungeonManager.getNumbersByDistance(playerPos, 2.6, 5.5);
            case 'FLEXIBLE':
            default:
                // Any visible
                return dungeonManager.getNumbersByDistance(playerPos, 1, 20);
        }
    }
}
