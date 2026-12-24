/* Töne. Das Miauen liegt fertig entpackt bereit: So kommt es sofort beim Antippen und nicht erst nach dem Laden.
   Browser erlauben Ton erst nach einem Fingertipp; der erste Tipp irgendwo schaltet ihn frei. */
import { store } from './util.js';

export const soundOn = () => store.get('kk-ton') !== 'aus';
let ctx = null; let sample = null; let ready = null;

export function prepare() {
  ready ??= (async () => {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    sample = await ctx.decodeAudioData(await (await fetch('media/miau.mp3')).arrayBuffer());
  })().catch((e) => { ready = null; console.warn('Ton nicht verfügbar', e); });
  return ready;
}
/** Muss direkt aus einem Fingertipp kommen, sonst bleibt der Ton gesperrt. */
export async function unlock() {
  if (!soundOn()) return;
  const loading = prepare();
  if (ctx && ctx.state !== 'running') await ctx.resume().catch(() => {});
  await loading;
}
export const audible = () => Boolean(soundOn() && sample && ctx.state === 'running');
/** Miaut sofort, wenn es geht. War der Ton noch gesperrt (z. B. nach einem Anruf), wird er erst freigeschaltet. */
export async function meow() {
  if (!audible()) await unlock();
  if (!audible()) return;
  const source = ctx.createBufferSource();
  source.buffer = sample; source.connect(ctx.destination); source.start();
}
/** Drei weiche Töne aufwärts. */
export function chime() {
  [523.25, 659.25, 783.99].forEach((frequency, i) => {
    const t = ctx.currentTime + i * 0.13;
    const tone = ctx.createOscillator(); const volume = ctx.createGain();
    tone.type = 'triangle'; tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, t); volume.gain.linearRampToValueAtTime(0.13, t + 0.02); volume.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    tone.connect(volume).connect(ctx.destination); tone.start(t); tone.stop(t + 0.75);
  });
}
/** Ein Leckerli knuspern: drei kurze, helle Knackser. */
export function crunch() {
  [0, 0.045, 0.1].forEach((delay, i) => {
    const t = ctx.currentTime + delay;
    const noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.04), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let k = 0; k < data.length; k += 1) data[k] = (Math.random() * 2 - 1) * (1 - k / data.length) ** 3;
    const source = ctx.createBufferSource(); const filter = ctx.createBiquadFilter(); const volume = ctx.createGain();
    source.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = 2600 - i * 500; filter.Q.value = 0.9; volume.gain.value = 0.5;
    source.connect(filter).connect(volume).connect(ctx.destination); source.start(t);
  });
}
/** Spricht mit der eingebauten deutschen Stimme des Geräts, falls es eine gibt. */
export function speak(text) {
  const voice = window.speechSynthesis?.getVoices().find((v) => /^de/i.test(v.lang));
  if (!voice) return;
  const words = new window.SpeechSynthesisUtterance(text);
  Object.assign(words, { voice, lang: voice.lang, pitch: 1.7, rate: 1.05, volume: 0.9 });
  window.speechSynthesis.speak(words);
}

prepare();
for (const type of ['pointerup', 'click']) document.addEventListener(type, () => { if (ctx?.state !== 'running') unlock(); }, { capture: true, passive: true });
