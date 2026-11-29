
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: "translate-darija",
        title: "Translate to Darija",
        contexts: ["selection"]
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {

    if (info.menuItemId === "translate-darija" && tab.id !== undefined) {

        // Ouvrir le panneau immédiatement pendant le clic utilisateur
        chrome.sidePanel.open({ tabId: tab.id });

        // Enregistrer le texte sélectionné
        chrome.storage.local.set({
            selectedText: info.selectionText
        });
    }
});
