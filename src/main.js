/**
 * Main - Math RPG Dungeon
 * Modular Architecture Entry Point
 */

import GameController from './game/GameController.js';

document.addEventListener('DOMContentLoaded', () => {
    try {
        const controller = new GameController();
        controller.start();
    } catch (e) {
        console.error("FATAL: Failed to start GameController", e);
    }
});
