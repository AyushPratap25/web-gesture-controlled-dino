export function attachGestureController(game){

    // Track whether the jump action is currently active 
    let jumpPressed = false;

    // Receive the latest gesture prediction 
    function handleGesture(gesture){

        // Closed fist: press and hold jump 
        if (gesture === "Closed_Fist"){
            
            if (!jumpPressed) {
                game.jump();
                jumpPressed = true;
            }
        } else {
            // Release jump when the fist is no longer detected
            if (jumpPressed) {
                game.endJump();
                jumpPressed = false;
            }
        } // state based input handling 
    } 

    return {
        handleGesture
    };
}