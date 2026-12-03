<?php
/** @var string $text */
/** @var string $result */
/** @var string $error */
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Darija Translator</title>
    <link rel="stylesheet" href="style.css">
</head>

<body>
<main class="container">
    <header class="header">
        <span class="badge">EN → دارجة</span>
        <h1>Darija Translator</h1>
        <p class="subtitle">Translate English text into Moroccan Arabic (Darija).</p>
    </header>

    <form method="POST" id="translate-form">
        <label for="text">Enter your text</label>

        <textarea id="text"
                name="text"
                maxlength="2000"
                placeholder="Write something in English..."
                required><?= htmlspecialchars($text) ?></textarea>

        <div class="form-footer">
            <span class="counter"><span id="count">0</span> / 2000</span>
            <button type="submit" id="submit-btn">
                <span class="btn-label">Translate</span>
                <span class="spinner" aria-hidden="true"></span>
            </button>
        </div>
    </form>

    <?php if ($result): ?>
        <section class="result">
            <div class="result-header">
                <h2>Darija Translation</h2>
                <button type="button" class="copy-btn" id="copy-btn">Copy</button>
            </div>
            <p id="result-text" dir="auto"><?= nl2br(htmlspecialchars($result)) ?></p>
        </section>
    <?php endif; ?>

    <?php if ($error): ?>
        <div class="error" role="alert"><?= htmlspecialchars($error) ?></div>
    <?php endif; ?>
</main>

<script>
    const textarea = document.getElementById('text');
    const count = document.getElementById('count');
    const form = document.getElementById('translate-form');
    const btn = document.getElementById('submit-btn');
    const copyBtn = document.getElementById('copy-btn');

    const updateCount = () => count.textContent = textarea.value.length;
    textarea.addEventListener('input', updateCount);
    updateCount();

    form.addEventListener('submit', () => {
        btn.classList.add('loading');
        btn.disabled = true;
    });

    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            const value = document.getElementById('result-text').innerText;
            try {
                await navigator.clipboard.writeText(value);
                copyBtn.textContent = 'Copied!';
                setTimeout(() => copyBtn.textContent = 'Copy', 1500);
            } catch (e) {
                copyBtn.textContent = 'Failed';
            }
        });
    }
</script>
</body>
</html>

