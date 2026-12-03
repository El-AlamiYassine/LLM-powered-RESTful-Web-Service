import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Clipboard from 'expo-clipboard';
import Svg, { Polygon } from 'react-native-svg';

// ---------------------------------------------------------------------------
// Configuration (voir .env.example)
// ---------------------------------------------------------------------------
const API_URL = process.env.EXPO_PUBLIC_API_URL;
const API_USER = process.env.EXPO_PUBLIC_APP_USERNAME;
const API_PASS = process.env.EXPO_PUBLIC_APP_PASSWORD;

const MAX_CHARS = 2000;
const HEADER_H = 270;

// Thème « Jardin Majorelle » : bleu cobalt, jaune safran, blanc craie
const C = {
  blue: '#2438d8',
  blueDeep: '#1a28a6',
  blueLine: 'rgba(255,201,60,0.22)',
  saffron: '#ffc93c',
  saffronDeep: '#f2b01a',
  chalk: '#f6f6f1',
  paper: '#ffffff',
  ink: '#10143a',
  inkSoft: '#5b6088',
  line: '#e3e4ee',
  success: '#12805c',
  error: '#c9372c',
  errorBg: '#fde9e6',
};

// ---------------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------------
const isArabic = (s) => /[\u0600-\u06FF]/.test(s);

// Étoile à 8 branches (motif zellige)
function starPoints(cx, cy, r, inner = 0.62) {
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * inner;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

// ---------------------------------------------------------------------------
// Composants
// ---------------------------------------------------------------------------
function Header() {
  const { width } = useWindowDimensions();
  const step = 64;
  const rows = Math.ceil(HEADER_H / step) + 1;
  const cols = Math.ceil(width / step) + 1;

  // Treillis d'étoiles en contour, décalé une ligne sur deux
  const tiles = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = c * step + (r % 2 ? step / 2 : 0);
      const cy = r * step * 0.75;
      tiles.push(
        <Polygon
          key={`${r}-${c}`}
          points={starPoints(cx, cy, 28)}
          fill="none"
          stroke={C.blueLine}
          strokeWidth={1.5}
        />
      );
    }
  }

  return (
    <View style={styles.header}>
      <Svg width={width} height={HEADER_H} style={StyleSheet.absoluteFill}>
        {tiles}
      </Svg>
      <View style={styles.headerContent}>
        <Text style={styles.title}>Say it in{'\n'}Darija.</Text>
        <Text style={styles.subtitle}>English to Moroccan Arabic, in a tap.</Text>
      </View>
    </View>
  );
}

function Shimmer({ active }) {
  const { width } = useWindowDimensions();
  const barW = width * 0.35;
  const x = useRef(new Animated.Value(-barW)).current;

  useEffect(() => {
    if (!active) {
      x.stopAnimation();
      x.setValue(-barW);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(x, {
        toValue: width,
        duration: 1000,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [active, width]);

  return (
    <View style={styles.shimmerTrack}>
      <Animated.View style={[styles.shimmerBar, { width: barW, transform: [{ translateX: x }] }]} />
    </View>
  );
}

function TextButton({ label, onPress, disabled, color }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={10}
      style={({ pressed }) => [pressed && { opacity: 0.5 }, disabled && { opacity: 0.35 }]}
    >
      <Text style={[styles.textBtn, color && { color }]}>{label}</Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Écran principal
// ---------------------------------------------------------------------------
export default function App() {
  const [text, setText] = useState('');
  const [focused, setFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [shown, setShown] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Apparition de la carte résultat
  const reveal = useRef(new Animated.Value(0)).current;

  // Effet « machine à écrire »
  useEffect(() => {
    if (!result) {
      setShown('');
      reveal.setValue(0);
      return undefined;
    }
    Animated.spring(reveal, {
      toValue: 1,
      friction: 8,
      tension: 70,
      useNativeDriver: true,
    }).start();

    let i = 0;
    const step = Math.max(1, Math.floor(result.length / 80));
    const id = setInterval(() => {
      i += step;
      setShown(result.slice(0, i));
      if (i >= result.length) clearInterval(id);
    }, 15);
    return () => clearInterval(id);
  }, [result]);

  const translate = async () => {
    const value = text.trim();
    setError('');

    if (!value) {
      setError('Please enter some text.');
      return;
    }
    if (!API_URL || !API_USER || !API_PASS) {
      setError('Missing API configuration. Check your .env file.');
      return;
    }

    setLoading(true);
    setResult('');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: 'Basic ' + btoa(`${API_USER}:${API_PASS}`),
        },
        body: JSON.stringify({ text: value }),
      });

      const raw = await res.text();
      let json = null;
      try {
        json = JSON.parse(raw);
      } catch (_) {
        /* réponse non JSON */
      }

      if (res.ok && json && json.translation) {
        setResult(json.translation);
      } else {
        setError(`API Error (HTTP ${res.status}): ${raw.slice(0, 200)}`);
      }
    } catch (e) {
      setError(e.name === 'AbortError' ? 'Request timed out.' : String(e.message || e));
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  const copy = async () => {
    if (!result) return;
    await Clipboard.setStringAsync(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const clearAll = () => {
    setText('');
    setResult('');
    setError('');
  };

  const status = loading
    ? 'Contacting the API…'
    : error
    ? 'Something went wrong'
    : result
    ? 'Translation complete'
    : 'Ready';
  const statusColor = error ? C.error : result && !loading ? C.success : C.inkSoft;
  const arabic = isArabic(shown);

  return (
    <View style={styles.root}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Header />

          <View style={styles.body}>
            {/* Carte de saisie */}
            <View style={[styles.inputCard, focused && styles.inputCardFocused]}>
              <Text style={styles.langLine}>English → Darija</Text>
              <TextInput
                style={styles.input}
                value={text}
                onChangeText={setText}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="How are you today?"
                placeholderTextColor="#a3a7c4"
                selectionColor={C.blue}
                multiline
                maxLength={MAX_CHARS}
                textAlignVertical="top"
              />
              <View style={styles.inputFooter}>
                <Text style={[styles.counter, text.length > MAX_CHARS * 0.9 && { color: C.error }]}>
                  {text.length} / {MAX_CHARS}
                </Text>
                <TextButton label="Clear" onPress={clearAll} disabled={!text && !result && !error} />
              </View>

              <Pressable
                onPress={translate}
                disabled={loading}
                style={({ pressed }) => [
                  styles.btn,
                  pressed && { transform: [{ scale: 0.98 }], backgroundColor: C.blueDeep },
                  loading && { opacity: 0.7 },
                ]}
              >
                <Text style={styles.btnText}>{loading ? 'Translating…' : 'Translate'}</Text>
              </Pressable>

              <View style={{ marginTop: 14, opacity: loading ? 1 : 0 }}>
                <Shimmer active={loading} />
              </View>
            </View>

            {/* Erreur */}
            {!!error && (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            )}

            {/* Résultat */}
            {result ? (
              <Animated.View
                style={[
                  styles.resultCard,
                  {
                    opacity: reveal,
                    transform: [
                      { translateY: reveal.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
                    ],
                  },
                ]}
              >
                <View style={styles.resultTop}>
                  <Text style={styles.resultLabel}>In Darija</Text>
                  <TextButton
                    label={copied ? 'Copied ✓' : 'Copy'}
                    onPress={copy}
                    color={C.ink}
                  />
                </View>
                <Text
                  selectable
                  style={[
                    styles.resultText,
                    arabic && styles.resultArabic,
                    { textAlign: arabic ? 'right' : 'left' },
                  ]}
                >
                  {shown}
                </Text>
              </Animated.View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Write a sentence above and tap Translate. Your Darija appears here.
                </Text>
              </View>
            )}

            <Text style={[styles.status, { color: statusColor }]}>{status}</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.chalk },

  // En-tête
  header: { height: HEADER_H, backgroundColor: C.blue, overflow: 'hidden' },
  headerContent: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 24, paddingBottom: 64 },
  title: {
    color: '#ffffff',
    fontSize: 42,
    lineHeight: 44,
    fontWeight: '800',
    letterSpacing: -1,
  },
  subtitle: { color: C.saffron, fontSize: 15, fontWeight: '600', marginTop: 12 },

  body: { paddingHorizontal: 16, marginTop: -40 },

  // Carte de saisie
  inputCard: {
    backgroundColor: C.paper,
    borderRadius: 28,
    padding: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    shadowColor: C.blueDeep,
    shadowOpacity: 0.22,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  inputCardFocused: { borderColor: C.blue },
  langLine: { color: C.inkSoft, fontSize: 13, fontWeight: '600' },
  input: {
    minHeight: 120,
    color: C.ink,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '500',
    paddingTop: 12,
    paddingBottom: 8,
  },
  inputFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 18,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  counter: { color: C.inkSoft, fontSize: 12 },
  textBtn: { color: C.blue, fontSize: 14, fontWeight: '700' },

  btn: {
    height: 56,
    borderRadius: 16,
    backgroundColor: C.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { color: '#ffffff', fontSize: 17, fontWeight: '700' },

  shimmerTrack: { height: 4, backgroundColor: '#e6e8fb', overflow: 'hidden', borderRadius: 2 },
  shimmerBar: { height: 4, backgroundColor: C.saffron, borderRadius: 2 },

  // Erreur
  errorBox: { marginTop: 16, padding: 14, borderRadius: 16, backgroundColor: C.errorBg },
  errorText: { color: C.error, fontSize: 14, lineHeight: 20, fontWeight: '500' },

  // Résultat
  resultCard: {
    marginTop: 16,
    backgroundColor: C.saffron,
    borderRadius: 28,
    padding: 22,
    minHeight: 150,
  },
  resultTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultLabel: { color: C.ink, fontSize: 13, fontWeight: '700', opacity: 0.7 },
  resultText: { color: C.ink, fontSize: 22, lineHeight: 32, fontWeight: '600', marginTop: 14 },
  resultArabic: { fontSize: 32, lineHeight: 50 },

  emptyCard: {
    marginTop: 16,
    borderRadius: 28,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#c9cbe0',
    padding: 24,
    minHeight: 150,
    justifyContent: 'center',
  },
  emptyText: { color: C.inkSoft, fontSize: 15, lineHeight: 22, textAlign: 'center' },

  status: { marginTop: 18, fontSize: 12, fontWeight: '600', textAlign: 'center' },
});