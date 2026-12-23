import type {WikiEntry} from './wikiBlocks'

// The general view: why the idea exists and where people use it. What the sample does stays in wikiBasics.
export const principleUse:Record<string,string>={
  program:'Počítač sám nic nevymyslí, jen přesně plní pokyny. Program je způsob, jak mu je předat. Stejně vzniká hra, web, semafor i pračka. Když umíš rozdělit úkol na malé kroky ve správném pořadí, zvládneš napsat program v jakémkoli jazyce.',
  bloky:'Bloky ukazují stavbu programu bez překlepů v závorkách a čárkách. Každý blok odpovídá zápisu v Pythonu, ve kterém lidé píšou weby, zpracovávají data i učí umělou inteligenci. Až budeš chtít psát rychleji nebo delší programy, čtení Pythonu už budeš znát.',
  typy:'Program pracuje s teplotou, jménem hráče i odpovědí ano či ne. S každým údajem se dá dělat něco jiného. Čísla sčítáš, jména spojuješ a podle odpovědi se rozhoduješ. Python podle datového typu pozná, co má udělat. Když typy znáš, najdeš snadno jednu z nejčastějších chyb začátečníků, počítání s číslem uloženým jako text.',
  promenna:'Program si potřebuje pamatovat skóre, poslední měření nebo počet životů. Proměnná je pojmenovaná paměť. Hodnotu změníš na jednom místě a použiješ ji kdekoli dál. Dobré jméno navíc řekne, co číslo znamená. Bez proměnných by hra neuměla počítat body.',
  vypis:'Dovnitř běžícího programu není vidět. Výpis ti ukáže výsledek a prozradí, kam program došel a s jakými hodnotami počítá. Používají ho začátečníci i zkušení programátoři, nejčastěji při hledání chyb.',
  komentare:'Program čtou i lidé, třeba spolužák, učitel nebo ty za měsíc. Z kódu poznáš, co se děje, ale ne proč. Komentář důvod připomene. Hodí se i k dočasnému vypnutí řádku při zkoušení.',
  odsazeni:'Program musí poznat, které příkazy patří do podmínky, smyčky nebo funkce a které už ne. V blocích to vidíš podle toho, co je zasunuté uvnitř. Python k tomu používá odsazení, jiné jazyky třeba složené závorky. Špatné odsazení změní význam programu.',
  podminka:'Bez podmínek by program pokaždé udělal totéž. Díky nim reaguje na situaci. Dveře se otevřou jen se správným kódem, topení se zapne v zimě a hra pozná výhru. Rozhodování je základ všeho, co působí chytře.',
  smycky:'Počítač se neunaví a stejný krok zopakuje třeba milionkrát. Místo sta stejných příkazů napíšeš jeden a řekneš, kolikrát nebo jak dlouho se má opakovat. Smyčka projde všechny zprávy, vykreslí každý snímek hry a stále dokola čte čidlo.',
  kolekce:'Údajů bývá hodně a předem nevíš kolik. Místo proměnných zak_1, zak_2 a zak_3 uložíš celou třídu pod jedno jméno a projdeš ji smyčkou. Seznam se hodí pro řadu věcí, slovník pro hledání podle jména a n-tice pro údaje, které patří k sobě. Takto jsou uložené kontakty v telefonu i skladby v playlistu.',
  funkce:'Funkce dá postupu jméno. Napíšeš ho jednou a použiješ, kdykoli ho potřebuješ. Chybu pak opravíš na jednom místě a hlavní program zůstane krátký a čitelný. Velké programy se skládají z malých funkcí, na kterých může pracovat víc lidí najednou.',
  chyby:'Chyby dělá každý programátor každý den. Hlášení není výtka, ale nápověda, kde a proč se program zastavil. Kdo ho umí přečíst, opraví chybu za chvíli místo dlouhého hádání. V Pythonu vypadají hlášení všude stejně, takže se ti to bude hodit i mimo tuto aplikaci.',
  ladeni:'Někdy program neskončí chybou, a přesto dělá něco jiného, než chceš. Krokování ho zpomalí tak, abys viděl každou změnu a našel místo, kde se skutečnost liší od tvého plánu. Stejný nástroj najdeš ve všech větších programovacích prostředích.',
  ohm:'Každý elektrický obvod se řídí vztahem napětí, proudu a odporu. Díky němu spočítáš, jaký rezistor zabrání zničení LED nebo zda zdroj utáhne motor. Bez výpočtu bys součástky zkoušel naslepo a některé spálil.',
  pole:'Pájený spoj se mění těžko. Na nepájivém poli obvod sestavíš za pár minut, vyzkoušíš a zase rozebereš. Proto na něm začínají pokusy ve škole i návrhy nových zařízení. Když víš, které otvory jsou propojené, najdeš většinu chyb v zapojení.',
  polarita:'Některé součástky fungují jen jedním směrem, podobně jako baterie v ovladači. Obrácená LED nesvítí a obrácený elektrolytický kondenzátor se může zničit. Kontrola směru před zapnutím šetří čas i součástky.',
  bezpecnost:'Chyba v programu se dá opravit, spálená deska už ne. Pár návyků ochrání tebe, součástky i počítač, ke kterému je deska připojená. Stejná pravidla dodržují i lidé, kteří se elektronikou živí.',
  gpio:'Program sám o sobě žije jen v paměti. Přes GPIO se dotkne skutečného světa, rozsvítí světlo nebo zjistí stisk tlačítka. Každé chytré zařízení má čip s podobnými vývody. Proto je rozsvícení LED prvním krokem k robotům i domácí automatizaci.',
  vstup:'Zařízení potřebuje poznat, co se kolem něj děje. Digitální vstup odpovídá na otázku ano, nebo ne. Je tlačítko stisknuté? Jsou dveře zavřené? Vidí čidlo pohyb? Na podobných otázkách stojí klávesnice, výtah i alarm.',
  adc:'Svět není jen zapnuto a vypnuto. Teplota, světlo i hlasitost se mění plynule, počítač ale pracuje s čísly. ADC je překladatel mezi nimi. Najdeš ho v mikrofonu, digitálním teploměru i v joysticku herního ovladače.',
  pwm:'Digitální výstup umí jen zapnout a vypnout. Když to dělá dost rychle a mění délku zapnutí, dokáže řídit výkon. PWM tak stmívá světla, mění otáčky motoru a natáčí serva v robotech.',
  bity:'Počítač ukládá všechno pomocí nul a jedniček, tedy obrázky, hudbu i texty. Když bitům rozumíš, můžeš jedním číslem řídit osm světel nebo přečíst stav čidla. Pochopíš také, proč mají čísla v počítači meze jako 255 nebo 65535.',
  hex:'Dvojková čísla jsou dlouhá a snadno se v nich přepíšeš. Šestnáctkový zápis je zkrátí a z každé číslice poznáš čtyři bity. Potkáš ho u barev na webu, třeba #FF0000 pro červenou, u adres zařízení a v technické dokumentaci.',
  i2c:'Deska má omezený počet vývodů. Sběrnice dovolí připojit více čidel a displejů na dva společné signálové vodiče. Podobně komunikují součástky uvnitř telefonu nebo notebooku.',
  cas:'Měření času potřebují stopky, hry, budíky i pokusy ve fyzice. Obyčejné čekání program zastaví, takže mezitím nereaguje na okolí. Když místo toho sleduješ, kolik času uběhlo, zvládne program dělat více věcí zdánlivě najednou.',
  ulohy:'Skutečná zařízení dělají více věcí současně. Hodinky ukazují čas, měří tep a čekají na zprávu. Úlohy ti dovolí popsat každou činnost zvlášť a o střídání se postará plánovač. Stejný princip používají webové servery i aplikace v telefonu.',
  wifi:'Připojené zařízení může posílat měření, stáhnout předpověď počasí nebo se nechat ovládat na dálku. Tomu se říká internet věcí. S připojením ale přichází odpovědnost za hesla, protože zveřejněné heslo může zneužít kdokoli.',
  knihovny:'Nemusíš všechno vymýšlet od začátku. Knihovny obsahují hotový kód, který už napsal a vyzkoušel někdo jiný. Díky nim zvládneš na pár řádcích ovládat displej, počítat odmocniny nebo kreslit grafy. Bohatá nabídka knihoven je jeden z hlavních důvodů, proč je Python tak oblíbený.',
  jednotky:'Samotné číslo 25 nic neříká. Jsou to stupně, centimetry, nebo vteřiny? Záměna jednotek už zničila i kosmickou sondu. Když jednotku napíšeš do jména proměnné nebo k výpisu, porozumí výsledku každý a chyba se odhalí dřív.',
}
// How to recognize the same idea on the blocks, next to explanations built around Python notation.
export const principleBlocks:Record<string,string>={
  program:'Bloky zapojené pod sebou v části Program · main se provedou shora dolů. Pořadí změníš přetažením.',
  typy:'Text v políčku poznáš podle uvozovek. Bez nich je v políčku číslo nebo jméno. Počítání a porovnání jsou bloky, které zasuneš do políčka výpisu.',
  promenna:'V bloku přiřazení je jméno vlevo a hodnota vpravo. Pojmenovanou hodnotu pak najdeš v nabídce Moje názvy a přetáhneš ji do políčka.',
  vypis:'Blok Vypiš má políčko pro každou hodnotu. Další políčko přidáš tlačítkem +.',
  komentare:'Komentář má vlastní blok označený #. Najdeš ho v nabídce Další Python. Při spuštění nic neudělá.',
  odsazeni:'Odsazení nemusíš hlídat. Co zasuneš dovnitř bloku, to do něj patří. Co připojíš pod něj, proběhne až potom.',
  podminka:'Do políčka za Pokud patří test. Příkazy pro splněnou podmínku vlož dovnitř, příkazy pro opačný případ do větve Jinak. Větev přidáš tlačítkem +.',
  smycky:'Opakuje se vše, co je uvnitř bloku smyčky. Příkaz připojený pod ním počká, až opakování skončí.',
  kolekce:'Bloky Seznam, N-tice a Slovník mají políčko pro každou položku a tlačítkem + přidáš další. Jednu hodnotu z nich přečte blok s hranatými závorkami.',
  funkce:'Definice patří do části Funkce a její příkazy vlož dovnitř. Volání najdeš v nabídce Moje názvy. Blok Vrať předá výsledek.',
  chyby:'Hodnotu vkládej z nabídky Moje názvy, překlep ve jménu pak nevznikne.',
  knihovny:'Importy mají v blocích vlastní část úplně nahoře. Teprve po importu se v nabídce objeví bloky, které knihovnu potřebují.',
}

const groupUse:Record<string,string>={
  'Importy knihoven':principleUse.knihovny,
  'Připojení komponent':'Program musí vědět, co je k desce připojené a kde. Tady součástce dáš jméno a vybereš její vývody. Díky jménu pak píšeš srozumitelné příkazy a při přepojení změníš číslo vývodu jen jednou.',
  'Výpis a text':'Text je nejběžnější způsob, jak program mluví s člověkem. Zprávy, jména, hledání i hesla jsou texty, které je potřeba skládat, dělit a převádět.',
  'Proměnné a seznamy':'Program si potřebuje pamatovat údaje a měnit je. Jednu hodnotu uložíš do proměnné, celou řadu měření nebo jmen do seznamu či slovníku.',
  Funkce:principleUse.funkce,
  'Moje názvy':'Tady je vše, co jsi v programu pojmenoval. Hodnotu nebo postup připravíš jednou a pak je používáš podle jména, kdekoli se hodí.',
  'Ovládání komponent':'Těmito příkazy program působí na skutečný svět. Rozsvítí světlo, pohne motorem nebo zahraje tón. Z výpočtu se tak stane viditelný výsledek.',
  Displej:'Displej ukáže výsledek i bez počítače. Hodí se pro hodiny, teploměr, počítadlo nebo časovač.',
  'Wi-Fi':principleUse.wifi,
  'Čtení komponent':'Čidla jsou smysly zařízení. Jejich hodnoty může program ukázat, uložit nebo se podle nich rozhodnout, například rozsvítit při setmění.',
  Tlačítko:'Zařízení má reagovat ve chvíli, kdy ho člověk použije. Událost spustí reakci sama, takže nemusíš tlačítko ve smyčce stále kontrolovat.',
  Čas:principleUse.cas,
  Smyčky:principleUse.smycky,
  Podmínky:principleUse.podminka,
  'Události a úlohy':principleUse.ulohy,
  Matematika:'Naměřená čísla je potřeba přepočítat, zaokrouhlit nebo porovnat. Počítání se hodí pro skóre, průměry i převody jednotek a náhoda oživí hry a losování.',
  'Další Python':'Tady najdeš nástroje, které program zpřehlední nebo ho ochrání před pádem.',
  'Vývody GPIO':'Přes tyto vývody počítač ovládá skutečný svět. Rozsvítí světlo, zahraje tón, natočí servo nebo pozná stisk tlačítka. Stejně pracují domácí spotřebiče i řízení výtahu.',
  'Moduly a čidla':'Hotový modul ušetří spoustu práce. Čidlo změří teplotu, světlo nebo vzdálenost a displej výsledek hned ukáže, takže zařízení funguje i bez počítače.',
  Jízda:'Pohyb je to, čím se robot liší od počítače na stole. Z několika jednoduchých příkazů složíš trasu, objíždění překážek i parkování.',
  'Čidla auta':'Bez čidel by auto jelo poslepu. Díky nim pozná překážku, čáru nebo okraj stolu a může samo změnit směr. Stejně pracují robotické vysavače.',
  Kamera:'Obraz řekne o okolí víc než jedno číslo z čidla. Kamera poslouží k záznamu jízdy i jako základ pro rozpoznávání.',
  Rozpoznávání:'Kamera vidí jen barevné body. Rozpoznávání v nich najde barvu, tvář nebo značku, takže se podle nich může program rozhodnout. Podobně se orientují samořídicí auta.',
  'Zvuk a hudba':'Zvuk upozorní člověka i tehdy, když se nedívá. Hodí se pro varování, odezvu na povel nebo pro zábavu.',
  Řeč:'Mluvený povel je přirozený a nechá volné ruce. Na převodu řeči na text a zpět stojí hlasoví asistenti a pomůcky pro nevidomé.',
  'Umělá inteligence':'Obyčejný program odpoví jen na to, s čím jsi počítal. Jazykový model si poradí i s volně položenou otázkou. Může se ale mýlit, proto jeho odpovědi ověřuj.',
  Klávesnice:'Díky klávesnici může člověk do běžícího programu zasáhnout, vybrat možnost nebo řídit auto.',
  'Dálkové ovládání':'Někdy má rozhodovat člověk na dálku. Stejný princip mají drony, hračky i roboti na místech, kam se lidé nedostanou.',
  'Robot HAT':'Přes desku Robot HAT připojíš k autu vlastní čidla, světla a motory. Robota tak můžeš rozšířit o něco, co z výroby neumí.',
  Soubory:'Proměnné po skončení programu zmizí. Soubor údaje uchová, takže se k nim vrátíš příště nebo je zpracuješ v jiném programu.',
}
const display='Displej ukáže výsledek i bez počítače. Každý druh se hodí na něco jiného, číslice na čas a měření, řádky textu na zprávy a kreslicí plocha na obrázky.'
for(const name of ['Sedmisegmentový displej','OLED SSD1306','Grove LCD RGB'])groupUse[name]=display
groupUse['LED sloupec']='Délku svítícího sloupce přečteš rychleji než číslo. Proto ho najdeš u ukazatelů baterie, hlasitosti nebo hladiny.'
groupUse['Posuvný registr 74HC595']='Deska má omezený počet vývodů. Registr z několika málo udělá osm výstupů, takže můžeš ovládat více světel nebo číslic.'
groupUse.SHT31=groupUse.BH1750='Měření může chvíli trvat. Úloha na výsledek počká a ostatní části programu mezitím pracují dál.'

const errors='Některé chyby nejsou v programu, ale v okolí. Člověk napíše slovo místo čísla nebo se odpojí čidlo. Ošetřená chyba program nezastaví, místo toho nabídne náhradní postup. Bez toho by aplikace při každém překlepu spadla.'
const list='Údajů bývá hodně a předem nevíš kolik. Seznam je drží pohromadě a ve správném pořadí. Můžeš ho projít smyčkou, seřadit nebo doplnit. Hodí se pro měření, jména hráčů i skladby v playlistu.'
const dict='Ve slovníku hledáš podle jména, ne podle pořadí. Funguje jako telefonní seznam. Hodí se pro body podle hráčů, ceny podle zboží nebo barvy podle názvu.'
const tuple='Některé údaje dávají smysl jen spolu, například souřadnice bodu nebo tři složky barvy. N-tice je drží pohromadě a chrání před náhodnou změnou.'
const random='Bez náhody by každá hra probíhala stejně. Využiješ ji při hodu kostkou, losování, míchání karet nebo zkoušení programu na různých hodnotách.'
const waiting='Počítač provádí příkazy tak rychle, že bys změnu ani neviděl. Čekání dá programu tempo. Díky němu bliká světlo, hraje melodie a čidlo se nečte zbytečně často.'
const convert='Údaje z klávesnice, souboru nebo sítě často přicházejí jako text. Aby se s nimi dalo počítat, musí se převést na číslo. Pro výpis se naopak číslo mění na text.'
const compare='Každé rozhodnutí programu začíná otázkou s odpovědí ano, nebo ne. Je teplota nad mezí? Souhlasí heslo? Porovnání takovou otázku položí.'
const blockUse:Record<string,string>={
  print:principleUse.vypis,
  set:principleUse.promenna,
  increase:'Počítání bodů, stisků nebo průchodů je jedna z nejčastějších věcí v programech. Tento příkaz zvýší uloženou hodnotu, aniž bys musel znát její současný stav.',
  decrease:'Odpočet času, ubývání životů nebo zboží na skladě mají stejný základ. Od uložené hodnoty se kousek odečte a výsledek se zase uloží.',
  list,listValue:list,dict,dictValue:dict,tuple,tupleValue:tuple,get:dict,unpack:tuple,
  int:convert,float:convert,str:convert,
  formatted:'Výsledek má být srozumitelný člověku. Místo samotného čísla ukážeš celou větu a hodnotu do ní vložíš na správné místo. Takto vznikají zprávy v aplikacích i hrách.',
  if:principleUse.podminka,
  and:'Skutečná rozhodnutí mívají více podmínek najednou. Světlo se má rozsvítit, když je tma a zároveň se někdo pohybuje. Spojky umožní takové pravidlo zapsat jednou větou.',
  not:'Někdy je snazší říct, co neplatí. Dokud není připojeno, čekej. Negace otočí odpověď a pravidlo zůstane čitelné.',
  compare,
  True:'Mnoho údajů má jen dvě možnosti, například zapnuto a vypnuto nebo hotovo a nehotovo. Logická hodnota je zapíše jasně a podmínka s ní umí rovnou pracovat.',
  None:'Program potřebuje rozlišit nulu od toho, že údaj vůbec není. Čidlo, které neodpovědělo, nenaměřilo nula stupňů. Hodnota None tento rozdíl vyjádří.',
  range:'Často předem víš, kolikrát se má něco stát, třeba deset bliknutí nebo tři životy. Tato smyčka počítá za tebe a číslo průchodu můžeš rovnou použít.',
  for:'Když máš řadu věcí a s každou chceš udělat totéž, nemusíš je vypisovat po jedné. Smyčka je projde všechny, ať jsou tři nebo tři tisíce.',
  while:'Někdy předem nevíš, kolikrát se má krok opakovat. Hra běží, dokud má hráč životy, a program čeká, dokud nepřijde odpověď. Rozhoduje podmínka, ne počet.',
  forever:'Zařízení nemá po jednom měření skončit. Teploměr, semafor i alarm pracují stále dokola, dokud je nevypneš. Proto mívá program pro desku nekonečnou smyčku.',
  break:'Když najdeš, co hledáš, nemá smysl pokračovat. Ukončení smyčky šetří čas a dovolí odejít i z opakování, které by jinak neskončilo.',
  continue:'Ne každý údaj se hodí ke zpracování. Špatné měření nebo prázdný řádek přeskočíš a smyčka pokračuje dalším.',
  ret:'Funkce má výsledek předat dál, ne ho jen vypsat. Vrácenou hodnotu můžeš uložit, porovnat nebo použít v dalším výpočtu.',
  retEmpty:'Někdy je hned na začátku jasné, že není co dělat. Předčasný odchod z funkce ušetří zbytečné kroky a zjednoduší podmínky.',
  global:'Funkce si své proměnné drží pro sebe, aby nepokazila zbytek programu. Když má přesto změnit společný údaj, třeba skóre, musí to výslovně říct.',
  ms:waiting,us:waiting,
  binary:'Počítač původně vznikl kvůli počítání. Sčítání a násobení využiješ u skóre, průměrů i převodu jednotek a zbytek po dělení prozradí třeba sudé číslo.',
  choice:random,options:random,rand:random,randint:random,uniform:random,
  map:'Čidla vracejí čísla v rozsahu, který člověku nic neříká. Přepočet je převede na procenta, stupně nebo počet světel.',
  clamp:'Naměřená nebo vypočítaná hodnota může utéct mimo povolený rozsah. Omezení ochrání zařízení před nesmyslným povelem, třeba jasem 120 %.',
  round:'Měření mívá více desetinných míst, než člověk potřebuje. Zaokrouhlená hodnota se lépe čte a vejde se na displej.',
  try:errors,catchAs:errors,catchType:errors,
  pass:'Větší program vzniká po částech. Připravíš si jeho kostru a místa, která ještě neznáš, dočasně necháš prázdná.',
  comment:principleUse.komentare,
  raw:'Bloky nemohou pokrýt celý Python. Tento blok ti dovolí použít i příkaz, který vlastní blok nemá, a nemusíš přitom opustit blokový program.',
}
export const useOf=(entry:Pick<WikiEntry,'textKey'|'group'>)=>blockUse[entry.textKey]||groupUse[entry.group]||''
