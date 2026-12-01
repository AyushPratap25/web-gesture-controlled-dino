export async function startCamera(videoElement) {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                width: { ideal: 640 },
                height: { ideal: 480 },
                facingMode: "user"
            },
            audio: false
        });

        videoElement.srcObject = stream;

        await videoElement.play();

        return stream;

    } catch (error) {
        console.error("Camera access failed:", error);
        throw error;
    }
}
