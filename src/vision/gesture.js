import {
    FilesetResolver, 
    GestureRecognizer
} from "@mediapipe/tasks-vision";

// Initialize MediaPipe Gesture Recognizer 
export async function createGestureRecognizer() {
    
    // Load the MediaPipe WASM files 
    const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm"
    );

    // Create the gesture recognizer 
    const recognizer = await GestureRecognizer.createFromOptions(vision, {
        baseOptions: {
            modelAssetPath: `${import.meta.env.BASE_URL}models/gesture_recognizer.task`,
            delegate: "GPU",
        },
        runningMode: "VIDEO",
        numHands: 1
    });

    return recognizer
}

// Recognize gesture from the current video frame
export function recognizeGesture(recognizer, video, timestamp){
    // Note: This accepts a video source directly, we don't need to extract individual frames.
    const result = recognizer.recognizeForVideo(
        video, // video element
        timestamp
    );

    // Extract the first recognized gesture 
    const prediction = result.gestures[0]?.[0];

    return {
        gesture: prediction?.categoryName ?? null,
        confidence: prediction?.score ?? null
    }

    // return prediction?.categoryName ?? null;
}