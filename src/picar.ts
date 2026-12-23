import { gpioCommands, gpioGroup, gpioLabels, gpioNames, kitGroup, piKitNames } from './gpio'
// Commands of the PiCar-X car in one table. Blocks, Python, help, imports and checks all read it.
export type Option = [string, string]
// '=' defines a name, '#x' picks a named part of that family, a list offers fixed choices,
// the rest are sockets for values.
export type Arg = '=' | 'Number' | 'Any' | 'Boolean' | 'List' | 'Function' | 'Pad' | `#${string}` | Option[]
export type Command = {
  id: string, group: string, title: string, pattern: string, args: Arg[], defaults: string[], help: string
  words?: string, output?: 'Number' | 'String' | 'Boolean' | 'List' | 'Any', makes?: string, also?: string, alt?: boolean, only?: string[], limits?: Record<number,[number,number]>
}
export const carGroups: Record<string, string> = {
  [gpioGroup]: '#267894',
  [kitGroup]: '#1165ab',
  'Jízda': '#087759',
  'Čidla auta': '#1165ab',
  'Kamera': '#14738e',
  'Rozpoznávání': '#5b4bb0',
  'Zvuk a hudba': '#a34c3b',
  'Řeč': '#ab1742',
  'Umělá inteligence': '#8751ad',
  'Klávesnice': '#565a92',
  'Dálkové ovládání': '#155c9b',
  'Robot HAT': '#455d87',
  'Soubory': '#6a5a3a',
}
const parts = 'Komponenty'
const plain = (...values: string[]): Option[] => values.map(v => [v, v])
const texts = (...values: string[]): Option[] => values.map(v => [v, '"' + v + '"'])
const named = (values: Record<string, string>): Option[] => Object.entries(values).map(([value, label]) => [label, value])
const onOff: Option[] = [['zapni', 'True'], ['vypni', 'False']]
const yesNo: Option[] = [['ano', 'True'], ['ne', 'False']]

export const secretKeys = ['MISTRAL_API_KEY', 'OPENAI_API_KEY', 'GEMINI_API_KEY', 'QWEN_API_KEY', 'GROK_API_KEY', 'DEEPSEEK_API_KEY', 'DOUBAO_API_KEY', 'API_KEY']
export const gestures: Record<string, string> = {
  shake_head: 'zavrť hlavou', nod: 'přikývni', wave_hands: 'zamávej', resist: 'vzdoruj', act_cute: 'buď roztomilé',
  rub_hands: 'zamni si ruce', think: 'přemýšlej', keep_think: 'zůstaň zamyšlené', twist_body: 'zakruť se', celebrate: 'oslavuj', depressed: 'buď smutné',
}
export const actionNames: Record<string, string> = {
  'shake head': 'zavrť hlavou', nod: 'přikývni', 'wave hands': 'zamávej', resist: 'vzdoruj', 'act cute': 'buď roztomilé',
  'rub hands': 'zamni si ruce', think: 'přemýšlej', 'twist body': 'zakruť se', celebrate: 'oslavuj', depressed: 'buď smutné',
  forward: 'popojeď vpřed', backward: 'popojeď vzad', honking: 'zatrub', 'start engine': 'nastartuj motor',
}
export const detected: Record<string, string> = {
  color_n: 'počet barevných ploch', color_x: 'barva · poloha x', color_y: 'barva · poloha y', color_w: 'barva · šířka', color_h: 'barva · výška',
  human_n: 'počet tváří', human_x: 'tvář · poloha x', human_y: 'tvář · poloha y', human_w: 'tvář · šířka', human_h: 'tvář · výška',
  traffic_sign_t: 'značka · název', traffic_sign_x: 'značka · poloha x', traffic_sign_y: 'značka · poloha y', traffic_sign_w: 'značka · šířka', traffic_sign_h: 'značka · výška', traffic_sign_acc: 'značka · jistota',
  qr_data: 'QR kód · text', qr_x: 'QR kód · poloha x', qr_y: 'QR kód · poloha y', qr_w: 'QR kód · šířka', qr_h: 'QR kód · výška', qr_list: 'QR kódy · seznam',
  hands_joints: 'ruka · klouby', body_joints: 'postava · klouby',
}
export const soundFiles = ['../sounds/car-double-horn.wav', '../sounds/car-start-engine.wav']
export const musicFiles = ['../musics/slow-trail-Ahjay_Stelino.mp3']
const keys: Record<string, string> = { SPACE: 'mezerník', UP: 'šipka nahoru', DOWN: 'šipka dolů', LEFT: 'šipka vlevo', RIGHT: 'šipka vpravo', ENTER: 'Enter', ESC: 'Esc', TAB: 'Tab', BACKSPACE: 'Backspace', CTRL_C: 'Ctrl+C' }
const digital = [...Array(17).keys()].map(n => 'D' + n)
const analog = [...Array(8).keys()].map(n => 'A' + n)
const pulses = [...Array(20).keys()].map(n => 'P' + n)
const providers = ['OpenAI', 'Gemini', 'Qwen', 'Grok', 'Deepseek', 'Doubao']
export const vibeUrl = 'https://api.mistral.ai/v1'

export const carCommands: Command[] = [...gpioCommands]
const define = (id: string, group: string, title: string, pattern: string, args: Arg[], defaults: string[], help: string, more: Partial<Command> = {}) =>
  carCommands.push({ id: 'car_' + id, group, title, pattern, args, defaults, help, ...more })

// Parts of the car
define('picarx', parts, '@ = auto PiCar-X', '@ = Picarx()', ['='], ['auto'],
  'Připraví motory, řízení, kameru na otočném držáku, ultrazvuk a čidla čáry. Vytvoř jen jedno auto.', { makes: 'car', words: 'robot vozidlo picarx' })
define('music', parts, '@ = přehrávač zvuku', '@ = Music()', ['='], ['hudba'],
  'Přehrává zvukové efekty, hudbu a tóny z reproduktoru auta.', { makes: 'music', words: 'reproduktor zvuk hudba' })
define('tts', parts, '@ = hlas @', '@ = @()', ['=', plain('EdgeTTS', 'Piper', 'Espeak', 'Pico2Wave')], ['hlas', 'EdgeTTS'],
  'Převádí text na řeč. Česky mluví EdgeTTS s hlasem cs-CZ-VlastaNeural, potřebuje internet. Bez internetu mluví česky Piper s modelem cs_CZ-kasandra-medium. Espeak a Pico2Wave čtou anglicky.', { makes: 'tts', words: 'mluvení řeč text na řeč' })
define('tts_openai', parts, '@ = hlas OpenAI s klíčem @', '@ = OpenAI_TTS(api_key=@)', ['=', plain(...secretKeys)], ['hlas', 'OPENAI_API_KEY'],
  'Přirozený hlas z internetu. Klíč ulož na autě do souboru secret.py, do projektu ho nepiš.', { makes: 'tts', words: 'mluvení řeč online' })
define('stt', parts, '@ = poslech v jazyce @', '@ = Vosk(language=@)', ['=', [['čeština', '"cs"'], ['angličtina', '"en-us"'], ['němčina', '"de"'], ['španělština', '"es"'], ['polština', '"pl"']]], ['sluch', '"cs"'],
  'Rozpoznává řeč z mikrofonu přímo na autě. Jazykový balíček se při prvním použití stáhne.', { makes: 'stt', words: 'mikrofon rozpoznávání řeči' })
// The library of the car has no class for Mistral, its general LLM takes the address of the service.
define('vibe', parts, '@ = AI Vibe od Mistralu model @', '@ = LLM(base_url="' + vibeUrl + '", api_key=MISTRAL_API_KEY, model=@)',
  ['=', [['Mistral Small', '"mistral-small-latest"'], ['Mistral Large', '"mistral-large-latest"'], ['Ministral 8B', '"ministral-8b-latest"']]], ['ai', '"mistral-small-latest"'],
  'Jazykový model z internetu, rozumí i snímkům z kamery. Small je rychlý a levný, Large nejschopnější. Klíč MISTRAL_API_KEY ulož na autě do souboru secret.py. V simulaci odpovídá náhradní AI bez klíče.', { makes: 'llm', words: 'umělá inteligence chatbot mistral vibe le chat llm' })
define('llm', parts, '@ = AI @ s klíčem @ model @', '@ = @(api_key=@, model=@)', ['=', plain(...providers), plain(...secretKeys), 'Any'], ['ai', 'OpenAI', 'OPENAI_API_KEY', '"gpt-4o"'],
  'Jazykový model z internetu. Klíč ulož na autě do souboru secret.py. V simulaci odpovídá náhradní AI bez klíče.', { makes: 'llm', words: 'umělá inteligence chatbot gpt' })
define('ollama', parts, '@ = místní AI Ollama na @ model @', '@ = Ollama(ip=@, model=@)', ['=', 'Any', 'Any'], ['ai', '"localhost"', '"llama3.2:3b"'],
  'Jazykový model bez klíče. Běží na autě nebo na počítači ve stejné síti. Obrázky zvládne například llava:7b.', { makes: 'llm', words: 'umělá inteligence lokální offline' })
define('llm_custom', parts, '@ = AI na adrese @ s klíčem @ model @', '@ = LLM(base_url=@, api_key=@, model=@)', ['=', 'Any', plain(...secretKeys), 'Any'], ['ai', '"https://api.example.com/v1"', 'API_KEY', '"model"'],
  'Jiná služba s rozhraním podle OpenAI. Adresu a název modelu najdeš v jejím návodu.', { makes: 'llm', words: 'umělá inteligence vlastní' })
define('assistant', parts, '@ = hlasový asistent AI @ jméno @ hlas @ jazyk @ probudí ho @ uvítání @ pokyny @ posílá obraz kamery @',
  '@ = VoiceAssistant(@, name=@, tts=@, stt_language=@, wake_word=[@], welcome=@, instructions=@, with_image=@)',
  ['=', '#llm', 'Any', '#tts', [['čeština', '"cs"'], ['angličtina', '"en-us"']], 'List', 'Any', 'Any', yesNo],
  ['asistent', 'ai', '"Pie"', 'hlas', '"cs"', '"ahoj auto"', '"Ahoj, jsem Pie."', '"Odpovídej krátce a česky."', 'False'],
  'Spojí poslech, AI a hlas. Čeká na probouzecí větu nebo text z klávesnice, položí otázku AI a odpověď přečte.', { makes: 'assistant', words: 'voice assistant chatbot' })
define('flow', parts, '@ = pohyby pro @', '@ = ActionFlow(@)', ['=', '#car'], ['pohyby', 'auto'],
  'Fronta hotových pohybů. Auto je předvádí souběžně s dalším programem.', { makes: 'flow', words: 'akce gesta tanec' })
define('remote', parts, '@ = dálkový ovladač', '@ = SunFounderController()', ['='], ['ovladac'],
  'Spojí program s ovladačem v telefonu. Ovladač si složíš v záložce Ovladač a každý prvek tam pojmenuješ.', { makes: 'remote', words: 'mobil telefon joystick aplikace' })
define('out', parts, '@ = výstup @', '@ = Pin(@, Pin.OUT)', ['=', texts(...digital, 'LED')], ['vystup', '"D0"'],
  'Digitální výstup na Robot HAT. "LED" je dioda přímo na desce. Vývody D2 až D5 používá auto.', { makes: 'out', words: 'pin LED relé' })
define('input', parts, '@ = vstup @ s @', '@ = Pin(@, Pin.IN, @)', ['=', texts(...digital, 'USER'), [['PULL_UP', 'Pin.PULL_UP'], ['PULL_DOWN', 'Pin.PULL_DOWN']]], ['vstup', '"D0"', 'Pin.PULL_UP'],
  'Digitální vstup na Robot HAT. S PULL_UP je v klidu 1 a po spojení se zemí 0.', { makes: 'in', words: 'pin tlačítko spínač' })
define('led', parts, '@ = blikající LED @', '@ = LED(@)', ['=', texts('LED', ...digital)], ['dioda', '"LED"'],
  'LED, která umí sama blikat na pozadí. "LED" je dioda přímo na desce.', { makes: 'led', words: 'dioda blikat světlo' })
define('adc', parts, '@ = analogový vstup @', '@ = ADC(@)', ['=', texts(...analog)], ['mereni', '"A4"'],
  'Měří napětí na vývodu A0 až A7. Vývody A0 až A2 používají čidla čáry, A4 baterie.', { makes: 'adc', words: 'potenciometr fotorezistor analog' })
define('pwm', parts, '@ = PWM na @', '@ = PWM(@)', ['=', texts(...pulses)], ['pulzy', '"P5"'],
  'Pulzní řízení na Robot HAT. Vývody P0 až P2 řídí serva auta, P12 a P13 motory.', { makes: 'pwm', words: 'střída pulzy' })
define('servo', parts, '@ = servo na @', '@ = Servo(@)', ['=', texts(...pulses.slice(0, 12))], ['rameno', '"P5"'],
  'Přídavné servo. Vývody P0 až P2 už používá auto.', { makes: 'servo', words: 'motor úhel' })
define('motor', parts, '@ = motor PWM @ směr @', '@ = Motor(PWM(@), Pin(@))', ['=', texts('P12', 'P13'), texts('D4', 'D5')], ['motor', '"P13"', '"D4"'],
  'Jeden motor bez příkazů auta. Levý má P13 a D4, pravý P12 a D5.', { makes: 'motor', words: 'kolo pohon' })
define('sonar', parts, '@ = ultrazvuk TRIG @ ECHO @', '@ = Ultrasonic(Pin(@), Pin(@))', ['=', texts(...digital), texts(...digital)], ['sonar', '"D2"', '"D3"'],
  'Samostatný ultrazvukový dálkoměr. Čidlo na autě má D2 a D3.', { makes: 'sonar', words: 'vzdálenost HC-SR04' })
define('rgb', parts, '@ = RGB LED na @ @ @ společná @', '@ = RGB_LED(PWM(@), PWM(@), PWM(@), common=@)', ['=', texts(...pulses), texts(...pulses), texts(...pulses), [['anoda', 'RGB_LED.ANODE'], ['katoda', 'RGB_LED.CATHODE']]], ['svetlo', '"P5"', '"P6"', '"P7"', 'RGB_LED.CATHODE'],
  'Barevná LED na třech vývodech PWM v pořadí červená, zelená, modrá.', { makes: 'rgb', words: 'barva dioda' })
define('buzzer', parts, '@ = bzučák na @', '@ = Buzzer(PWM(@))', ['=', texts(...pulses)], ['bzucak', '"P5"'],
  'Pasivní bzučák na vývodu PWM.', { makes: 'buzzer', words: 'pípání tón' })
define('accel', parts, '@ = akcelerometr ADXL345', '@ = ADXL345()', ['='], ['naklon'],
  'Čidlo zrychlení a náklonu připojené na I²C.', { makes: 'accel', words: 'náklon zrychlení' })

// Driving
define('forward', 'Jízda', '@ jeď vpřed rychlostí @', '@.forward(@)', ['#car', 'Number'], ['auto', '30'],
  'Rozjede auto dopředu. Rychlost 0 až 100. Auto jede, dokud nedostane další příkaz.', { words: 'jet dopředu rovně pohyb forward', limits: { 1: [0, 100] } })
define('backward', 'Jízda', '@ jeď vzad rychlostí @', '@.backward(@)', ['#car', 'Number'], ['auto', '30'],
  'Rozjede auto dozadu. Rychlost 0 až 100.', { words: 'jet dozadu couvat zpátky backward', limits: { 1: [0, 100] } })
define('stop', 'Jízda', '@ zastav', '@.stop()', ['#car|flow|gtone'], ['auto'], 'Zastaví oba motory. U fronty pohybů ukončí její vykonávání, u bzučáku umlčí tón.', { also: gpioGroup, words: 'stop stůj brzda' })
define('steer', 'Jízda', '@ natoč kola na @ °', '@.set_dir_servo_angle(@)', ['#car', 'Number'], ['auto', '0'],
  'Řízení od −30 do 30 stupňů. Záporné číslo zatáčí vlevo, kladné vpravo, 0 jede rovně.', { words: 'zatoč zatáčet řízení směr doleva doprava', limits: { 1: [-30, 30] } })
define('pan', 'Jízda', '@ otoč kameru do strany na @ °', '@.set_cam_pan_angle(@)', ['#car', 'Number'], ['auto', '0'],
  'Od −90 do 90 stupňů. Kladné číslo otáčí kameru vpravo.', { words: 'hlava kamera otočení pan', limits: { 1: [-90, 90] } })
define('tilt', 'Jízda', '@ nakloň kameru na @ °', '@.set_cam_tilt_angle(@)', ['#car', 'Number'], ['auto', '0'],
  'Od −35 do 65 stupňů. Kladné číslo zvedá kameru nahoru.', { words: 'hlava kamera nahoru dolů tilt', limits: { 1: [-35, 65] } })
define('motorSpeed', 'Jízda', '@ motor @ rychlost @', '@.set_motor_speed(@, @)', ['#car', [['levý', '1'], ['pravý', '2']], 'Number'], ['auto', '1', '30'],
  'Řídí každé kolo zvlášť od −100 do 100. Pravý motor je otočený, proto pro jízdu vpřed potřebuje záporné číslo.', { words: 'kolo pohon', limits: { 2: [-100, 100] } })
define('power', 'Jízda', '@ oba motory na @', '@.set_power(@)', ['#car', 'Number'], ['auto', '30'],
  'Pošle oběma motorům stejné číslo. Motory jsou otočené proti sobě, auto se proto otáčí. Pro jízdu použij jeď vpřed.', { words: 'výkon otáčení na místě', limits: { 1: [-100, 100] } })
define('reset', 'Jízda', '@ zastav a srovnej kola i kameru', '@.reset()', ['#car'], ['auto'], 'Zastaví motory a vrátí všechna serva na nulu.', { words: 'výchozí poloha vynulovat' })
define('close', 'Jízda', '@ ukonči práci s autem', '@.close()', ['#car|sonar'], ['auto'], 'Zastaví auto a uvolní jeho vývody na konci programu.', { words: 'konec uvolnit' })
define('gesture', 'Jízda', '@ s autem @', '@(@)', [named(gestures), '#car'], ['nod', 'auto'],
  'Předvede hotový pohyb. Program pokračuje až po jeho dokončení.', { words: 'gesto tanec pohyb přikývnout hlava oslava' })
define('start', 'Jízda', 'spusť @', '@.start()', ['#flow|remote'], ['pohyby'], 'Spustí frontu pohybů nebo dálkový ovladač.', { words: 'zahájit start' })
define('action', 'Jízda', '@ přidej pohyb @', '@.add_action(@)', ['#flow', named(Object.fromEntries(Object.entries(actionNames).map(([k, v]) => ['"' + k + '"', v])))], ['pohyby', '"nod"'],
  'Přidá pohyb nebo zvuk na konec fronty. Frontu nejdřív spusť.', { words: 'akce gesto tanec' })
define('flowStatus', 'Jízda', '@ nastav stav @', '@.set_status(@)', ['#flow', [['přemýšlí', 'ActionStatus.THINK'], ['čeká', 'ActionStatus.STANDBY']]], ['pohyby', 'ActionStatus.THINK'], 'Při stavu přemýšlí auto nakloní hlavu a čeká na další pohyb.', { words: 'status think' })
define('waitActions', 'Jízda', '@ počkej na dokončení pohybů', '@.wait_actions_done()', ['#flow'], ['pohyby'], 'Program pokračuje až po předvedení celé fronty.', { words: 'čekej akce' })
define('calSteer', 'Jízda', '@ kalibrace řízení @ °', '@.dir_servo_calibrate(@)', ['#car', 'Number'], ['auto', '0'],
  'Uloží odchylku řízení. Hledej hodnotu, při které auto jede rovně. Zůstane uložená i po vypnutí.', { words: 'nastavení servo kalibrovat', limits: { 1: [-20, 20] } })
define('calPan', 'Jízda', '@ kalibrace otáčení kamery @ °', '@.cam_pan_servo_calibrate(@)', ['#car', 'Number'], ['auto', '0'],
  'Uloží odchylku otáčení kamery, aby při nule mířila přímo dopředu.', { words: 'nastavení servo kalibrovat', limits: { 1: [-20, 20] } })
define('calTilt', 'Jízda', '@ kalibrace náklonu kamery @ °', '@.cam_tilt_servo_calibrate(@)', ['#car', 'Number'], ['auto', '0'],
  'Uloží odchylku náklonu kamery, aby při nule mířila vodorovně.', { words: 'nastavení servo kalibrovat', limits: { 1: [-20, 20] } })
define('calMotor', 'Jízda', '@ kalibrace směru motoru @ na @', '@.motor_direction_calibrate(@, @)', ['#car', [['levý', '1'], ['pravý', '2']], [['běžný', '1'], ['obrácený', '-1']]], ['auto', '1', '1'],
  'Když se kolo točí opačně, nastav obrácený směr. Zůstane uložený i po vypnutí.', { words: 'nastavení kolo kalibrovat' })
define('calSpeed', 'Jízda', '@ zpomal levé kolo o @ pravé o @', '@.cali_speed_value = [@, @]', ['#car', 'Number', 'Number'], ['auto', '0', '0'],
  'Vyrovná kola, když auto uhýbá do strany. Číslo se odečte od výkonu kola v procentech. Platí do konce programu.', { words: 'nastavení motor kalibrovat' })

// Sensors of the car
define('distance', 'Čidla auta', '@ vzdálenost překážky v cm', '@.get_distance()', ['#car'], ['auto'],
  'Změří vzdálenost před autem ultrazvukem. Záporné číslo znamená, že se měření nepovedlo.', { output: 'Number', words: 'ultrazvuk sonar překážka dálkoměr' })
define('distance_raw', 'Čidla auta', '@ ultrazvuk v cm', '@.ultrasonic.read()', ['#car'], ['auto'],
  'Stejné měření jako vzdálenost překážky, přímo z ultrazvukového čidla.', { output: 'Number', words: 'vzdálenost sonar překážka' })
define('gray', 'Čidla auta', '@ odstíny pod autem', '@.get_grayscale_data()', ['#car'], ['auto'],
  'Seznam tří čísel z čidel vlevo, uprostřed a vpravo. Světlý podklad dává vysoké číslo, tmavá čára nízké a okraj stolu nejnižší.', { output: 'List', words: 'grayscale čára šedá podlaha sledování' })
define('line', 'Čidla auta', '@ poloha čáry podle @', '@.get_line_status(@)', ['#car', 'Any'], ['auto', 'odstiny'],
  'Porovná tři odstíny s hranicí čáry. Vrátí seznam, kde 1 je tmavá čára a 0 světlý podklad.', { output: 'List', words: 'sledování čáry line grayscale' })
define('cliff', 'Čidla auta', '@ je na okraji podle @', '@.get_cliff_status(@)', ['#car', 'Any'], ['auto', 'odstiny'],
  'Vrátí True, když je některé čidlo za okrajem stolu nebo schodu.', { output: 'Boolean', words: 'sráz schody pád hrana cliff' })
define('lineRef', 'Čidla auta', '@ nastav hranici čáry @', '@.set_line_reference(@)', ['#car', 'Any'], ['auto', '[1000, 1000, 1000]'],
  'Tři čísla mezi odstínem čáry a podkladu. Nejdřív oba odstíny změř.', { words: 'reference kalibrace čára' })
define('cliffRef', 'Čidla auta', '@ nastav hranici okraje @', '@.set_cliff_reference(@)', ['#car', 'Any'], ['auto', '[200, 200, 200]'],
  'Tři čísla mezi odstínem podlahy a prázdna za okrajem.', { words: 'reference kalibrace sráz' })
define('battery', 'Čidla auta', 'napětí baterie ve V', 'get_battery_voltage()', [], [], 'Napětí baterií auta. Pod 7 V je nabij.', { output: 'Number', words: 'akumulátor nabití volt' })

// Camera
define('camStart', 'Kamera', 'spusť kameru převrátit svisle @ vodorovně @', 'Vilib.camera_start(vflip=@, hflip=@)', [yesNo, yesNo], ['False', 'False'],
  'Zapne kameru s obrazem 640 × 480. Po spuštění chvíli počkej.', { words: 'zapni obraz video' })
define('camStop', 'Kamera', 'vypni kameru', 'Vilib.camera_close()', [], [], 'Ukončí práci s kamerou na konci programu.', { words: 'konec' })
define('display', 'Kamera', 'ukaž obraz na monitoru auta @ na webu @', 'Vilib.display(local=@, web=@)', [yesNo, yesNo], ['False', 'True'],
  'Obraz na webu má adresu http://ip-auta:9000/mjpg. V simulaci ho ukazuje panel kamery.', { words: 'video stream přenos' })
define('photo', 'Kamera', 'vyfoť snímek @ do složky @', 'Vilib.take_photo(@, @)', ['Any', 'Any'], ['"snimek"', '"/home/pi/Pictures"'],
  'Uloží obraz jako JPG. Název zadej bez přípony.', { words: 'fotka fotografie obrázek' })
define('recName', 'Kamera', 'název videa @', 'Vilib.rec_video_set["name"] = @', ['Any'], ['"jizda"'], 'Nastav před začátkem nahrávání. Název zadej bez přípony.', { words: 'záznam nahrávání soubor' })
define('recPath', 'Kamera', 'složka videa @', 'Vilib.rec_video_set["path"] = @', ['Any'], ['"/home/pi/Videos"'], 'Složka na autě, kam se uloží nahrané video.', { words: 'záznam nahrávání soubor' })
define('recRun', 'Kamera', 'připrav nahrávání', 'Vilib.rec_video_run()', [], [], 'Připraví soubor videa. Potom použij začni nahrávat.', { words: 'video záznam' })
define('recStart', 'Kamera', 'začni nahrávat', 'Vilib.rec_video_start()', [], [], 'Začne nebo po pauze pokračuje v nahrávání.', { words: 'video záznam pokračovat' })
define('recPause', 'Kamera', 'pozastav nahrávání', 'Vilib.rec_video_pause()', [], [], 'Přeruší nahrávání. Pokračuje se blokem začni nahrávat.', { words: 'video záznam pauza' })
define('recStop', 'Kamera', 'ukonči nahrávání', 'Vilib.rec_video_stop()', [], [], 'Uloží video do nastavené složky.', { words: 'video záznam konec' })
define('fps', 'Kamera', 'ukaž rychlost obrazu', 'Vilib.show_fps()', [], [], 'Do obrazu vypíše počet snímků za sekundu.', { words: 'fps' })
define('fpsHide', 'Kamera', 'skryj rychlost obrazu', 'Vilib.hide_fps()', [], [], 'Odebere z obrazu počet snímků za sekundu.', { words: 'fps' })
define('qrMake', 'Kamera', 'vytvoř QR kód z textu @', 'Vilib.make_qrcode(@)', ['Any'], ['"Ahoj"'], 'Připraví obrázek s QR kódem.', { words: 'qrcode' })
define('qrShow', 'Kamera', 'ukaž QR kód na monitoru auta @ na webu @', 'Vilib.display_qrcode(local=@, web=@)', [yesNo, yesNo], ['False', 'True'], 'Zobrazí připravený QR kód. Na webu má adresu http://ip-auta:9000/qrcode.', { words: 'qrcode' })

// Recognition
define('color', 'Rozpoznávání', 'hledej barvu @', 'Vilib.color_detect(@)', [named({ '"red"': 'červená', '"orange"': 'oranžová', '"yellow"': 'žlutá', '"green"': 'zelená', '"blue"': 'modrá', '"purple"': 'fialová', '"magenta"': 'purpurová' })], ['"red"'],
  'Hledá v obrazu největší plochu zvolené barvy. Polohu a velikost přečteš blokem výsledek kamery.', { words: 'detekce karta color' })
define('colorAny', 'Rozpoznávání', 'hledej barvu z proměnné @', 'Vilib.color_detect(@)', ['Any'], ['barva'],
  'Barvu vezme z proměnné. Program ji tak může měnit nebo losovat. Názvy jsou anglicky: red, orange, yellow, green, blue, purple a magenta.', { words: 'detekce karta color náhodná' })
define('colorOff', 'Rozpoznávání', 'přestaň hledat barvu', 'Vilib.close_color_detection()', [], [], 'Ukončí hledání barvy.', { words: 'detekce vypni' })
define('face', 'Rozpoznávání', '@ hledání tváří', 'Vilib.face_detect_switch(@)', [onOff], ['True'], 'Najde tváře před kamerou a počítá je.', { words: 'obličej člověk osoba detekce chodec' })
define('traffic', 'Rozpoznávání', '@ hledání dopravních značek', 'Vilib.traffic_detect_switch(@)', [onOff], ['True'],
  'Pozná značky stop, vpravo, vlevo a vpřed ze sady karet SunFounder.', { words: 'silnice detekce karta' })
define('qr', 'Rozpoznávání', '@ čtení QR kódů', 'Vilib.qrcode_detect_switch(@)', [onOff], ['True'], 'Čte text z QR kódů v obrazu.', { words: 'qrcode detekce' })
define('hands', 'Rozpoznávání', '@ hledání ruky', 'Vilib.hands_detect_switch(@)', [onOff], ['True'], 'Najde na ruce 21 bodů. Každý má polohu x, y, z.', { words: 'gesto prsty klouby mediapipe' })
define('pose', 'Rozpoznávání', '@ hledání postavy', 'Vilib.pose_detect_switch(@)', [onOff], ['True'], 'Najde na postavě 33 bodů. Každý má polohu x, y, z.', { words: 'tělo člověk klouby mediapipe' })
define('objects', 'Rozpoznávání', '@ hledání předmětů', 'Vilib.object_detect_switch(@)', [onOff], ['True'], 'Hledá běžné předměty pomocí modelu TensorFlow Lite.', { words: 'objekty detekce tensorflow' })
define('objectList', 'Rozpoznávání', 'nalezené předměty', 'Vilib.object_detection_list_parameter', [], [], 'Seznam předmětů. Každý je slovník s klíči class_name, class_id, score a bounding_box.', { output: 'List', words: 'objekty výsledek' })
define('classify', 'Rozpoznávání', '@ zařazení celého obrazu', 'Vilib.image_classify_switch(@)', [onOff], ['True'], 'Odhadne, co je na celém obrazu.', { words: 'klasifikace tensorflow model' })
define('classModel', 'Rozpoznávání', 'model pro zařazení obrazu @', 'Vilib.image_classify_set_model(path=@)', ['Any'], ['"/opt/vilib/mobilenet_v1_0.25_224_quant.tflite"'], 'Cesta k modelu TensorFlow Lite na autě.', { words: 'klasifikace tensorflow' })
define('classLabels', 'Rozpoznávání', 'názvy pro zařazení obrazu @', 'Vilib.image_classify_set_labels(path=@)', ['Any'], ['"/opt/vilib/labels_mobilenet_quant_v1_224.txt"'], 'Cesta k souboru s názvy tříd na autě.', { words: 'klasifikace tensorflow popisky' })
define('classResult', 'Rozpoznávání', 'obraz je zařazen jako @', 'Vilib.image_classification_obj_parameter[@]', [named({ '"name"': 'název', '"acc"': 'jistota' })], ['"name"'], 'Výsledek zařazení celého obrazu.', { output: 'Any', words: 'klasifikace výsledek' })
define('objectModel', 'Rozpoznávání', 'model pro předměty @', 'Vilib.object_detect_set_model(path=@)', ['Any'], ['"/opt/vilib/detect.tflite"'], 'Cesta k modelu TensorFlow Lite na autě.', { words: 'objekty tensorflow' })
define('objectLabels', 'Rozpoznávání', 'názvy pro předměty @', 'Vilib.object_detect_set_labels(path=@)', ['Any'], ['"/opt/vilib/coco_labels.txt"'], 'Cesta k souboru s názvy předmětů na autě.', { words: 'objekty tensorflow popisky' })
define('detected', 'Rozpoznávání', 'výsledek kamery @', 'Vilib.detect_obj_parameter[@]', [named(Object.fromEntries(Object.entries(detected).map(([k, v]) => ['"' + k + '"', v])))], ['"color_n"'],
  'Poloha je střed nálezu v obrazu 640 × 480, střed obrazu má x 320 a y 240. U QR kódu je to levý horní roh. Když se nic nenajde, počet je 0, název značky "none" a text QR kódu "None".', { output: 'Any', words: 'barva tvář značka qr ruka postava poloha velikost počet detect_obj_parameter' })

// Sound
const sounds = [...soundFiles]
define('sound', 'Zvuk a hudba', '@ zahraj zvuk @ hlasitost @', '@.sound_play(@, @)', ['#music', 'Any', 'Number'], ['hudba', '"' + sounds[0] + '"', '100'],
  'Přehraje celý zvuk a teprve potom pokračuje. Zvuky z návodu jsou car-double-horn.wav a car-start-engine.wav ve složce ../sounds.', { words: 'efekt klakson houkačka troubit', limits: { 2: [0, 100] } })
define('soundBack', 'Zvuk a hudba', '@ zahraj na pozadí zvuk @ hlasitost @', '@.sound_play_threading(@, @)', ['#music', 'Any', 'Number'], ['hudba', '"' + sounds[0] + '"', '100'],
  'Spustí zvuk a program hned pokračuje.', { words: 'efekt klakson houkačka troubit souběžně', limits: { 2: [0, 100] } })
define('musicPlay', 'Zvuk a hudba', '@ hraj hudbu @', '@.music_play(@)', ['#music', 'Any'], ['hudba', '"' + musicFiles[0] + '"'],
  'Pustí hudbu na pozadí jednou. Skladba z návodu je ve složce ../musics.', { words: 'písnička skladba mp3 pozadí' })
define('musicLoop', 'Zvuk a hudba', '@ hraj hudbu @ opakovat @ ×', '@.music_play(@, loops=@)', ['#music', 'Any', 'Number'], ['hudba', '"' + musicFiles[0] + '"', '-1'],
  'Číslo říká, kolikrát se skladba po prvním přehrání zopakuje. Nula hraje jednou, −1 stále.', { words: 'písnička skladba smyčka' })
define('musicVolume', 'Zvuk a hudba', '@ hlasitost hudby @ %', '@.music_set_volume(@)', ['#music', 'Number'], ['hudba', '50'], 'Hlasitost 0 až 100.', { words: 'zesílit ztlumit', limits: { 1: [0, 100] } })
define('musicPause', 'Zvuk a hudba', '@ pozastav hudbu', '@.music_pause()', ['#music'], ['hudba'], 'Pokračuje se blokem pokračuj v hudbě.', { words: 'pauza' })
define('musicResume', 'Zvuk a hudba', '@ pokračuj v hudbě', '@.music_resume()', ['#music'], ['hudba'], 'Pokračuje od místa pozastavení.', { words: 'pauza unpause' })
define('musicStop', 'Zvuk a hudba', '@ zastav hudbu', '@.music_stop()', ['#music'], ['hudba'], 'Ukončí přehrávání hudby.', { words: 'stop vypni' })
define('tone', 'Zvuk a hudba', '@ zahraj tón @ délka @', '@.play_tone_for(@, @)', ['#music', 'Any', 'Any'], ['hudba', 'hudba.note("C4")', 'hudba.beat(1/4)'],
  'Zahraje tón zadané frekvence v Hz po zadaný počet sekund. Hodí se bloky nota a doba.', { words: 'melodie nota pípnout frekvence' })
define('note', 'Zvuk a hudba', '@ frekvence noty @', '@.note(@)', ['#music', 'Any'], ['hudba', '"C4"'], 'Převede název noty na frekvenci v Hz. C4 je jednočárkované c, křížek se píše C#4.', { output: 'Number', words: 'tón melodie hz' })
define('beat', 'Zvuk a hudba', '@ délka noty @ v s', '@.beat(@)', ['#music', [['celá', '1'], ['půlová', '1/2'], ['čtvrťová', '1/4'], ['osminová', '1/8'], ['šestnáctinová', '1/16']]], ['hudba', '1/4'],
  'Převede délku noty na sekundy podle nastaveného tempa.', { output: 'Number', words: 'doba takt melodie' })
define('tempo', 'Zvuk a hudba', '@ tempo @ dob za minutu', '@.tempo(@)', ['#music', 'Number'], ['hudba', '120'], 'Určuje délku not. Výchozí tempo je 120.', { words: 'rychlost bpm' })
define('signature', 'Zvuk a hudba', '@ takt @ na @', '@.time_signature(@, @)', ['#music', 'Number', 'Number'], ['hudba', '4', '4'], 'Nastaví takt skladby, například 3 na 4.', { words: 'metrum' })
define('keySignature', 'Zvuk a hudba', '@ předznamenání @', '@.key_signature(@)', ['#music', 'Number'], ['hudba', '0'], 'Kladné číslo je počet křížků, záporné počet béček.', { words: 'tónina stupnice' })
define('soundLength', 'Zvuk a hudba', '@ délka zvuku @ v s', '@.sound_length(@)', ['#music', 'Any'], ['hudba', '"' + sounds[0] + '"'], 'Zjistí délku zvukového souboru.', { output: 'Number', words: 'trvání soubor' })
define('volume', 'Zvuk a hudba', 'hlasitost reproduktoru @ %', 'set_volume(@)', ['Number'], ['80'], 'Nastaví hlasitost celého auta 0 až 100.', { words: 'zesílit ztlumit', limits: { 0: [0, 100] } })
define('speakerOn', 'Zvuk a hudba', 'zapni reproduktor', 'enable_speaker()', [], [], 'Zapne zesilovač na Robot HAT. Přehrávač zvuku ho zapíná sám.', { words: 'zesilovač' })
define('speakerOff', 'Zvuk a hudba', 'vypni reproduktor', 'disable_speaker()', [], [], 'Vypne zesilovač na Robot HAT.', { words: 'zesilovač ztlumit' })

// Speech
define('say', 'Řeč', '@ řekni @', '@.say(@)', ['#tts', 'Any'], ['hlas', '"Ahoj"'], 'Přečte text nahlas. Program pokračuje po domluvení.', { words: 'mluv promluv vyslov tts' })
define('lang', 'Řeč', '@ jazyk hlasu @', '@.set_lang(@)', ['#tts', [['angličtina (USA)', '"en-US"'], ['angličtina (GB)', '"en-GB"'], ['němčina', '"de-DE"'], ['španělština', '"es-ES"'], ['francouzština', '"fr-FR"'], ['italština', '"it-IT"']]], ['hlas', '"en-US"'], 'Jen pro Pico2Wave. Česky neumí.', { only: ['Pico2Wave'], words: 'řeč pico2wave' })
define('voiceModel', 'Řeč', '@ model hlasu @', '@.set_model(@)', ['#tts', 'Any'], ['hlas', '"cs_CZ-kasandra-medium"'], 'Pro Piper vyber hlas, například cs_CZ-kasandra-medium. Pro OpenAI název modelu.', { only: ['Piper', 'OpenAI_TTS'], words: 'piper hlas čeština' })
define('voicePair', 'Řeč', '@ mluv hlasem @, bez internetu @', '@.set_voice(@, spare=@)', ['#tts',
  [['Vlasta, čeština', '"cs-CZ-VlastaNeural"'], ['Antonín, čeština', '"cs-CZ-AntoninNeural"'], ['Viktória, slovenština', '"sk-SK-ViktoriaNeural"'], ['Agnieszka, polština', '"pl-PL-AgnieszkaNeural"'], ['Jenny, angličtina', '"en-US-JennyNeural"'], ['Katja, němčina', '"de-DE-KatjaNeural"']],
  [['Kasandra, čeština', '"cs_CZ-kasandra-medium"'], ['Jirka, čeština', '"cs_CZ-jirka-medium"'], ['Amy, angličtina', '"en_US-amy-low"'], ['mlč', 'None']]], ['hlas', '"cs-CZ-VlastaNeural"', '"cs_CZ-kasandra-medium"'],
  'První hlas vzniká na serveru firmy Microsoft a potřebuje internet, osobní údaje do vět nepiš. Když se neozve, větu přečte druhý hlas přímo v autě. Ten se jednou stáhne. Náhradu umí jen program spuštěný z této aplikace.', { only: ['EdgeTTS'], words: 'hlas náhrada záloha internet vlasta kasandra' })
define('voice', 'Řeč', '@ druh hlasu @', '@.set_voice(@)', ['#tts', 'Any'], ['hlas', '"cs-CZ-VlastaNeural"'], 'Pro EdgeTTS například cs-CZ-VlastaNeural nebo cs-CZ-AntoninNeural, pro OpenAI alloy.', { only: ['EdgeTTS', 'OpenAI_TTS'], words: 'edge openai' })
define('amp', 'Řeč', '@ síla hlasu @', '@.set_amp(@)', ['#tts', 'Number'], ['hlas', '100'], 'Jen pro Espeak, 0 až 200.', { only: ['Espeak'], words: 'hlasitost espeak', limits: { 1: [0, 200] } })
define('speed', 'Řeč', '@ rychlost hlasu @', '@.set_speed(@)', ['#tts', 'Number'], ['hlas', '150'], 'Jen pro Espeak, 80 až 260.', { only: ['Espeak'], words: 'tempo espeak', limits: { 1: [80, 260] } })
define('gap', 'Řeč', '@ mezera mezi slovy @', '@.set_gap(@)', ['#tts', 'Number'], ['hlas', '5'], 'Jen pro Espeak. Jednotka je deset milisekund.', { only: ['Espeak'], words: 'pauza espeak' })
define('pitch', 'Řeč', '@ výška hlasu @', '@.set_pitch(@)', ['#tts', 'Number'], ['hlas', '50'], 'Jen pro Espeak, 0 až 99.', { only: ['Espeak'], words: 'hluboký vysoký espeak', limits: { 1: [0, 99] } })
define('gain', 'Řeč', '@ zesílení hlasu @', '@.set_gain(@)', ['#tts', 'Number'], ['hlas', '1.5'], 'Pro EdgeTTS a OpenAI. 1.0 je původní hlasitost, piš ho s desetinnou tečkou.', { only: ['EdgeTTS', 'OpenAI_TTS'], words: 'hlasitost zesílit' })
define('models', 'Řeč', '@ dostupné modely hlasu', '@.available_models()', ['#tts'], ['hlas'], 'Seznam hlasů pro Piper.', { only: ['Piper'], output: 'List', words: 'piper hlasy' })
define('listen', 'Řeč', '@ vyslechni větu', '@.listen(stream=False)', ['#stt'], ['sluch'], 'Počká na větu do mikrofonu a vrátí ji jako text malými písmeny.', { output: 'String', words: 'poslouchej rozpoznej mikrofon hlas' })
define('listenStream', 'Řeč', '@ poslouchej po částech', '@.listen(stream=True)', ['#stt'], ['sluch'], 'Vlož do smyčky pro každý prvek. Prvek je slovník s klíči "done", "partial" a "final".', { output: 'List', words: 'průběžně stream mikrofon' })
define('waitWord', 'Řeč', '@ počkej na větu z @', '@.wait_until_heard(@)', ['#stt', 'Any'], ['sluch', '["ahoj auto"]'], 'Program pokračuje, až uslyší některou větu ze seznamu.', { words: 'probuď poslouchej wake word' })
define('wakeWords', 'Řeč', '@ probouzecí věty @', '@.set_wake_words(@)', ['#stt', 'Any'], ['sluch', '["ahoj auto"]'], 'Seznam vět malými písmeny, na které má auto reagovat.', { words: 'wake word' })
define('wakeStart', 'Řeč', '@ čekej na probuzení na pozadí', '@.start_listening_wake_words()', ['#stt'], ['sluch'], 'Program pokračuje dál. Probuzení zjistíš blokem je probuzený.', { words: 'wake word souběžně' })
define('wakeStop', 'Řeč', '@ přestaň poslouchat', '@.stop_listening()', ['#stt'], ['sluch'], 'Ukončí poslech na pozadí.', { words: 'wake word konec' })
define('waked', 'Řeč', '@ je probuzený', '@.is_waked()', ['#stt'], ['sluch'], 'True, jakmile zazní probouzecí věta.', { output: 'Boolean', words: 'wake word' })
define('sttLang', 'Řeč', '@ jazyk poslechu @', '@.set_language(@)', ['#stt', 'Any'], ['sluch', '"cs"'], 'Změní jazyk rozpoznávání.', { words: 'mikrofon' })

// Artificial intelligence
define('instructions', 'Umělá inteligence', '@ pokyny pro AI @', '@.set_instructions(@)', ['#llm', 'Any'], ['ai', '"Odpovídej krátce a česky."'], 'Řekne AI, jak se má chovat. Zadej je před první otázkou.', { words: 'role prompt systém' })
define('welcome', 'Umělá inteligence', '@ uvítání od AI @', '@.set_welcome(@)', ['#llm', 'Any'], ['ai', '"Ahoj, s čím ti pomohu?"'], 'Uloží uvítání do začátku rozhovoru. Samo se nevypíše.', { words: 'pozdrav' })
define('memory', 'Umělá inteligence', '@ pamatuj si nejvýš zpráv @', '@.set_max_messages(@)', ['#llm', 'Number'], ['ai', '20'], 'Kratší paměť odpovídá rychleji.', { words: 'historie rozhovor' })
define('message', 'Umělá inteligence', '@ přidej do rozhovoru jako @ zprávu @', '@.add_message(@, @)', ['#llm', [['uživatel', '"user"'], ['AI', '"assistant"'], ['pokyny', '"system"']], 'Any'], ['ai', '"user"', '"Ahoj"'], 'Doplní zprávu do paměti bez odeslání otázky.', { words: 'historie rozhovor' })
define('llmSet', 'Umělá inteligence', '@ nastav AI @ na @', '@.set(@, @)', ['#llm', [['nápaditost', '"temperature"'], ['nejvyšší délku odpovědi', '"max_tokens"']], 'Number'], ['ai', '"temperature"', '0.7'], 'Upraví chování modelu. Nápaditost 0 odpovídá stále podobně.', { words: 'temperature parametr' })
define('ask', 'Umělá inteligence', 'odpověď @ na otázku @', '@.prompt(@)', ['#llm', 'Any'], ['ai', '"Jak se máš?"'], 'Pošle otázku AI a počká na celou odpověď.', { output: 'String', words: 'zeptej se chat gpt prompt' })
define('askImage', 'Umělá inteligence', 'odpověď @ na otázku @ k obrázku @', '@.prompt(@, image_path=@)', ['#llm', 'Any', 'Any'], ['ai', '"Co vidíš?"', '"/home/pi/Pictures/snimek.jpg"'], 'Pošle AI otázku se snímkem z kamery. Model musí umět obrázky.', { output: 'String', words: 'zeptej se vidění fotka prompt' })
define('askStream', 'Umělá inteligence', 'odpověď @ po částech na otázku @', '@.prompt(@, stream=True)', ['#llm', 'Any'], ['ai', '"Jak se máš?"'], 'Vlož do smyčky pro každý prvek. Části odpovědi přicházejí postupně.', { output: 'List', words: 'zeptej se stream prompt' })
define('askImageStream', 'Umělá inteligence', 'odpověď @ po částech na otázku @ k obrázku @', '@.prompt(@, stream=True, image_path=@)', ['#llm', 'Any', 'Any'], ['ai', '"Co vidíš?"', '"/home/pi/Pictures/snimek.jpg"'], 'Odpověď na otázku se snímkem přichází po částech.', { output: 'List', words: 'zeptej se vidění fotka stream prompt' })
define('assistantHook', 'Umělá inteligence', '@ při události @ zavolej @', '@.@ = @', ['#assistant', named({ on_start: 'začátek', on_wake: 'probuzení', on_heard: 'vyslechnutá věta', before_listen: 'před poslechem', after_listen: 'po poslechu', before_think: 'před otázkou', after_think: 'po odpovědi', parse_response: 'úprava odpovědi', before_say: 'před řečí', after_say: 'po řeči', on_finish_a_round: 'konec kola', on_stop: 'konec' }), 'Function'], ['asistent', 'on_heard', 'moje_funkce'],
  'Napiš jméno funkce bez závorek. Vyslechnutá věta, otázka a odpověď předávají funkci text. Úprava odpovědi musí vrátit text k přečtení.', { words: 'událost hook reakce' })
define('assistantTrigger', 'Umělá inteligence', '@ osloví také funkce @', '@.add_trigger(@)', ['#assistant', 'Function'], ['asistent', 'prekazka'], 'Asistent funkci stále volá. Vrátí tři hodnoty: True při události, True pro otázku bez obrazu a text otázky. Jinak vrátí False, False, "".', { words: 'spouštěč překážka událost trigger' })
define('assistantRun', 'Umělá inteligence', 'spusť asistenta @', '@.run()', ['#assistant'], ['asistent'], 'Asistent poslouchá, ptá se AI a odpovídá, dokud program nezastavíš.', { words: 'start hlasový' })

// Keyboard
define('key', 'Klávesnice', 'stisknutá klávesa', 'readkey()', [], [], 'Počká na stisk klávesy a vrátí ji jako text. V simulaci nejdřív klikni do panelu auta.', { output: 'String', words: 'klávesnice čti readchar wsad' })
define('keyName', 'Klávesnice', 'klávesa @', 'key.@', [named(keys)], ['SPACE'], 'Zvláštní klávesa pro porovnání se stisknutou klávesou.', { output: 'String', words: 'mezerník šipky enter readchar' })
define('inputText', 'Klávesnice', 'zeptej se v Terminálu @', 'input(@)', ['Any'], ['"Co mám udělat? "'], 'Vypíše otázku a počká na odpověď ukončenou klávesou Enter. Vrací text.', { output: 'String', words: 'vstup otázka napiš odpověď' })
define('lower', 'Klávesnice', 'malá písmena @', '@.lower()', ['Any'], ['text'], 'Vrátí kopii textu malými písmeny. Hodí se pro porovnání kláves a řeči.', { output: 'String', words: 'převod text' })

// Remote control
define('remoteName', 'Dálkové ovládání', '@ název auta @', '@.set_name(@)', ['#remote', 'Any'], ['ovladac', '"PiCar-X"'], 'Název, pod kterým auto uvidíš v telefonu.', { words: 'mobil' })
define('remoteType', 'Dálkové ovládání', '@ druh robota @', '@.set_type(@)', ['#remote', [['PiCar-X', '"Picarx"']]], ['ovladac', '"Picarx"'], 'Podle druhu připraví aplikace v telefonu rozložení ovladače.', { words: 'mobil' })
define('remoteGet', 'Dálkové ovládání', '@ stav prvku @', '@.get(@)', ['#remote', 'Pad'], ['ovladac', '"K"'], 'Přečte prvek podle jména, které má v Ovladači. Páčka vrací seznam [x, y] od −100 do 100, plyn, volant a posuvník číslo, tlačítko a přepínač True nebo False, kříž text se směrem. Před připojením vrací None.', { output: 'Any', words: 'joystick posuvník tlačítko přepínač dpad telefon čti' })
define('remoteSet', 'Dálkové ovládání', '@ ukaž v prvku @ hodnotu @', '@.set(@, @)', ['#remote', 'Pad', 'Any'], ['ovladac', '"A"', '0'], 'Pošle hodnotu do dálkoměru, ukazatele nebo jiného údaje v Ovladači. Prvek vyber podle jména.', { words: 'zobraz telefon měřič graf' })
define('remoteVideo', 'Dálkové ovládání', '@ ukaž obraz z kamery', '@.set("video", "http://" + get_ip() + ":9000/mjpg")', ['#remote'], ['ovladac'], 'Pošle ovladači adresu obrazu. Kameru spusť a zapni její obraz na webu.', { words: 'video telefon stream' })
define('mapping', 'Dálkové ovládání', 'přepočítej @ z rozsahu @ až @ na @ až @', 'mapping(@, @, @, @, @)', ['Number', 'Number', 'Number', 'Number', 'Number'], ['0', '-100', '100', '-30', '30'], 'Převede číslo mezi rozsahy. Například joystick −100 až 100 na řízení −30 až 30.', { output: 'Number', words: 'map převod rozsah joystick' })
define('ip', 'Dálkové ovládání', 'IP adresa auta', 'get_ip()', [], [], 'Vrátí adresu auta v síti jako text.', { output: 'String', words: 'síť wifi' })

// Robot HAT
define('on', gpioGroup, 'zapni @', '@.on()', ['#gled|gout|gpwm|grgb|gbuzzer|gbar|gseven|out|led|buzzer'], ['led'], 'Zapne LED, výstup nebo bzučák.', { also: 'Robot HAT', words: 'svítit rozsviť LED' })
define('off', gpioGroup, 'vypni @', '@.off()', ['#gled|gout|gpwm|grgb|gbuzzer|gbar|gseven|out|led|buzzer'], ['led'], 'Vypne LED, výstup nebo bzučák.', { also: 'Robot HAT', words: 'zhasni LED' })
define('blink', 'Robot HAT', '@ blikej @ × po @ s pauza @ s', '@.blink(times=@, delay=@, pause=@)', ['#led', 'Number', 'Number', 'Number'], ['dioda', '2', '0.1', '0.5'], 'Bliká na pozadí, dokud LED nezapneš, nevypneš nebo neskončí program.', { words: 'LED blikání svítit' })
define('toggle', gpioGroup, 'přepni @', '@.toggle()', ['#gled|gout|gpwm|grgb|gbuzzer|gbar|led'], ['led'], 'Rozsvícenou LED zhasne a zhasnutou rozsvítí. Stejně přepne i výstup.', { also: 'Robot HAT', words: 'LED přepínat' })
define('write', 'Robot HAT', 'nastav @ na @', '@.value(@)', ['#out', 'Boolean'], ['vystup', '1'], 'Zapíše na výstup 0 nebo 1.', { words: 'zapiš výstup' })
define('value', 'Robot HAT', '@ stav vstupu', '@.value()', ['#in|out'], ['vstup'], 'Přečte 0 nebo 1.', { output: 'Number', words: 'tlačítko stisk přečti' })
define('read', 'Robot HAT', '@ přečti čidlo', '@.read()', ['#adc|sonar'], ['mereni'], 'Analogový vstup vrací 0 až 4095, ultrazvuk vzdálenost v cm.', { output: 'Number', words: 'měření analog vzdálenost' })
define('voltage', 'Robot HAT', '@ napětí ve V', '@.read_voltage()', ['#adc'], ['mereni'], 'Přepočítá analogové měření na 0 až 3,3 V.', { output: 'Number', words: 'měření analog volt' })
define('axis', 'Robot HAT', '@ zrychlení v ose @', '@.read(@)', ['#accel', [['x', '0'], ['y', '1'], ['z', '2']]], ['naklon', '0'], 'Zrychlení v násobcích g. Na rovině má osa z přibližně 1.', { output: 'Number', words: 'akcelerometr náklon' })
define('freq', 'Robot HAT', '@ frekvence @ Hz', '@.freq(@)', ['#pwm|buzzer', 'Number'], ['pulzy', '50'], 'Nastaví počet pulzů za sekundu nebo výšku tónu bzučáku.', { words: 'tón výška' })
define('percent', 'Robot HAT', '@ střída @ %', '@.pulse_width_percent(@)', ['#pwm', 'Number'], ['pulzy', '50'], 'Podíl času v zapnutém stavu od 0 do 100.', { words: 'jas výkon', limits: { 1: [0, 100] } })
define('angle', 'Robot HAT', '@ natoč servo na @ °', '@.angle(@)', ['#servo', 'Number'], ['rameno', '0'], 'Úhel od −90 do 90 stupňů.', { words: 'servo otoč', limits: { 1: [-90, 90] } })
define('motorOne', 'Robot HAT', '@ rychlost motoru @', '@.speed(@)', ['#motor', 'Number'], ['motor', '50'], 'Rychlost od −100 do 100, znaménko určuje směr.', { words: 'kolo', limits: { 1: [-100, 100] } })
define('rgbColor', 'Robot HAT', '@ barva @', '@.color(@)', ['#rgb', 'Any'], ['svetlo', '"#FF0000"'], 'Barvu zadej jako text "#FF0000" nebo n-tici (255, 0, 0).', { words: 'RGB LED svítit' })
define('buzz', 'Robot HAT', '@ pípni @ Hz po dobu @ s', '@.play(@, @)', ['#buzzer', 'Number', 'Number'], ['bzucak', '440', '0.5'], 'Zahraje tón a počká na jeho konec.', { words: 'tón zvuk' })
define('resetMcu', 'Robot HAT', 'restartuj řadič Robot HAT', 'reset_mcu()', [], [], 'Obnoví spojení s deskou, když přestanou fungovat serva nebo měření.', { words: 'reset' })

// Files, a list or a dictionary survives in them until the next run
const file = '"/home/pi/data.json"'
define('fileWrite', 'Soubory', 'ulož do souboru @ text @', 'open(@, "w").write(@)', ['Any', 'Any'], [file, '"Ahoj"'], 'Vytvoří nebo přepíše soubor na autě. Simulace ho po skončení zapomene.', { words: 'zapiš uložit json' })
define('fileRead', 'Soubory', 'text ze souboru @', 'open(@).read()', ['Any'], [file], 'Přečte celý soubor jako text.', { output: 'String', words: 'načti otevři json' })
define('toJson', 'Soubory', 'zapiš @ jako JSON', 'dumps(@)', ['Any'], ['[1, 2, 3]'], 'Převede seznam nebo slovník na text vhodný do souboru.', { output: 'String', words: 'json převod uložit' })
define('fromJson', 'Soubory', 'hodnota z JSON @', 'loads(@)', ['Any'], ['"[1, 2, 3]"'], 'Převede text ve formátu JSON zpět na seznam, slovník nebo číslo.', { output: 'Any', words: 'json převod načíst' })
define('fileExists', 'Soubory', 'soubory ve složce @', 'listdir(@)', ['Any'], ['"/home/pi"'], 'Seznam názvů souborů.', { output: 'List', words: 'složka adresář' })

// Time and parallel work
define('time', 'Čas', 'čas v sekundách', 'time()', [], [], 'Časová značka. Rozdíl dvou značek je uplynulý čas v sekundách.', { output: 'Number', words: 'stopky hodiny uplynulo' })
define('strftime', 'Čas', 'datum a čas podle vzoru @', 'strftime(@)', ['Any'], ['"%H:%M:%S"'], 'Vrátí text. %H jsou hodiny, %M minuty, %S sekundy, %d den, %m měsíc a %Y rok.', { output: 'String', words: 'hodiny kalendář formát' })
define('thread', 'Funkce', 'spusť souběžně funkci @', 'Thread(target=@, daemon=True).start()', ['Function'], ['moje_funkce'], 'Funkce poběží zároveň se zbytkem programu. Napiš její jméno bez závorek a do její smyčky dej čekání.', { words: 'vlákno thread paralelně najednou' })

// Shorter spellings from the SunFounder guide. They are read from Python, the palette offers the full ones.
const alt = { alt: true }
define('keyDot', 'Klávesnice', 'stisknutá klávesa (readchar)', 'readchar.readkey()', [], [], 'Počká na stisk klávesy při importu celé knihovny readchar.', { ...alt, output: 'String' })
define('camStart0', 'Kamera', 'spusť kameru', 'Vilib.camera_start()', [], [], 'Zapne kameru s obrazem 640 × 480.', alt)
define('display0', 'Kamera', 'ukaž obraz na monitoru i na webu', 'Vilib.display()', [], [], 'Zapne obraz na monitoru auta i na webu.', alt)
define('sound1', 'Zvuk a hudba', '@ zahraj zvuk @', '@.sound_play(@)', ['#music', 'Any'], ['hudba', '"' + sounds[0] + '"'], 'Přehraje celý zvuk a teprve potom pokračuje.', alt)
define('soundBack1', 'Zvuk a hudba', '@ zahraj na pozadí zvuk @', '@.sound_play_threading(@)', ['#music', 'Any'], ['hudba', '"' + sounds[0] + '"'], 'Spustí zvuk a program hned pokračuje.', alt)
define('timeSleep', 'Čas', 'čekej @ s (time)', 'time.sleep(@)', ['Number'], ['1'], 'Čekání v sekundách při importu celé knihovny time.', alt)
define('colorClose', 'Rozpoznávání', 'přestaň hledat barvu (close)', 'Vilib.color_detect("close")', [], [], 'Ukončí hledání barvy.', alt)

export const carById: Record<string, Command> = Object.fromEntries(carCommands.map(c => [c.id, c]))
export const carStatements = carCommands.filter(c => !c.output)
export const carValues = carCommands.filter(c => c.output)
export const makes: Record<string, string> = Object.fromEntries(carCommands.filter(c => c.makes).map(c => [c.id, c.makes!]))
export const familyLabels: Record<string, string> = {
  ...gpioLabels,
  car: 'auto', music: 'přehrávač', tts: 'hlas', stt: 'poslech', llm: 'AI', assistant: 'asistent', flow: 'pohyby', remote: 'ovladač',
  led: 'blikající LED', out: 'výstup', in: 'vstup', adc: 'analogový vstup', pwm: 'PWM', servo: 'servo', motor: 'motor', sonar: 'ultrazvuk', rgb: 'RGB LED', buzzer: 'bzučák', accel: 'akcelerometr',
}
// Each voice knows different settings. Returns the class behind a name when the program shows it.
export const classOf = (code: string, name: string) => code.match(new RegExp('^\\s*' + name.replace(/\$/g, '\\$&') + '\\s*=\\s*(\\w+)\\(', 'm'))?.[1] || ''
export const engineReady = (c: Command | undefined, imports?: string) => !c?.only || imports === undefined || c.only.some(name => new RegExp('\\b' + name + '\\b').test(imports))
export const inFamily = (id: string, family: string) => family.split('|').includes(makes[id])
export const familyOf = (arg: Arg) => typeof arg === 'string' && arg.startsWith('#') ? arg.slice(1) : ''

// What each import offers in the block. Several modules may offer the same name, the first one is suggested.
export const carModules: Record<string, string[]> = {
  gpiozero: gpioNames,
  pie_pi: piKitNames,
  signal: ['pause'],
  picarx: ['Picarx'],
  'picarx.music': ['Music'],
  'picarx.tts': ['Espeak', 'Pico2Wave', 'Piper', 'EdgeTTS', 'OpenAI_TTS'],
  'picarx.stt': ['Vosk'],
  'picarx.llm': [...providers, 'Ollama', 'LLM'],
  'picarx.voice_assistant': ['VoiceAssistant'],
  'picarx.preset_actions': ['ActionFlow', 'ActionStatus', ...Object.keys(gestures)],
  'picarx.led': ['LED'],
  secret: secretKeys,
  vilib: ['Vilib'],
  readchar: ['readkey', 'key'],
  sunfounder_controller: ['SunFounderController'],
  robot_hat: ['Pin', 'ADC', 'PWM', 'Servo', 'Motor', 'Ultrasonic', 'RGB_LED', 'Buzzer', 'ADXL345', 'Music',
    'get_battery_voltage', 'get_ip', 'mapping', 'set_volume', 'enable_speaker', 'disable_speaker', 'reset_mcu'],
  time: ['sleep', 'time', 'strftime'],
  threading: ['Thread'],
  random: ['randint', 'choice', 'uniform', 'random'],
  math: ['sqrt', 'pi', 'sin', 'cos'],
  json: ['loads', 'dumps'],
  os: ['listdir', 'remove'],
}
// Names offered only in the import block, a program does not need them by itself.
export const carNeeds: Record<string, string[]> = Object.fromEntries(Object.entries(carModules)
  .filter(([name]) => name !== '')
  .map(([name, members]) => [name, members.filter(m => !(name === 'robot_hat' && m === 'Music') && !['random', 'pi', 'sin', 'cos', 'remove'].includes(m))]))
