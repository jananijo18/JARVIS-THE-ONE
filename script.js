const WORKER_URL = "https://jarvis-brain.jananigomathi83.workers.dev";
const $ = id => document.getElementById(id);
const chat = $("chat"), input = $("input"), mic = $("mic");

const load = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
const store = (key, value) => { try { localStorage.setItem(key, value); } catch (e) {} };

let chats = [];
try {
    chats = JSON.parse(load("jarvis-chats")) || [];
    const old = JSON.parse(load("jarvis-chat")); // keep the earlier chat
    if (!chats.length && old?.length) chats = [{ id: 1, title: old[0].text.slice(0, 40), messages: old }];
} catch (e) {}

let current = null; // null means a new, empty chat
let image = null;
let busy = false;
let voiceLang = load("jarvis-lang") || "en-IN";

const save = () => store("jarvis-chats", JSON.stringify(chats.slice(0, 20)));

function showLang() {
    $("lang").textContent = "Voice: " + (voiceLang === "ta-IN" ? "தமிழ்" : "English");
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
    const voice = speechSynthesis.getVoices().find(v => v.lang.replace("_", "-") === speech.lang);
    if (voice) speech.voice = voice;
    speechSynthesis.speak(speech);
}

// Copy, Read and Stop buttons under an answer
function addTools(reply, text) {
    const row = document.createElement("div");
    row.className = "tools";
    const actions = {
        "⧉ Copy": () => navigator.clipboard.writeText(text),
        "▷ Read": () => speak(text),
        "◻ Stop": () => speechSynthesis.cancel()
    };
    for (const [label, action] of Object.entries(actions)) {
        const button = document.createElement("button");
        button.textContent = label;
        button.onclick = action;
        row.appendChild(button);
    }
    reply.appendChild(row);
}

// Web sources, when search is used
function showSearch(reply, data) {
    (data.sources || []).forEach(source => {
        const link = document.createElement("a");
        link.href = source.url;
        link.textContent = "🔗 " + source.title;
        link.target = "_blank";
        link.rel = "noopener";
        link.style.cssText = "display:block;color:#8fc4ff";
        reply.appendChild(link);
    });
    if (data.suggestions) {
        const frame = document.createElement("iframe");
        frame.sandbox = "allow-popups allow-popups-to-escape-sandbox";
        frame.srcdoc = '<base target="_blank">' + data.suggestions;
        frame.style.cssText = "display:block;width:100%;height:70px;border:0";
        reply.appendChild(frame);
    }
}

function openChat(item) {
    if (busy) return;
    speechSynthesis.cancel();
    current = item;
    image = null;
    input.placeholder = "Ask away...";
    chat.textContent = "";
    (item?.messages || []).forEach(m => {
        const div = bubble(m.role, m.text);
        if (m.role === "model") addTools(div, m.text);
    });
    $("menu").hidden = $("more").hidden = true;
}

function showMenu() {
    const menu = $("menu");
    menu.textContent = chats.length ? "" : "No saved chats yet.";
    chats.forEach(item => {
        const row = document.createElement("div");
        row.className = "row";
        const open = document.createElement("button");
        open.textContent = item.title;
        open.onclick = () => openChat(item);
        const remove = document.createElement("button");
        remove.textContent = "✕";
        remove.setAttribute("aria-label", "Delete chat");
        remove.onclick = () => {
            if (busy || !confirm("Delete this chat?")) return;
            chats = chats.filter(c => c !== item);
            save();
            if (current === item) openChat(null);
            showMenu();
        };
        row.append(open, remove);
        menu.appendChild(row);
    });
    menu.hidden = false;
}

async function send(text) {
    const photo = image;
    if (photo && !text) text = "Explain this photo";
    if (busy || !text) return;

    let passcode = load("jarvis-passcode");
    if (!passcode) {
        passcode = (prompt("Enter your JARVIS passcode") || "").trim();
        if (!passcode) return;
        store("jarvis-passcode", passcode);
    }

    busy = true;
    $("send").disabled = mic.disabled = $("photo").disabled = true;
    input.value = "";
    image = null;
    input.placeholder = "Ask away...";
    const history = (current?.messages || []).slice(-10);
    bubble("user", (photo ? "📷 " : "") + text);
    const reply = bubble("model", "Thinking...");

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
        addTools(reply, data.answer);
        showSearch(reply, data);
        if (!current) {
            current = { id: Date.now(), title: text.slice(0, 40), messages: [] };
            chats.unshift(current);
        }
        current.messages.push({ role: "user", text }, { role: "model", text: data.answer });
        current.messages = current.messages.slice(-50);
        save();
    } catch (error) {
        reply.textContent = "Sorry, something went wrong: " + error.message;
        input.value = text;
        image = photo;
    }

    busy = false;
    $("send").disabled = mic.disabled = $("photo").disabled = false;
    chat.scrollTop = chat.scrollHeight;
}

$("form").onsubmit = e => {
    e.preventDefault();
    send(input.value.trim());
};
$("menuBtn").onclick = () => {
    $("more").hidden = true;
    if ($("menu").hidden) showMenu();
    else $("menu").hidden = true;
};
$("moreBtn").onclick = () => {
    $("menu").hidden = true;
    $("more").hidden = !$("more").hidden;
};
$("new").onclick = () => openChat(null);
chat.onclick = () => { $("menu").hidden = $("more").hidden = true; };

$("lang").onclick = () => {
    voiceLang = voiceLang === "ta-IN" ? "en-IN" : "ta-IN";
    store("jarvis-lang", voiceLang);
    showLang();
};
$("clear").onclick = () => {
    if (busy || !confirm("Delete all chats?")) return;
    chats = [];
    save();
    try { localStorage.removeItem("jarvis-chat"); } catch (e) {}
    openChat(null);
};
$("forget").onclick = () => {
    try { localStorage.removeItem("jarvis-passcode"); } catch (e) {}
    $("more").hidden = true;
};

$("photo").onclick = () => $("file").click();
$("file").onchange = async () => {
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
        input.placeholder = "📷 Photo added. Ask about it...";
    } catch (e) {
        alert("I couldn't open that photo. Try a JPG or PNG.");
    }
};

// Speech goes into the box, so you can check it before sending
mic.onclick = () => {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return alert("Voice input needs Chrome.");
    speechSynthesis.cancel();
    const recognition = new Recognition();
    recognition.lang = voiceLang;
    recognition.onresult = e => { input.value = e.results[0][0].transcript; };
    recognition.onerror = () => alert("I could not hear you. Please try again.");
    recognition.onend = () => mic.classList.remove("listening");
    mic.classList.add("listening");
    recognition.start();
};

showLang();
openChat(chats[0] || null);
