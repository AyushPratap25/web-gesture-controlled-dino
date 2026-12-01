// Connect keyboard, mouse, and touch input to the game engine.
export function attachKeyboardInput(game, canvas) {
  const isGameKey = (event) =>
    ["Space", "ArrowUp", "ArrowDown", "Enter"].includes(event.code);

  window.addEventListener("keydown", (event) => {
    if (!isGameKey(event)) {
      return;
    }
    event.preventDefault();

    if (event.code === "ArrowDown") {
      game.setDucking(true);
    } else if (event.code === "Enter") {
      if (game.state === "gameover") {
        game.restart();
      }
    } else {
      game.jump();
    }
  });

  window.addEventListener("keyup", (event) => {
    if (event.code === "ArrowDown") {
      game.setDucking(false);
    } else if (event.code === "Space" || event.code === "ArrowUp") {
      game.endJump();
    }
  });

  window.addEventListener("blur", () => game.setDucking(false));

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    game.jump();
  });

  window.addEventListener("pointerup", () => {
    game.setDucking(false);
    game.endJump();
  });
}
