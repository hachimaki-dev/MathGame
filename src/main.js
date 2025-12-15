/**
 * Main - Math RPG Dungeon
 * Modular Architecture Entry Point
 */

import GameController from './game/GameController.js';
import RoomSelector from './ui/RoomSelector.js';
import LevelSystem from './systems/LevelSystem.js';

document.addEventListener('DOMContentLoaded', () => {
    try {
        const controller = new GameController();

        // Initialize Level System for Arithmetic World
        controller.levelSystem = new LevelSystem(controller);

        // Show Selector First
        const selector = new RoomSelector((selectedRoomId) => {
            console.log("Room Selected:", selectedRoomId);

            if (selectedRoomId) {
                // Configure Static Room
                controller.testEngine.config.staticRoomId = selectedRoomId;
            }

            controller.start();
        });

        // Handle Arithmetic World Selection
        selector.setArithmeticWorldCallback(() => {
            console.log("🔢 Arithmetic World Selected!");

            // Initialize basic game systems first
            controller.start();

            // Then show level selector after a short delay
            setTimeout(() => {
                controller.levelSelectorUI.setOnLevelSelect((levelId) => {
                    controller.levelSystem.loadLevel(levelId);
                });
                controller.levelSelectorUI.show();
            }, 500);
        });

        selector.show();

    } catch (e) {
        console.error("FATAL: Failed to start GameController", e);
    }
});
