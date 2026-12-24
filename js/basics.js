/* Eingebaute Grundnahrungsmittel, damit Apfel und Nudeln ohne Barcode und ohne Internet gehen.
   Gerundete Richtwerte je 100 g oder 100 ml: Name, kcal, Eiweiß, Kohlenhydrate, Fett, übliche Portion, Bezeichnung.
   Zubereitetes steht als „gekocht“ oder „gebraten“ da, sonst gilt das Rohgewicht. */
const G = [
  // Obst
  ['Apfel', 52, 0.3, 12, 0.2, 150, 'Stück'], ['Banane', 89, 1.1, 20, 0.3, 120, 'Stück'], ['Birne', 57, 0.4, 12, 0.1, 160, 'Stück'], ['Orange', 47, 0.9, 9, 0.1, 160, 'Stück'],
  ['Mandarine', 50, 0.7, 10, 0.3, 70, 'Stück'], ['Kiwi', 61, 1.1, 11, 0.5, 75, 'Stück'], ['Pfirsich', 41, 0.9, 9, 0.2, 130, 'Stück'], ['Pflaume', 46, 0.7, 10, 0.3, 40, 'Stück'],
  ['Weintrauben', 69, 0.7, 16, 0.2, 125, 'Handvoll'], ['Erdbeeren', 32, 0.7, 6, 0.3, 150, 'Schale'], ['Himbeeren', 43, 1.2, 5, 0.5, 125, 'Schale'], ['Blaubeeren', 50, 0.7, 10, 0.4, 125, 'Schale'],
  ['Kirschen', 60, 1, 14, 0.3, 125, 'Handvoll'], ['Ananas', 50, 0.5, 12, 0.1, 100, 'Portion'], ['Mango', 60, 0.8, 14, 0.4, 150, 'Portion'], ['Wassermelone', 30, 0.6, 7, 0.2, 250, 'Stück'],
  ['Honigmelone', 36, 0.8, 8, 0.2, 200, 'Stück'], ['Zitrone', 29, 1, 3, 0.3, 60, 'Stück'], ['Grapefruit', 42, 0.8, 8, 0.1, 200, 'Stück'], ['Rosinen', 299, 3, 75, 0.5, 25, 'Handvoll'], ['Datteln, getrocknet', 282, 2.5, 68, 0.4, 10, 'Stück'],
  // Gemüse
  ['Gurke', 14, 0.6, 2, 0.1, 100, 'Portion'], ['Tomate', 18, 0.9, 3, 0.2, 80, 'Stück'], ['Paprika', 30, 1, 5, 0.3, 150, 'Stück'], ['Karotte', 39, 0.9, 7, 0.2, 80, 'Stück'],
  ['Brokkoli', 34, 2.8, 3, 0.4, 200, 'Portion'], ['Blumenkohl', 25, 1.9, 3, 0.3, 200, 'Portion'], ['Zucchini', 19, 1.6, 2, 0.4, 200, 'Stück'], ['Aubergine', 24, 1, 3, 0.2, 250, 'Stück'],
  ['Spinat', 23, 2.9, 1, 0.4, 150, 'Portion'], ['Kopfsalat', 14, 1.3, 1, 0.2, 50, 'Portion'], ['Eisbergsalat', 14, 1, 2, 0.1, 50, 'Portion'], ['Rucola', 25, 2.6, 2, 0.7, 40, 'Portion'], ['Feldsalat', 18, 1.8, 1, 0.4, 50, 'Portion'],
  ['Zwiebel', 40, 1.1, 8, 0.1, 80, 'Stück'], ['Champignons', 22, 3, 1, 0.3, 100, 'Portion'], ['Mais', 86, 3, 16, 1.2, 100, 'Portion'], ['Erbsen', 81, 5.5, 11, 0.4, 100, 'Portion'], ['Grüne Bohnen', 31, 1.9, 4, 0.2, 150, 'Portion'],
  ['Rotkohl', 31, 1.4, 5, 0.2, 150, 'Portion'], ['Sauerkraut', 19, 1.5, 2, 0.2, 150, 'Portion'], ['Spargel', 20, 2, 2, 0.1, 250, 'Portion'], ['Kürbis', 26, 1, 5, 0.1, 200, 'Portion'], ['Süßkartoffel', 86, 1.6, 17, 0.1, 200, 'Stück'], ['Avocado', 160, 2, 2, 15, 80, 'Hälfte'], ['Oliven', 145, 1, 2, 15, 20, 'Handvoll'],
  // Hülsenfrüchte und Soja
  ['Linsen, gekocht', 116, 9, 17, 0.4, 150, 'Portion'], ['Kidneybohnen, Dose', 105, 7, 14, 0.6, 125, 'Portion'], ['Kichererbsen, gekocht', 139, 7, 18, 2.6, 125, 'Portion'], ['Tofu', 125, 13, 2, 7.5, 125, 'Portion'], ['Hummus', 260, 7, 11, 20, 30, 'Esslöffel'],
  // Beilagen und Getreide
  ['Kartoffeln, gekocht', 77, 2, 16, 0.1, 200, 'Portion'], ['Kartoffelpüree', 95, 2, 14, 3.2, 200, 'Portion'], ['Bratkartoffeln', 150, 2.5, 19, 7, 200, 'Portion'], ['Pommes frites', 290, 3.5, 36, 14, 150, 'Portion'], ['Knödel', 110, 2.5, 23, 0.6, 90, 'Stück'],
  ['Reis, gekocht', 130, 2.7, 28, 0.3, 180, 'Portion'], ['Reis, roh', 350, 7, 78, 0.6, 65, 'Portion'], ['Nudeln, gekocht', 150, 5.5, 30, 0.9, 200, 'Portion'], ['Nudeln, roh', 355, 12.5, 71, 1.8, 100, 'Portion'], ['Couscous, gekocht', 112, 3.8, 22, 0.2, 180, 'Portion'], ['Spätzle', 165, 6, 28, 2.8, 200, 'Portion'], ['Gnocchi', 160, 3.8, 33, 0.8, 200, 'Portion'],
  ['Haferflocken', 370, 13.5, 59, 7, 50, 'Portion'], ['Müsli', 375, 10, 62, 8, 60, 'Portion'], ['Cornflakes', 378, 7.5, 84, 0.9, 40, 'Portion'], ['Mehl', 345, 10, 72, 1, 10, 'Esslöffel'],
  // Brot und Gebäck
  ['Mischbrot', 225, 6, 45, 1.2, 50, 'Scheibe'], ['Vollkornbrot', 210, 7, 38, 1.7, 50, 'Scheibe'], ['Toastbrot', 260, 8, 48, 3.5, 25, 'Scheibe'], ['Brötchen', 275, 9, 55, 1.5, 55, 'Stück'], ['Vollkornbrötchen', 240, 9, 43, 2.5, 60, 'Stück'], ['Brezel', 280, 8.5, 53, 3.5, 85, 'Stück'],
  ['Baguette', 260, 8.5, 53, 1.2, 60, 'Stück'], ['Croissant', 410, 8, 45, 22, 60, 'Stück'], ['Knäckebrot', 340, 10, 65, 1.7, 11, 'Scheibe'], ['Wrap', 305, 8, 50, 7, 62, 'Stück'],
  // Milchprodukte und Ei
  ['Joghurt 3,5 %', 64, 3.6, 4.5, 3.5, 150, 'Becher'], ['Joghurt 1,5 %', 48, 3.7, 4.7, 1.5, 150, 'Becher'], ['Griechischer Joghurt', 120, 5, 4, 10, 150, 'Portion'], ['Skyr', 63, 11, 4, 0.2, 150, 'Portion'], ['Magerquark', 68, 12, 4, 0.2, 250, 'Becher'], ['Speisequark 20 %', 105, 11, 3.5, 4.8, 125, 'Portion'], ['Hüttenkäse', 98, 12.5, 2.5, 4.3, 100, 'Portion'],
  ['Gouda', 356, 25, 0.1, 28, 30, 'Scheibe'], ['Emmentaler', 383, 28, 0.1, 30, 30, 'Scheibe'], ['Mozzarella', 250, 18, 1.5, 19, 125, 'Kugel'], ['Feta', 270, 16, 1, 23, 50, 'Portion'], ['Camembert', 300, 20, 0.2, 24, 30, 'Portion'], ['Parmesan', 400, 35, 0.1, 29, 10, 'Esslöffel'], ['Frischkäse', 250, 6, 3.5, 24, 25, 'Portion'],
  ['Butter', 740, 0.7, 0.6, 82, 10, 'Portion'], ['Margarine', 710, 0.2, 0.4, 80, 10, 'Portion'], ['Sahne 30 %', 290, 2.4, 3.3, 30, 30, 'Portion'], ['Schmand', 240, 2.8, 3.5, 24, 30, 'Esslöffel'], ['Ei', 155, 13, 1, 11, 55, 'Stück'], ['Rührei', 170, 11.5, 1.2, 13.5, 120, 'Portion'], ['Spiegelei', 190, 13.5, 0.8, 15, 55, 'Stück'],
  // Fleisch, Wurst, Fisch
  ['Hähnchenbrust, gebraten', 165, 31, 0, 3.6, 150, 'Portion'], ['Hähnchenbrust, roh', 105, 23.5, 0, 1.2, 180, 'Portion'], ['Putenbrust, roh', 105, 24, 0, 1, 180, 'Portion'], ['Hackfleisch, gemischt', 240, 18.5, 0, 18.5, 125, 'Portion'], ['Rinderhackfleisch', 215, 20, 0, 15, 125, 'Portion'], ['Rindersteak, gebraten', 190, 28, 0, 8.5, 180, 'Stück'],
  ['Schweineschnitzel, paniert', 230, 18, 14, 11.5, 150, 'Stück'], ['Schweinefilet, gebraten', 145, 27, 0, 4, 150, 'Portion'], ['Frikadelle', 240, 15, 9, 16, 100, 'Stück'], ['Bratwurst', 290, 13, 1, 26, 120, 'Stück'], ['Wiener Würstchen', 280, 13, 0.5, 25, 50, 'Stück'], ['Leberkäse', 280, 12, 1, 25, 120, 'Scheibe'],
  ['Kochschinken', 110, 20, 1, 3, 30, 'Scheibe'], ['Salami', 370, 21, 1, 31, 10, 'Scheibe'], ['Leberwurst', 320, 14, 1.5, 29, 25, 'Portion'], ['Speck', 330, 16, 0.5, 29, 20, 'Scheibe'], ['Lachs', 205, 20.5, 0, 13.5, 125, 'Filet'], ['Thunfisch, Dose im eigenen Saft', 108, 25, 0, 0.8, 130, 'Dose'], ['Fischstäbchen', 200, 12.5, 18, 8.5, 30, 'Stück'], ['Kabeljau', 80, 18, 0, 0.7, 150, 'Filet'], ['Garnelen', 85, 19, 0.5, 0.8, 100, 'Portion'],
  // Nüsse, Aufstrich, Süßes
  ['Mandeln', 600, 21, 6, 52, 25, 'Handvoll'], ['Walnüsse', 690, 15, 8, 66, 25, 'Handvoll'], ['Haselnüsse', 645, 14, 8, 61, 25, 'Handvoll'], ['Cashewkerne', 575, 18, 27, 45, 25, 'Handvoll'], ['Erdnüsse, geröstet', 610, 26, 12, 50, 25, 'Handvoll'], ['Erdnussbutter', 610, 25, 13, 50, 15, 'Esslöffel'],
  ['Honig', 320, 0.4, 80, 0, 15, 'Esslöffel'], ['Marmelade', 250, 0.4, 60, 0.1, 20, 'Esslöffel'], ['Nuss-Nougat-Creme', 540, 6, 57, 31, 15, 'Esslöffel'], ['Zucker', 400, 0, 100, 0, 4, 'Teelöffel'], ['Vollmilchschokolade', 540, 7, 57, 31, 20, 'Riegel'], ['Zartbitterschokolade', 550, 7, 46, 36, 20, 'Riegel'], ['Gummibärchen', 340, 6.5, 77, 0.2, 30, 'Handvoll'],
  ['Butterkeks', 440, 7.5, 74, 12, 5, 'Stück'], ['Kartoffelchips', 540, 6, 50, 34, 40, 'Schale'], ['Popcorn', 440, 9, 58, 16, 30, 'Schale'], ['Vanilleeis', 200, 3.5, 23, 10.5, 60, 'Kugel'], ['Marmorkuchen', 390, 6, 47, 19, 70, 'Stück'], ['Käsekuchen', 270, 7.5, 28, 14, 120, 'Stück'],
  // Öl und Soßen
  ['Olivenöl', 885, 0, 0, 100, 10, 'Esslöffel'], ['Rapsöl', 885, 0, 0, 100, 10, 'Esslöffel'], ['Ketchup', 105, 1.2, 24, 0.2, 20, 'Esslöffel'], ['Mayonnaise', 700, 1, 2, 77, 15, 'Esslöffel'], ['Senf', 90, 6, 6, 4, 10, 'Teelöffel'], ['Tomatensoße', 50, 1.5, 7, 1.5, 125, 'Portion'], ['Pesto', 450, 5, 6, 45, 25, 'Portion'], ['Bratensoße', 45, 1, 6, 2, 60, 'Portion'],
  // Fertige Gerichte
  ['Pizza Margherita', 235, 10, 31, 7.5, 350, 'Pizza'], ['Pizza Salami', 260, 11, 29, 11, 350, 'Pizza'], ['Döner im Fladenbrot', 215, 12, 20, 9.5, 380, 'Stück'], ['Hamburger', 255, 13, 29, 9.5, 110, 'Stück'], ['Cheeseburger', 265, 14, 27, 11.5, 120, 'Stück'], ['Currywurst', 240, 9.5, 8, 19, 200, 'Portion'],
  ['Spaghetti Bolognese', 135, 7, 16, 4.5, 350, 'Teller'], ['Lasagne', 150, 8, 13, 7.5, 350, 'Portion'], ['Chili con Carne', 105, 7.5, 8, 4.5, 350, 'Teller'], ['Gulasch', 120, 13, 4, 6, 250, 'Portion'], ['Linseneintopf', 85, 5, 11, 2, 400, 'Teller'], ['Hühnersuppe', 40, 3.5, 3.5, 1.3, 350, 'Teller'], ['Kartoffelsalat', 140, 2, 14, 8, 200, 'Portion'], ['Sushi', 150, 6, 26, 2.5, 30, 'Stück'], ['Pfannkuchen', 205, 7, 25, 8.5, 80, 'Stück'],
];
const ML = [
  ['Wasser', 0, 0, 0, 0, 250, 'Glas'], ['Kaffee, schwarz', 2, 0.1, 0.3, 0, 150, 'Tasse'], ['Tee, ungesüßt', 1, 0, 0.2, 0, 200, 'Tasse'], ['Cappuccino', 45, 2.4, 3.5, 2.4, 180, 'Tasse'], ['Latte Macchiato', 50, 2.8, 4, 2.7, 300, 'Glas'],
  ['Milch 3,5 %', 64, 3.4, 4.8, 3.5, 200, 'Glas'], ['Milch 1,5 %', 47, 3.4, 4.9, 1.5, 200, 'Glas'], ['Haferdrink', 45, 0.8, 7, 1.3, 200, 'Glas'], ['Sojadrink, ungesüßt', 33, 3.3, 0.5, 1.9, 200, 'Glas'], ['Mandeldrink, ungesüßt', 14, 0.5, 0.2, 1.2, 200, 'Glas'], ['Kakao', 80, 3.4, 11, 2.5, 200, 'Tasse'],
  ['Cola', 42, 0, 10.6, 0, 330, 'Dose'], ['Cola ohne Zucker', 0.5, 0, 0, 0, 330, 'Dose'], ['Limonade', 40, 0, 9.7, 0, 330, 'Glas'], ['Eistee', 28, 0, 6.8, 0, 250, 'Glas'], ['Energydrink', 46, 0, 11, 0, 250, 'Dose'], ['Orangensaft', 44, 0.7, 9.5, 0.2, 200, 'Glas'], ['Apfelsaft', 46, 0.1, 11, 0.1, 200, 'Glas'], ['Apfelschorle', 25, 0.1, 6, 0, 300, 'Glas'],
  ['Bier', 42, 0.5, 3, 0, 500, 'Flasche'], ['Alkoholfreies Bier', 26, 0.4, 5.5, 0, 500, 'Flasche'], ['Rotwein', 82, 0.1, 2.5, 0, 150, 'Glas'], ['Weißwein', 80, 0.1, 2.5, 0, 150, 'Glas'], ['Sekt', 80, 0.2, 3.5, 0, 100, 'Glas'],
];
const make = (unit) => ([name, kcal, protein, carbs, fat, portion, portionName]) => ({ name, brand: '', code: '', unit, base: 100, portion, portionName, per: { kcal, protein, carbs, fat } });
export const BASICS = [...G.map(make('g')), ...ML.map(make('ml'))];
