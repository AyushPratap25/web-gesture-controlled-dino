import { startCamera } from "./camera.js"
import {
    createGestureRecognizer,
    recognizeGesture
} from "./gesture.js"

// Start the complete vision system 
export async function startVision(videoElement, onGestureUpdate){

    // Start the webcam 
    const stream = await startCamera(videoElement);

    let recognizer;

    try {
        // Initialize MediaPipe 
        recognizer = await createGestureRecognizer();
    } catch (error) {
        // Release the webcam if MediaPipe initialization fails
        stream.getTracks().forEach(track => track.stop());
        throw error;
    }

    // Store the latest recognized gesture 
    let latestGesture = null;

    // Track the last processed video frame 
    let lastVideoTime = -1

    // Control the processing loop 
    let running = true;
    let animationFrameId;

    // Continuously process webcam frames 
    function processFrame() {

        if (!running) return;

        // Process only when video data is available and a new frame has arrived
        if (
            videoElement.readyState >= 2 && 
            // Note: requestAnimationFrame() can execute more frequently than the webcam produces new frames.
            // This condition ensures that we don't process the same video frame repeatedly.
            videoElement.currentTime !== lastVideoTime
        ) {
            // Update the timestamp of the last processed frame 
            lastVideoTime = videoElement.currentTime;

            // Recognize the gesture in the current frame 
            // latestGesture = recognizeGesture(
            //     recognizer,
            //     videoElement,
            //     performance.now()
            // );

            // Notify the calling module about the latest gesture
            // if (onGestureUpdate) {
            //     onGestureUpdate(latestGesture);
            // }

            const result = recognizeGesture(
                recognizer,
                videoElement,
                performance.now()
            );

            latestGesture = result.gesture;

            // Notify the calling module
            if (onGestureUpdate) {
                onGestureUpdate(result);
            }
        
        }

        // Schedule the next frame 
        animationFrameId = requestAnimationFrame(processFrame);
    }

    // Start the processing loop 
    animationFrameId = requestAnimationFrame(processFrame);

    // Return controls to the calling module 
    return {
        // Access the latest recognized gesture 
        getLatestGesture: () => latestGesture,

        // Stop vision processing and release resources 
        stop: () => {
            running = false;
            cancelAnimationFrame(animationFrameId);
            recognizer.close()
            stream.getTracks().forEach(track => track.stop());
        }
    };
}


