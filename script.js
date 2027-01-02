const WORKER_URL = "https://jarvis-brain.jananigomathi83.workers.dev";
const $ = id => document.getElementById(id);
const chat = $("chat"), input = $("input"), mic = $("mic"), form = $("form");
const sendButton = form.querySelector("[type=submit]");

let messages = [];
let busy = false;
let voiceLang = "en-IN";
try { voiceLang = localStorage.getItem("jarvis-lang") || "en-IN"; } catch (e) {}

function showLang() {
    $("lang").textContent = voiceLang === "ta-IN" ? "Voice: தமிழ்" : "Voice: English";
}
showLang();
$("lang").addEventListener("click", () => {
    voiceLang = voiceLang === "ta-IN" ? "en-IN" : "ta-IN";
    try { localStorage.setItem("jarvis-lang", voiceLang); } catch (e) {}
    showLang();
});
let image = null; // photo waiting to be sent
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

// show where a web answer came from
function showSearch(reply, data) {
    (data.sources || []).forEach(source => {
        const link = document.createElement("a");
        link.href = source.url;
        link.textContent = "🔗 " + source.title;
        link.target = "_blank";
        link.rel = "noopener";
        link.style.cssText = "display:block;color:#00d9ff";
        reply.appendChild(link);
    });
    if (data.suggestions) { // Google asks apps to show these
        const frame = document.createElement("iframe");
        frame.sandbox = "allow-popups allow-popups-to-escape-sandbox";
        frame.srcdoc = '<base target="_blank">' + data.suggestions;
        frame.style.cssText = "display:block;width:100%;min-width:250px;height:70px;border:0";
        reply.appendChild(frame);
    }
    if (data.searchFailed) {
        const note = document.createElement("small");
        note.style.display = "block";
        note.textContent = "Web search was unavailable, so this may be out of date.";
        reply.appendChild(note);
    }
}

function speak(text) {
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = /[\u0B80-\u0BFF]/.test(text) ? "ta-IN" : "en-IN";
    const voice = speechSynthesis.getVoices()
        .find(v => v.lang.replace("_", "-") === speech.lang);
    if (voice) speech.voice = voice;
    speechSynthesis.speak(speech);
}

// shrink the photo so it uploads quickly
$("photo").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async () => {
    const file = $("file").files[0];
    $("file").value = "";
    if (!file) return;
    try {
        const picture = await createImageBitmap(file);
        const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height));
        const canvas = document.createElement("canvas");
        canvas.width = picture.width * scale;
        canvas.height = picture.height * scale;
        canvas.getContext("2d").drawImage(picture, 0, 0, canvas.width, canvas.height);
        image = { mimeType: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.8).split(",")[1] };
        input.placeholder = "Photo added. Ask about it...";
    } catch (e) {
        bubble("model", "I couldn't open that photo. Try a JPG or PNG.");
    }
});

async function send(text, spoken) {
    const photo = image;
    if (photo && !text) text = "Explain this photo";
    if (busy || !text) return;

    let passcode = "";
    try { passcode = localStorage.getItem("jarvis-passcode") || ""; } catch (e) {}
    if (!passcode) {
        passcode = (prompt("Enter your JARVIS passcode") || "").trim();
        if (!passcode) {
            input.value = text;
            return;
        }
        try { localStorage.setItem("jarvis-passcode", passcode); } catch (e) {}
    }
    image = null;
    input.placeholder = "Ask JARVIS...";
    busy = true;
    sendButton.disabled = mic.disabled = $("photo").disabled = $("new").disabled = true;
    bubble("user", (photo ? "📷 " : "") + text);
    const reply = bubble("model", "Thinking...");
    const history = messages.slice(-10);

    try {
        const response = await fetch(WORKER_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ message: text, history, image: photo, passcode })
        });
        const data = await response.json();
        if (response.status === 401) {
            try { localStorage.removeItem("jarvis-passcode"); } catch (e) {}
        }
        if (!response.ok) throw new Error(data.details || data.error);

        reply.textContent = data.answer;
        showSearch(reply, data);
        messages.push({ role: "user", text }, { role: "model", text: data.answer });
        save();
        if (spoken) speak(data.answer);
    } catch (error) {
        reply.textContent = "Sorry, something went wrong: " + error.message;
        input.value = text; // so you can press Send again
        image = photo;
    }

    busy = false;
    sendButton.disabled = mic.disabled = $("photo").disabled = $("new").disabled = false;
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
    recognition.lang = voiceLang;
    recognition.onresult = e => send(e.results[0][0].transcript, true);
    recognition.onerror = () => bubble("model", "I could not hear you. Please try again.");
    recognition.onend = () => mic.classList.remove("listening");
    mic.classList.add("listening");
    recognition.start();
});

$("new").addEventListener("click", () => {
    speechSynthesis.cancel();
    messages = [];
    image = null;
    input.placeholder = "Ask JARVIS...";
    save();
    chat.textContent = "";
    bubble("model", "Hello! How can I help you?");
});

if (messages.length) messages.forEach(m => bubble(m.role, m.text));
else bubble("model", "Hello! How can I help you?");
