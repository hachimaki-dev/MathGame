/**
 * Main - Math RPG Dungeon
 * Modular Architecture Entry Point
 */

import GameController from './game/GameController.js';
import RoomSelector from './ui/RoomSelector.js';

document.addEventListener('DOMContentLoaded', () => {
    try {
        const controller = new GameController();

        // Show Selector First
        const selector = new RoomSelector((selectedRoomId) => {
            console.log("Room Selected:", selectedRoomId);

            if (selectedRoomId) {
                // Configure Static Room
                controller.testEngine.config.staticRoomId = selectedRoomId;

                // Special configurations based on room metadata? 
                // For now, let GameController handle logic via data/StaticRooms.js content
            }

            controller.start();
        });

        selector.show();

    } catch (e) {
        console.error("FATAL: Failed to start GameController", e);
    }
});
