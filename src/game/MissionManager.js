/**
 * MissionManager - Handles active missions/challenges
 */
import EventBus from '../core/EventBus.js';

export default class MissionManager {
    constructor(entityManager) {
        this.entityManager = entityManager;
        this.activeMissions = [];
        this.completedMissions = [];

        this.missionTypes = [
            { id: 'combo_reach', template: 'Alcanza un combo de {target}', targetMin: 10, targetMax: 25, rewardPoints: 500 },
            { id: 'solve_count', template: 'Resuelve {target} ecuaciones', targetMin: 10, targetMax: 50, rewardPoints: 300 },
            { id: 'solve_fast', template: 'Resuelve {target} ecuaciones en 1 min', targetMin: 5, targetMax: 15, rewardPoints: 1000 },
            { id: 'no_fail', template: 'Resuelve {target} seguidas sin fallar', targetMin: 5, targetMax: 20, rewardPoints: 800 }
        ];

        this._bindEvents();
    }

    generateMissions(count = 3) {
        this.activeMissions = [];
        for (let i = 0; i < count; i++) {
            const type = this.missionTypes[Math.floor(Math.random() * this.missionTypes.length)];
            const target = Math.floor(Math.random() * (type.targetMax - type.targetMin + 1)) + type.targetMin;

            this.activeMissions.push({
                id: Math.random().toString(36).substr(2),
                typeId: type.id,
                description: type.template.replace('{target}', target),
                target: target,
                current: 0,
                completed: false,
                reward: type.rewardPoints
            });
        }
        console.log('📜 Missions generated:', this.activeMissions);
        EventBus.emit('missions:updated', this.activeMissions);
    }

    _bindEvents() {
        EventBus.on('math:correct', () => {
            this._updateProgress('solve_count', 1);
            this._updateProgress('no_fail', 1);
        });

        EventBus.on('math:wrong', () => {
            this._resetProgress('no_fail');
        });

        EventBus.on('combo:up', () => {
            // We need current combo from somewhere. 
            // Best if passed, but we can query MathComponent if needed.
            // Or rely on 'difficulty:changed' which implies combo? 
            // Ideally GameController passes data or we query.
            const math = window.gameController?.mathGameLogic?.getMathComponent();
            if (math) {
                this._updateProgress('combo_reach', math.combo, true); // true = absolute set
            }
        });
    }

    _updateProgress(typeId, amount, isAbsolute = false) {
        let changed = false;
        this.activeMissions.forEach(mission => {
            if (!mission.completed && mission.typeId === typeId) {
                if (isAbsolute) {
                    if (amount > mission.current) mission.current = amount;
                } else {
                    mission.current += amount;
                }

                if (mission.current >= mission.target) {
                    this._completeMission(mission);
                }
                changed = true;
            }
        });

        if (changed) EventBus.emit('missions:updated', this.activeMissions);
    }

    _resetProgress(typeId) {
        let changed = false;
        this.activeMissions.forEach(mission => {
            if (!mission.completed && mission.typeId === typeId) {
                mission.current = 0;
                changed = true;
            }
        });
        if (changed) EventBus.emit('missions:updated', this.activeMissions);
    }

    _completeMission(mission) {
        mission.completed = true;
        console.log(`🏆 Mission Completed: ${mission.description}`);
        EventBus.emit('mission:complete', mission);

        // Add Score?
        const math = window.gameController?.mathGameLogic?.getMathComponent();
        if (math) math.score += mission.reward;
    }
}
