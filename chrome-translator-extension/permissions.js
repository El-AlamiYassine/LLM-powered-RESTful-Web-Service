const msg = document.getElementById("msg");

navigator.mediaDevices
    .getUserMedia({ audio: true })
    .then((stream) => {
        stream.getTracks().forEach((t) => t.stop());
        msg.textContent = "✅ Microphone enabled. You can close this tab and use the 🎤 button.";
    })
    .catch(() => {
        msg.textContent = "❌ Access denied. Allow the microphone in the site settings of this extension.";
    });