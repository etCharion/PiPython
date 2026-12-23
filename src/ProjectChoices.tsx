import { example, kinds, titles } from './model'

export const levels = ['Začátečnický', 'Mírně pokročilý', 'Těžký', 'Velmi těžký']

// Pedagogické pořadí od jednoduchých smyček přes práci se vstupy až k souběžným úlohám.
// Při změně ukázky přehodnoť její místo podle konstrukcí Pythonu, rozsahu kódu a zapojení.
const lessons: [index: number, level: number, goal: string][] = [
  [34, 0, 'Vypiš dvě zprávy do terminálu'],
  [35, 0, 'Ulož číslo a změň ho'],
  [36, 0, 'Sleduj čítač uvnitř smyčky'],
  [37, 0, 'Vyber jednu ze dvou odpovědí'],
  [38, 0, 'Ovládej světlo na Pico W bez vodičů'],
  [0, 0, 'Nech LED blikat každou půlsekundu'],
  [15, 0, 'Otáčením knoflíku měň jas LED'],
  [16, 1, 'Namíchej barvy z červené, zelené a modré'],
  [5, 1, 'Počítej na displeji od 0 do 9 a ukaž text'],
  [17, 1, 'Rozsvěcej sloupec políčko po políčku'],
  [18, 1, 'Ukaž čísla dvojkově na osmi LED'],
  [19, 1, 'Odpočítej od 9 do 0 a rozsviť tečku'],
  [20, 1, 'Sleduj, jak se mění světlo a hluk kolem čidel'],
  [21, 1, 'Sepni relé, když čidlo zachytí pohyb'],
  [22, 1, 'Změř vzdálenost a poznej, že se zvuk nevrátil'],
  [7, 1, 'Přepínej LED, aniž by program musel čekat'],
  [1, 1, 'Po stisku tlačítka vyblikej signál SOS'],
  [23, 2, 'Ukaž teplotu a vlhkost na displeji'],
  [24, 2, 'Zapni čerpadlo na chvíli a vždy ho bezpečně vypni'],
  [25, 2, 'Postupně zrychluj motor a nakonec ho zastav'],
  [26, 2, 'Nastav rameno serva do tří poloh'],
  [27, 2, 'Zastav a otoč směr motoru'],
  [28, 2, 'Otoč motorem o čtvrt otáčky tam a zpět'],
  [29, 2, 'Rozsvěcej LED přes tranzistor'],
  [30, 2, 'Přečti polohu páčky a stisk'],
  [31, 2, 'Rozsviť postupně osm RGB LED'],
  [32, 2, 'Přečti znak ze čtyř řádků a sloupců'],
  [33, 2, 'Nakresli text a body na displej'],
  [3, 2, 'Ovládej výšku tónu světlem a rukou'],
  [2, 2, 'Hoď kostkou tlačítkem a ukaž výsledek na LED'],
  [4, 2, 'Zahraj koledu ze seznamu tónů'],
  [10, 2, 'Rozsviť lampičku, když se setmí'],
  [9, 2, 'Změř teplotu, vlhkost a světlo dvěma čidly'],
  [12, 2, 'Změř tlak a upozorni na jeho pokles'],
  [14, 2, 'Rozsviť LED, když je překážka blízko'],
  [13, 2, 'Rozsviť LED, když deska leží rovně'],
  [8, 3, 'Připoj se k síti a po limitu to vzdej'],
  [11, 3, 'Měř světlo a zároveň hlídej tlačítko'],
]

export const byName = new Intl.Collator('cs', { sensitivity: 'base' }).compare
// Zohledni samostatné napájení, počet spojů a sdílení sběrnic.
const wiringLevels = [1,2,3,2,1,2,0,1,0,3,2,3,2,2,2,2,2,3,3,3,2,3,1,3,4,4,3,4,4,3,2,3,3,2,0,0,0,0,0]
export const choices = lessons.map(([index, level, goal]) => ({
  index,
  level: levels[level],
  program: index===29?1:level+1,
  wiring: wiringLevels[index],
  goal,
  tags: [levels[level]],
  name: titles[index],
  parts: example(index).circuit.parts.map(({ type }) => type),
}))
// Two quiet labels, dots show the level. A project without wiring has just the first one.
export function Difficulty({program,wiring=0}:{program:number,wiring?:number}){
  return <span className="difficulty">{([['Program','program',program],['Zapojení','wiring',wiring]] as const).map(([name,kind,level])=>
    !!level&&<span key={kind} className={'level '+kind} title={name+' · náročnost '+level+' ze 4'}>{name}
      <span className="dots" role="img" aria-label={level+' ze 4'}>{[1,2,3,4].map(n=><i key={n} className={n<=level?'on':''}/>)}</span>
    </span>)}</span>
}
export const partTypes = Object.keys(kinds)
  .sort((a, b) => byName(kinds[a][0], kinds[b][0]))

export function partIds(project:ReturnType<typeof example>) {
  return [...new Set(project.circuit.parts.map(p=>p.type).filter(t=>Object.hasOwn(kinds,t)))]
}
export function partLabels(ids:string[]){
  return [...new Set(ids.filter(id=>Object.hasOwn(kinds,id)).map(id=>kinds[id][0]))]
}
