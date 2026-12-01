// Start the standalone Dino game and connect its input controls.
import { DinoGame } from "./game/game.js";
import { attachKeyboardInput } from "./game/input.js";


// Find the elements that the game needs from index.html.
const canvas = document.querySelector("#game");
const instructions = document.querySelector("#instructions");
const restartButton = document.querySelector("#restart");
const status = document.querySelector("#game-status");

// Fail early with a useful message if the HTML does not contain these elements.
if (!canvas || !instructions || !restartButton || !status) {
  throw new Error(
    "The game HTML is missing #game, #instructions, #restart, or #game-status.",
  );
}

// Create the game engine and give it the UI elements it needs to update.
const game = new DinoGame(canvas, {
  instructions,
  restart: restartButton,
  status,
});

// Connect keyboard and pointer controls.
attachKeyboardInput(game, canvas);

// The visible restart button should restart the game.
restartButton.addEventListener("click", () => game.restart());

// Keep simple controls available on window.dinoGame for testing in DevTools
// and for a future gesture-control integration.
window.dinoGame = {
  jump: () => game.jump(),
  duck: (isDucking) => game.setDucking(isDucking),
  restart: () => game.restart(),
};
