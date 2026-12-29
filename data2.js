/* KAWAPOL 1.3 – sprzęt, nowe metody, kawy mleczne i nowe artykuły. Format tekstów jak w data.js; {m:120} to mleko w ml. */
'use strict';
Object.assign(METHODS, {chemex:['Chemex','Chemex'], switch:['Hario Switch','Hario Switch'], siphon:['Syfon','Siphon'], drip:['Ekspres przelewowy','Drip machine'], milk:['Kawy mleczne','Milk drinks']});
Object.assign(METHOD_INFO, {
  chemex:['Bardzo czysty napar przez gruby filtr','Very clean cup through a thick filter'],
  switch:['Przelew i zanurzenie w jednym, z zaworem','Pour-over and immersion in one, with a valve'],
  siphon:['Efektowne parzenie parą i podciśnieniem','A showpiece: vapour pressure and vacuum'],
  drip:['Większy dzbanek bez pilnowania','A bigger pot with no fuss'],
  milk:['Od espresso przez spienianie po nalewanie','From espresso through frothing to pouring']
});
BREW_METHODS.splice(0, BREW_METHODS.length, 'v60','chemex','switch','aeropress','moka','espresso','milk','french','siphon','drip');

const FILTERS = {white:['Hario białe','Hario white'], misarashi:['Hario Misarashi (niebielone)','Hario Misarashi (unbleached)'], meteor:['Hario Meteor (szybkie)','Hario Meteor (fast)'], other:['Inny','Other']};
const CAPS = {std:['Standardowe sitko i papierowy filtr','Standard cap and paper filter'], prismo:['Fellow Prismo','Fellow Prismo'], prismop:['Fellow Prismo i papierowy filtr','Fellow Prismo and paper filter']};
const BASES = {espresso:['Ekspres ciśnieniowy','Espresso machine'], moka:['Kawiarka','Moka pot'], aeropress:['AeroPress','AeroPress']};
const FROTHS = {steam:['Dysza pary w ekspresie','Steam wand'], frother:['Ręczny spieniacz na baterie','Battery-powered frother']};
const GEAR = ['v60','chemex','switch','aeropress','french','moka','espresso','siphon','drip'];

/* stopnie mielenia, porównania bez odwołań do metod parzenia; px – wielkość ziarna na rysunku */
const GRINDS = [
  {n:G.fine, like:['między cukrem pudrem a drobną solą','between icing sugar and fine salt'], feel:['Ściśnięte w palcach zbija się w grudkę.','Clumps together when you pinch it.'], px:1.300},
  {n:G.medfine, like:['jak drobna sól kuchenna','like fine table salt'], feel:['Czuć małe ziarenka, trochę się lepi.','You can feel small grains, slightly sticky.'], px:2.200},
  {n:G.med, like:['jak cukier kryształ albo suchy piasek','like granulated sugar or dry sand'], feel:['Sypie się swobodnie, nie zbija się.','Flows freely and does not clump.'], px:3.200},
  {n:G.medcoarse, like:['jak gruby piasek','like coarse sand'], feel:['Widać pojedyncze kawałki.','You can see separate pieces.'], px:4.600},
  {n:G.coarse, like:['jak gruba sól morska','like coarse sea salt'], feel:['Duże, nierówne okruchy.','Large, uneven flakes.'], px:6.400}
];
/* przygotowanie AeroPressu zależnie od nakładki */
const CAP_PREP = {
  prismo:['Załóż Prismo z metalowym filtrem i ustaw AeroPress na kubku','Fit the Prismo with its metal filter and set the AeroPress on a mug'],
  prismop:['Włóż do Prismo metalowy filtr, na niego mokry papierowy, załóż i ustaw AeroPress na kubku','Put the metal filter in the Prismo, a wet paper filter on top, fit it and set the AeroPress on a mug']
};
const PRISMO_TIP = ['Z Prismo nie wciskaj nad cienkim szkłem. Zawór wymaga większej siły, więc użyj mocnego kubka.','With the Prismo, do not press over thin glass. The valve needs more force, so use a sturdy mug.'];

const byId = id => RECIPES.find(r => r.id === id);
byId('ap-hoffmann').capAt = 1; byId('ap-wendelboe').capAt = 1;
Object.assign(byId('ap-inverted'), {prismo:{
  about:['Z Prismo nic nie kapie, dopóki nie zaczniesz wciskać, więc nie trzeba niczego odwracać. Smak jak w metodzie odwróconej, bez ryzyka poparzenia.','With the Prismo nothing drips until you press, so there is no flipping. The inverted taste without the risk of a burn.'],
  prep:[['Podgrzej wodę do {t:90}','Heat water to {t:90}'], null, ['Wsyp {c:15} kawy i wyzeruj wagę','Add {c:15} of coffee, tare the scale']],
  s:[
   {x:['Preinfuzja: wlej wodę do AeroPressu, aż waga pokaże {w:50}, i zamieszaj','Bloom: pour water into the AeroPress until the scale shows {w:50}, then stir'],sec:15,to:50,sc:'pour'},{x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:15,sc:'wait'},
   {x:['Dolej wody do AeroPressu, aż waga pokaże {w:200}','Pour water into the AeroPress until the scale shows {w:200}'],sec:15,to:200,sc:'pour'},{x:['Włóż tłok i poczekaj, kawa się parzy','Insert the plunger and wait while the coffee steeps'],sec:45,sc:'plug'},
   {x:['Powoli wciskaj tłok do syknięcia, kawa spływa do kubka','Press the plunger slowly until it hisses, coffee flows into the mug'],goal:25,sc:'press'}]}});

const NEW_RECIPES = [
 {id:'chemex-ozone', m:'chemex', name:['Dzbanek na dwoje','Pot for two'], by:'Ozone Coffee', c:30, w:500, temp:94, grind:G.med,
  about:['Preinfuzja i dwie dolewki. Gruby filtr zatrzymuje oleje i drobiny, więc kawa jest wyjątkowo czysta.','A bloom and two pours. The thick filter holds back oils and fines, so the cup is exceptionally clean.'],
  tips:[['Kończy się po około 4 minutach. Jeśli woda stoi, zmiel grubiej.','It finishes at about 4 minutes. If the water stalls, grind coarser.']],
  prep:[['Podgrzej wodę do {t:94}','Heat water to {t:94}'],['Złóż filtr, stroną z trzema warstwami do dzióbka','Fold the filter with the three-layer side against the spout'],['Przelej filtr wrzątkiem i wylej wodę','Rinse the filter with hot water and discard it'],['Wsyp {c:30} kawy, wyrównaj i wyzeruj wagę','Add {c:30} of coffee, level it, tare the scale']],
  s:[{x:['Preinfuzja: wlej wodę na kawę, aż waga pokaże {w:50}','Bloom: pour water onto the coffee until the scale shows {w:50}'],sec:10,to:50},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:20},{x:['Dolej wody, aż waga pokaże {w:250}','Pour water until the scale shows {w:250}'],sec:30,to:250},{x:['Dolej wody, aż waga pokaże {w:500}','Pour water until the scale shows {w:500}'],sec:30,to:500},{x:['Poczekaj, aż woda spłynie','Let it drain'],drain:150}]},
 {id:'chemex-big', m:'chemex', name:['Duży dzbanek','Big pot'], by:null, c:45, w:720, temp:96, grind:G.medcoarse,
  about:['Na trzy, cztery kubki. Więcej kawy spływa wolniej, więc mielenie jest grubsze.','For three or four mugs. More coffee drains more slowly, so the grind is coarser.'],
  tips:[['Lej spokojnie, od środka na zewnątrz, bez polewania samego papieru.','Pour gently from the centre outwards, not onto the bare paper.']],
  prep:[['Podgrzej wodę do {t:96}','Heat water to {t:96}'],['Złóż filtr, stroną z trzema warstwami do dzióbka, i przelej go wrzątkiem','Fold the filter, three-layer side to the spout, and rinse it'],['Wsyp {c:45} kawy i wyzeruj wagę','Add {c:45} of coffee, tare the scale']],
  s:[{x:['Preinfuzja: wlej wodę na kawę, aż waga pokaże {w:90}','Bloom: pour water onto the coffee until the scale shows {w:90}'],sec:15,to:90},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:30},{x:['Dolej wody, aż waga pokaże {w:400}','Pour water until the scale shows {w:400}'],sec:45,to:400},{x:['Przerwa: poczekaj, woda spływa','Pause: let the water drain'],sec:15},{x:['Dolej wody, aż waga pokaże {w:720}','Pour water until the scale shows {w:720}'],sec:45,to:720},{x:['Poczekaj, aż woda spłynie','Let it drain'],drain:150}]},

 {id:'switch-kasuya', m:'switch', name:['Hybryda','Hybrid'], by:'Tetsu Kasuya', c:20, w:280, temp:90, grind:G.med,
  about:['Najpierw zwykły przelew, potem zamknięty zawór i chłodniejsza woda. Napar jest gładki i słodki.','First a normal pour-over, then the valve closes and cooler water goes in. Smooth and sweet.'],
  tips:[['Nie masz drugiego czajnika? Do wody na ostatnią dolewkę dolej trochę zimnej, aż będzie miała ok. {t:70}.','No second kettle? Add some cold water to the last pour until it is about {t:70}.']],
  prep:[['Podgrzej wodę do {t:90} i przygotuj też wodę ok. {t:70}','Heat water to {t:90} and also prepare water at about {t:70}'],['Przelej filtr i wylej wodę','Rinse the filter and discard the water'],['Wsyp {c:20} kawy, otwórz zawór i wyzeruj wagę','Add {c:20} of coffee, open the valve, tare the scale']],
  s:[{x:['Zawór otwarty: wlej wodę na kawę, aż waga pokaże {w:60}','Valve open: pour water onto the coffee until the scale shows {w:60}'],sec:10,to:60},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:20},{x:['Dolej wody, aż waga pokaże {w:120}','Pour water until the scale shows {w:120}'],sec:10,to:120},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:35},{x:['Zamknij zawór i dolej wody o temperaturze {t:70}, aż waga pokaże {w:280}','Close the valve and pour {t:70} water until the scale shows {w:280}'],sec:15,to:280},{x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:15},{x:['Otwórz zawór i poczekaj, aż spłynie','Open the valve and let it drain'],drain:75}]},
 {id:'switch-chronicler', m:'switch', name:['Pół na pół','Half and half'], by:'Coffee Chronicler', c:20, w:320, temp:94, grind:G.med,
  about:['Prostsza hybryda z jedną temperaturą: połowa wody jako przelew, połowa jako zanurzenie.','A simpler hybrid at one temperature: half the water as pour-over, half as immersion.'],
  tips:[['Dobry przepis na co dzień: tylko dwie dolewki i dwa ruchy zaworem.','A good everyday recipe: just two pours and two flicks of the valve.']],
  prep:[['Podgrzej wodę do {t:94}','Heat water to {t:94}'],['Przelej filtr i wylej wodę','Rinse the filter and discard the water'],['Wsyp {c:20} kawy, otwórz zawór i wyzeruj wagę','Add {c:20} of coffee, open the valve, tare the scale']],
  s:[{x:['Zawór otwarty: wlej wodę na kawę, aż waga pokaże {w:160}','Valve open: pour water onto the coffee until the scale shows {w:160}'],sec:20,to:160},{x:['Poczekaj, woda przesiąka przez kawę','Wait while the water seeps through the coffee'],sec:25},{x:['Zamknij zawór i dolej wody, aż waga pokaże {w:320}','Close the valve and pour water until the scale shows {w:320}'],sec:20,to:320},{x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:55},{x:['Otwórz zawór i poczekaj, aż spłynie','Open the valve and let it drain'],drain:50}]},
 {id:'switch-hario', m:'switch', name:['Samo zanurzenie','Pure immersion'], by:'Hario', c:20, w:240, temp:93, grind:G.medfine,
  about:['Najłatwiejszy sposób: wlewasz całość, czekasz dwie minuty i otwierasz zawór.','The easiest way: pour it all in, wait two minutes, open the valve.'],
  tips:[['Za słabo? Poczekaj o 30 sekund dłużej.','Too weak? Wait another 30 seconds.']],
  prep:[['Podgrzej wodę do {t:93}','Heat water to {t:93}'],['Przelej filtr i wylej wodę','Rinse the filter and discard the water'],['Zamknij zawór, wsyp {c:20} kawy i wyzeruj wagę','Close the valve, add {c:20} of coffee, tare the scale']],
  s:[{x:['Zawór zamknięty: wlej na kawę {w:240} wody','Valve closed: pour {w:240} of water onto the coffee'],sec:15,to:240},{x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:105},{x:['Otwórz zawór i poczekaj, aż spłynie','Open the valve and let it drain'],drain:50}]},

 {id:'ap-soup', m:'aeropress', name:['Zupa','Soup shot'], by:'Adam T, AeroPrecipe', c:20, w:80, temp:82, gl:.5, grind:['Drobne, trochę grubsze niż do espresso','Fine, slightly coarser than espresso'], capAt:1, capStd:['Połóż na dnie mokry papierowy filtr i ustaw AeroPress na mocnym kubku','Put a wet paper filter in the cap and set the AeroPress on a sturdy mug'],
  about:['Krótki, skoncentrowany i owocowy napar, coś między espresso a przelewem. Najlepszy z jasno palonej kawy.','A short, concentrated, fruity brew between espresso and filter. Best with light roasts.'],
  tips:[['Za mocne? Dolej trochę gorącej wody.','Too strong? Add a little hot water.'],['Górny filtr powinien być minimalnie mniejszy, żeby dał się wsunąć tłokiem.','The top filter should be slightly smaller so the plunger can slide it in.']],
  prep:[['Podgrzej wodę do {t:82}','Heat water to {t:82}'],null,['Wsyp {c:20} kawy, przykryj drugim mokrym filtrem i ubij tłokiem','Add {c:20} of coffee, cover with a second wet filter and tamp with the plunger'],['Wyjmij tłok, zostaw filtr na kawie i wyzeruj wagę','Take the plunger out, leave the filter on the coffee, tare the scale']],
  s:[{x:['Wlej do AeroPressu {w:80} gorącej wody','Pour {w:80} of hot water into the AeroPress'],sec:10,to:80},{x:['Poczekaj, kawa się parzy','Wait while the coffee steeps'],sec:10},{x:['Bardzo powoli wciskaj kawę do kubka, przez około 45 sekund','Press the coffee into the mug very slowly, for about 45 seconds'],goal:45},{x:['Zamieszaj kawę w kubku i spróbuj','Stir the coffee in the mug and taste']}]},
 {id:'esp-soup', m:'espresso', name:['Zupa','Soup shot'], by:null, c:18, w:72, out:true, temp:90, need:'flow', gl:1.5, grind:['Wyraźnie grubsze niż do espresso, bliżej przelewu','Clearly coarser than espresso, closer to filter'],
  about:['Dużo naparu, bardzo niskie ciśnienie i szybki przepływ. Czysta, owocowa kawa o mocy między espresso a przelewem.','A long, fast shot at very low pressure. Clean and fruity, with strength between espresso and filter.'],
  tips:[['Ciśnienie ma nie przekraczać 2 barów, a najlepiej trzymać się okolic 1 bara.','Keep pressure under 2 bar, ideally around 1 bar.'],['Zwykły ekspres z 9 barami bez regulacji tego nie zrobi.','A standard 9-bar machine without control cannot do this.'],['Najlepiej sprawdza się jasne palenie.','Light roasts work best.']],
  prep:[['Rozgrzej ekspres i kolbę','Warm up the machine and portafilter'],['Wsyp {c:18} grubiej zmielonej kawy, wyrównaj i ubij','Dose {c:18} of coarser coffee, level and tamp'],['Połóż na kawie sitko lub papierowy filtr, jeśli masz','Put a puck screen or paper filter on top if you have one'],['Ustaw niski przepływ, wepnij kolbę i wyzeruj wagę z filiżanką','Set a low flow, lock in, tare the scale with the cup']],
  s:[{x:['Włącz ekspres z niskim ciśnieniem i zatrzymaj, gdy w filiżance będzie {w:72} kawy','Start at low pressure and stop when there is {w:72} of coffee in the cup'],goal:[15,25],to:72},{x:['Zamieszaj kawę w filiżance i spróbuj','Stir the coffee in the cup and taste']}]},

 {id:'siphon-classic', m:'siphon', name:['Klasyczny','Classic'], by:'Prima Coffee', c:25, w:375, tempText:['wrzątek z dolnej kolby','boiling, from the lower bulb'], grind:G.medcoarse,
  about:['Para wypycha wodę do góry, kawa parzy się w górnej części, a po zdjęciu z ognia napar sam wraca przez filtr na dół.','Vapour pushes the water up, the coffee steeps in the upper chamber, and once the heat is gone the brew is drawn back down through the filter.'],
  tips:[['Dolna kolba musi być z zewnątrz sucha, bo mokre szkło może pęknąć nad ogniem.','The lower bulb must be dry on the outside: wet glass can crack over a flame.'],['Nigdy nie podgrzewaj pustej kolby. Szkło i metal parzą jeszcze długo po parzeniu.','Never heat an empty bulb. Glass and metal stay hot long after brewing.']],
  prep:[['Zamocuj filtr w górnej części i zahacz łańcuszek','Fix the filter in the upper chamber and hook the chain'],['Wlej {w:375} gorącej wody do dolnej kolby i wytrzyj ją z zewnątrz','Pour {w:375} of hot water into the lower bulb and dry the outside'],['Zmiel {c:25} kawy i miej ją pod ręką','Grind {c:25} of coffee and keep it at hand'],['Ustaw syfon stabilnie, z dala od wszystkiego, co się pali','Stand the siphon firmly, away from anything flammable']],
  s:[{x:['Zapal palnik, załóż górną część i czekaj, aż woda przejdzie do góry','Light the burner, fit the upper chamber, wait for the water to rise'],to:375},{x:['Zmniejsz ogień, wsyp kawę i zamieszaj','Lower the heat, add the coffee and stir']},{x:['Poczekaj, kawa się parzy na górze','Wait while the coffee steeps in the upper chamber'],sec:80},{x:['Zgaś palnik i zamieszaj jeszcze raz','Put out the burner and stir once more']},{x:['Poczekaj, aż kawa spłynie na dół','Wait for the coffee to draw down']},{x:['Ostrożnie zdejmij górną część, chwytając za uchwyt, i nalej kawę z dolnej kolby do filiżanek','Carefully remove the upper chamber and pour the coffee from the lower bulb into cups']}]},

 {id:'drip-daily', m:'drip', name:['Codzienny dzbanek','Everyday pot'], by:null, c:30, w:500, tempText:['ustawia ekspres','set by the machine'], grind:G.med,
  about:['Około 60 g kawy na litr wody. Waga zamiast miarki to największa poprawa, jaką możesz tu zrobić.','About 60 g of coffee per litre. Using a scale instead of a scoop is the biggest upgrade here.'],
  tips:[['Filtr stożkowy: zmiel trochę drobniej. Płaski: trochę grubiej.','Cone filter: grind slightly finer. Flat-bottom: slightly coarser.'],['Nie trzymaj kawy długo na płycie grzewczej, bo gorzknieje.','Do not leave the coffee on the hot plate, it turns bitter.']],
  prep:[['Włóż filtr i przelej go gorącą wodą','Insert the filter and rinse it with hot water'],['Wsyp {c:30} kawy i wyrównaj','Add {c:30} of coffee and level it'],['Wlej {w:500} świeżej, zimnej wody do zbiornika','Pour {w:500} of fresh cold water into the tank']],
  s:[{x:['Włącz ekspres. Po pierwszych kroplach możesz delikatnie zamieszać kawę w filtrze','Switch it on. After the first drops you can gently stir the coffee in the filter'],to:500,hint:['Zwykle kilka minut, zależnie od ekspresu','Usually a few minutes, depending on the machine']},{x:['Zamieszaj kawę w dzbanku i nalej do filiżanek','Stir the coffee in the pot and pour into cups']}]},
 {id:'drip-sca', m:'drip', name:['Litr według SCA','One litre, SCA ratio'], by:'SCA', c:55, w:1000, tempText:['90–96 °C, ustawia ekspres','90–96 °C, set by the machine'], grind:G.med,
  about:['Proporcja 55 g na litr, używana przez SCA do testowania ekspresów. Lżejsza niż codzienna.','55 g per litre, the ratio SCA uses to test machines. Lighter than the everyday pot.'],
  tips:[['Parzenie powinno trwać mniej więcej 4–8 minut.','Brewing should take roughly 4–8 minutes.']],
  prep:[['Włóż filtr i przelej go gorącą wodą','Insert the filter and rinse it with hot water'],['Wsyp {c:55} kawy i wyrównaj','Add {c:55} of coffee and level it'],['Wlej {w:1000} świeżej, zimnej wody do zbiornika','Pour {w:1000} of fresh cold water into the tank']],
  s:[{x:['Włącz ekspres i poczekaj, aż skończy','Switch it on and wait until it finishes'],to:1000,hint:['Zwykle 4–8 minut','Usually 4–8 minutes']},{x:['Zamieszaj kawę w dzbanku i nalej do filiżanek','Stir the coffee in the pot and pour into cups']}]}
];
RECIPES.push(...NEW_RECIPES);

/* Kawy mleczne: przepis składany ze sprzętu. ly – udział warstw na rysunku, air – napowietrzanie [dysza, spieniacz] w s */
const LC = {e:'#4a2b1c', m:'#ecd6b8', f:'#ffffff', w:'#b98a5c', c:'#2a120b', i:'#cfe0e4', g:'#fff3dc'};
const DRINKS = {
 cappuccino:{name:['Cappuccino','Cappuccino'], milk:120, air:[8, 20], grow:['mniej więcej o połowę','by about half'], ly:[['e',.3],['m',.36],['f',.34]],
  about:['Po równo kawy, mleka i gęstej piany. Klasyk na śniadanie.','Equal parts coffee, milk and thick foam. The breakfast classic.'], end:['Wlej spienione mleko do filiżanki z kawą, na końcu pianę. Ma jej być 1–2 cm','Pour the frothed milk into the cup of coffee, foam last. Aim for 1–2 cm of it']},
 flatwhite:{name:['Flat white','Flat white'], milk:110, air:[4, 10], grow:['tylko trochę, o około 20%','just a little, about 20%'], ly:[['e',.34],['m',.58],['f',.08]],
  about:['Podwójne espresso i gładkie mleko z cieniutką warstwą piany. Kawa jest tu wyraźna.','A double espresso and silky milk with a very thin foam. The coffee stays up front.'], end:['Zakręć mlekiem i wlej je cienkim strumieniem do filiżanki z kawą. Piany ma być kilka milimetrów','Swirl the milk and pour it in a thin stream into the cup of coffee. A few millimetres of foam is enough']},
 latte:{name:['Latte','Latte'], milk:200, air:[5, 12], grow:['o około 20–30%','by about 20–30%'], ly:[['e',.2],['m',.69],['f',.11]],
  about:['Dużo mleka, mało piany, łagodny smak.','Plenty of milk, little foam, a mellow taste.'], end:['Wlej spienione mleko do filiżanki z kawą. Pod koniec zbliż dzbanek, żeby wypłynęła piana','Pour the frothed milk into the cup of coffee. Bring the jug close at the end so the foam floats out']},
 lattemacchiato:{name:['Latte macchiato','Latte macchiato'], milk:200, air:[8, 20], grow:['o około 40–50%','by about 40–50%'], milkFirst:true, ly:[['m',.5],['e',.2],['f',.3]],
  about:['Odwrotna kolejność: najpierw mleko, potem kawa. W wysokiej szklance widać warstwy.','The other way round: milk first, then coffee. A tall glass shows the layers.'], end:['Powoli wlej kawę do szklanki z mlekiem, przez środek piany, żeby powstały warstwy','Slowly pour the coffee into the glass of milk, through the middle of the foam, to form layers'], mid:['Wlej spienione mleko z pianą do wysokiej szklanki i odstaw na chwilę','Pour the frothed milk and foam into a tall glass and let it settle']},
 cortado:{name:['Cortado','Cortado'], milk:40, min:80, air:[3, 8], grow:['minimalnie, o około 10–15%','minimally, about 10–15%'], ly:[['e',.49],['m',.45],['f',.06]],
  about:['Tyle samo mleka co espresso. Małe, mocne i prawie bez piany.','As much milk as espresso. Small, strong and almost foamless.'], end:['Wlej do filiżanki z kawą {m:40} spienionego mleka','Pour {m:40} of the frothed milk into the cup of coffee']},
 macchiato:{name:['Espresso macchiato','Espresso macchiato'], milk:15, min:80, air:[8, 20], grow:['mniej więcej o połowę','by about half'], ly:[['e',.8],['f',.2]],
  about:['Espresso „poplamione” odrobiną piany.','Espresso “stained” with a dab of foam.'], end:['Nałóż łyżeczką 1–2 porcje mlecznej piany na kawę w filiżance','Spoon 1–2 dollops of milk foam onto the coffee in the cup']},
 mocha:{name:['Mocha','Mocha'], milk:180, air:[5, 12], grow:['o około 20–30%','by about 20–30%'], ly:[['c',.09],['e',.2],['m',.57],['f',.14]], choc:true,
  about:['Latte z czekoladą. Deser i kawa w jednym.','A latte with chocolate. Dessert and coffee in one.'], end:['Wlej spienione mleko do filiżanki z kawą i czekoladą','Pour the frothed milk into the cup of coffee and chocolate']}
};
Object.entries(DRINKS).forEach(([k, d]) => RECIPES.push({id:'milk-' + k, m:'milk', drink:k, name:d.name, by:null, c:18, w:36, s:[], prep:[], tips:[], about:d.about, grind:G.fine}));

const MILK_BASE = {
 espresso:{c:18, w:36, out:true, temp:93, grind:G.fine,
  prep:[['Rozgrzej ekspres i filiżankę','Warm up the machine and the cup'],['Wsyp {c:18} kawy do kolby, wyrównaj i ubij','Dose {c:18} into the portafilter, level and tamp']],
  s:[{x:['Zaparz espresso do filiżanki i zatrzymaj, gdy będzie {w:36} kawy','Pull the espresso into the cup and stop at {w:36} of coffee'],goal:[25,30],ly:'e'}]},
 moka:{c:15, w:150, temp:100, grind:G.medfine,
  prep:[['Zagotuj wodę i wlej {w:150} do dołu kawiarki, poniżej zaworu','Boil water and pour {w:150} into the base, below the valve'],['Wsyp {c:15} kawy do sitka, nie ubijaj, i skręć przez ściereczkę','Fill the basket with {c:15} of coffee, no tamping, screw together with a towel']],
  s:[{x:['Postaw kawiarkę na małym ogniu i czekaj, aż kawa zacznie płynąć','Put the moka pot on low heat and wait for the coffee to flow']},{x:['Zdejmij kawiarkę, gdy zacznie bulgotać, i nalej ok. {w:60} kawy do filiżanki','Take the moka pot off when it sputters and pour about {w:60} into the cup'],ly:'e'}]},
 aeropress:{c:18, w:80, temp:92, gl:.5, grind:['Drobne, trochę grubsze niż do espresso','Fine, slightly coarser than espresso'],
  prep:[['Podgrzej wodę do {t:92}','Heat water to {t:92}'],null,['Wsyp {c:18} kawy i wyzeruj wagę','Add {c:18} of coffee, tare the scale']],
  s:[{x:['Wlej do AeroPressu {w:80} gorącej wody i zamieszaj','Pour {w:80} of hot water into the AeroPress and stir'],sec:15},{x:['Włóż tłok AeroPressu i poczekaj, kawa się parzy','Insert the AeroPress plunger and wait while the coffee steeps'],sec:45},{x:['Powoli wciśnij kawę z AeroPressu do filiżanki','Slowly press the coffee from the AeroPress into the cup'],goal:30,ly:'e'}]}
};
const NO_ESPRESSO = ['To wersja bez espresso: kawa jest rzadsza i bez cremy, więc smak będzie trochę inny niż w kawiarni.','This version has no espresso: the coffee is thinner and has no crema, so it tastes a little different from a café.'];

/* ---------- artykuły ---------- */
ARTICLES.push(
 {id:'drinks', icon:'other', title:['Rodzaje kaw','Types of coffee drinks'], lead:['Od espresso po affogato: co jest w filiżance','From espresso to affogato: what is in the cup'],
  body:[
   ['p',['Większość kaw z menu to espresso i coś jeszcze: woda, mleko albo piana. Różnią się głównie proporcjami. Kawiarnie robią je po swojemu, więc traktuj podane wielkości jako typowe, a nie jedyne poprawne.','Most drinks on a menu are espresso plus something: water, milk or foam. They differ mainly in proportions. Cafés have their own versions, so treat these sizes as typical, not as the only correct ones.']],
   ['h',['Czarne','Black']],
   ['cups',[
    [[['e',.28]],['Espresso','Espresso'],['25–40 ml','25–40 ml'],['Mała, gęsta kawa zaparzona pod ciśnieniem. Podstawa prawie całej reszty.','A small, dense coffee brewed under pressure. The base of almost everything else.'],'recipe:esp-classic'],
    [[['e',.45]],['Doppio','Doppio'],['50–80 ml','50–80 ml'],['Po prostu podwójne espresso.','Simply a double espresso.']],
    [[['e',.18]],['Ristretto','Ristretto'],['15–25 ml','15–25 ml'],['Ta sama ilość kawy, mniej wody. Gęstsze i słodsze.','Same coffee, less water. Thicker and sweeter.'],'recipe:esp-ristretto'],
    [[['e',.6]],['Lungo','Lungo'],['60–110 ml','60–110 ml'],['Więcej wody przepuszczonej przez kawę. Lżejsze, ale bardziej gorzkie.','More water run through the coffee. Lighter but more bitter.']],
    [[['e',.22],['w',.6]],['Americano','Americano'],['120–180 ml','120–180 ml'],['Espresso, do którego dolewa się gorącą wodę.','Espresso with hot water added.']],
    [[['w',.45],['e',.25]],['Long black','Long black'],['100–160 ml','100–160 ml'],['Odwrotnie: espresso na gorącą wodę. Zostaje więcej cremy i jest mocniejsze.','The reverse: espresso onto hot water. More crema stays and it is stronger.']]]],
   ['h',['Z mlekiem','With milk']],
   ['cups',Object.entries(DRINKS).map(([k, d]) => [d.ly, d.name, {cappuccino:['150–180 ml','150–180 ml'],flatwhite:['150–180 ml','150–180 ml'],latte:['240–300 ml','240–300 ml'],lattemacchiato:['250–300 ml','250–300 ml'],cortado:['80–120 ml','80–120 ml'],macchiato:['30–60 ml','30–60 ml'],mocha:['240–300 ml','240–300 ml']}[k], d.about, 'recipe:milk-' + k])],
   ['note',['Cappuccino, flat white i latte różni głównie piana i ilość mleka. Najwięcej piany ma cappuccino, najmniej flat white, a najwięcej mleka latte.','Cappuccino, flat white and latte differ mainly in foam and milk. Cappuccino has the most foam, flat white the least, latte the most milk.']],
   ['btn','article','milk',['Jak spieniać mleko','How to froth milk']],
   ['h',['Na zimno i na deser','Cold and dessert']],
   ['cups',[
    [[['i',.3],['e',.25],['m',.35]],['Kawa mrożona','Iced coffee'],['200–350 ml','200–350 ml'],['Gorąca kawa schłodzona lodem, z mlekiem albo bez.','Hot coffee chilled over ice, with or without milk.'],'recipe:v60-iced'],
    [[['w',.8]],['Cold brew','Cold brew'],['200–350 ml','200–350 ml'],['Kawa zalana zimną wodą na 12–18 godzin. Łagodna i mało kwaśna.','Coffee steeped in cold water for 12–18 hours. Mellow and low in acidity.']],
    [[['g',.5],['e',.25]],['Affogato','Affogato'],['deser','dessert'],['Gałka lodów waniliowych zalana gorącym espresso.','A scoop of vanilla ice cream drowned in hot espresso.']]]]],
  src:[['La Marzocco Home: Espresso drinks','https://home.lamarzoccousa.com/the-beginners-guide-to-espresso-drinks-2/'],['European Coffee Trip: Espresso drinks','https://europeancoffeetrip.com/espresso-drinks-cappuccino-latte-flat-white/']]},

 {id:'milk', icon:'milk', title:['Spienianie mleka','Frothing milk'], lead:['Dyszą w ekspresie albo spieniaczem na baterie','With a steam wand or a battery frother'],
  body:[
   ['p',['Dobra piana to bardzo małe pęcherzyki, które wyglądają jak lśniąca farba. Zawsze są dwa etapy: najpierw wprowadzasz powietrze, potem mieszasz, żeby rozbić większe bąble.','Good foam is made of tiny bubbles and looks like glossy paint. There are always two phases: first you add air, then you mix to break up the bigger bubbles.']],
   ['h',['Mleko i temperatura','Milk and temperature']],
   ['ul',[['Zaczynaj od zimnego mleka, prosto z lodówki. Masz wtedy więcej czasu na pianę.','Start with cold milk straight from the fridge. It gives you more time to work.'],['Celuj w {t:55}–{t:65}. Wtedy mleko jest najsłodsze. Powyżej {t:70} smakuje jak przypalone, a piana opada.','Aim for {t:55}–{t:65}, where milk tastes sweetest. Above {t:70} it tastes burnt and the foam collapses.'],['Tłuste daje kremową, gładką pianę. Chude pieni się łatwo, ale piana jest sucha.','Whole milk gives a creamy, smooth foam. Skimmed froths easily but the foam is dry.'],['Z roślinnych najłatwiej idzie owsiane w wersji „barista”.','Among plant milks, “barista” oat is the easiest.']]],
   ['h',['Dyszą w ekspresie','With a steam wand']],
   ['ol',[['Wlej zimne mleko do zimnego dzbanka, najwyżej do połowy.','Pour cold milk into a cold jug, half full at most.'],['Przedmuchaj dyszę, żeby pozbyć się wody.','Purge the wand to clear out water.'],['Zanurz samą końcówkę dyszy tuż pod powierzchnią, trochę z boku od środka.','Put just the steam wand tip under the surface, slightly off centre.'],['Włącz parę na pełną moc. Powinno być słychać ciche syczenie, jak darcie papieru. To napowietrzanie.','Turn the steam fully on. You should hear a soft hiss, like tearing paper. This is the air phase.'],['Gdy mleko urośnie tyle, ile trzeba, zanurz dyszę głębiej i ustaw dzbanek tak, żeby powstał wir.','Once the milk has grown enough, lower the tip and angle the jug to create a whirlpool.'],['Zakończ, gdy dzbanek jest prawie za gorący, żeby go trzymać, czyli około {t:60}.','Stop when the jug is almost too hot to hold, about {t:60}.'],['Zakręć parę, dopiero potem wyjmij dyszę. Od razu ją wytrzyj i przedmuchaj.','Turn the steam off, then remove the wand. Wipe and purge it at once.'],['Stuknij dzbankiem o blat, zakręć mlekiem i nalewaj od razu.','Tap the jug on the counter, swirl the milk and pour right away.']]],
   ['h',['Spieniaczem na baterie','With a battery frother']],
   ['ol',[['Podgrzej mleko osobno do około {t:60}, w rondelku lub mikrofalówce. Nie gotuj.','Heat the milk separately to about {t:60} in a pan or microwave. Do not boil it.'],['Przelej je do wysokiego naczynia, najwyżej do jednej trzeciej, bo mleko urośnie i pryska.','Pour it into a tall container, one third full at most: it grows and splashes.'],['Zanurz końcówkę spieniacza, dopiero potem go włącz.','Submerge the whisk before switching it on.'],['Trzymaj ją tuż pod powierzchnią, żeby wciągała powietrze.','Hold it just under the surface so it draws in air.'],['Zanurz końcówkę spieniacza głębiej i mieszaj jeszcze około 10 sekund, żeby rozbić duże bąble.','Move deeper and mix for another 10 seconds or so to break up big bubbles.'],['Wyłącz spieniacz, zanim go wyjmiesz. Stuknij naczyniem i zakręć mlekiem.','Switch off before lifting it out. Tap and swirl.']]],
   ['note',['Spieniacz daje grubszą pianę niż dysza. Do cappuccino i latte macchiato wystarczy w zupełności, ale gładkie mleko do flat white i wzorków jest z nim trudne.','A frother makes coarser foam than a steam wand. It is fine for cappuccino and latte macchiato, but silky flat white milk and latte art are hard with it.']],
   ['h',['Ile piany do czego','How much foam for what']],
   ['tbl',[['Kawa','Drink'],['Mleko ma urosnąć','Milk should grow'],['Piana','Foam']],[
     [['Cortado','Cortado'],['o 10–15%','10–15%'],['prawie wcale','almost none']],[['Flat white','Flat white'],['o ok. 20%','about 20%'],['kilka mm','a few mm']],[['Latte','Latte'],['o 20–30%','20–30%'],['ok. 1 cm','about 1 cm']],[['Cappuccino','Cappuccino'],['o ok. 50%','about 50%'],['1–2 cm','1–2 cm']],[['Latte macchiato','Latte macchiato'],['o 40–50%','40–50%'],['2–3 cm','2–3 cm']]]],
   ['p',['Napowietrzanie trwa krótko. W mocnym ekspresie to 1–2 sekundy do latte i 3–4 do cappuccino, w domowym zwykle dłużej. Dlatego patrz na mleko, a nie na zegarek.','The air phase is short. On a powerful machine it is 1–2 seconds for a latte and 3–4 for a cappuccino, usually longer at home. So watch the milk, not the clock.']],
   ['h',['Co poszło nie tak','What went wrong']],
   ['tbl',[['Problem','Problem'],['Co zmienić','What to change']],[
     [['Duże bąble','Big bubbles'],['Końcówka dyszy lub spieniacza była za wysoko. Zanurz ją odrobinę i dłużej mieszaj wirem.','The tip was too high. Lower it slightly and swirl for longer.']],[['Brak piany','No foam'],['Końcówka dyszy lub spieniacza była od początku za głęboko.','The tip was too deep from the start.']],[['Piana oddziela się od mleka','Foam separates from the milk'],['Za dużo powietrza albo za długie czekanie. Zakręć i nalej od razu.','Too much air or waiting too long. Swirl and pour at once.']],[['Smak przypalonego mleka','Burnt milk taste'],['Za gorąco. Kończ wcześniej.','Too hot. Stop earlier.']]]],
   ['note',['Para i gorące mleko mocno parzą. Kieruj dyszę z dala od rąk, także przy przedmuchiwaniu.','Steam and hot milk burn badly. Point the wand away from your hands, also when purging.']],
   ['btn','method','milk',['Przepisy na kawy mleczne','Milk drink recipes']]],
  src:[['Clive Coffee: How to steam milk','https://clivecoffee.com/blogs/learn/how-to-steam-milk-for-lattes-and-cappuccinos-at-home-clive-coffee'],['Extract Coffee: Milk steaming','https://extractcoffee.co.uk/trade/coffee-training-and-education/online-barista-training/power-up-your-milk-steaming/'],['America’s Test Kitchen: Foam milk at home','https://www.americastestkitchen.com/articles/2682-how-to-foam-milk-at-home-for-cafe-caliber-coffee-drinks']]},

 {id:'grinders', icon:'grinder', title:['Rodzaje młynków','Types of grinders'], lead:['Dlaczego młynek zmienia więcej niż ekspres','Why the grinder matters more than the machine'],
  body:[
   ['p',['Równo zmielona kawa parzy się równo. Gdy w sitku są i pył, i grube kawałki, pył oddaje gorycz, a kawałki kwaśność, i masz jedno i drugie w tej samej filiżance.','Evenly ground coffee brews evenly. When dust and chunks sit side by side, the dust turns bitter and the chunks stay sour, and you taste both in one cup.']],
   ['h',['Ostrzowy czy żarnowy','Blade or burr']],
   ['ul',[['Ostrzowy sieka ziarna jak blender. Jest tani, ale mieli nierówno i nie da się ustawić grubości.','A blade grinder chops like a blender. It is cheap, but uneven and you cannot set the grind size.'],['Żarnowy zgniata ziarna między dwiema częściami w ustawionej odległości. Możesz powtórzyć to samo mielenie jutro.','A burr grinder crushes beans between two parts at a set distance. You can repeat the same grind tomorrow.']]],
   ['h',['Żarna stożkowe i płaskie','Conical and flat burrs']],
   ['tbl',[['Cecha','Trait'],['Stożkowe','Conical'],['Płaskie','Flat']],[
     [['Mielenie','Particles'],['więcej drobinek obok głównej frakcji','more fines beside the main size'],['zwykle bardziej jednolite','usually more uniform']],[['Smak','Taste'],['pełniejsze ciało, tekstura','more body and texture'],['więcej klarowności','more clarity']],[['Często spotykane','Often found in'],['młynki ręczne, domowe','hand and home grinders'],['droższe elektryczne','pricier electric grinders']]]],
   ['p',['To ogólna tendencja. Kształt i jakość konkretnych żaren znaczą więcej niż sam podział.','This is a general trend. The design and quality of the actual burrs matter more than the category.']],
   ['h',['Ręczny czy elektryczny','Hand or electric']],
   ['ul',[['Ręczny: za tę samą cenę zwykle lepsze żarna, cicho i bez prądu. Mielenie na espresso wymaga siły.','Hand: usually better burrs for the money, quiet, no power needed. Grinding for espresso takes effort.'],['Elektryczny: szybko i wygodnie, szczególnie na kilka kaw naraz.','Electric: fast and convenient, especially for several coffees.']]],
   ['h',['Do espresso czy do przelewu','Espresso or filter']],
   ['p',['Do espresso potrzebujesz bardzo drobnego mielenia i bardzo małych kroków regulacji, bo minimalna zmiana przesuwa czas o kilka sekund. Do przelewu kroki mogą być większe, a ważniejsza jest równość.','Espresso needs a very fine grind and very small adjustment steps, because a tiny change shifts the time by seconds. For filter the steps can be bigger and evenness matters more.']],
   ['h',['Grubość mielenia do metody','Grind size by method']],
   ['tbl',[['Stopień','Size'],['Wygląda','Looks'],['Do czego','Used for']],[
     [G.fine,GRINDS[0].like,['espresso','espresso']],[G.medfine,GRINDS[1].like,['kawiarka, AeroPress, V60','moka pot, AeroPress, V60']],[G.med,GRINDS[2].like,['ekspres przelewowy, Chemex, Switch, AeroPress','drip machine, Chemex, Switch, AeroPress']],[G.medcoarse,GRINDS[3].like,['duży Chemex, syfon','large Chemex, siphon']],[G.coarse,GRINDS[4].like,['french press, V60 metodą 4:6','French press, V60 with the 4:6 method']]]],
   ['h',['Jak ustawiać','How to dial in']],
   ['ul',[['Kwaśno, wodniście, za szybko: zmiel drobniej.','Sour, watery, too fast: grind finer.'],['Gorzko, cierpko, za wolno: zmiel grubiej.','Bitter, drying, too slow: grind coarser.'],['Zmieniaj tylko mielenie, resztę zostaw. Ustawienie zapisuj przy ocenie kawy.','Change only the grind and keep the rest. Save the setting with your rating.'],['Zera i kliknięcia nie przenoszą się między modelami. „24 kliki” w jednym młynku to coś innego w drugim.','Clicks do not carry over between models. “24 clicks” on one grinder means something else on another.']]],
   ['h',['Czyszczenie','Cleaning']],
   ['p',['Raz na tydzień lub dwa wyczyść żarna pędzelkiem, a co kilka tygodni rozkręć młynek. Stary olej kawowy jełczeje i psuje smak. Żaren nie myj wodą, chyba że producent na to pozwala.','Brush the burrs every week or two and take the grinder apart every few weeks. Old coffee oil goes rancid and spoils the taste. Do not wash burrs with water unless the maker allows it.']],
   ['btn','go','gear',['Dodaj swój młynek','Add your grinder']]],
  src:[['Coffee Chronicler: Conical vs flat burrs','https://coffeechronicler.com/conical-vs-flat-burr-grinders/'],['Clive Coffee: What is particle size?','https://clivecoffee.com/blogs/learn/what-is-particle-size'],['Seattle Coffee Gear: Burr vs blade','https://www.seattlecoffeegear.com/blogs/learning-center/burr-grinder-vs-blade-grinder'],['Seattle Coffee Gear: Grind size guide','https://www.seattlecoffeegear.com/blogs/learning-center/coffee-grind-size-guide']]},

 {id:'processing', icon:'cherry', title:['Sposoby obróbki','Processing methods'], lead:['Co dzieje się z owocem, zanim zostanie ziarnem','What happens to the cherry before it becomes a bean'],
  body:[
   ['p',['Ziarno kawy to pestka owocu. Obróbka to sposób, w jaki usuwa się miąższ i suszy ziarno. Im dłużej miąższ zostaje, tym więcej w filiżance słodyczy, owoców i ciała.','A coffee bean is the seed of a fruit. Processing is how the fruit is removed and the seed dried. The longer the fruit stays on, the more sweetness, fruit and body you get.']],
   ['tbl',[['Metoda','Method'],['Typowy smak','Typical taste']],[
     [['Washed','Washed'],['czysty, wyraźna kwasowość, lekkie ciało','clean, clear acidity, light body']],[['Natural','Natural'],['słodki, owocowy, pełny','sweet, fruity, full']],[['Honey','Honey'],['słodki i zrównoważony, coś pomiędzy','sweet and balanced, in between']],[['Anaerobic','Anaerobic'],['intensywny, winny, nietypowy','intense, winey, unusual']],[['Carbonic maceration','Carbonic maceration'],['soczysty, winny, wyraziste owoce','juicy, winey, vivid fruit']],[['Wet hulled','Wet hulled'],['ziołowy, ziemisty, ciężkie ciało','herbal, earthy, heavy body']]]],
   ['h',['Washed (myta)','Washed']],
   ['p',['Skórkę i miąższ usuwa się od razu, resztki rozkładają się w fermentacji, a potem ziarno się płucze i suszy. Najlepiej pokazuje charakter miejsca i odmiany.','Skin and pulp come off right away, the rest breaks down in fermentation, then the beans are washed and dried. It shows the place and variety best.']],
   ['h',['Natural (naturalna)','Natural']],
   ['p',['Całe owoce suszą się na słońcu przez kilka tygodni, a ziarno wyłuskuje się na końcu. To najstarsza metoda. Potrzebuje mało wody, ale łatwo o błąd, więc partie bywają nierówne. Częste nuty: truskawka, borówka, wino.','Whole cherries dry in the sun for weeks and are hulled at the end. It is the oldest method. It needs little water but mistakes come easily, so lots can vary. Common notes: strawberry, blueberry, wine.']],
   ['h',['Honey','Honey']],
   ['p',['Miodu tu nie ma. Nazwa pochodzi od lepkiej warstwy miąższu zostawionej na ziarnie podczas suszenia. White i yellow mają jej mało i są bliżej washed, red i black dużo i są bliżej natural.','There is no honey in it. The name comes from the sticky fruit layer left on during drying. White and yellow keep little and are closer to washed; red and black keep a lot and lean towards natural.']],
   ['h',['Anaerobic (beztlenowa)','Anaerobic']],
   ['p',['Kawa fermentuje w zamkniętych zbiornikach bez dostępu tlenu. Smaki są mocne i niecodzienne: przyprawy, tropikalne owoce, alkohol. Może poprzedzać suszenie washed, honey albo natural, dlatego często zobaczysz połączone nazwy.','Coffee ferments in sealed tanks without oxygen. Flavours are strong and unusual: spices, tropical fruit, booze. It can come before washed, honey or natural drying, so you will often see combined names.']],
   ['h',['Carbonic maceration (maceracja karboniczna)','Carbonic maceration']],
   ['p',['Pomysł z winiarstwa. Całe, nienaruszone owoce trafiają do zbiornika wypełnionego dwutlenkiem węgla. Rozsławił ją Saša Šestić, mistrz świata baristów z 2015 roku.','An idea from winemaking. Whole, intact cherries go into a tank filled with carbon dioxide. It was made famous by Saša Šestić, the 2015 World Barista Champion.']],
   ['h',['Wet hulled (giling basah)','Wet hulled (giling basah)']],
   ['p',['Metoda typowa dla Indonezji. Ziarno wyłuskuje się, gdy jest jeszcze wilgotne, i dosusza bez osłonki. Daje niską kwasowość i ciężkie ciało.','Typical of Indonesia. The beans are hulled while still moist and finish drying bare. It gives low acidity and a heavy body.']],
   ['note',['To typowe profile, a nie gwarancja. Producent, odmiana i palenie potrafią je mocno zmienić.','These are typical profiles, not guarantees. Producer, variety and roast can change them a lot.']]],
  src:[['Coffee Chronicler: Washed, honey & natural','https://coffeechronicler.com/washed-natural-honey-processing/'],['Daily Coffee News: Processing styles','https://dailycoffeenews.com/2020/12/10/coffee-processing-styles-and-terminology-plus-flowchart'],['Origin Coffee: Coffee processing','https://origincoffee.co.uk/blogs/journal/whats-coffee-processing']]},

 {id:'origin', icon:'globe', title:['Pochodzenie i smak','Origin and taste'], lead:['Czego spodziewać się po kraju na etykiecie','What the country on the label tells you'],
  body:[
   ['p',['Kraj na opakowaniu to dobra podpowiedź, ale tylko podpowiedź. Na smak pracuje kilka rzeczy naraz.','The country on the bag is a good hint, but only a hint. Several things shape the taste together.']],
   ['h',['Co kształtuje smak','What shapes the taste']],
   ['ul',[['Wysokość: wyżej jest chłodniej, owoce dojrzewają wolniej, a ziarno jest gęstsze. Zwykle oznacza to więcej kwasowości i złożoności.','Altitude: higher is cooler, cherries ripen more slowly and beans are denser. Usually that means more acidity and complexity.'],['Klimat i gleba: deszcz, cień i temperatura wpływają na dojrzewanie.','Climate and soil: rain, shade and temperature affect ripening.'],['Odmiana: Gesha smakuje inaczej niż Bourbon nawet na tej samej farmie.','Variety: Gesha tastes different from Bourbon even on the same farm.'],['Obróbka: potrafi zmienić smak bardziej niż kraj.','Processing: it can change the taste more than the country.'],['Palenie: im ciemniejsze, tym mniej czuć pochodzenie.','Roast: the darker it is, the less origin you taste.']]],
   ['btn','article','processing',['Sposoby obróbki','Processing methods']],
   ['h',['Afryka','Africa']],
   ['tbl',[['Kraj','Country'],['Typowy profil','Typical profile']],[
     [['Etiopia','Ethiopia'],['kwiaty, cytrusy, herbata; w naturalach jagody','flowers, citrus, tea; berries in naturals']],[['Kenia','Kenya'],['czarna porzeczka, soczysta, mocna kwasowość','blackcurrant, juicy, bright acidity']],[['Rwanda i Burundi','Rwanda and Burundi'],['czerwone owoce, herbata, delikatna słodycz','red fruit, tea, gentle sweetness']]]],
   ['h',['Ameryka','The Americas']],
   ['tbl',[['Kraj','Country'],['Typowy profil','Typical profile']],[
     [['Brazylia','Brazil'],['czekolada, orzechy, niska kwasowość, pełne ciało','chocolate, nuts, low acidity, full body']],[['Kolumbia','Colombia'],['zrównoważona: karmel, czerwone owoce; duże różnice między regionami','balanced: caramel, red fruit; big differences between regions']],[['Gwatemala','Guatemala'],['kakao, przyprawy, jabłko','cocoa, spice, apple']],[['Kostaryka','Costa Rica'],['czysta, miodowa słodycz, cytrusy','clean, honey sweetness, citrus']],[['Panama','Panama'],['słynie z odmiany Gesha: jaśmin, bergamotka','famous for Gesha: jasmine, bergamot']]]],
   ['h',['Azja','Asia']],
   ['tbl',[['Kraj','Country'],['Typowy profil','Typical profile']],[
     [['Indonezja','Indonesia'],['zioła, ziemia, przyprawy, ciężkie ciało','herbs, earth, spice, heavy body']],[['Indie','India'],['przyprawy, czekolada, niska kwasowość','spice, chocolate, low acidity']],[['Wietnam','Vietnam'],['głównie robusta: mocna, gorzka, kakaowa','mostly robusta: strong, bitter, cocoa-like']],[['Jemen','Yemen'],['suszone owoce, wino, przyprawy','dried fruit, wine, spice']]]],
   ['note',['To tendencje, a nie reguły. Naturalna Kolumbia może smakować bardziej „etiopsko” niż myta Etiopia.','These are trends, not rules. A natural Colombian can taste more “Ethiopian” than a washed Ethiopian.']],
   ['p',['Najlepszy sposób, żeby to poczuć: kup trzy kawy z różnych krajów, ale z tą samą obróbką, i zrób cupping.','The best way to taste it: buy three coffees from different countries with the same process and cup them.']],
   ['btn','newrate','cupping',['Zacznij cupping','Start a cupping']]],
  src:[['PMC: Terroir i jakość kawy','https://pmc.ncbi.nlm.nih.gov/articles/PMC9265435'],['Pact Coffee: Origins and flavour profiles','https://blog.pactcoffee.com/blog/coffee-origins-and-flavour-profiles'],['Breville: Coffee origins','https://www.breville.com/en-us/blog/coffee-and-espresso/beans-taste']]},

 {id:'species', icon:'leaf', title:['Gatunki kawy','Coffee species'], lead:['Arabika, robusta i reszta rodziny','Arabica, robusta and the rest of the family'],
  body:[
   ['p',['Kawowiec to ponad 120 gatunków, ale prawie cała kawa na świecie pochodzi z dwóch: około 60% to arabika, a niemal cała reszta to robusta.','There are over 120 species of coffee plant, but almost all the world’s coffee comes from two: about 60% is arabica and nearly all the rest is robusta.']],
   ['tbl',[['Cecha','Trait'],['Arabika','Arabica'],['Robusta','Robusta']],[
     [['Smak','Taste'],['słodki, kwasowy, złożony','sweet, acidic, complex']  ,['mocny, gorzki, kakao i orzechy','strong, bitter, cocoa and nuts']],[['Kofeina w ziarnie','Caffeine in beans'],['0,8–1,4%','0.8–1.4%'],['1,7–4,0%','1.7–4.0%']],[['Uprawa','Growing'],['wyżej i chłodniej, wrażliwa na choroby','higher and cooler, prone to disease']  ,['niżej i cieplej, odporna','lower and warmer, hardy']],[['Gdzie trafia','Where it goes'],['większość kaw speciality','most speciality coffee'],['mieszanki do espresso, rozpuszczalna','espresso blends, instant']]]],
   ['h',['Arabika','Arabica']],
   ['p',['Pochodzi z Etiopii i powstała jako naturalna krzyżówka dwóch innych gatunków, w tym robusty. Większość kaw, które ocenisz w tej aplikacji, to właśnie arabika.','It comes from Ethiopia and arose as a natural cross of two other species, one of them robusta. Most coffees you rate in this app will be arabica.']],
   ['h',['Robusta (canephora)','Robusta (canephora)']],
   ['p',['Ma gorszą opinię, bo długo uprawiano ją głównie na ilość. Dobrze uprawiana i obrobiona robusta, sprzedawana jako „fine robusta”, potrafi być słodka i czekoladowa. W espresso daje gęstą cremę.','Its reputation is poor because it was long grown mainly for volume. Well-grown and well-processed “fine robusta” can be sweet and chocolatey. In espresso it gives a thick crema.']],
   ['h',['Rzadsze gatunki','Rarer species']],
   ['ul',[['Liberica: duże ziarna, nuty dojrzałych owoców i drewna. Popularna w Malezji i na Filipinach.','Liberica: large beans, notes of ripe fruit and wood. Popular in Malaysia and the Philippines.'],['Excelsa: długo uznawana za odmianę liberiki. Bywa owocowa i cierpka.','Excelsa: long classed as a kind of liberica. It can be fruity and tart.'],['Stenophylla: bardzo rzadka, dobrze znosi upał. Badacze widzą w niej szansę na czasy cieplejszego klimatu.','Stenophylla: very rare and heat-tolerant. Researchers see it as a hope for a warmer climate.'],['Eugenioides: przodek arabiki, bardzo słodka i prawie bez kwasowości. Pojawia się na zawodach baristów.','Eugenioides: an ancestor of arabica, very sweet with almost no acidity. It appears at barista competitions.']]],
   ['h',['Gatunek a odmiana','Species and variety']],
   ['p',['Gatunek to arabika, a odmiana to rodzaj w jej obrębie, tak jak jabłko i antonówka. Na opakowaniach speciality zwykle znajdziesz odmianę. Wpisz ją w ocenie w polu „Rodzaj”.','Arabica is a species; a variety is a kind within it, like apple and Granny Smith. Speciality bags usually name the variety. Enter it in the “Variety” field when rating.']],
   ['tbl',[['Odmiana','Variety'],['Z czego jest znana','Known for']],[
     [['Typica','Typica'],['jedna z najstarszych, czysta i słodka','one of the oldest, clean and sweet']],[['Bourbon','Bourbon'],['słodycz, karmel, równowaga','sweetness, caramel, balance']],[['Caturra','Caturra'],['niska krzewina, jasna kwasowość','a compact plant, bright acidity']],[['Catuaí','Catuaí'],['popularna w Brazylii, łagodna','popular in Brazil, mellow']],[['Gesha (Geisha)','Gesha (Geisha)'],['jaśmin, bergamotka, herbata; bardzo droga','jasmine, bergamot, tea; very expensive']],[['SL28, SL34','SL28, SL34'],['Kenia: czarna porzeczka i soczystość','Kenya: blackcurrant and juiciness']],[['Pacamara','Pacamara'],['ogromne ziarna, wyrazisty smak','huge beans, bold taste']],[['Heirloom','Heirloom'],['zbiorcza nazwa lokalnych odmian z Etiopii','a catch-all name for local Ethiopian varieties']]]]],
  src:[['PNAS/PMC: Extinction risk of wild coffee species','https://pmc.ncbi.nlm.nih.gov/articles/6357749'],['CBI: Arabica coffee','https://www.cbi.eu/node/5505'],['World Coffee Research: Varieties','https://varieties.worldcoffeeresearch.org/']]}
);
