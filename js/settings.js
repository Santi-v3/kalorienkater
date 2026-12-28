/* Einstellungen: Ziel, Lebensmittel, Darstellung, Daten und Konto. */
import { chevron, esc, store, today, whole } from './util.js';
import { GOALS } from './nutrition.js';
import { dayTarget, state } from './state.js';
import { device, installGuide, isInstalled } from './install.js';
import { greetingOn } from './greeting.js';
import { soundOn } from './sound.js';
import { hasNews } from './report.js';
import { openSheet } from './ui.js';
import { VERSION } from './version.js';

const THEMES = [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']];
export const theme = () => store.get('kk-theme') || 'auto';
export function setTheme(t) { store.set('kk-theme', t); if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t; }

const row = (act, title, value = '', sub = '') => `<button class="cell" data-act="${act}"><span class="cell-main"><span class="cell-title">${title}</span>${sub ? `<span class="cell-sub">${sub}</span>` : ''}</span><span class="cell-value">${esc(value)}</span>${chevron()}</button>`;
export function settingsView() {
  const goal = dayTarget(today());
  return `<h2 class="large-title">Einstellungen</h2>
    <div class="section"><div class="list">${row('goal', 'Dein Ziel', goal ? `${GOALS[goal.goal]}, ${whole(goal.base)} kcal` : 'einrichten')}${row('mine', 'Eigene Lebensmittel', String(state.foods.length))}</div></div>
    <div class="section"><div class="section-head"><h2>Darstellung</h2></div><div class="seg" role="group" aria-label="Darstellung">${THEMES.map(([id, l]) => `<button data-act="theme" data-theme="${id}" class="${id === theme() ? 'on' : ''}">${l}</button>`).join('')}</div>
      <div class="list" style="margin-top:12px"><label class="cell"><span class="cell-main"><span class="cell-title">Einstein miaut</span></span><input type="checkbox" class="switch" id="sound" ${soundOn() ? 'checked' : ''}></label><label class="cell"><span class="cell-main"><span class="cell-title">Begrüßung beim Öffnen</span></span><input type="checkbox" class="switch" id="hallo" ${greetingOn() ? 'checked' : ''}></label></div></div>
    <div class="section"><div class="list">${device() !== 'other' && !isInstalled() ? row('install', 'Als App installieren') : ''}${row('report', 'Problem oder Wunsch melden', hasNews() ? 'Neue Antwort' : '')}${row('data', 'Wo meine Daten liegen')}</div></div>
    ${state.isAdmin ? `<div class="section"><div class="section-head"><h2>Admin</h2></div><div class="list">${row('admin', 'Admin-Bereich', '', 'Meldungen, Konten, Passwort-Links')}</div><p class="section-foot">Das siehst nur du.</p></div>` : ''}
    <div class="section"><div class="section-head"><h2>Konto</h2></div><div class="list"><div class="cell"><span class="cell-main"><span class="cell-title">${esc(state.backend?.name || 'Angemeldet')}</span><span class="cell-sub">${esc(state.backend?.email || '')}</span></span></div>
      <button class="cell action" data-act="logout">Abmelden</button><button class="cell destructive" data-act="delete-account">Konto löschen</button></div>
      <p class="section-foot center">Kalorienkater ${VERSION}</p></div>`;
}
export const openInstall = () => openSheet({ id: 'install', title: 'Als App installieren', left: 'Fertig', body: `<div class="section"><div class="list">${installGuide()}</div></div>` });
const DATA = [
  ['Was du einträgst', 'Essen, Gewicht, Bewegung und deine Angaben zum Ziel liegen in einer Datenbank von Supabase in Frankfurt. In der App siehst nur du sie, auch andere Konten nicht. Wer die App eingerichtet hat, verwaltet die Datenbank und könnte dort hineinsehen. Im Admin-Bereich der App sieht diese Person nur dein Konto (Name, E-Mail, seit wann, zuletzt da), nie Essen oder Gewicht.'],
  ['Barcode und Suche', 'Das Kamerabild bleibt auf deinem Gerät. Die Nummer oder dein Suchwort geht an Open Food Facts, ohne deinen Namen. Wie bei jeder Internetseite sieht der Anbieter dabei deine Internetadresse.'],
  ['Fotos vom Essen', 'Das Foto wird verkleinert und zum Erkennen an Cloudflare geschickt, ohne deinen Namen. Dort schätzt eine KI, was es ist. Die App speichert das Foto nicht. Gezählt wird nur, wie viele Fotos du am Tag schickst.'],
  ['Meldungen', 'Was du unter „Problem oder Wunsch melden“ schreibst, liest die Person, die die App eingerichtet hat, mit deinem Namen. Dazu kommen Version und Art des Geräts, nichts aus deinem Tagebuch.'],
  ['Löschen', '„Konto löschen“ entfernt dein Konto und alle Einträge sofort aus der Datenbank. Das lässt sich nicht rückgängig machen.'],
];
export const openData = () => openSheet({ id: 'data', title: 'Wo meine Daten liegen', left: 'Fertig', body: `${DATA.map(([t, x]) => `<div class="section"><div class="section-head"><h2>${t}</h2></div><div class="list"><div class="cell"><p>${x}</p></div></div></div>`).join('')}<div class="section"><p class="section-foot">Produktdaten: <a class="link" href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, freie Datenbank unter ODbL-Lizenz. Grundnahrungsmittel: gerundete Richtwerte.</p></div>` });
