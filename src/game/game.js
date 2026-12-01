// -----------------------------------------------------------------------------
// Game settings and sprite data
// -----------------------------------------------------------------------------
// Canvas dimensions and timing values used in the game.
// Width and height of the game canvas measured in pixels
const WIDTH = 600;
const HEIGHT = 150;
const FPS = 60;
const FRAME_TIME = 1000 / FPS;
const GROUND_Y = HEIGHT - 47 - 10;
const HORIZON_Y = 127;

// General gameplay settings: speed, acceleration, and day/night timing.
const GAME_CONFIG = {
    // Ammount added to the game speed as the game progresses.
    acceleration: 0.001,
    // Starting speed of the game.
    initialSpeed: 6,
    // Max speed the game can reach.
    maxSpeed: 13,
    // Score threshold at which day/night effect is triggered.
    invertDistance: 700,
    // Duration of the night effect in ms.
    invertFadeDuration: 12000,
};

// Night mode configuration 
// Horizontal positions of different moon phases in the sprite sheet.
// Each number represents the starting X-coordinate of a moon image.
const NIGHT_PHASES = [140, 120, 100, 60, 40, 20, 0];
// Controls how quickly the night effect fades in and out per update frame.
const NIGHT_FADE_SPEED = 0.035;

// Dino physics configuration 
const TREX_CONFIG = {
    // Downward acceleration applied while jumping
    gravity: 0.6,
    initialJumpVelocity: -10,
    dropVelocity: -5,
    minimumJumpHeight: 30,
    maximumJumpHeight: 30,
    speedDropCoefficient: 3,
};

// Sprite-sheet coordinates
// Each entry describes where a game graphic is located inside the sprite sheet.
// x and y          = starting position of the sprite inside the image.
// width and height = dimensions of the sprite.
// hdpiOffsetX      = adjustment used when drawing high-resolution sprites.
// hdpiOffsetY      = vertical adjustment used for high-resolution sprites.
const SPRITES = {
    dino: { x: 848, y: 2, width: 44, height: 47, hdpiOffsetX: -18 },
    smallCactus: { x: 228, y: 2, width: 17, height: 35, hdpiOffsetX: -10 },
    largeCactus: { x: 332, y: 2, width: 25, height: 50, hdpiOffsetX: -12 },
    bird: { x: 134, y: 2, width: 46, height: 40, hdpiOffsetX: -8 },
    cloud: { x: 86, y: 2, width: 46, height: 14, hdpiOffsetX: -6 },
    moon: { x: 484, y: 2, width: 20, height: 40, hdpiOffsetX: -14 },
    stars: { x: 645, y: 2, size: 9, hdpiOffsetX: -14 },
    score: { x: 655, y: 2, width: 10, height: 13, hdpiOffsetX: -16 },
    ground: { x: 2, y: 52, width: 600, height: 12 },
    restart: {
        x: 2,
        y: 68,
        width: 36,
        height: 32,
        hdpiOffsetX: -2,
        hdpiOffsetY: -6,
    },
};

// Collision detection hitboxes
// A hitbox is an invisible rectangle used to detect whether two game objects
// have collided.
//
// The visible Dino image is not a perfect rectangle. Therefore, we use
// multiple smaller rectangles to approximate its actual shape.
//
// Each rectangle has:
// x      = horizontal position relative to the Dino.
// y      = vertical position relative to the Dino.
// width  = rectangle width.
// height = rectangle height.
const TREX_BOXES = [
    { x: 22, y: 0, width: 17, height: 16 },
    { x: 1, y: 18, width: 30, height: 9 },
    { x: 10, y: 35, width: 14, height: 8 },
    { x: 1, y: 24, width: 29, height: 5 },
    { x: 5, y: 30, width: 21, height: 4 },
    { x: 9, y: 34, width: 15, height: 4 },
];

// Note: when the dino ducks, its shape changes.
// A single, wider hitbox is used while the dino is ducking
const DUCK_BOX = [{ x: 1, y: 18, width: 55, height: 25 }];

// Seperate hitboxes describe the shapes of small and large cacti
const CACTUS_BOXES = {
    small: [
        { x: 0, y: 7, width: 5, height: 27 },
        { x: 4, y: 0, width: 6, height: 34 },
        { x: 10, y: 4, width: 7, height: 14 },
    ],
    large: [
        { x: 0, y: 12, width: 7, height: 38 },
        { x: 8, y: 0, width: 7, height: 49 },
        { x: 13, y: 10, width: 10, height: 38 },
    ],
};

// Multiple rectangles approximate the bird's shape for collision checks.
const BIRD_BOXES = [
    { x: 15, y: 15, width: 16, height: 5 },
    { x: 18, y: 21, width: 24, height: 6 },
    { x: 2, y: 14, width: 4, height: 3 },
    { x: 6, y: 10, width: 4, height: 7 },
    { x: 10, y: 8, width: 6, height: 9 },
];

// Main game engine
export class DinoGame {
    // Set up the canvas, load the chromium assets, and start the game loop.
    constructor(canvas, ui) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        if (!this.ctx) {
            throw new Error("Canvas 2D rendering is unavailable.");
        }

        this.ui = ui;
        this.ctx.imageSmoothingEnabled = false;
        this.image = new Image();
        // Use the high-resolution sprite sheet on high-density displays.
        this.spriteScale = window.devicePixelRatio > 1 ? 2 : 1;
        this.image.src =
            this.spriteScale === 2
                ? "assets/chromium/sprites/200-offline-sprite.png"
                : "assets/chromium/sprites/100-offline-sprite.png";

        // Keep the canvas sharp on high-DPI screens without changing its CSS size.
        const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
        this.canvas.width = WIDTH * pixelRatio;
        this.canvas.height = HEIGHT * pixelRatio;
        this.ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

        // Store the game's sound effects as Audio objects for jumping, collisions, and scoring.
        this.sounds = {
            jump: new Audio("assets/chromium/sounds/button-press.mp3"),
            hit: new Audio("assets/chromium/sounds/hit.mp3"),
            score: new Audio("assets/chromium/sounds/score-reached.mp3"),
        };
        // Preload all sound effects so they are ready to play when needed.
        for (const sound of Object.values(this.sounds)) {
            sound.preload = "auto";
        }

        this.highScore = this.readHighScore();
        this.clouds = [];
        this.lastFrameTime = 0;
        this.resetState();
        this.image.addEventListener(
            "load",
            () => {
                this.ready = true;
                this.render();
            },
            { once: true },
        );
        this.image.addEventListener(
            "error",
            () => {
                this.ui.status.textContent =
                    "The original Chromium sprite sheet could not be loaded.";
            },
            { once: true },
        );
        this.loop = this.loop.bind(this);
        requestAnimationFrame(this.loop);
    }

    // Reset gameplay values and return the game to its ready state.
    resetState() {
        this.state = "ready";
        this.speed = GAME_CONFIG.initialSpeed;
        this.distance = 0;
        this.score = 0;
        this.lastMilestone = 0;
        this.spawnDistance = 0;
        this.nextGap = 240;
        this.groundOffset = 0;
        this.animationTime = 0;
        this.jumpVelocity = 0;
        this.reachedMinHeight = false;
        this.playerY = GROUND_Y;
        this.jumping = false;
        this.ducking = false;
        this.duckInput = false;
        this.speedDrop = false;
        this.nightTimer = 0;
        this.nextNightScore = GAME_CONFIG.invertDistance;
        this.nightAmount = 0;
        this.nightTarget = 0;
        this.nightPhase = 0;
        this.nightMoonX = 0;
        this.nightStars = this.createNightStars();
        this.drawNightStars = false;
        this.clouds = [
            { x: 150, y: 35 },
            { x: 420, y: 62 },
        ];
        this.obstacles = [];
        this.updateUi();
    }

    // Load the saved high score from the browser storage.
    readHighScore() {
        try {
            return Math.max(
                0,
                Number(window.localStorage.getItem("trex-high-score")) || 0,
            );
        } catch (error) {
            console.warn(
                "High scores are unavailable because browser storage is blocked.",
                error,
            );
            return 0;
        }
    }

    // Save the current high score to make it available next time.
    saveHighScore() {
        try {
            window.localStorage.setItem("trex-high-score", String(this.highScore));
        } catch (error) {
            console.warn("Could not save the high score to browser storage.", error);
        }
    }

    // Play one of the game's sound effects.
    playSound(name) {
        const audio = this.sounds[name];
        if (!audio) {
            return;
        }
        audio.currentTime = 0;
        const playback = audio.play();
        if (playback) {
            playback.catch((error) => {
                if (error.name !== "NotAllowedError") {
                    console.warn(`Could not play the ${name} sound.`, error);
                }
            });
        }
    }

    // Start the game if needed, then make the dino jump.
    jump() {
        if (!this.ready) {
            return;
        }
        if (this.state === "gameover") {
            this.restart();
        } else if (this.state === "ready") {
            this.state = "running";
            this.ui.instructions.hidden = true;
            this.ui.status.textContent = "Game started.";
        }
        if (this.state !== "running" || this.jumping) {
            return;
        }

        this.jumping = true;
        this.ducking = false;
        this.speedDrop = false;
        this.reachedMinHeight = false;
        this.jumpVelocity = TREX_CONFIG.initialJumpVelocity - this.speed / 10;
        this.playSound("jump");
    }

    // Limit the jump when the player releases the jump key.
    endJump() {
        if (this.reachedMinHeight && this.jumpVelocity < TREX_CONFIG.dropVelocity) {
            this.jumpVelocity = TREX_CONFIG.dropVelocity;
        }
    }

    // Handle ducking and the faster downward movement during a jump.
    setDucking(ducking) {
        if (ducking && this.state === "ready") {
            this.jump();
        }
        this.duckInput = Boolean(ducking);
        if (ducking && this.state === "running" && this.jumping) {
            this.speedDrop = true;
            this.jumpVelocity = 1;
        }
        this.ducking = Boolean(
            ducking && this.state === "running" && !this.jumping,
        );
    }

    // Restart the game and immediately start a new run.
    restart() {
        this.resetState();
        if (this.ready) {
            this.state = "running";
            this.ui.instructions.hidden = true;
            this.ui.restart.style.display = "none";
            this.ui.status.textContent = "Game restarted.";
            this.render();
        }
    }

    // Stop the run, save a new high score, and show the result UI.
    endGame() {
        if (this.state !== "running") {
            return;
        }
        this.state = "gameover";
        this.jumping = false;
        this.ducking = false;
        if (this.score > this.highScore) {
            this.highScore = this.score;
            this.saveHighScore();
        }
        this.playSound("hit");
        this.ui.restart.style.display = "block";
        this.ui.instructions.hidden = true;
        this.ui.status.textContent = `Game over. Score ${this.score}. High score ${this.highScore}.`;
    }

    // Show the initial instructions and hide the restart button.
    updateUi() {
        this.ui.restart.style.display = "none";
        this.ui.instructions.hidden = false;
        this.ui.instructions.textContent = "Press Space to play";
        this.ui.status.textContent = "Ready. Press Space or Up Arrow to play.";
    }

    // Update the game once per animation frame.
    update(deltaTime) {
        // Convert elapsed time to 60-FPS frame units so movement stays consistent.
        const frames = deltaTime / FRAME_TIME;
        this.animationTime += deltaTime;

        if (this.state === "running") {
            this.updateRunningGame(deltaTime, frames);
        }

        this.updateNightMode(deltaTime);
    }

    // Update movement, score, obstacles, and difficulty while the game is active.
    updateRunningGame(deltaTime, frames) {
        this.distance += this.speed * frames;
        this.spawnDistance += this.speed * frames;
        this.score = Math.round(Math.ceil(this.distance) * 0.025);
        this.groundOffset = (this.groundOffset + this.speed * frames) % WIDTH;

        this.updatePlayer(frames);
        this.updateObstacles(deltaTime, frames);
        this.updateClouds(frames);
        this.checkCollisions();
        this.updateMilestoneSound();
        this.updateGameSpeed();
    }

    // Apply the dinosaur's jump and landing physics.
    updatePlayer(frames) {
        if (!this.jumping) {
            return;
        }

        const dropMultiplier = this.speedDrop
            ? TREX_CONFIG.speedDropCoefficient
            : 1;

        this.playerY += Math.round(this.jumpVelocity * dropMultiplier * frames);
        this.jumpVelocity += TREX_CONFIG.gravity * frames;

        if (
            this.playerY < GROUND_Y - TREX_CONFIG.minimumJumpHeight ||
            this.speedDrop
        ) {
            this.reachedMinHeight = true;
        }

        if (this.playerY < TREX_CONFIG.maximumJumpHeight || this.speedDrop) {
            this.endJump();
        }

        if (this.playerY > GROUND_Y) {
            this.playerY = GROUND_Y;
            this.jumping = false;
            this.jumpVelocity = 0;
            this.reachedMinHeight = false;

            const landedFromSpeedDrop = this.speedDrop;
            this.speedDrop = false;
            this.ducking = landedFromSpeedDrop && this.duckInput;
        }
    }

    // Play the score sound once at each 100-point milestone.
    updateMilestoneSound() {
        if (
            this.score >= 100 &&
            this.score % 100 === 0 &&
            this.score !== this.lastMilestone
        ) {
            this.lastMilestone = this.score;
            this.playSound("score");
        }
    }

    // Gradually increase the running speed up to the configured maximum.
    updateGameSpeed() {
        if (this.state === "running" && this.speed < GAME_CONFIG.maxSpeed) {
            this.speed = Math.min(
                GAME_CONFIG.maxSpeed,
                this.speed + GAME_CONFIG.acceleration,
            );
        }
    }

    // Handle the timed day/night effect.
    updateNightMode(deltaTime) {
        if (this.state === "running" && this.score >= this.nextNightScore) {
            this.nextNightScore += GAME_CONFIG.invertDistance;
            this.nightTimer = GAME_CONFIG.invertFadeDuration;
        }

        this.nightTimer = Math.max(0, this.nightTimer - deltaTime);
        this.nightTarget = this.nightTimer > 0 ? 1 : 0;

        if (this.nightTarget && this.nightAmount === 0) {
            this.nightPhase = (this.nightPhase + 1) % NIGHT_PHASES.length;
        }

        if (this.nightTarget && (this.nightAmount < 1 || this.nightAmount === 0)) {
            this.nightAmount = Math.min(1, this.nightAmount + NIGHT_FADE_SPEED);
        } else if (this.nightAmount > 0) {
            this.nightAmount = Math.max(0, this.nightAmount - NIGHT_FADE_SPEED);
        }

        if (this.nightAmount > 0) {
            this.nightMoonX = this.nightMoonX < -20 ? WIDTH : this.nightMoonX - 0.25;

            if (this.drawNightStars) {
                for (const star of this.nightStars) {
                    star.x = star.x < -20 ? WIDTH : star.x - 0.3;
                }
            }
        } else {
            this.nightAmount = 0;
            this.nightStars = this.createNightStars();
        }

        this.drawNightStars = true;
    }

    // Create the two star positions used by the night sky.
    createNightStars() {
        const segmentSize = Math.round(WIDTH / 2);
        return Array.from({ length: 2 }, (_, index) => ({
            x: Math.floor(segmentSize * index + Math.random() * segmentSize),
            y: Math.floor(Math.random() * 71),
            sourceY: SPRITES.stars.y + SPRITES.stars.size * index,
        }));
    }

    // Move obstacles, animate birds, remove old obstacles, and spawn new ones.
    updateObstacles(deltaTime, frames) {
        for (const obstacle of this.obstacles) {
            obstacle.x -= (this.speed + (obstacle.speedOffset || 0)) * frames;

            if (obstacle.type === "bird") {
                obstacle.animation += deltaTime;
                if (obstacle.animation >= 1000 / 6) {
                    obstacle.animation %= 1000 / 6;
                    obstacle.frame = 1 - obstacle.frame;
                }
            }
        }

        this.obstacles = this.obstacles.filter(
            (obstacle) => obstacle.x + obstacle.width > 0,
        );

        if (this.spawnDistance >= this.nextGap) {
            this.spawnObstacle();
        }
    }

    // Choose and create the next cactus or bird obstacles.
    spawnObstacle() {
        this.spawnDistance = 0;
        const canFly = this.speed >= 8.5;
        const isBird = canFly && Math.random() < 0.22;
        if (isBird) {
            const heights = [100, 75, 50];
            this.obstacles.push({
                type: "bird",
                x: WIDTH,
                y: heights[Math.floor(Math.random() * heights.length)],
                width: 46,
                height: 40,
                frame: 0,
                animation: 0,
                speedOffset: Math.random() > 0.5 ? 0.8 : -0.8,
            });
        } else {
            const large = Math.random() < 0.42;
            const size = large ? SPRITES.largeCactus : SPRITES.smallCactus;
            const multipleSpeed = large ? 7 : 4;
            const count =
                this.speed > multipleSpeed ? 1 + Math.floor(Math.random() * 3) : 1;
            this.obstacles.push({
                type: large ? "largeCactus" : "smallCactus",
                x: WIDTH,
                y: large ? 90 : 105,
                width: size.width * count,
                height: size.height,
                count,
            });
        }

        const obstacle = this.obstacles[this.obstacles.length - 1];
        const minGap =
            obstacle.width * this.speed +
            (obstacle.type === "bird" ? 150 : 120) * 0.6;
        this.nextGap = minGap * (1 + Math.random() * 0.5);
    }

    // Move clouds across the background and occasionally add new ones.
    updateClouds(frames) {
        for (const cloud of this.clouds) {
            cloud.x -= 0.2 * frames;
        }
        this.clouds = this.clouds.filter((cloud) => cloud.x > -SPRITES.cloud.width);
        if (this.clouds.length < 6 && Math.random() < 0.004 * frames) {
            this.clouds.push({
                x: WIDTH + 20,
                y: 25 + Math.random() * 65,
            });
        }
    }

    // Compare the dino and obstacle hitboxes to detect a collision.
    checkCollisions() {
        if (this.state !== "running") {
            return;
        }
        // Use the shorted ducking hitbox when the dino is crouched.
        const playerBoxes = this.ducking ? DUCK_BOX : TREX_BOXES;
        for (const obstacle of this.obstacles) {
            let obstacleBoxes =
                obstacle.type === "bird"
                    ? BIRD_BOXES
                    : CACTUS_BOXES[obstacle.type === "largeCactus" ? "large" : "small"];
            if (obstacle.count > 1) {
                const [left, middle, right] = obstacleBoxes;
                obstacleBoxes = [
                    left,
                    { ...middle, width: obstacle.width - left.width - right.width },
                    { ...right, x: obstacle.width - right.width },
                ];
            }

            for (const playerBox of playerBoxes) {
                const player = {
                    x: 50 + playerBox.x,
                    y: this.playerY + playerBox.y,
                    width: playerBox.width,
                    height: playerBox.height,
                };

                for (const obstacleBox of obstacleBoxes) {
                    const target = {
                        x: obstacle.x + obstacleBox.x,
                        y: obstacle.y + obstacleBox.y,
                        width: obstacleBox.width,
                        height: obstacleBox.height,
                    };
                    if (this.intersects(player, target)) {
                        this.endGame();
                        return;
                    }
                }
            }
        }
    }

    // Return true when two rectangular hitboxes overlap.
    intersects(a, b) {
        return (
            a.x < b.x + b.width &&
            a.x + a.width > b.x &&
            a.y < b.y + b.height &&
            a.y + a.height > b.y
        );
    }

    // Draw one section of the shared Chromium sprite sheet.
    drawSprite(
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        x,
        y,
        width,
        height,
        alpha = 1,
        hdpiOffsetX = 0,
        hdpiOffsetY = -2,
    ) {
        // Convert sprite-sheet coordinates for the selected resolution.
        const scale = this.spriteScale;
        const sx = sourceX * scale + (scale === 2 ? hdpiOffsetX : 0);
        const sy = sourceY * scale + (scale === 2 ? hdpiOffsetY : 0);
        const sw = sourceWidth * scale;
        const sh = sourceHeight * scale;
        const ctx = this.ctx;

        ctx.save();
        // Draw the normal sprite first, then blend in its inverted night version.
        ctx.globalAlpha = alpha * (1 - this.nightAmount);
        ctx.filter = "none";
        ctx.drawImage(this.image, sx, sy, sw, sh, x, y, width, height);
        if (this.nightAmount > 0) {
            ctx.globalAlpha = alpha * this.nightAmount;
            ctx.filter = "invert(1) brightness(2)";
            ctx.drawImage(this.image, sx, sy, sw, sh, x, y, width, height);
        }
        ctx.restore();
    }

    // Choose the correct dino sprite for its current animation state.
    drawDinosaur() {
        let frameX = 0;
        let width = 44;
        let height = 47;

        if (this.state === "gameover") {
            frameX = 220;
        } else if (this.ducking && !this.jumping) {
            width = 59;
            frameX = Math.floor(this.animationTime / 125) % 2 === 0 ? 264 : 323;
        } else if (this.jumping) {
            frameX = 0;
        } else if (this.state === "ready") {
            frameX = this.animationTime % 5000 < 180 ? 44 : 0;
        } else {
            frameX =
                Math.floor(this.animationTime / (1000 / 12)) % 2 === 0 ? 88 : 132;
        }

        this.drawSprite(
            SPRITES.dino.x + frameX,
            SPRITES.dino.y,
            width,
            height,
            50,
            this.playerY,
            width,
            height,
            1,
            SPRITES.dino.hdpiOffsetX,
        );
    }

    // Draw a bird or cactus using the matching sprite.
    drawObstacle(obstacle) {
        if (obstacle.type === "bird") {
            this.drawSprite(
                SPRITES.bird.x + obstacle.frame * SPRITES.bird.width,
                SPRITES.bird.y,
                SPRITES.bird.width,
                SPRITES.bird.height,
                obstacle.x,
                obstacle.y,
                SPRITES.bird.width,
                SPRITES.bird.height,
                1,
                SPRITES.bird.hdpiOffsetX,
            );
            return;
        }

        const sprite =
            obstacle.type === "largeCactus"
                ? SPRITES.largeCactus
                : SPRITES.smallCactus;
        const sourceX =
            sprite.x + sprite.width * obstacle.count * 0.5 * (obstacle.count - 1);
        this.drawSprite(
            sourceX,
            sprite.y,
            obstacle.width,
            obstacle.height,
            obstacle.x,
            obstacle.y,
            obstacle.width,
            obstacle.height,
            1,
            sprite.hdpiOffsetX,
        );
    }

    // Draw the two scrolling ground sections seamlessly
    drawGround() {
        const offset = this.groundOffset;
        const firstX = -offset;
        const secondX = WIDTH - offset;
        const firstSource =
            Math.floor(this.distance / WIDTH) % 2 === 0
                ? SPRITES.ground.x
                : SPRITES.ground.x + SPRITES.ground.width;
        const secondSource =
            firstSource === SPRITES.ground.x
                ? SPRITES.ground.x + SPRITES.ground.width
                : SPRITES.ground.x;
        this.drawSprite(
            firstSource,
            SPRITES.ground.y,
            WIDTH,
            SPRITES.ground.height,
            firstX,
            HORIZON_Y,
            WIDTH,
            SPRITES.ground.height,
            1,
            0,
            0,
        );
        this.drawSprite(
            secondSource,
            SPRITES.ground.y,
            WIDTH,
            SPRITES.ground.height,
            secondX,
            HORIZON_Y,
            WIDTH,
            SPRITES.ground.height,
            1,
            0,
            0,
        );
    }

    // Draw the current score and saved high score.
    drawScore() {
        const units = Math.max(
            5,
            String(this.score).length,
            String(this.highScore).length,
        );
        const scoreText = String(this.score).padStart(units, "0");
        const highText = `HI ${String(this.highScore).padStart(units, "0")}`;
        const scoreX = WIDTH - 11 * (units + 1);
        this.drawGlyphs(highText, scoreX - units * 20);
        this.drawGlyphs(scoreText, scoreX);
    }

    // Draw score characters from the number sprites in the sprite sheet.
    drawGlyphs(text, x) {
        for (let i = 0; i < text.length; i += 1) {
            const char = text[i];
            if (char === " ") {
                continue;
            }
            const glyph = char === "H" ? 10 : char === "I" ? 11 : Number(char);
            this.drawSprite(
                SPRITES.score.x + glyph * SPRITES.score.width,
                SPRITES.score.y,
                SPRITES.score.width,
                SPRITES.score.height,
                x + i * 11,
                5,
                SPRITES.score.width,
                SPRITES.score.height,
                1,
                SPRITES.score.hdpiOffsetX,
            );
        }
    }

    // Draw the moon and stars while the night effect is visible.
    drawNightSky() {
        if (this.nightAmount <= 0.01) {
            return;
        }
        const moonWidth = this.nightPhase === 3 ? 40 : SPRITES.moon.width;
        this.drawSprite(
            SPRITES.moon.x + NIGHT_PHASES[this.nightPhase],
            SPRITES.moon.y,
            moonWidth,
            SPRITES.moon.height,
            Math.round(this.nightMoonX),
            30,
            moonWidth,
            SPRITES.moon.height,
            this.nightAmount,
            SPRITES.moon.hdpiOffsetX,
        );
        if (this.drawNightStars) {
            for (const star of this.nightStars) {
                this.drawSprite(
                    SPRITES.stars.x,
                    star.sourceY,
                    SPRITES.stars.size,
                    SPRITES.stars.size,
                    Math.round(star.x),
                    star.y,
                    SPRITES.stars.size,
                    SPRITES.stars.size,
                    this.nightAmount,
                    SPRITES.stars.hdpiOffsetX,
                );
            }
        }
    }

    // Draw the complete game frame in canvas order.
    render() {
        if (!this.ready) {
            return;
        }
        const ctx = this.ctx;
        const shade = Math.round(255 - (255 - 83) * this.nightAmount);
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);

        this.drawNightSky();
        for (const cloud of this.clouds) {
            this.drawSprite(
                SPRITES.cloud.x,
                SPRITES.cloud.y,
                SPRITES.cloud.width,
                SPRITES.cloud.height,
                cloud.x,
                cloud.y,
                SPRITES.cloud.width,
                SPRITES.cloud.height,
                1,
                SPRITES.cloud.hdpiOffsetX,
            );
        }
        this.drawScore();
        this.drawGround();
        for (const obstacle of this.obstacles) {
            this.drawObstacle(obstacle);
        }
        this.drawDinosaur();

        if (this.state === "gameover") {
            this.drawSprite(
                SPRITES.score.x,
                SPRITES.score.y + 13,
                191,
                11,
                Math.round((WIDTH - 191) / 2),
                Math.round((HEIGHT - 25) / 3),
                191,
                11,
                1,
                SPRITES.score.hdpiOffsetX,
            );
            this.drawSprite(
                SPRITES.restart.x,
                SPRITES.restart.y,
                SPRITES.restart.width,
                SPRITES.restart.height,
                WIDTH / 2 - 18,
                80,
                SPRITES.restart.width,
                SPRITES.restart.height,
                1,
                SPRITES.restart.hdpiOffsetX,
                SPRITES.restart.hdpiOffsetY,
            );
        }
    }

    // Keep the game updating through the browser's animation-frame loop.
    loop(timestamp) {
        if (this.lastFrameTime === 0) {
            this.lastFrameTime = timestamp;
        }
        // Cap large frame gaps so returning to a background tab does not cause a jump.
        const deltaTime = Math.min(timestamp - this.lastFrameTime, 100);
        this.lastFrameTime = timestamp;
        this.update(deltaTime);
        this.render();
        requestAnimationFrame(this.loop);
    }
}
