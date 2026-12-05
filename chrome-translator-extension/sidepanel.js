const $ = (id) => document.getElementById(id);

const originalText = $("originalText");
const translation = $("translation");
const translateBtn = $("translateBtn");
const statusEl = $("status");
const micBtn = $("micBtn");
const speakBtn = $("speakBtn");
const speakOrigBtn = $("speakOrigBtn");
const stopBtn = $("stopBtn");
const copyBtn = $("copyBtn");
const clearBtn = $("clearBtn");
const srcLang = $("srcLang");
const autoSpeak = $("autoSpeak");
const rate = $("rate");
const rateValue = $("rateValue");
const historyList = $("historyList");
const clearHistoryBtn = $("clearHistoryBtn");

const username = "yassine";
const password = "yassin123";
const API_URL = "http://localhost:8080/api/translate";

const setStatus = (msg) => (statusEl.textContent = msg);

/* ---------------------------------------------------------- */
/* Settings & history                                         */
/* ---------------------------------------------------------- */
async function loadSettings() {
    const s = await chrome.storage.local.get({
        srcLang: "fr-FR",
        autoSpeak: false,
        rate: 0.9,
        history: [],
    });
    srcLang.value = s.srcLang;
    autoSpeak.checked = s.autoSpeak;
    rate.value = s.rate;
    rateValue.textContent = `${s.rate}×`;
    renderHistory(s.history);
}

srcLang.addEventListener("change", () => chrome.storage.local.set({ srcLang: srcLang.value }));
autoSpeak.addEventListener("change", () => chrome.storage.local.set({ autoSpeak: autoSpeak.checked }));
rate.addEventListener("input", () => {
    rateValue.textContent = `${rate.value}×`;
    chrome.storage.local.set({ rate: Number(rate.value) });
});

function renderHistory(items) {
    historyList.replaceChildren();
    if (!items.length) {
        const li = document.createElement("li");
        li.className = "empty";
        li.textContent = "No translations yet.";
        historyList.appendChild(li);
        return;
    }
    items.forEach((item) => {
        const li = document.createElement("li");
        const src = document.createElement("span");
        src.className = "h-src";
        src.textContent = item.src;
        const dst = document.createElement("span");
        dst.className = "h-dst";
        dst.textContent = item.dst;
        li.append(src, dst);
        li.addEventListener("click", () => {
            originalText.value = item.src;
            showTranslation(item.dst);
        });
        historyList.appendChild(li);
    });
}

async function addToHistory(src, dst) {
    const { history } = await chrome.storage.local.get({ history: [] });
    const updated = [{ src, dst, t: Date.now() }, ...history.filter((h) => h.src !== src)].slice(0, 20);
    await chrome.storage.local.set({ history: updated });
    renderHistory(updated);
}

clearHistoryBtn.addEventListener("click", async () => {
    await chrome.storage.local.set({ history: [] });
    renderHistory([]);
});

/* ---------------------------------------------------------- */
/* Text-to-speech (read aloud)                                */
/* ---------------------------------------------------------- */
let voices = [];
let currentAudio = null;
let speakToken = 0; // invalide les lectures précédentes

function refreshVoices() {
    voices = speechSynthesis.getVoices();
}
speechSynthesis.addEventListener("voiceschanged", refreshVoices);
refreshVoices();

const hasArabic = (t) => /[\u0600-\u06FF]/.test(t);

function findVoice(lang) {
    const base = lang.split("-")[0];
    return (
        voices.find((v) => v.lang === lang) ||
        voices.find((v) => v.lang.replace("_", "-").startsWith(base)) ||
        null
    );
}

function findArabicVoice() {
    return findVoice("ar-MA") || findVoice("ar-EG") || findVoice("ar-SA") || findVoice("ar");
}

function stopSpeaking() {
    speakToken++;
    speechSynthesis.cancel();
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    stopBtn.hidden = true;
}

// Voix du navigateur
function speakWithBrowser(text, lang, voice, token) {
    return new Promise((resolve, reject) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = voice?.lang || lang;
        if (voice) u.voice = voice;
        u.rate = Number(rate.value);
        u.onend = () => resolve();
        u.onerror = (e) => (e.error === "canceled" || e.error === "interrupted" ? resolve() : reject(e));

        // Petit délai : Chrome ignore parfois speak() juste après cancel()
        setTimeout(() => {
            if (token !== speakToken) return resolve();
            speechSynthesis.resume();
            speechSynthesis.speak(u);
        }, 80);
    });
}

// Voix en ligne (secours) : découpe le texte en morceaux ≤ 180 caractères
function splitText(text, max = 180) {
    const parts = text.match(/[^.!?؟،,\n]+[.!?؟،,\n]?/g) || [text];
    const chunks = [];
    let cur = "";
    for (const p of parts) {
        if ((cur + p).length > max && cur) {
            chunks.push(cur.trim());
            cur = "";
        }
        cur += p;
    }
    if (cur.trim()) chunks.push(cur.trim());
    return chunks.flatMap((c) => (c.length > max ? c.match(new RegExp(`.{1,${max}}`, "g")) : c));
}

async function speakOnline(text, tl, token) {
    for (const chunk of splitText(text)) {
        if (token !== speakToken) return;
        const url =
            "https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob" +
            `&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`;
        await new Promise((resolve, reject) => {
            const audio = new Audio(url);
            currentAudio = audio;
            audio.playbackRate = Number(rate.value);
            audio.onended = () => resolve();
            audio.onerror = () => reject(new Error("Online voice unavailable"));
            audio.play().catch(reject);
        });
    }
}

async function speak(text, lang) {
    if (!text) return;
    stopSpeaking();
    const token = speakToken;
    stopBtn.hidden = false;

    const base = lang.split("-")[0];
    const voice = findVoice(base === "ar" ? "ar-MA" : lang) || (base === "ar" ? findArabicVoice() : null);

    try {
        if (voice || base !== "ar") {
            await speakWithBrowser(text, lang, voice, token);
        } else {
            setStatus("No Arabic voice installed, using online voice...");
            await speakOnline(text, "ar", token);
            setStatus("");
        }
    } catch (err) {
        console.warn("Browser TTS failed, trying online voice", err);
        try {
            await speakOnline(text, base, token);
        } catch (err2) {
            console.error(err2);
            setStatus("Could not play audio. Install an Arabic voice in your system settings.");
        }
    } finally {
        if (token === speakToken) stopBtn.hidden = true;
    }
}

function speakTranslation() {
    if (translation.classList.contains("empty")) return;
    const text = translation.textContent.trim();
    // Arabe → voix arabe ; arabizi (lettres latines) → voix française
    speak(text, hasArabic(text) ? "ar-MA" : "fr-FR");
}

speakBtn.addEventListener("click", speakTranslation);
speakOrigBtn.addEventListener("click", () => speak(originalText.value.trim(), srcLang.value));
stopBtn.addEventListener("click", stopSpeaking);
/* ---------------------------------------------------------- */
/* Speech-to-text (voice input)                               */
/* ---------------------------------------------------------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let listening = false;

function setListening(on) {
    listening = on;
    micBtn.classList.toggle("recording", on);
    micBtn.textContent = on ? "⏹ Stop" : "🎤 Speak";
}

function openPermissionPage() {
    chrome.tabs.create({ url: chrome.runtime.getURL("permissions.html") });
}

function startListening() {
    if (!SR) {
        setStatus("Speech recognition is not supported in this browser.");
        return;
    }
    speechSynthesis.cancel();

    recognition = new SR();
    recognition.lang = srcLang.value;
    recognition.interimResults = true;
    recognition.continuous = false;

    let finalText = "";

    recognition.onstart = () => {
        setListening(true);
        setStatus("Listening...");
    };

    recognition.onresult = (e) => {
        let interim = "";
        for (let i = e.resultIndex; i < e.results.length; i++) {
            const chunk = e.results[i][0].transcript;
            if (e.results[i].isFinal) finalText += chunk;
            else interim += chunk;
        }
        originalText.value = (finalText + interim).trim();
    };

    recognition.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
            setStatus("Microphone access needed. Opening the permission page...");
            openPermissionPage();
        } else if (e.error === "no-speech") {
            setStatus("No speech detected.");
        } else {
            setStatus("Mic error: " + e.error);
        }
    };

    // Voice-to-voice : à la fin de la dictée → traduction → lecture
    recognition.onend = async () => {
        setListening(false);
        if (finalText.trim()) {
            originalText.value = finalText.trim();
            await translateText(); // la lecture auto est gérée dans translateText()
        }
    };

    recognition.start();
}

micBtn.addEventListener("click", () => {
    if (listening) recognition?.stop();
    else startListening();
});

/* ---------------------------------------------------------- */
/* Translation                                                */
/* ---------------------------------------------------------- */
function showTranslation(text) {
    translation.textContent = text;
    translation.classList.remove("empty");
    translation.dir = hasArabic(text) ? "rtl" : "ltr";
    translation.lang = hasArabic(text) ? "ar" : "fr";
    speakBtn.hidden = copyBtn.hidden = false;
}

async function translateText() {
    const text = originalText.value.trim();

    if (!text) {
        setStatus("Please select some text.");
        return false;
    }

    translateBtn.disabled = true;
    setStatus("Translating...");
    translation.textContent = "";
    speakBtn.hidden = copyBtn.hidden = true;

    try {
        const credentials = btoa(`${username}:${password}`);

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Basic ${credentials}`,
            },
            body: JSON.stringify({ text }),
        });

        if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);

        const data = await response.json();

        showTranslation(data.translation);
        setStatus("Translation completed!");
        addToHistory(text, data.translation);

        return true;
    } catch (error) {
        console.error(error);
        setStatus("Translation failed: " + error.message);
        return false;
    } finally {
        translateBtn.disabled = false;
    }
}

translateBtn.addEventListener("click", translateText);

/* ---------------------------------------------------------- */
/* Copy / clear                                               */
/* ---------------------------------------------------------- */
copyBtn.addEventListener("click", async () => {
    await navigator.clipboard.writeText(translation.textContent);
    setStatus("Copied!");
});

clearBtn.addEventListener("click", () => {
    originalText.value = "";
    translation.textContent = "Your translation will appear here.";
    translation.classList.add("empty");
    speakBtn.hidden = copyBtn.hidden = true;
    speechSynthesis.cancel();
    setStatus("");
});

/* ---------------------------------------------------------- */
/* Selected text from the context menu                        */
/* ---------------------------------------------------------- */
async function loadSelectedText() {
    const data = await chrome.storage.local.get({ selectedText: "" });
    if (data.selectedText) {
        originalText.value = data.selectedText;
        await chrome.storage.local.set({ selectedText: "" });
        await translateText();
    }
}

chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.selectedText?.newValue) {
        originalText.value = changes.selectedText.newValue;
        chrome.storage.local.set({ selectedText: "" });
        translateText();
    }
});

loadSettings().then(loadSelectedText);