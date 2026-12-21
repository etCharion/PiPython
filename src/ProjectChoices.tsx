import { example, kinds, titles } from './model'

const levels = ['Začátečnický', 'Mírně pokročilý', 'Těžký', 'Velmi těžký']

// Pedagogické pořadí od jednoduchých smyček přes práci se vstupy až k souběžným úlohám.
// Při změně ukázky přehodnoť její místo podle konstrukcí Pythonu, rozsahu kódu a zapojení.
const lessons: [index: number, level: number, goal: string][] = [
  [34, 0, 'Vypiš dvě zprávy do terminálu'],
  [35, 0, 'Ulož číslo a změň ho'],
  [36, 0, 'Sleduj čítač uvnitř smyčky'],
  [37, 0, 'Vyber jednu ze dvou odpovědí'],
  [38, 0, 'Ovládej světlo na Pico W bez vodičů'],
  [0, 0, 'Digitální výstup, smyčka a čekání'],
  [15, 0, 'Analogový vstup a řízení jasu přes PWM'],
  [16, 1, 'Míchání barev třemi výstupy PWM'],
  [5, 1, 'Počítání v cyklu a výpis na displej'],
  [17, 1, 'Převod čísla na počet rozsvícených políček'],
  [18, 1, 'Osm výstupů ze tří GPIO a váhy bitů'],
  [19, 1, 'Číslice a bitová maska desetinné tečky'],
  [20, 1, 'Porovnej dva analogové vstupy a jejich kolísání'],
  [21, 1, 'Digitální vstup ovládá sepnutí relé'],
  [22, 1, 'Změř vzdálenost a rozpoznej chybějící odezvu'],
  [7, 1, 'Podmínka a časování bez čekání'],
  [1, 1, 'Tlačítko a funkce s parametrem'],
  [23, 2, 'Jedno měření DHT a dva řádky textu na I²C'],
  [24, 2, 'Krátký impulz přes LR7843 a vypnutí ve finally'],
  [25, 2, 'Změň otáčky pomocí střídy PWM'],
  [26, 2, 'Převod úhlu na délku pulzu'],
  [27, 2, 'Zastav a otoč směr motoru'],
  [28, 2, 'Počet půlkroků a změna směru'],
  [29, 2, 'Ovládej LED přes bázi tranzistoru'],
  [30, 2, 'Přečti polohu páčky a stisk'],
  [31, 2, 'Rozsviť postupně osm RGB LED'],
  [32, 2, 'Přečti znak ze čtyř řádků a sloupců'],
  [33, 2, 'Nakresli text a body na displej'],
  [3, 2, 'Přepočet hodnot ze dvou analogových vstupů'],
  [2, 2, 'Náhodná čísla a ovládání šesti LED tlačítkem'],
  [4, 2, 'Tóny přes PWM a seznam dvojic'],
  [10, 2, 'Jedno čidlo I²C a reakce na mez osvětlení'],
  [9, 2, 'Adresy a měření ze dvou čidel na sběrnici'],
  [12, 2, 'Více veličin z jednoho čidla a mez tlaku'],
  [14, 2, 'Větvení podle platnosti a hodnoty měření'],
  [13, 2, 'Absolutní hodnota a spojení podmínek pro tři osy'],
  [8, 3, 'Připojení k síti, časový limit a ukončení smyčky'],
  [11, 3, 'Stisk, uvolnění a měření v souběžných úlohách'],
]

export const byName = new Intl.Collator('cs', { sensitivity: 'base' }).compare
// Zohledni samostatné napájení, počet spojů a sdílení sběrnic.
const wiringLevels = [1,2,3,2,1,2,0,1,0,3,2,3,2,2,2,2,2,3,3,3,2,3,1,3,4,4,3,4,4,3,2,3,3,2,0,0,0,0,0]
export const choices = lessons.map(([index, level, goal]) => ({
  index,
  level: levels[level],
  difficulty: 'Programování '+(index===29?1:level+1)+'/4 · '+(wiringLevels[index]?'Zapojení '+wiringLevels[index]+'/4':'Bez zapojení'),
  goal,
  tags: [levels[level]],
  name: titles[index],
  parts: example(index).circuit.parts.map(({ type }) => type),
}))
export const partTypes = Object.keys(kinds)
  .sort((a, b) => byName(kinds[a][0], kinds[b][0]))

export function partIds(project:ReturnType<typeof example>) {
  return [...new Set(project.circuit.parts.map(p=>p.type).filter(t=>Object.hasOwn(kinds,t)))]
}
export function partLabels(ids:string[]){
  return [...new Set(ids.filter(id=>Object.hasOwn(kinds,id)).map(id=>kinds[id][0]))]
}
