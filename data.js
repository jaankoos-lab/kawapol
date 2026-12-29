/* KAWAPOL – treści. Każdy tekst to para [polski, angielski].
   Znaczniki w tekstach: {w:50} woda w g, {c:15} kawa w g, {t:92} temperatura w °C – przeliczane na wybrane jednostki. */
'use strict';

const SCALE = [null,
  ['Ekstremalnie niska','Extremely low'],['Bardzo niska','Very low'],['Niska','Low'],
  ['Nieco niska','Slightly low'],['Średnia','Average'],['Nieco wysoka','Slightly high'],
  ['Wysoka','High'],['Bardzo wysoka','Very high'],['Ekstremalnie wysoka','Extremely high']];

const ATTRS = {
  fragrance:['Aromat ziaren','Fragrance (dry)'], aroma:['Aromat po zaparzeniu','Aroma (wet)'],
  flavor:['Smak','Flavour'], aftertaste:['Posmak','Aftertaste'],
  acidity:['Kwasowość','Acidity'], sweetness:['Słodycz','Sweetness'], texture:['Tekstura','Mouthfeel'],
  overall:['Ocena całościowa','Overall']
};
/* układ sekcji jak w arkuszu */
const GROUPS = [
  {id:'aroma', name:['Aromat','Aroma'], attrs:['fragrance','aroma'], wheel:true},
  {id:'taste', name:['Smak','Flavour'], attrs:['flavor','aftertaste'], wheel:true},
  {id:'body', name:['Kwasowość, słodycz, tekstura','Acidity, sweetness, mouthfeel'], attrs:['acidity','sweetness','texture']},
  {id:'overall', name:['Całość','Overall'], attrs:['overall']}
];

/* koło smaków – strona 2 arkusza: [klucz, polski, kolor, [[podgrupa, polski, [[nuta, polski]…]]…]] */
const WHEEL = [
 ['Fruity','Owocowe','#c8362f',[
  ['Berry','Jagodowe',[['Blackberry','Jeżyna'],['Raspberry','Malina'],['Blueberry','Borówka'],['Strawberry','Truskawka']]],
  ['Dried fruit','Suszone owoce',[['Raisin','Rodzynka'],['Prune','Suszona śliwka']]],
  ['Citrus fruit','Cytrusy',[['Grapefruit','Grejpfrut'],['Orange','Pomarańcza'],['Lemon','Cytryna'],['Lime','Limonka']]],
  ['Other fruit','Inne owoce',[['Coconut','Kokos'],['Cherry','Wiśnia'],['Pomegranate','Granat'],['Pineapple','Ananas'],['Grape','Winogrono'],['Apple','Jabłko'],['Peach','Brzoskwinia'],['Pear','Gruszka']]]]],
 ['Floral','Kwiatowe','#c2447c',[
  ['Floral notes','Kwiaty',[['Chamomile','Rumianek'],['Rose','Róża'],['Jasmine','Jaśmin']]],
  ['Black tea','Czarna herbata',[]]]],
 ['Sweet','Słodkie','#cf6a2d',[
  ['Brown sugar','Brązowy cukier',[['Molasses','Melasa'],['Maple syrup','Syrop klonowy'],['Caramelized','Karmel'],['Honey','Miód']]],
  ['Vanilla','Wanilia',[]],['Vanillin','Wanilina',[]],['Overall sweet','Ogólna słodycz',[]],['Sweet aromatics','Słodkie aromaty',[]]]],
 ['Nutty/Cocoa','Orzechowe / kakaowe','#94694a',[
  ['Nutty','Orzechy',[['Peanuts','Orzeszki ziemne'],['Hazelnut','Orzech laskowy'],['Almond','Migdał']]],
  ['Cocoa','Kakao',[['Chocolate','Czekolada'],['Dark chocolate','Gorzka czekolada']]]]],
 ['Spices','Przyprawy','#96263c',[
  ['Brown spice','Przyprawy korzenne',[['Anise','Anyż'],['Nutmeg','Gałka muszkatołowa'],['Cinnamon','Cynamon'],['Clove','Goździk']]],
  ['Pepper','Pieprz',[]],['Pungent','Ostre, drażniące',[]]]],
 ['Roasted','Palone','#a5502c',[
  ['Cereal','Zbożowe',[['Grain','Ziarno zbóż'],['Malt','Słód']]],
  ['Burnt','Przypalone',[['Acrid','Gryzące'],['Ashy','Popiół'],['Smoky','Dymne'],['Brown roast','Mocno palone']]],
  ['Tobacco','Tytoń',[]],['Pipe tobacco','Tytoń fajkowy',[]]]],
 ['Sour/Fermented','Kwaśne / fermentowane','#a88508',[
  ['Sour','Kwaśne',[['Sour aromatics','Kwaśne aromaty'],['Acetic acid','Kwas octowy'],['Butyric acid','Kwas masłowy'],['Isovaleric acid','Kwas izowalerianowy'],['Citric acid','Kwas cytrynowy'],['Malic acid','Kwas jabłkowy']]],
  ['Alcohol/Fermented','Alkohol / fermentacja',[['Winey','Winne'],['Whiskey','Whisky'],['Fermented','Sfermentowane'],['Overripe','Przejrzałe']]]]],
 ['Green/Vegetative','Zielone / roślinne','#3f7d3d',[
  ['Green','Zielone',[['Under-ripe','Niedojrzałe'],['Peapod','Groszek w strąku'],['Fresh','Świeża zieleń'],['Dark green','Ciemna zielenina'],['Vegetative','Warzywne'],['Hay-like','Siano'],['Herb-like','Zioła']]],
  ['Olive oil','Oliwa',[]],['Raw','Surowe',[]],['Beany','Fasolowe',[]]]],
 ['Other','Inne','#4a7f8c',[
  ['Papery/Musty','Papier / stęchlizna',[['Stale','Zwietrzałe'],['Cardboard','Karton'],['Papery','Papier'],['Woody','Drewno'],['Moldy/Damp','Pleśń, wilgoć'],['Musty/Dusty','Kurz'],['Musty/Earthy','Ziemia'],['Animalic','Zwierzęce'],['Meaty/Brothy','Rosół, mięso'],['Phenolic','Fenolowe']]],
  ['Chemical','Chemiczne',[['Bitter','Gorzkie'],['Salty','Słone'],['Medicinal','Leki'],['Petroleum','Ropa'],['Skunky','Skunks'],['Rubber','Guma']]]]]
];

const METHODS = {
  v60:['V60','V60'], aeropress:['AeroPress','AeroPress'], moka:['Kawiarka','Moka pot'],
  espresso:['Espresso','Espresso'], french:['French press','French press'], cupping:['Cupping','Cupping'], other:['Inna','Other']
};
const METHOD_INFO = {
  v60:['Czysty, lekki napar przez papierowy filtr','Clean, light brew through a paper filter'],
  aeropress:['Szybko, wygodnie i trudno zepsuć','Quick, handy and hard to get wrong'],
  moka:['Mocna, gęsta kawa z kuchenki','Strong, dense coffee from the hob'],
  espresso:['Skoncentrowany shot pod ciśnieniem','A concentrated shot under pressure'],
  french:['Pełny, oleisty napar z zanurzenia','Full, oily immersion brew']
};
const BREW_METHODS = ['v60','aeropress','moka','espresso','french'];

const G = {
  fine:['Bardzo drobne','Very fine'], medfine:['Średnio-drobne','Medium-fine'],
  med:['Średnie','Medium'], medcoarse:['Średnio-grube','Medium-coarse'], coarse:['Grube','Coarse']
};
const BASE = ['Przepis wyjściowy','Starting-point recipe'];

/* Etap: x – tekst; to – ile łącznie na wadze na koniec etapu; rodzaj zależy od tego, co kończy etap:
   sec – decyduje czas: odlicza i przechodzi samo;
   goal – czas to cel (liczba albo [od, do]): stoper w górę, przejście po kliknięciu;
   drain – spływanie wody, zwykły czas w s: tylko podpowiedź, bez odliczania;
   nic z powyższych – czekamy na zdarzenie: bez zegara. hint – stała podpowiedź, approx – tylko do sumy czasu */
const RECIPES = [
 {id:'v60-hoffmann-1', m:'v60', name:['Jedna filiżanka','One cup'], by:'James Hoffmann', c:15, w:250, temp:100, grind:G.medfine,
  about:['Pięć małych dolewek, dzięki którym mała porcja nie stygnie i parzy się równo. Dobry pierwszy wybór na co dzień.','Five small pours keep a small dose hot and evenly brewed. A good everyday first choice.'],
  tips:[['Woda prosto po zagotowaniu dotyczy jasnego palenia. Przy ciemniejszym zejdź niżej, np. do {t:92}.','Water straight off the boil suits light roasts. Go lower for darker ones, e.g. {t:92}.'],['Spływa dużo dłużej niż 3:00? Zmiel grubiej. Dużo szybciej? Drobniej.','Draining well past 3:00? Grind coarser. Much faster? Finer.']],
  prep:[['Zagotuj wodę','Boil the water'],['Włóż filtr, przelej go wrzątkiem i wylej tę wodę','Rinse the filter with boiling water and discard it'],['Wsyp {c:15} kawy, wyrównaj i wyzeruj wagę','Add {c:15} of coffee, level the bed, tare the scale']],
  s:[
   {x:['Preinfuzja: wlej wodę na kawę, aż waga pokaże {w:50}','Bloom: pour water onto the coffee until the scale shows {w:50}'],sec:10,to:50},
   {x:['Zakręć delikatnie dripperem','Swirl the dripper gently'],sec:5},
   {x:['Poczekaj, kawa się odgazowuje','Wait while the coffee degasses'],sec:30},
   {x:['Dolej wody, aż waga pokaże {w:100}','Pour water until the scale shows {w:100}'],sec:15,to:100},{x:['Przerwa: poczekaj, woda spływa','Pause: let the water drain'],sec:10},
   {x:['Dolej wody, aż waga pokaże {w:150}','Pour water until the scale shows {w:150}'],sec:10,to:150},{x:['Przerwa: poczekaj, woda spływa','Pause: let the water drain'],sec:10},
   {x:['Dolej wody, aż waga pokaże {w:200}','Pour water until the scale shows {w:200}'],sec:10,to:200},{x:['Przerwa: poczekaj, woda spływa','Pause: let the water drain'],sec:10},
   {x:['Dolej wody, aż waga pokaże {w:250}','Pour water until the scale shows {w:250}'],sec:10,to:250},
   {x:['Zakręć delikatnie dripperem','Swirl the dripper gently'],sec:5},
   {x:['Poczekaj, aż woda spłynie','Let it drain'],drain:55}]},
 {id:'v60-kasuya', m:'v60', name:['Metoda 4:6','4:6 method'], by:'Tetsu Kasuya', c:20, w:300, temp:92, grind:G.coarse,
  about:['Zwycięski sposób z World Brewers Cup 2016. Pierwsze 40% wody ustawia balans słodyczy i kwasowości, pozostałe 60% moc naparu.','The 2016 World Brewers Cup winner. The first 40% of water sets sweetness against acidity, the other 60% sets strength.'],
  tips:[['Słodziej: pierwsza dolewka {w:50}, druga {w:70}. Bardziej kwasowo: odwrotnie.','Sweeter: first pour {w:50}, second {w:70}. Brighter: the other way round.'],['Każda porcja powinna prawie spłynąć przed następną.','Each pour should almost drain before the next.']],
  prep:[['Podgrzej wodę do {t:92}','Heat water to {t:92}'],['Przelej filtr gorącą wodą i wylej ją','Rinse the filter and discard the water'],['Wsyp {c:20} grubo zmielonej kawy i wyzeruj wagę','Add {c:20} of coarse coffee, tare the scale']],
  s:[
   {x:['Dolewka 1: dolej wody, aż waga pokaże {w:60}','Pour 1: add water until the scale shows {w:60}'],sec:10,to:60},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:35},
   {x:['Dolewka 2: dolej wody, aż waga pokaże {w:120}','Pour 2: add water until the scale shows {w:120}'],sec:10,to:120},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:35},
   {x:['Dolewka 3: dolej wody, aż waga pokaże {w:180}','Pour 3: add water until the scale shows {w:180}'],sec:10,to:180},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:35},
   {x:['Dolewka 4: dolej wody, aż waga pokaże {w:240}','Pour 4: add water until the scale shows {w:240}'],sec:10,to:240},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:35},
   {x:['Dolewka 5: dolej wody, aż waga pokaże {w:300}','Pour 5: add water until the scale shows {w:300}'],sec:10,to:300},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:20},
   {x:['Zdejmij dripper, nawet jeśli jeszcze kapie','Lift the dripper off, even if it still drips']}]},
 {id:'v60-hoffmann-2', m:'v60', name:['Dzbanek na dwoje','Pot for two'], by:'James Hoffmann', c:30, w:500, temp:100, grind:G.medfine,
  about:['Znana technika „Ultimate V60” na większą porcję: preinfuzja i dwie długie dolewki.','The well-known “Ultimate V60” for a bigger batch: a bloom and two long pours.'],
  tips:[['Lej spokojnie i równo, bez celowania w ścianki filtra.','Pour calmly and evenly, away from the filter walls.']],
  prep:[['Zagotuj wodę','Boil the water'],['Przelej filtr wrzątkiem i wylej wodę','Rinse the filter and discard the water'],['Wsyp {c:30} kawy, zrób małe wgłębienie i wyzeruj wagę','Add {c:30} of coffee, make a small well, tare the scale']],
  s:[
   {x:['Preinfuzja: wlej wodę na kawę, aż waga pokaże {w:60}','Bloom: pour water onto the coffee until the scale shows {w:60}'],sec:10,to:60},
   {x:['Zakręć dripperem, aż wszystko będzie mokre','Swirl until all the coffee is wet'],sec:5},
   {x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:30},
   {x:['Dolej wody szybszym strumieniem, aż waga pokaże {w:300}','Pour water in a faster stream until the scale shows {w:300}'],sec:30,to:300},
   {x:['Dolej wody wolniejszym strumieniem, aż waga pokaże {w:500}','Pour water in a slower stream until the scale shows {w:500}'],sec:30,to:500},
   {x:['Zamieszaj kawę w filtrze łyżką, raz w prawo i raz w lewo','Stir the coffee in the filter once clockwise, once anticlockwise'],sec:10},
   {x:['Zakręć delikatnie dripperem','Swirl gently'],sec:5},
   {x:['Poczekaj, aż woda spłynie','Let it drain'],drain:90}]},
 {id:'v60-iced', m:'v60', name:['Na lodzie','Iced'], by:null, c:20, w:200, extra:['+ {w:100} lodu','+ {w:100} ice'], temp:95, grind:G.medfine,
  about:['Gorący, mocny napar spada prosto na lód. Szybkie schłodzenie zatrzymuje aromat.','A strong hot brew drips straight onto ice. Fast chilling keeps the aroma in.'],
  tips:[['Lód wlicza się do całości wody, dlatego gorącej jest mniej.','The ice counts towards total water, so there is less hot water.']],
  prep:[['Podgrzej wodę do {t:95}','Heat water to {t:95}'],['Przelej filtr nad zlewem','Rinse the filter over the sink'],['Wsyp {w:100} lodu do dzbanka','Put {w:100} of ice in the server'],['Wsyp {c:20} kawy i wyzeruj wagę','Add {c:20} of coffee, tare the scale']],
  s:[
   {x:['Preinfuzja: wlej wodę na kawę, aż waga pokaże {w:50}','Bloom: pour water onto the coffee until the scale shows {w:50}'],sec:10,to:50},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:35},
   {x:['Dolej wody, aż waga pokaże {w:125}','Pour water until the scale shows {w:125}'],sec:20,to:125},{x:['Przerwa: poczekaj, woda spływa','Pause: let the water drain'],sec:15},
   {x:['Dolej wody, aż waga pokaże {w:200}','Pour water until the scale shows {w:200}'],sec:20,to:200},
   {x:['Poczekaj, aż woda spłynie','Let it drain'],drain:65},
   {x:['Zamieszaj kawę z lodem, aż prawie się rozpuści, i przelej do szklanki','Stir the coffee with the ice until it has almost melted, then pour into a glass']}]},

 {id:'ap-hoffmann', m:'aeropress', name:['Prosty i powtarzalny','Simple and repeatable'], by:'James Hoffmann', c:11, w:200, temp:100, grind:G.medfine,
  about:['Bez odwracania i bez mieszania. Mało kawy, wrzątek i cierpliwość.','No flipping, no stirring. A small dose, boiling water and patience.'],
  tips:[['Wrzątek jest do jasnego palenia. Przy ciemnym zejdź nawet do {t:90}.','Boiling water is for light roasts. Go as low as {t:90} for dark.']],
  prep:[['Zagotuj wodę','Boil the water'],['Załóż sitko z filtrem i ustaw AeroPress na kubku','Fit the cap and filter, set the AeroPress on a mug'],['Wsyp {c:11} kawy, wyrównaj i wyzeruj wagę','Add {c:11} of coffee, level it, tare the scale']],
  s:[
   {x:['Wlej do AeroPressu {w:200} gorącej wody, mocząc całą kawę','Pour {w:200} of hot water into the AeroPress, wetting all the coffee'],sec:15,to:200},
   {x:['Włóż tłok na około 1 cm i zostaw','Insert the plunger about 1 cm and leave it'],sec:120},
   {x:['Chwyć cylinder razem z tłokiem i delikatnie zakręć','Hold brewer and plunger together, swirl gently'],sec:5},
   {x:['Poczekaj, aż fusy opadną','Let the grounds settle'],sec:30},
   {x:['Powoli wciskaj tłok do końca, kawa spływa do kubka','Press the plunger slowly to the end, coffee flows into the mug'],goal:30}]},
 {id:'ap-wendelboe', m:'aeropress', name:['Klasyk z Oslo','Oslo classic'], by:'Tim Wendelboe', c:14, w:200, temp:95, grind:G.medfine,
  about:['Krótkie parzenie z mieszaniem. Wyraźniejsza, mocniejsza filiżanka niż w metodzie bez mieszania.','A short, stirred brew. A more intense cup than the no-stir method.'],
  tips:[['Za gorzko? Zmiel odrobinę grubiej. Za kwaśno? Drobniej.','Too bitter? Grind slightly coarser. Too sour? Finer.']],
  prep:[['Podgrzej wodę do {t:95}','Heat water to {t:95}'],['Opłucz filtr i ustaw AeroPress na kubku','Rinse the filter, set the AeroPress on a mug'],['Wsyp {c:14} kawy i wyzeruj wagę','Add {c:14} of coffee, tare the scale']],
  s:[
   {x:['Wlej do AeroPressu {w:200} gorącej wody','Pour {w:200} of hot water into the AeroPress'],sec:10,to:200},
   {x:['Zamieszaj kawę 3 razy i włóż tłok, żeby nie kapało','Stir the coffee 3 times, insert the plunger to stop dripping'],sec:10},
   {x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:50},
   {x:['Wyjmij tłok i zamieszaj kawę 3 razy','Remove the plunger and stir the coffee 3 times'],sec:10},
   {x:['Włóż tłok i powoli wciśnij kawę do kubka','Insert the plunger and slowly press the coffee into the mug'],goal:20}]},
 {id:'ap-inverted', m:'aeropress', name:['Odwrócony','Inverted'], by:null, c:15, w:200, temp:90, grind:G.med,
  about:['AeroPress stoi do góry nogami, więc nic nie kapie przed czasem. Pełniejsze ciało i dużo kontroli.','The AeroPress stands upside down so nothing drips early. More body and plenty of control.'],
  tips:[['Uwaga przy obracaniu: w środku jest prawie wrząca woda. Trzymaj mocno tłok i kubek razem.','Careful when flipping: the water inside is very hot. Hold plunger and mug firmly together.']],
  prep:[['Podgrzej wodę do {t:90}','Heat water to {t:90}'],['Wsuń tłok na około 1,5 cm i postaw AeroPress do góry nogami','Insert the plunger about 1.5 cm and stand the AeroPress upside down'],['Wsyp {c:15} kawy i wyzeruj wagę','Add {c:15} of coffee, tare the scale']],
  s:[
   {x:['Preinfuzja: wlej wodę do AeroPressu, aż waga pokaże {w:50}, i zamieszaj','Bloom: pour water into the AeroPress until the scale shows {w:50}, then stir'],sec:15,to:50},
   {x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:15},{x:['Dolej wody do AeroPressu, aż waga pokaże {w:200}','Pour water into the AeroPress until the scale shows {w:200}'],sec:15,to:200},
   {x:['Zakręć sitko z mokrym filtrem i poczekaj','Screw on the cap with a wet filter and wait'],sec:45},
   {x:['Przyłóż kubek, trzymaj mocno i ostrożnie obróć','Put the mug on, hold tight and flip carefully'],approx:10},
   {x:['Powoli wciskaj tłok do syknięcia, kawa spływa do kubka','Press the plunger slowly until it hisses, coffee flows into the mug'],goal:25}]},

 {id:'moka-hot', m:'moka', name:['Z gorącą wodą','With hot water'], by:'James Hoffmann', c:15, w:150, temp:100, grind:G.medfine,
  about:['Wrzątek w dolnym zbiorniku skraca czas na kuchence, więc kawa mniej się przegrzewa i jest łagodniejsza.','Boiling water in the base shortens time on the hob, so the coffee overheats less and tastes softer.'],
  tips:[['Ilości są dla kawiarki na 3 filiżanki. W innej napełnij sitko do pełna, a wodę wlej tuż poniżej zaworu.','Amounts fit a 3-cup pot. For other sizes fill the basket and keep water just below the valve.'],['Nie ubijaj kawy w sitku.','Do not tamp the coffee.']],
  prep:[['Zagotuj wodę w czajniku','Boil water in a kettle'],['Wsyp {c:15} kawy do sitka i wyrównaj, bez ubijania','Fill the basket with {c:15} of coffee, level it, no tamping'],['Wlej wrzątek do dolnej części, tuż poniżej zaworu','Pour boiling water into the base, just below the valve'],['Skręć kawiarkę przez ściereczkę, bo dół parzy','Screw it together with a towel: the base is hot']],
  s:[
   {x:['Postaw kawiarkę na małym ogniu z otwartą pokrywką i czekaj na pierwsze krople','Put the moka pot on low heat, lid open, wait for the first drops']},
   {x:['Kawa płynie: zmniejsz ogień pod kawiarką, strumień ma być spokojny','Coffee is flowing: lower the heat under the pot, keep the stream calm'],to:110},
   {x:['Zaczyna bulgotać: zdejmij kawiarkę z ognia i schłodź jej dół pod zimną wodą','It starts to sputter: take it off and cool the base under cold water']},
   {x:['Zamieszaj kawę i od razu przelej ją do filiżanek','Stir the coffee and pour it into cups straight away']}]},
 {id:'moka-classic', m:'moka', name:['Tradycyjnie','The traditional way'], by:null, c:15, w:150, tempText:['zimna','cold'], grind:G.medfine,
  about:['Klasyczny domowy sposób z zimną wodą. Napar jest cięższy i bardziej gorzki.','The classic home way with cold water. A heavier, more bitter cup.'],
  tips:[['Ilości są dla kawiarki na 3 filiżanki. Wodę zawsze wlewaj poniżej zaworu bezpieczeństwa.','Amounts fit a 3-cup pot. Always keep water below the safety valve.']],
  prep:[['Wlej zimną wodę do dolnej części, tuż poniżej zaworu','Pour cold water into the base, just below the valve'],['Wsyp {c:15} kawy do sitka, wyrównaj, nie ubijaj','Fill the basket with {c:15} of coffee, level, no tamping'],['Mocno skręć kawiarkę','Screw it together firmly']],
  s:[
   {x:['Postaw kawiarkę na średnim ogniu i czekaj na pierwsze krople','Put the moka pot on medium heat, wait for the first drops']},
   {x:['Kawa płynie: zmniejsz ogień pod kawiarką','Coffee is flowing: lower the heat under the pot'],to:110},
   {x:['Zdejmij kawiarkę z ognia, gdy strumień zrobi się jasny i zacznie bulgotać','Take it off when the stream turns pale and sputters']},
   {x:['Zamieszaj kawę i przelej ją do filiżanek','Stir the coffee and pour it into cups']}]},

 {id:'esp-classic', m:'espresso', name:['Klasyczne 1:2','Classic 1:2'], by:null, c:18, w:36, out:true, temp:93, grind:G.fine,
  about:['Punkt wyjścia do ustawiania młynka: podwójny shot, około 25–30 sekund.','Your baseline for dialling in: a double shot in about 25–30 seconds.'],
  tips:[['Szybciej niż 25 s i kwaśno: zmiel drobniej. Wolniej niż 30 s i gorzko: grubiej.','Under 25 s and sour: grind finer. Over 30 s and bitter: coarser.'],['Zmieniaj jedną rzecz naraz.','Change one thing at a time.']],
  prep:[['Rozgrzej ekspres i kolbę','Warm up the machine and portafilter'],['Wsyp {c:18} kawy, rozprowadź i ubij równo','Dose {c:18}, distribute and tamp level'],['Przepłucz grupę, wepnij kolbę, postaw filiżankę na wadze i wyzeruj','Flush the group, lock in, put the cup on the scale and tare']],
  s:[
   {x:['Włącz ekspres i zatrzymaj, gdy w filiżance będzie {w:36} kawy','Start the shot and stop when there is {w:36} of coffee in the cup'],goal:[25,30],to:36},
   {x:['Zamieszaj espresso w filiżance i spróbuj','Stir the espresso and taste']}]},
 {id:'esp-ristretto', m:'espresso', name:['Ristretto','Ristretto'], by:null, c:18, w:25, out:true, temp:93, grind:G.fine,
  about:['Krótszy, gęsty i słodki shot. Dobrze znosi mleko.','Shorter, dense and sweet. Holds up well in milk.'],
  tips:[['Jeśli wychodzi kwaśne, zmiel drobniej albo wydłuż do {w:28}.','If it tastes sour, grind finer or run to {w:28}.']],
  prep:[['Rozgrzej ekspres i kolbę','Warm up the machine and portafilter'],['Wsyp {c:18} kawy, rozprowadź i ubij równo','Dose {c:18}, distribute and tamp level'],['Przepłucz grupę, wepnij kolbę, wyzeruj wagę z filiżanką','Flush, lock in, tare the scale with the cup']],
  s:[
   {x:['Włącz ekspres i zatrzymaj, gdy w filiżance będzie {w:25} kawy','Start the shot and stop when there is {w:25} of coffee in the cup'],goal:[20,25],to:25},
   {x:['Zamieszaj kawę w filiżance i spróbuj','Stir the coffee in the cup and taste']}]},
 {id:'esp-turbo', m:'espresso', name:['Turbo 1:3','Turbo 1:3'], by:null, c:15, w:45, out:true, temp:94, gl:.5, grind:['Drobne, ale grubsze niż do klasycznego','Fine, but coarser than for a classic shot'],
  about:['Grubsze mielenie, szybki przepływ, lżejszy i bardziej owocowy shot. Dla jasno palonych kaw.','Coarser grind, fast flow, a lighter and fruitier shot. For light roasts.'],
  tips:[['Jeśli ekspres na to pozwala, obniż ciśnienie do około 6 barów.','If your machine allows it, drop the pressure to about 6 bar.']],
  prep:[['Rozgrzej ekspres i kolbę','Warm up the machine and portafilter'],['Wsyp {c:15} kawy, rozprowadź i ubij równo','Dose {c:15}, distribute and tamp level'],['Przepłucz grupę, wepnij kolbę, wyzeruj wagę z filiżanką','Flush, lock in, tare the scale with the cup']],
  s:[
   {x:['Włącz ekspres i zatrzymaj, gdy w filiżance będzie {w:45} kawy','Start the shot and stop when there is {w:45} of coffee in the cup'],goal:[12,18],to:45},
   {x:['Zamieszaj kawę w filiżance i spróbuj','Stir the coffee in the cup and taste']}]},

 {id:'fp-hoffmann', m:'french', name:['Bez wciskania','No plunge'], by:'James Hoffmann', c:30, w:500, temp:100, grind:G.med,
  about:['Dłuższe czekanie zamiast mocnego wciskania. Fusy opadają na dno i w filiżance jest dużo mniej osadu.','A longer wait instead of a hard plunge. Grounds sink, so there is far less sludge in the cup.'],
  tips:[['Im dłużej poczekasz po zebraniu piany, tym czystszy napar. Kawa i tak jest jeszcze gorąca.','The longer you wait after skimming, the cleaner the cup. It will still be hot.']],
  prep:[['Zagotuj wodę','Boil the water'],['Wsyp {c:30} średnio zmielonej kawy i wyzeruj wagę','Add {c:30} of medium-ground coffee, tare the scale']],
  s:[
   {x:['Wlej do dzbanka {w:500} gorącej wody, mocząc całą kawę','Pour {w:500} of hot water into the press, wetting all the coffee'],sec:20,to:500},
   {x:['Poczekaj, kawa się parzy. Nic nie rób','Wait while the coffee steeps. Do nothing'],sec:220},
   {x:['Przełam kożuch łyżką, a potem zbierz pianę i to, co pływa','Break the crust with a spoon, then scoop off foam and floating bits'],approx:30},
   {x:['Poczekaj, aż drobiny opadną','Let the fines settle'],sec:300},
   {x:['Opuść tłok tylko do powierzchni i powoli nalej kawę do filiżanek','Lower the plunger just to the surface and slowly pour the coffee into cups']}]},
 {id:'fp-classic', m:'french', name:['Klasyczne 4 minuty','Classic 4 minutes'], by:null, c:30, w:500, temp:95, grind:G.coarse,
  about:['Najbardziej znany sposób: pełne ciało i gotowe po czterech minutach.','The best-known way: full body, done in four minutes.'],
  tips:[['Przelej całość od razu, bo na fusach kawa dalej się parzy i gorzknieje.','Decant it all at once: coffee left on the grounds keeps brewing and turns bitter.']],
  prep:[['Podgrzej wodę do {t:95} i ogrzej dzbanek','Heat water to {t:95} and warm the press'],['Wsyp {c:30} grubo zmielonej kawy i wyzeruj wagę','Add {c:30} of coarse coffee, tare the scale']],
  s:[
   {x:['Wlej do dzbanka {w:500} gorącej wody','Pour {w:500} of hot water into the press'],sec:20,to:500},
   {x:['Zamieszaj kawę i przykryj pokrywką z podniesionym tłokiem','Stir the coffee and put the lid on with the plunger up'],sec:15},
   {x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:205},
   {x:['Wciskaj tłok powoli, bez siły','Press slowly, without force'],goal:20},
   {x:['Od razu przelej całą kawę z dzbanka do filiżanek','Pour all the coffee from the press into cups straight away']}]},

 {id:'cupping', m:'cupping', name:['Cupping krok po kroku','Cupping step by step'], by:null, c:8.25, w:150, extra:['na każdą miseczkę','per bowl'], temp:93, gl:2.5, grind:['Nieco grubsze niż do przelewu','Slightly coarser than for filter'],
  about:['Stoper prowadzi przez zalanie, przełamanie kożucha i kolejne momenty próbowania.','The timer leads you through pouring, breaking the crust and each tasting moment.'],
  tips:[['Kawy zalewaj w tej samej kolejności, w której potem przełamujesz kożuch.','Break the crusts in the same order you poured.']],
  prep:[['Przygotuj jednakowe miseczki, łyżki i szklankę z wodą do płukania','Set out identical bowls, spoons and a glass for rinsing'],['Zmiel po {c:8.25} na miseczkę, najwyżej 15 minut przed zalaniem','Grind {c:8.25} per bowl, at most 15 minutes before pouring'],['Powąchaj suche ziarna i oceń „Aromat ziaren”','Smell the dry grounds and score “Fragrance”'],['Podgrzej wodę do {t:93}','Heat water to {t:93}']],
  s:[
   {x:['Zalej kawę w miseczkach gorącą wodą, po {w:150}','Pour hot water onto the coffee, {w:150} per bowl'],sec:30,to:150},
   {x:['Zostaw miseczki w spokoju, nie ruszaj kożucha','Leave them alone, do not touch the crust'],sec:210},
   {x:['Przełam kożuch: 3 ruchy łyżką z nosem tuż nad miseczką. Oceń „Aromat po zaparzeniu”','Break the crust: 3 strokes, nose close to the bowl. Score “Aroma”']},
   {x:['Zbierz pianę z kawy dwiema łyżkami','Skim the foam off the coffee with two spoons']},
   {x:['Poczekaj, aż kawa przestygnie do ok. {t:70}','Let the coffee cool to about {t:70}'],hint:['Zwykle 8–10 minut od zalania','Usually 8–10 minutes after pouring']},
   {x:['Nabierz kawę łyżką i siorbnij. Oceń „Smak” i „Posmak”','Slurp from the spoon. Score “Flavour” and “Aftertaste”']},
   {x:['Kawa jest cieplejsza niż letnia (ok. {t:60}). Oceń „Kwasowość” i „Teksturę”','Still warm (about {t:60}). Score “Acidity” and “Mouthfeel”']},
   {x:['Prawie temperatura pokojowa. Oceń „Słodycz” i „Ocenę całościową”','Nearly room temperature. Score “Sweetness” and “Overall”']}]}
];

/* Baza wiedzy. Bloki: ['p',t] akapit, ['h',t] nagłówek, ['ul',[t]] lista, ['ol',[t]] kroki, ['tbl',[nagłówki],[[komórki]]], ['note',t], ['btn',akcja,wartość,t] */
const ARTICLES = [
 {id:'cupping', icon:'cupping', title:['Cupping','Cupping'], lead:['Jak porównać kilka kaw na równych zasadach','How to compare coffees on equal terms'],
  body:[
   ['p',['Cupping to najprostszy sposób na uczciwe porównanie kaw. Każdą zalewasz tak samo, w takiej samej miseczce, bez filtra i bez techniki nalewania. Różnice, które czujesz, pochodzą wtedy z ziaren, a nie z parzenia.','Cupping is the simplest fair way to compare coffees. Each one is brewed the same way, in the same bowl, with no filter and no pouring technique. The differences you taste then come from the beans, not from the brewing.']],
   ['h',['Czego potrzebujesz','What you need']],
   ['ul',[['Jednakowe miseczki lub szklanki, ok. 200–270 ml','Identical bowls or glasses, about 200–270 ml'],['Waga, młynek, czajnik i stoper','Scale, grinder, kettle and timer'],['Głęboka łyżka dla każdej osoby i szklanka wody do płukania','A deep spoon per person and a glass of water for rinsing'],['Arkusz oceny, czyli sekcja „Ocena” w tej aplikacji','A score sheet: the “Rate” section of this app']]],
   ['h',['Proporcje','Ratio']],
   ['tbl',[['Co','What'],['Ile','How much']],[[['Kawa','Coffee'],['{c:8.25} na {w:150} wody','{c:8.25} per {w:150} of water']],[['Temperatura wody','Water temperature'],['ok. {t:93}','about {t:93}']],[['Mielenie','Grind'],['nieco grubsze niż do przelewu','slightly coarser than filter']],[['Miseczki na jedną kawę','Bowls per coffee'],['profesjonalnie 5, w domu wystarczy 1–3','5 in professional use, 1–3 is fine at home']]]],
   ['p',['Masz inną miseczkę? Licz 5,5 g kawy na każde 100 ml wody.','Different bowl? Use 5.5 g of coffee for every 100 ml of water.']],
   ['h',['Przebieg','Step by step']],
   ['ol',[['Zmiel kawę najwyżej 15 minut przed zalaniem i powąchaj ją na sucho.','Grind no more than 15 minutes before pouring and smell it dry.'],['Zalej do pełna i zostaw na 3–5 minut. Na wierzchu powstanie kożuch.','Fill the bowls and leave them for 3–5 minutes. A crust forms on top.'],['Przełam kożuch łyżką, z nosem blisko miseczki. Wtedy aromat jest najmocniejszy.','Break the crust with a spoon, nose close to the bowl. The aroma peaks at this moment.'],['Zbierz pianę i pływające drobiny.','Skim off the foam and floating bits.'],['Po 8–10 minutach od zalania zacznij próbować. Siorbnij energicznie, żeby kawa rozlała się po całym języku.','Start tasting 8–10 minutes after pouring. Slurp hard so the coffee covers your whole tongue.'],['Wracaj do każdej kawy, gdy stygnie. Smak bardzo się zmienia.','Return to every coffee as it cools. The taste changes a lot.'],['Płucz łyżkę między miseczkami.','Rinse your spoon between bowls.']]],
   ['btn','recipe','cupping',['Włącz stoper cuppingu','Open the cupping timer']],
   ['h',['Co oceniać i kiedy','What to score and when']],
   ['tbl',[['Cecha','Attribute'],['Moment','When']],[
     [['Aromat ziaren','Fragrance'],['na sucho, po zmieleniu','dry, after grinding']],
     [['Aromat po zaparzeniu','Aroma'],['przy przełamaniu kożucha','when breaking the crust']],
     [['Smak i posmak','Flavour, aftertaste'],['ok. {t:71}','about {t:71}']],
     [['Kwasowość i tekstura','Acidity, mouthfeel'],['między {t:71} a {t:60}','between {t:71} and {t:60}']],
     [['Słodycz','Sweetness'],['poniżej {t:38}','below {t:38}']],
     [['Ocena całościowa','Overall'],['na końcu','at the end']]]],
   ['h',['Jak czytać skalę 1–9','How to read the 1–9 scale']],
   ['p',['Skala mówi o wrażeniu jakości, a nie o natężeniu. Kawa o łagodnej, ale pięknej kwasowości może dostać 8, a agresywnie kwaśna 3. Piątka oznacza średnią jakość.','The scale is about impression of quality, not intensity. A gentle but lovely acidity can score 8, an aggressive one 3. Five means average quality.']],
   ['ul',[['Zacznij od 5 i zastanów się, czy kawa jest lepsza, czy gorsza.','Start at 5 and ask whether the coffee is better or worse.'],['Zapisuj nuty od razu. Druga strona arkusza, koło smaków, jest pod przyciskiem „Nuty”.','Write notes at once. The flavour wheel from the sheet sits under the “Notes” button.'],['Oceniajcie w ciszy, a rozmawiajcie po wszystkim. Cudza opinia łatwo zmienia własną.','Score in silence, talk afterwards. Other people’s opinions easily change your own.']]],
   ['btn','newrate','cupping',['Zacznij cupping','Start a cupping']],
   ['h',['Ślepy cupping','Blind cupping']],
   ['p',['Kiedy znasz nazwę i cenę, trudno ocenić kawę uczciwie. W ślepym cuppingu widzisz tylko litery, a nazwy odkrywasz po ocenieniu. Z pomocnikiem aplikacja losuje litery i pokazuje listę tylko jemu. W pojedynkę chowasz karteczki z nazwami pod miseczkami i mieszasz miseczki, zanim zalejesz kawę.','Knowing the name and price makes it hard to score a coffee fairly. In a blind cupping you see only letters and reveal the names after scoring. With a helper, the app draws the letters and shows the list only to them. On your own, you hide labels under the bowls and shuffle them before adding water.']],
   ['btn','blind','',['Zacznij ślepy cupping','Start a blind cupping']]],
  src:[['SCA: Protocols & Best Practices','https://sca.coffee/research/protocols-best-practices'],['SCA: Heritage Coffee Standards','https://www.sca.coffee/heritage-coffee-standards']]},
 {id:'water', icon:'drop', title:['Woda do kawy','Water for coffee'], lead:['Kawa przelewowa to w ponad 98% woda','Filter coffee is over 98% water'],
  body:[
   ['p',['Dobra woda do kawy jest czysta, bez zapachu chloru i ma trochę minerałów. Minerały pomagają wydobyć smak z ziaren, ale ich nadmiar go tłumi.','Good coffee water is clean, free of chlorine smell and has some minerals. Minerals help pull flavour out of the beans, but too many mute it.']],
   ['h',['Wartości docelowe','Target values']],
   ['tbl',[['Parametr','Parameter'],['Cel','Target'],['Zakres','Range']],[
     [['Zapach','Odour'],['brak','none'],['–','–']],
     [['Chlor','Chlorine'],['0','0'],['–','–']],
     [['TDS (suma minerałów)','TDS (total minerals)'],['150 mg/l','150 mg/l'],['75–250','75–250']],
     [['Twardość wapniowa','Calcium hardness'],['–','–'],['50–175 ppm CaCO₃','50–175 ppm CaCO₃']],
     [['Zasadowość','Alkalinity'],['40 ppm','40 ppm'],['40–70 ppm CaCO₃','40–70 ppm CaCO₃']],
     [['pH','pH'],['7','7'],['6–8','6–8']],
     [['Sód','Sodium'],['ok. 10 mg/l','about 10 mg/l'],['–','–']]]],
   ['note',['To zalecenia SCA (Specialty Coffee Association) z różnych wydań standardu. Starsze wydania podają węższe zakresy, np. twardość 17–85 mg/l i pH 6,5–7,5. Traktuj je jako kierunek, a nie granicę.','These are SCA (Specialty Coffee Association) recommendations from several editions. Older ones give narrower ranges, e.g. hardness 17–85 mg/l and pH 6.5–7.5. Treat them as a direction, not a limit.']],
   ['h',['Co robi każdy parametr','What each one does']],
   ['ul',[['Twardość (wapń i magnez) pomaga w ekstrakcji. Za niska: kawa płaska i pusta. Za wysoka: ciężka, a w sprzęcie osadza się kamień.','Hardness (calcium and magnesium) drives extraction. Too low: flat, hollow coffee. Too high: heavy coffee and limescale.'],['Zasadowość neutralizuje kwasy. Za wysoka gasi kwasowość i kawa smakuje kredowo. Za niska daje ostrą, kwaśną filiżankę.','Alkalinity neutralises acids. Too high kills acidity and tastes chalky. Too low gives a sharp, sour cup.'],['Chlor psuje aromat i trzeba się go pozbyć.','Chlorine spoils aroma and has to go.']]],
   ['h',['W praktyce','In practice']],
   ['ul',[['Kranówka: sprawdź parametry na stronie swoich wodociągów. W wielu miejscach w Polsce jest za twarda.','Tap water: check your supplier’s website. In many parts of Poland it is too hard.'],['Dzbanek filtrujący usuwa chlor i obniża twardość. To najłatwiejsza poprawa.','A filter jug removes chlorine and lowers hardness. It is the easiest upgrade.'],['Butelkowana: szukaj niskiej mineralizacji, mniej więcej 100–200 mg/l, i niewielkiej ilości wodorowęglanów.','Bottled: look for low mineral content, roughly 100–200 mg/l, and little bicarbonate.'],['Destylowana lub z odwróconej osmozy sama się nie nadaje. Trzeba dodać do niej minerały.','Distilled or reverse-osmosis water does not work on its own. Minerals have to be added.']]],
   ['p',['Prosty test: zaparz tę samą kawę na dwóch wodach i porównaj je w cuppingu.','A simple test: brew the same coffee with two waters and cup them side by side.']],
   ['btn','go','water',['Otwórz kalkulator wody','Open the water calculator']]],
  src:[['SCA: Heritage Coffee Standards','https://www.sca.coffee/heritage-coffee-standards'],['SCAA: Water for Brewing Specialty Coffee (2009)','https://cdn.shopify.com/s/files/1/0561/9102/5336/files/water-standards.pdf']]}
];
