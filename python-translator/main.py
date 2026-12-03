import math
import os
import threading
import tkinter as tk
from tkinter import font as tkfont
from tkinter import messagebox

import requests
from dotenv import load_dotenv
from requests.auth import HTTPBasicAuth

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
load_dotenv()

API_URL = os.getenv("API_URL")
USERNAME = os.getenv("APP_USERNAME")
PASSWORD = os.getenv("APP_PASSWORD")

MAX_CHARS = 2000
PLACEHOLDER = "Type something in English…  e.g. How are you today?"
OUTPUT_HINT = "Your Darija translation will appear here."

# ---------------------------------------------------------------------------
# Thème « Nuit de Marrakech » : indigo profond, bleu Majorelle, or safran
# ---------------------------------------------------------------------------
BG = "#0e1330"
PATTERN = "#171f50"
PATTERN_DOT = "#27326f"
CARD = "#171e45"
CARD2 = "#1d2657"
BORDER = "#2c3772"
TEXT = "#eef0ff"
MUTED = "#8f99cf"
GOLD = "#f2b84b"
GOLD_HOVER = "#ffd172"
GOLD_DISABLED = "#8a7140"
GOLD_TEXT = "#1d1500"
SUCCESS = "#6ee7b7"
ERROR = "#ff8a80"

FONT = "Segoe UI"

state = {"reveal": None, "placeholder": False, "result": ""}


# ---------------------------------------------------------------------------
# Utilitaires graphiques
# ---------------------------------------------------------------------------
def hex_to_rgb(color):
    color = color.lstrip("#")
    return tuple(int(color[i:i + 2], 16) for i in (0, 2, 4))


def lerp_color(c1, c2, t):
    a, b = hex_to_rgb(c1), hex_to_rgb(c2)
    return "#%02x%02x%02x" % tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def round_rect(canvas, x1, y1, x2, y2, r, **kwargs):
    points = [
        x1 + r, y1, x2 - r, y1, x2, y1, x2, y1 + r,
        x2, y2 - r, x2, y2, x2 - r, y2, x1 + r, y2,
        x1, y2, x1, y2 - r, x1, y1 + r, x1, y1,
    ]
    return canvas.create_polygon(points, smooth=True, **kwargs)


def star_points(cx, cy, r, inner=0.6):
    """Étoile à 8 branches (motif zellige)."""
    pts = []
    for i in range(16):
        angle = i * math.pi / 8 - math.pi / 2
        radius = r if i % 2 == 0 else r * inner
        pts += [cx + radius * math.cos(angle), cy + radius * math.sin(angle)]
    return pts


def is_arabic(text):
    return any("\u0600" <= ch <= "\u06FF" for ch in text)


class RoundedButton(tk.Canvas):
    """Bouton arrondi avec animation de survol."""

    def __init__(self, parent, text, command, *, width=120, height=40, radius=14,
                 fill, hover, fg, outline=None, disabled_fill=None,
                 font=None, parent_bg=BG):
        super().__init__(parent, width=width, height=height, bg=parent_bg,
                         highlightthickness=0, bd=0, cursor="hand2")
        self.command = command
        self.fill, self.hover, self.fg = fill, hover, fg
        self.disabled_fill = disabled_fill or fill
        self._enabled = True
        self._inside = False
        self._anim = None
        self._current = fill

        self.shape = round_rect(self, 1, 1, width - 1, height - 1, radius,
                                fill=fill, outline=outline or fill, width=1)
        self.label = self.create_text(width / 2, height / 2, text=text, fill=fg,
                                      font=font or (FONT, 11, "bold"))

        self.bind("<Enter>", self._on_enter)
        self.bind("<Leave>", self._on_leave)
        self.bind("<ButtonPress-1>", self._on_press)
        self.bind("<ButtonRelease-1>", self._on_release)

    def _paint(self, color):
        self._current = color
        self.itemconfig(self.shape, fill=color)

    def _fade_to(self, target, steps=6):
        if self._anim:
            self.after_cancel(self._anim)
        start = self._current

        def step(i=1):
            self._paint(lerp_color(start, target, i / steps))
            if i < steps:
                self._anim = self.after(16, step, i + 1)

        step()

    def _on_enter(self, _):
        self._inside = True
        if self._enabled:
            self._fade_to(self.hover)

    def _on_leave(self, _):
        self._inside = False
        if self._enabled:
            self._fade_to(self.fill)

    def _on_press(self, _):
        if self._enabled:
            self._paint(lerp_color(self.hover, "#000000", 0.15))

    def _on_release(self, _):
        if self._enabled and self._inside:
            self._paint(self.hover)
            self.command()

    def set_text(self, text):
        self.itemconfig(self.label, text=text)

    def set_enabled(self, enabled):
        self._enabled = enabled
        self.config(cursor="hand2" if enabled else "arrow")
        self._paint(self.fill if enabled else self.disabled_fill)


class Shimmer(tk.Canvas):
    """Fine ligne de chargement avec un reflet doré qui défile."""

    def __init__(self, parent):
        super().__init__(parent, height=3, bg=BORDER, highlightthickness=0, bd=0)
        self.segment = self.create_rectangle(0, 0, 0, 0, fill=GOLD, width=0)
        self._job = None
        self._x = 0

    def start(self):
        if self._job is None:
            self._x = 0
            self._tick()

    def stop(self):
        if self._job:
            self.after_cancel(self._job)
            self._job = None
        self.coords(self.segment, 0, 0, 0, 0)

    def _tick(self):
        width = max(self.winfo_width(), 1)
        length = width * 0.3
        self._x += width * 0.02
        if self._x > width:
            self._x = -length
        self.coords(self.segment, self._x, 0, self._x + length, 3)
        self._job = self.after(16, self._tick)


def make_pill(parent, text, fg, fill, outline):
    f = tkfont.Font(family=FONT, size=10, weight="bold")
    w, h = f.measure(text) + 30, 30
    canvas = tk.Canvas(parent, width=w, height=h, bg=BG, highlightthickness=0)
    round_rect(canvas, 1, 1, w - 1, h - 1, 14, fill=fill, outline=outline)
    canvas.create_text(w / 2, h / 2, text=text, fill=fg, font=f)
    return canvas


# ---------------------------------------------------------------------------
# Logique
# ---------------------------------------------------------------------------
def get_input():
    if state["placeholder"]:
        return ""
    return input_text.get("1.0", "end-1c").strip()


def show_placeholder():
    if not input_text.get("1.0", "end-1c"):
        input_text.insert("1.0", PLACEHOLDER)
        input_text.config(fg=MUTED)
        state["placeholder"] = True


def hide_placeholder():
    if state["placeholder"]:
        input_text.delete("1.0", tk.END)
        input_text.config(fg=TEXT)
        state["placeholder"] = False


def update_counter(event=None):
    if state["placeholder"]:
        counter_var.set(f"0 / {MAX_CHARS}")
        return
    length = len(input_text.get("1.0", "end-1c"))
    if length > MAX_CHARS:
        input_text.delete(f"1.0+{MAX_CHARS}c", tk.END)
        length = MAX_CHARS
    counter_var.set(f"{length} / {MAX_CHARS}")
    counter_label.config(fg=GOLD if length > MAX_CHARS * 0.9 else MUTED)


def set_output(value="", animate=False):
    """Affiche le résultat, avec un effet machine à écrire."""
    if state["reveal"]:
        root.after_cancel(state["reveal"])
        state["reveal"] = None

    output_text.config(state="normal")
    output_text.delete("1.0", tk.END)

    if not value:
        output_text.insert(tk.END, OUTPUT_HINT, "hint")
        output_text.config(state="disabled")
        return

    tags = ("body", "rtl") if is_arabic(value) else ("body",)

    if not animate:
        output_text.insert(tk.END, value, tags)
        output_text.config(state="disabled")
        return

    step = max(1, len(value) // 80)

    def tick(i=0):
        output_text.config(state="normal")
        output_text.insert(tk.END, value[i:i + step], tags)
        output_text.config(state="disabled")
        if i + step < len(value):
            state["reveal"] = root.after(15, tick, i + step)
        else:
            state["reveal"] = None

    tick()


def set_loading(loading):
    translate_btn.set_enabled(not loading)
    translate_btn.set_text("Translating…" if loading else "Translate")
    if loading:
        shimmer.start()
        status_var.set("Contacting the API…")
        status_label.config(fg=MUTED)
    else:
        shimmer.stop()


def translate(event=None):
    text = get_input()

    if not text:
        messagebox.showwarning("Warning", "Please enter some text.")
        return "break"

    if not (API_URL and USERNAME and PASSWORD):
        messagebox.showerror("Configuration", "Missing API_URL / credentials in .env")
        return "break"

    set_loading(True)
    threading.Thread(target=call_api, args=(text,), daemon=True).start()
    return "break"


def call_api(text):
    """Appel réseau dans un thread pour ne pas figer l'interface."""
    try:
        response = requests.post(
            API_URL,
            json={"text": text},
            auth=HTTPBasicAuth(USERNAME, PASSWORD),
            timeout=60,
        )
        response.raise_for_status()
        translation = response.json()["translation"]
        root.after(0, on_success, translation)
    except (requests.exceptions.RequestException, KeyError, ValueError) as e:
        root.after(0, on_error, str(e))


def on_success(translation):
    set_loading(False)
    state["result"] = translation
    set_output(translation, animate=True)
    status_var.set("Translation complete ✓")
    status_label.config(fg=SUCCESS)


def on_error(message):
    set_loading(False)
    status_var.set("Something went wrong")
    status_label.config(fg=ERROR)
    messagebox.showerror("API Error", message)


def copy_result():
    if not state["result"]:
        return
    root.clipboard_clear()
    root.clipboard_append(state["result"])
    copy_btn.set_text("Copied ✓")
    root.after(1500, lambda: copy_btn.set_text("Copy"))


def clear_all():
    input_text.delete("1.0", tk.END)
    state["placeholder"] = False
    show_placeholder()
    state["result"] = ""
    set_output("")
    update_counter()
    status_var.set("Ready")
    status_label.config(fg=MUTED)
    root.focus_set()


# ---------------------------------------------------------------------------
# Fenêtre principale
# ---------------------------------------------------------------------------
root = tk.Tk()
root.title("Darija Translator")
root.geometry("720x820")
root.minsize(560, 700)
root.configure(bg=BG)

# --- Bandeau zellige -------------------------------------------------------
HEADER_H = 130
header = tk.Canvas(root, height=HEADER_H, bg=BG, highlightthickness=0, bd=0)
header.pack(fill="x")


def draw_header(event=None):
    w = header.winfo_width()
    header.delete("all")

    # Motif d'étoiles à 8 branches
    step = 38
    for row in range(int(HEADER_H / (step / 2)) + 2):
        for col in range(int(w / step) + 2):
            cx = col * step + (step / 2 if row % 2 else 0)
            cy = row * step / 2
            header.create_polygon(star_points(cx, cy, 12), fill=PATTERN, outline="")
            header.create_oval(cx - 2, cy - 2, cx + 2, cy + 2,
                               fill=PATTERN_DOT, outline="")

    # Plaque centrale
    plaque_w = min(w - 80, 440)
    x1, x2 = (w - plaque_w) / 2, (w + plaque_w) / 2
    round_rect(header, x1, 28, x2, 102, 18, fill=CARD, outline=GOLD, width=2)
    header.create_text(w / 2, 52, text="Darija Translator", fill=TEXT,
                       font=(FONT, 22, "bold"))
    header.create_text(w / 2, 82, text="Moroccan Arabic, instantly", fill=MUTED,
                       font=(FONT, 10))

    # Étoiles dorées aux extrémités
    for x in (x1, x2):
        header.create_polygon(star_points(x, 65, 17), fill=GOLD, outline=BG, width=3)
        header.create_oval(x - 3, 62, x + 3, 68, fill=BG, outline="")


header.bind("<Configure>", draw_header)
tk.Frame(root, height=2, bg=GOLD).pack(fill="x")

# --- Corps -------------------------------------------------------------------
body = tk.Frame(root, bg=BG, padx=34, pady=22)
body.pack(fill="both", expand=True)

# Pastilles de langues
pills = tk.Frame(body, bg=BG)
pills.pack(anchor="w")
make_pill(pills, "English", TEXT, CARD2, BORDER).pack(side="left")
tk.Label(pills, text="  →  ", font=(FONT, 12, "bold"), bg=BG, fg=GOLD).pack(side="left")
make_pill(pills, "دارجة  Darija", GOLD, BG, GOLD).pack(side="left")

# Saisie
tk.Label(body, text="YOUR TEXT", font=(FONT, 8, "bold"), bg=BG,
         fg=GOLD).pack(anchor="w", pady=(20, 6))

input_border = tk.Frame(body, bg=BORDER, padx=1, pady=1)
input_border.pack(fill="x")
input_text = tk.Text(
    input_border, height=7, font=(FONT, 12), bg=CARD2, fg=TEXT,
    insertbackground=GOLD, selectbackground=GOLD, selectforeground=GOLD_TEXT,
    relief="flat", bd=0, padx=14, pady=12, wrap="word", highlightthickness=0,
)
input_text.pack(fill="x")


def on_focus_in(_):
    hide_placeholder()
    input_border.config(bg=GOLD)


def on_focus_out(_):
    show_placeholder()
    input_border.config(bg=BORDER)
    update_counter()


input_text.bind("<FocusIn>", on_focus_in)
input_text.bind("<FocusOut>", on_focus_out)
input_text.bind("<KeyRelease>", update_counter)
input_text.bind("<Control-Return>", translate)
root.bind("<Control-Return>", translate)

# Actions
actions = tk.Frame(body, bg=BG)
actions.pack(fill="x", pady=(14, 0))

counter_var = tk.StringVar(value=f"0 / {MAX_CHARS}")
counter_label = tk.Label(actions, textvariable=counter_var, font=(FONT, 9),
                         bg=BG, fg=MUTED)
counter_label.pack(side="left")

translate_btn = RoundedButton(
    actions, "Translate", translate, width=160, height=44, radius=16,
    fill=GOLD, hover=GOLD_HOVER, fg=GOLD_TEXT, disabled_fill=GOLD_DISABLED,
)
translate_btn.pack(side="right")

clear_btn = RoundedButton(
    actions, "Clear", clear_all, width=90, height=44, radius=16,
    fill=BG, hover=CARD2, fg=TEXT, outline=BORDER, font=(FONT, 11),
)
clear_btn.pack(side="right", padx=(0, 10))

shimmer = Shimmer(body)
shimmer.pack(fill="x", pady=(16, 0))

# Résultat
out_header = tk.Frame(body, bg=BG)
out_header.pack(fill="x", pady=(18, 6))
tk.Label(out_header, text="DARIJA TRANSLATION", font=(FONT, 8, "bold"),
         bg=BG, fg=GOLD).pack(side="left")

copy_btn = RoundedButton(
    out_header, "Copy", copy_result, width=80, height=32, radius=12,
    fill=BG, hover=CARD2, fg=TEXT, outline=BORDER, font=(FONT, 10),
)
copy_btn.pack(side="right")

out_border = tk.Frame(body, bg=BORDER, padx=1, pady=1)
out_border.pack(fill="both", expand=True)
out_inner = tk.Frame(out_border, bg=CARD)
out_inner.pack(fill="both", expand=True)
tk.Frame(out_inner, width=4, bg=GOLD).pack(side="left", fill="y")

output_text = tk.Text(
    out_inner, height=7, font=(FONT, 14), bg=CARD, fg=TEXT,
    relief="flat", bd=0, padx=16, pady=14, wrap="word", highlightthickness=0,
    selectbackground=GOLD, selectforeground=GOLD_TEXT, state="disabled",
)
output_text.pack(side="left", fill="both", expand=True)
output_text.tag_configure("hint", foreground=MUTED, font=(FONT, 11, "italic"))
output_text.tag_configure("body", foreground=TEXT)
output_text.tag_configure("rtl", justify="right")

# Statut
status_row = tk.Frame(body, bg=BG)
status_row.pack(fill="x", pady=(14, 0))
status_var = tk.StringVar(value="Ready")
status_label = tk.Label(status_row, textvariable=status_var, font=(FONT, 9),
                        bg=BG, fg=MUTED)
status_label.pack(side="left")
tk.Label(status_row, text="Ctrl + Enter to translate", font=(FONT, 8),
         bg=BG, fg=MUTED).pack(side="right")

# Initialisation
show_placeholder()
set_output("")
root.focus_set()
root.mainloop()