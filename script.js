const button = document.querySelector("button");
const status = document.querySelector("h2");
const outputBox = document.getElementById("jarvis-output");

const WORKER_URL = "https://jarvis-brain.jananigomathi83.workers.dev";

let typingTimer = null;
const chatHistory = []; // memory lasts until the page is refreshed

function remember(userText, jarvisText) {
    chatHistory.push(
        { role: "user", text: userText },
        { role: "model", text: jarvisText }
    );
    // keep only the last 10 messages
    while (chatHistory.length > 10) chatHistory.shift();
}

function speak(message) {
    // 1. Display text with typewriter effect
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

    // 2. Speak aloud
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 0.95;
    speech.pitch = 1;

    speech.onstart = () => { status.textContent = "Speaking..."; };
    speech.onend = () => { status.textContent = "System Standby"; };

    window.speechSynthesis.speak(speech);
}

async function askJarvis(message) {
    status.textContent = "JARVIS is thinking...";
    clearInterval(typingTimer);
    outputBox.textContent = `You: "${message}"\nThinking...`;

    try {
        const response = await fetch(WORKER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message, history: chatHistory })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.details || data.error || "Request failed");
        }

        remember(message, data.answer);
        speak(data.answer);

    } catch (error) {
        console.error(error);
        speak("Sorry, I couldn't connect to my AI brain.");
    }
}

function reply(command, answer) {
    remember(command, answer);
    speak(answer);
}

button.addEventListener("click", function () {
    const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        speak("Voice input is not supported here. Please open me in Chrome.");
        return;
    }

    window.speechSynthesis.cancel();
    status.textContent = "Listening...";
    button.disabled = true;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-IN";

    recognition.onresult = function (event) {
        const command = event.results[0][0].transcript.toLowerCase().trim();
        status.textContent = "Processing...";

        if (/^(hello|hi)( jarvis)?$/.test(command)) {
            reply(command, "Hello! How can I help you?");
        } else if (/\bwhat('s| is) your name\b/.test(command)) {
            reply(command, "I am Jarvis, your personal assistant.");
        } else if (/\b(what time is it|what('s| is) the time)\b/.test(command)) {
            reply(command, "The current time is " + new Date().toLocaleTimeString("en-IN"));
        } else if (/\b(what('s| is) the date|today's date)\b/.test(command)) {
            reply(command, "Today's date is " + new Date().toDateString());
        } else if (/\bthank you\b/.test(command)) {
            reply(command, "You're welcome. Always happy to help.");
        } else {
            askJarvis(command);
        }
    };

    recognition.onerror = function () {
        speak("Sorry, I could not hear you. Please try again.");
    };

    recognition.onend = function () {
        button.disabled = false;
        if (status.textContent === "Listening...") {
            status.textContent = "System Standby";
        }
    };

    recognition.start();
});
    
