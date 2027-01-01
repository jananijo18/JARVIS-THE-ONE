const button = document.querySelector("button");
const status = document.querySelector("h2");
const outputBox = document.getElementById("jarvis-output");

let typingTimer = null;

function speak(message) {
    // 1. Display text with typewriter effect
    if (outputBox) {
        clearInterval(typingTimer);
        outputBox.textContent = "";
        let i = 0;
        typingTimer = setInterval(() => {
            if (i < message.length) {
                outputBox.textContent += message.charAt(i);
                outputBox.scrollTop = outputBox.scrollHeight;
                i++;
            } else {
                clearInterval(typingTimer);
            }
        }, 30);
    }

    // 2. Speak aloud with your en-IN settings
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 0.95;
    speech.pitch = 1;

    speech.onend = () => {
        status.textContent = "System Standby";
    };

    window.speechSynthesis.speak(speech);
}

async function askJarvis(message) {
    status.textContent = "JARVIS is thinking...";
    if (outputBox) {
        outputBox.textContent = `You: "${message}"\nThinking...`;
    }

    try {
        const response = await fetch(
            "https://jarvis-brain.jananigomathi83.workers.dev",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ message })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Request failed");
        }

        speak(data.answer || "I received an empty response.");

    } catch (error) {
        status.textContent = "System Standby";
        speak("Sorry, I couldn't connect to my AI brain.");
        console.error(error);
    }
}

button.addEventListener("click", function () {
    status.textContent = "Listening...";

    const recognition = new (
        window.SpeechRecognition ||
        window.webkitSpeechRecognition
    )();

    recognition.lang = "en-IN";

    recognition.onresult = async function (event) {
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
            await askJarvis(command);
        }
    };

    recognition.onerror = function () {
        status.textContent = "System Standby";
        speak("Sorry, I could not hear you. Please try again.");
    };

    recognition.start();
});
