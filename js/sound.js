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
/** Klatschen: ein kurzes Rauschen und darunter ein dumpfer Schlag. */
export function clapSound() {
  const t = ctx.currentTime;
  const noise = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
  const source = ctx.createBufferSource(); const filter = ctx.createBiquadFilter(); const volume = ctx.createGain();
  source.buffer = noise; filter.type = 'bandpass'; filter.frequency.value = 1500; filter.Q.value = 0.7; volume.gain.value = 0.9;
  source.connect(filter).connect(volume).connect(ctx.destination); source.start(t);
  const thump = ctx.createOscillator(); const low = ctx.createGain();
  thump.frequency.setValueAtTime(190, t); thump.frequency.exponentialRampToValueAtTime(70, t + 0.1);
  low.gain.setValueAtTime(0.5, t); low.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  thump.connect(low).connect(ctx.destination); thump.start(t); thump.stop(t + 0.15);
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
