const WORKER_URL = "https://jarvis-brain.jananigomathi83.workers.dev";
const $ = id => document.getElementById(id);
const chat = $("chat"), input = $("input"), mic = $("mic"), form = $("form");
const sendButton = form.querySelector("[type=submit]");

let messages = [];
let busy = false;
try {
    messages = JSON.parse(localStorage.getItem("jarvis-chat")) || [];
} catch (e) {}

function save() {
    try {
        localStorage.setItem("jarvis-chat", JSON.stringify(messages.slice(-50)));
    } catch (e) {}
}

function bubble(role, text) {
    const div = document.createElement("div");
    div.className = "msg " + role;
    div.textContent = text;
    chat.appendChild(div);
    chat.scrollTop = chat.scrollHeight;
    return div;
}

function speak(text) {
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = /[\u0B80-\u0BFF]/.test(text) ? "ta-IN" : "en-IN";
    speechSynthesis.speak(speech);
}

async function send(text, spoken) {
    if (busy || !text) return;
    busy = true;
    sendButton.disabled = mic.disabled = $("new").disabled = true;
    bubble("user", text);
    const reply = bubble("model", "Thinking...");
    const history = messages.slice(-10);

    try {
        const response = await fetch(WORKER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: text, history })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.details || data.error);

        reply.textContent = data.answer;
        messages.push({ role: "user", text }, { role: "model", text: data.answer });
        save();
        if (spoken) speak(data.answer);
    } catch (error) {
        reply.textContent = "Sorry, something went wrong: " + error.message;
        input.value = text; // so you can press Send again
    }

    busy = false;
    sendButton.disabled = mic.disabled = $("new").disabled = false;
    chat.scrollTop = chat.scrollHeight;
}

form.addEventListener("submit", e => {
    e.preventDefault();
    if (busy) return;
    const text = input.value.trim();
    input.value = "";
    send(text, false);
});

mic.addEventListener("click", () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
        bubble("model", "Voice input needs Chrome. You can still type.");
        return;
    }
    speechSynthesis.cancel();
    const recognition = new Recognition();
    recognition.lang = "en-IN";
    recognition.onresult = e => send(e.results[0][0].transcript, true);
    recognition.onerror = () => bubble("model", "I could not hear you. Please try again.");
    recognition.onend = () => mic.classList.remove("listening");
    mic.classList.add("listening");
    recognition.start();
});

$("new").addEventListener("click", () => {
    speechSynthesis.cancel();
    messages = [];
    save();
    chat.textContent = "";
    bubble("model", "Hello! How can I help you?");
});

if (messages.length) messages.forEach(m => bubble(m.role, m.text));
else bubble("model", "Hello! How can I help you?");
