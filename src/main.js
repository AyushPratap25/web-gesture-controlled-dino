import "./game/style.css";
import "./styles/app.css";


import { DinoGame } from "./game/game.js";
import { attachKeyboardInput } from "./game/input.js";

import { startVision } from "./vision/vision.js";
import { attachGestureController } from "./gestureController.js";

import "./game/style.css";


// 1. GET HTML ELEMENTS
const canvas = document.querySelector("#game");
const instructions = document.querySelector("#instructions");
const restartButton = document.querySelector("#restart");
const status = document.querySelector("#game-status");
const video = document.querySelector("#webcam");

// Validate required HTML elements
if (!canvas || !instructions || !restartButton || !status || !video) {
    throw new Error(
        "Missing required HTML elements: #game, #instructions, #restart, #game-status, or #webcam."
    );
}


// 2. INITIALIZE DINO GAME
const game = new DinoGame(canvas, {
    instructions,
    restart: restartButton,
    status,
});

// Attach keyboard and pointer controls
attachKeyboardInput(game, canvas);

// Attach restart button
restartButton.addEventListener("click", () => game.restart());

// Expose game controls for DevTools testing
window.dinoGame = {
    jump: () => game.jump(),
    duck: (isDucking) => game.setDucking(isDucking),
    restart: () => game.restart(),
};


// 3. INITIALIZE GESTURE CONTROLLER
const gestureController = attachGestureController(game);


// 4. START VISION SYSTEM
try {

    await startVision(video, (result) => {

        // Pass the detected gesture to the controller
        gestureController.handleGesture(result.gesture);

        // Display gesture information for testing
        document.querySelector("#gesture-result").textContent =
            result.gesture ?? "No gesture detected";

        document.querySelector("#confidence-result").textContent =
            result.confidence !== null
                ? `${(result.confidence * 100).toFixed(1)}%`
                : "--";
    });

    console.log("Vision system started successfully!");

} catch (error) {
    console.error("Vision initialization failed:", error);
}
