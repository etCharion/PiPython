import {defs, imports, render} from './python'
import {sensors} from './sensors'

type PartProgram={make:string,use:string[],example:string,mistake:string}
export const partBlocks:Record<string,PartProgram>={}
function register(id:string,make:string,use:string[],mistake:string,args?:string[],action?:string,definition=make){
  const bus=['lcd','oled','device'].includes(make)?render(defs.i2c)+'\n':''
  const code=bus+render(defs[definition],args)+'\n'+(action??render(defs[use[0]]))
  partBlocks[id]={make,use,mistake,example:imports(code).concat(code).join('\n')}
}
register('led','led',['on','off','toggle'],'Zkontroluj polaritu LED i sériový rezistor. Číslo 4 znamená GP4, ne čtvrtý vývod.',['led','4'])
register('rgb','pwm',['freq','percent','duty'],'Každá barva potřebuje vlastní odpor i výstup. Příklad řídí pouze červenou.',['cervena','0'],'cervena.freq(1000)\ncervena.duty_u16(32768)')
for(const [id,mistake] of Object.entries({
  pot:'Pro měření použij prostřední vývod. Na krajním změnu neuvidíš.',
  ldr:'Pevný odpor a fotorezistor spoj do děliče a měř na jejich spoji.',
  light:'Analogový výstup přiveď na vstup ADC. Druhý signálový kontakt nech volný.',
  sound:'Použij dělič z příkladu zapojení. Výstup modulu může přesáhnout 3,3 V.',
  stick:'Příklad čte vodorovnou osu. Druhou osu připoj k jinému ADC a tlačítko k digitálnímu vstupu.'
}))register(id,'adc',['analog','print','map'],mistake,['vstup',id==='sound'?'27':'26'],'mereni = vstup.read_u16()\nprint(mereni)')
for(const id of ['button','pir'])register(id,'button',['read','print'],id==='pir'?'Pohyb zvedá signál na 1. Ověř napětí výstupu modulu.':'S PULL_UP znamená nula stisk. Použij kontakty z různých stran spínače.',['vstup','2',id==='pir'?'Pin.PULL_DOWN':'Pin.PULL_UP'],'print(vstup.value())')
register('buzz','pwm',['freq','duty','deinit'],'Po nastavení frekvence nastav také nenulovou střídu. Na konci zvuk vypni.',undefined,'zvuk.freq(440)\nzvuk.duty_u16(32768)\nsleep_ms(300)\nzvuk.deinit()')
register('servo','pwm',['freq','servoAngle'],'U serva nastav 50 Hz. Spoj zem zdroje se zemí Pica.',['rameno','2'],'rameno.freq(50)\n'+render(defs.servoAngle))
for(const [id,mistake] of Object.entries({
  relay:'Nezaměň signálový vstup s kontakty spínače. Zkoušej jen malé bezpečné napětí.',
  pump:'Čerpadlo napájej přes spínač. Přímé napájení z GPIO poškodí Pico.',
  motor:'V příkladu řídíš spínač LR7843. Zkontroluj ochrannou diodu přes motor.',
  switchDC:'Výstup GP2 připoj na řídicí vstup PWM modulu. Silové svorky patří k externímu zdroji a motoru.',
  npn:'Bázi připoj přes rezistor. Zkontroluj pořadí pinů konkrétního tranzistoru.'
}))register(id,'led',['off','on','write'],mistake,['spinac','2'],'spinac.off()')
register('bridgeDC','led',['off','on','write'],'Před změnou směru motor zastav. Zkontroluj povolení vstupem nSLEEP.',['vpred','2'],'vzad = Pin(3, Pin.OUT)\nvpred.off()\nvzad.off()')
register('tm','tm',['tm_pair','tm_scrollDelay','tm_segments'],'Nezaměň CLK a DIO. Na desku přenes soubor tm1637.py.',['displej','2','3'])
register('bar','bar',['bars'],'Bit s vahou 1 ovládá první segment. Každý segment potřebuje vlastní rezistor.')
register('seven','seven',['digit'],'Dodrž pořadí a až g a tečku dp. Číslo segmentu není číslo vývodu.')
register('shift','shift',['sendByte'],'Rozliš hodiny CLK a zápis LAT. Při záměně se výstupy neaktualizují správně.')
register('lcd','lcd',['lcdLine','backlight'],'Čísla řádků jsou 1 a 2. Pro datové vodiče použij převodník úrovní.')
register('ranger','ranger',['readCm','print'],'Před čidlem nech volný prostor. Šikmá plocha může odrážet zvuk stranou.')
register('climate','climate',['sampleDHT','celsius','relative'],'Před čtením teploty vždy proveď měření. Vyber správný typ DHT.',undefined,'klima.sample()\nprint(klima.celsius())')
register('stepper','stepper',['turnSteps'],'Dodrž pořadí vstupů IN1 až IN4. Záměna může způsobit jen chvění.')
register('strip','strip',['pixelRGB'],'Signál veď na DIN prvního pixelu. Číslování začíná nulou.')
register('keypad','keypad',['keyRead','print'],'Rozliš čtyři řádky a čtyři sloupce. Záměna změní čtený znak.')
register('oled','oled',['drawText','drawPoint','eraseOLED'],'Zkontroluj adresu modulu a souřadnice. Levý horní roh má polohu 0, 0.')
partBlocks.mcp3008={make:'raw',use:['print'],example:'from gpiozero import MCP3008\nmereni = MCP3008(channel=0)\nprint(mereni.value)',mistake:'Převodník patří k Raspberry Pi 4. Pico má analogové vstupy vlastní, na GP26 až GP28.'}
partBlocks.camera={make:'raw',use:['print'],example:'from vilib import Vilib\nVilib.camera_start()',mistake:'Kamera patří k Raspberry Pi 4. Pico pro ni nemá konektor.'}
for(const [id,sensor] of Object.entries(sensors)){
  const use=sensor.channels.map(c=>'sense_'+c.method)
  const name=defs[id].defaults[0]
  // The bus has a line of its own, so the example also works as blocks.
  register(id,'device',['i2c',...use,'direct_'+id],'Ověř adresu přes scan(). Pokud se liší od ukázky, vyber ji v bloku zařízení.',undefined,'print('+name+'.'+sensor.channels[0].method+'())',id)
}
export const passiveMistakes:Record<string,string>={
  board:'Stejné číslo řady nepropojuje obě strany přes mezeru E/F.',
  res:'Obě nohy v jedné propojené řadě odpor přemostí.',
  cap:'U elektrolytického kondenzátoru zkontroluj polaritu před připojením napájení.',
  supply:'Zkontroluj napětí, polaritu a správné propojení zemí podle zapojení modulu.',
  diode:'Proužek označuje katodu K. Ověř směr zapojení podle účelu diody.',
  flyback:'Katoda s proužkem patří na kladný pól napájení motoru.',
  usb:'Napájení odebírej z VCC a GND. Datové vodiče nech volné.'
}
