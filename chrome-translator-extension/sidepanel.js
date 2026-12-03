const originalText = document.getElementById("originalText");
const translation = document.getElementById("translation");
const translateBtn = document.getElementById("translateBtn");
const status = document.getElementById("status");

// Identifiants Basic Authentication
const username = "yassine";
const password = "yassin123";

const API_URL = "http://localhost:8080/api/translate";

// Récupérer automatiquement le texte sélectionné
async function loadSelectedText() {
    const data = await chrome.storage.local.get({ selectedText: "" });

    if (data.selectedText) {
        originalText.value = data.selectedText;

        // Vider le stockage avant la traduction
        await chrome.storage.local.set({ selectedText: "" });

        // Traduction automatique
        await translateText();
    }
}

// Écouter les changements du texte sélectionné
chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes.selectedText?.newValue) {
        originalText.value = changes.selectedText.newValue;

        // Effacer le texte stocké
        chrome.storage.local.set({ selectedText: "" });

        // Traduire automatiquement
        translateText();
    }
});

async function translateText() {
    const text = originalText.value.trim();

    if (!text) {
        status.textContent = "Please select some text.";
        return;
    }

    translateBtn.disabled = true;
    status.textContent = "Translating...";
    translation.textContent = "";

    try {
        const credentials = btoa(`${username}:${password}`);

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Basic ${credentials}`,
            },
            body: JSON.stringify({
                text: text,
            }),
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const data = await response.json();

        translation.textContent = data.translation;
        status.textContent = "Translation completed!";
    } catch (error) {
        console.error(error);
        status.textContent = "Translation failed: " + error.message;
    } finally {
        translateBtn.disabled = false;
    }
}

translateBtn.addEventListener("click", translateText);

loadSelectedText();
