const button = document.querySelector("button");
const status = document.querySelector("h2");

function speak(message) {
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 0.95;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
}

button.addEventListener("click", function () {
    status.textContent = "Listening...";

    const recognition = new (
        window.SpeechRecognition ||
        window.webkitSpeechRecognition
    )();

    recognition.lang = "en-IN";

    recognition.onresult = function (event) {
        const command = event.results[0][0].transcript.toLowerCase();

        status.textContent = "Processing...";

        if (command.includes("hello")) {
            speak("Hello! How can I help you?");
        }
        else if (command.includes("your name")) {
            speak("I am Jarvis, your personal assistant.");
        }
        else if (command.includes("time")) {
            speak("The current time is " + new Date().toLocaleTimeString());
        }
        else if (command.includes("date")) {
            speak("Today's date is " + new Date().toDateString());
        }
        else if (command.includes("thank you")) {
            speak("You're welcome. Always happy to help.");
        }
        else {
            speak("Sorry, I don't understand that command yet.");
        }

        status.textContent = "System Standby";
    };

    recognition.onerror = function () {
        status.textContent = "System Standby";
        speak("Sorry, I could not hear you. Please try again.");
    };

    recognition.start();
});
