# Web-Based Dino Gesture Controller

Control a browser-based T-Rex runner with hand gestures using your webcam. The project uses **MediaPipe Gesture Recognizer** to detect a closed fist and trigger the Dino's jump.

## Live Demo

[**Launch Web Application ↗**](https://ayushpratap25.github.io/web-gesture-controlled-dino/)


## Preview

![Application interface preview](docs/images/application-preview.png)

*This capture shows the application layout. The webcam feed was unavailable when the screenshot was taken; allow camera access when running the project to see the live feed and gesture results.*

## Features

- Real-time, single-hand gesture recognition through the webcam.
- `Closed_Fist` triggers the Dino's jump.
- Detected gesture and prediction confidence are displayed on screen.
- Keyboard and pointer controls are available as alternatives.

## How It Works

```mermaid
flowchart TD
    A[Webcam] --> B[camera.js: capture video]
    B --> C[vision.js: process new frames]
    C --> D[gesture.js: MediaPipe recognition]
    D --> E[Gesture label and confidence]
    E --> F[main.js: pass prediction]
    F --> G[gestureController.js: map gesture to action]
    G --> H[game.js: run game action]
```

# Source Files

- **`main.js`** initializes the game, connects the gesture controller, starts the vision system, and updates the on-screen gesture and confidence display.
- **`camera.js`** requests webcam access, attaches the video stream to the page, and starts video playback.
- **`gesture.js`** loads the MediaPipe Gesture Recognizer and runs recognition on a video frame, returning the predicted gesture and its confidence score.
- **`vision.js`** coordinates the camera and recognizer, processes each new available video frame, and forwards recognition results to `main.js`.
- **`gestureController.js`** maps `Closed_Fist` to a jump. When a non-`Closed_Fist` result is received, it applies the game's jump-release behavior and resets the controller so a later fist detection can trigger another jump.

## Processing Flow

`main.js` starts the vision system → `vision.js` starts the webcam through `camera.js` and creates the recognizer through `gesture.js` → `vision.js` passes each new video frame to the recognizer → the prediction (gesture and confidence) is returned to `main.js` → `main.js` updates the status display and passes the gesture to `gestureController.js` → the controller calls the appropriate game action.


## MediaPipe Gesture Recognizer

The project uses Google's pretrained **Gesture Recognizer** task bundle (`public/models/gesture_recognizer.task`) through the `@mediapipe/tasks-vision` package. The bundle combines:

- **Hand landmark model:** detects hand geometry and estimates 21 3D landmarks for each detected hand.
- **Gesture classification model:** uses the hand geometry to classify the pose into a gesture category.

The recognizer can return gesture categories, confidence scores, handedness, and hand landmarks. This project currently reads the top gesture category and its confidence score; it does not use or display the landmark coordinates directly. Recognition is configured for one hand, and only `Closed_Fist` is currently connected to a game action.

The built-in classifier supports several common gestures, as shown in Google's documentation:

![MediaPipe built-in gesture categories](docs/images/mediapipe-gesture-categories.png)

*Image reference: [Google MediaPipe Gesture Recognizer documentation](https://developers.google.com/edge/mediapipe/solutions/vision/gesture_recognizer?tab=Web). This project currently uses only `Closed_Fist` for jumping.*

For model details and the full API reference, see the [official MediaPipe Gesture Recognizer guide](https://developers.google.com/edge/mediapipe/solutions/vision/gesture_recognizer?tab=Web).

## Project Structure

```text
web-based-dino-gesture-controller/
├── docs/
│   ├── images/
│   │   ├── application-preview.png
│   │   └── mediapipe-gesture-categories.png
│   └── implementation-notes.md
├── public/
│   ├── assets/chromium/
│   │   ├── sounds/                 # Dino sound effects
│   │   └── sprites/                # Dino sprite sheets
│   └── models/
│       └── gesture_recognizer.task # Pretrained MediaPipe task bundle
├── src/
│   ├── assets/                    # Supporting static assets
│   ├── game/
│   │   ├── game.js                 # Canvas game and gameplay logic
│   │   ├── input.js                # Keyboard and pointer controls
│   │   └── style.css               # Game styling
│   ├── styles/
│   │   └── app.css                 # Page and gesture-status styling
│   ├── vision/
│   │   ├── camera.js               # Webcam access
│   │   ├── gesture.js              # MediaPipe setup and prediction
│   │   └── vision.js               # Video-frame processing loop
│   ├── gestureController.js        # Connects gestures to game actions
│   └── main.js                     # Application entry point
├── .gitignore
├── index.html
├── package.json
└── package-lock.json
```

## Run Locally

**Requirements:** Node.js, npm, a webcam, and a modern browser with camera access enabled.

```bash
npm install
npm run dev
```

Open the local URL shown by Vite and grant camera permission when prompted.

To create and preview a production build:

```bash
npm run build
npm run preview
```

## Controls

| Input | Action |
|---|---|
| Closed fist | Initiate a jump |
| Any non-closed-fist result | End the current jump and rearm gesture control |

Gesture-based ducking is not implemented yet, use the Down Arrow key for ducking.

### Physical controls are also available:

| Input | Action |
|---|---|
| Space / Up Arrow | Jump |
| Down Arrow | Duck |
| Enter | Restart after game over |
| Click or tap the game canvas | Jump |


## Game Reference

The runner is a simplified canvas game built for this project, inspired by Chromium's original Dino game. It reuses selected gameplay and physics values, along with Chromium Dino sprite and sound assets; the implementation keeps only the features needed for this project.

- [Chromium Dino game source](https://chromium.googlesource.com/chromium/src/+/main/components/neterror/resources/dino_game/)
- [Chromium BSD 3-Clause licence](https://chromium.googlesource.com/chromium/src/+/main/LICENSE)

## Further Reading

- [MediaPipe Gesture Recognizer documentation](https://developers.google.com/edge/mediapipe/solutions/vision/gesture_recognizer?tab=Web)
- [MediaPipe Tasks Vision JavaScript package](https://www.npmjs.com/package/@mediapipe/tasks-vision)
- [Implementation notes](docs/implementation-notes.md)
