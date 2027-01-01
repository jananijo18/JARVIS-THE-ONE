const button = document.querySelector("button");
const status = document.querySelector("h2");

function speak(message) {
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 0.95;
    speech.pitch = 1;

    window.speechSynthesis.speak(speech);
}
async function askJarvis(message) {
  status.textContent = "JARVIS is thinking...";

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

    speak(data.answer);

  } catch (error) {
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
    askJarvis(command);
}

        status.textContent = "System Standby";
    };

    recognition.onerror = function () {
        status.textContent = "System Standby";
        speak("Sorry, I could not hear you. Please try again.");
    };

    recognition.start();
});
