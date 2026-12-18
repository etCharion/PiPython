import { useState } from 'react'
import { example, kinds, titles, type Project } from './model'

const levels = ['Základy', 'Mírně pokročilé', 'Pokročilé', 'Nejnáročnější']

// Pedagogické pořadí od jednoduchých smyček přes práci se vstupy až k souběžným úlohám.
// Při změně ukázky přehodnoť její místo podle konstrukcí Pythonu, rozsahu kódu a zapojení.
const lessons: [index: number, level: number, goal: string][] = [
  [0, 0, 'Digitální výstup, smyčka a čekání'],
  [5, 0, 'Počítání v cyklu a výpis na displej'],
  [15, 0, 'Analogový vstup a řízení jasu přes PWM'],
  [17, 0, 'Převod čísla na počet rozsvícených políček'],
  [16, 0, 'Míchání barev třemi výstupy PWM'],
  [18, 1, 'Osm výstupů ze tří GPIO a váhy bitů'],
  [19, 1, 'Číslice a bitová maska desetinné tečky'],
  [20, 1, 'Porovnej dva analogové vstupy a jejich kolísání'],
  [21, 1, 'Digitální vstup ovládá sepnutí relé'],
  [22, 1, 'Změř vzdálenost a rozpoznej chybějící odezvu'],
  [7, 1, 'Podmínka a časování bez čekání'],
  [1, 1, 'Tlačítko a funkce s parametrem'],
  [4, 1, 'Tóny přes PWM a seznam dvojic'],
  [23, 2, 'Jedno měření DHT a dva řádky textu na I²C'],
  [24, 2, 'Krátký impulz přes LR7843 a vypnutí ve finally'],
  [3, 2, 'Přepočet hodnot ze dvou analogových vstupů'],
  [2, 2, 'Náhodná čísla a ovládání šesti LED tlačítkem'],
  [10, 2, 'Jedno čidlo I²C a reakce na mez osvětlení'],
  [9, 2, 'Adresy a měření ze dvou čidel na sběrnici'],
  [12, 2, 'Více veličin z jednoho čidla a mez tlaku'],
  [14, 2, 'Větvení podle platnosti a hodnoty měření'],
  [13, 2, 'Absolutní hodnota a spojení podmínek pro tři osy'],
  [8, 3, 'Připojení k síti, časový limit a ukončení smyčky'],
  [11, 3, 'Stisk, uvolnění a měření v souběžných úlohách'],
]

const byName = new Intl.Collator('cs', { sensitivity: 'base' }).compare
const choices = lessons.map(([index, level, goal]) => ({
  index,
  level: levels[level],
  goal,
  name: titles[index],
  parts: example(index).circuit.parts.map(({ type }) => type),
}))
const partTypes = [...new Set(choices.flatMap(({ parts }) => parts))]
  .sort((a, b) => byName(kinds[a][0], kinds[b][0]))

export function ProjectChoices({ onOpen }: { onOpen: (project: Project) => void }) {
  const [part, setPart] = useState('')
  const [sort, setSort] = useState('difficulty')
  const visible = choices.filter(({ parts }) => part === 'none' ? parts.length === 0 : !part || parts.includes(part))
  if (sort === 'name') visible.sort((a, b) => byName(a.name, b.name))

  return (
    <section aria-labelledby="example-heading">
      <h4 id="example-heading">Ukázky a nový projekt</h4>
      <button className="blankProject" onClick={() => onOpen(example(6))}>{titles[6]}</button>
      <div className="projectFilters">
        <div>
          <label htmlFor="example-part">Součástka v ukázce</label>
          <select id="example-part" value={part} onChange={(e) => setPart(e.target.value)}>
            <option value="">Všechny ukázky</option>
            <option value="none">Bez součástek</option>
            {partTypes.map((type) => <option key={type} value={type}>{kinds[type][0]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="example-sort">Řadit</label>
          <select id="example-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="difficulty">Od nejjednodušších</option>
            <option value="name">Podle názvu (A–Ž)</option>
          </select>
        </div>
      </div>
      <div className="projectChoices">
        {visible.map(({ index, name, level, goal }) => (
          <button
            key={index}
            aria-labelledby={`example-name-${index}`}
            aria-describedby={`example-goal-${index}`}
            onClick={() => onOpen(example(index))}
          >
            <span className="exampleTitle" id={`example-name-${index}`}>{name}</span>
            <small id={`example-goal-${index}`}>{level} · {goal}</small>
          </button>
        ))}
      </div>
    </section>
  )
}
