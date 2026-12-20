type Extension = {
  title:string, description:string, pins:string[], example:string[], guide:string,
  imports:string[], driver?:string, initial?:number
}
export const extensions:Record<string,Extension> = {
  motor:{title:'DC motor',description:'Stejnosměrný motor',pins:['+','−'],example:['+5 V zdroje','OUT−'],
    imports:['Pin','PWM'],guide:'LR7843 na GP2, samostatný jištěný zdroj a ochranná dioda přes motor, katoda na plus. Pro oba směry použij místo LR7843 výstupy A01 a A02 můstku. Ověř proud při rozběhu. Silové spoje veď mimo pole a Pico.'},
  servo:{title:'Servo SG90',description:'Polohování ramene',pins:['SIG','+5V','GND'],example:['GP2','+5 V zdroje','GND a 0 V zdroje'],
    imports:['PWM'],guide:'Samostatný zdroj se společnou zemí. Model používá 50 Hz a pulzy 1 až 2 ms pro 0 až 180°. Skutečný rozsah kalibruj podle serva bez zatížení.'},
  bridgeDC:{title:'H-můstek DRV8833',description:'Změna směru motoru',pins:['AIN1','AIN2','VM','GND','A01','A02'],example:['GP2','GP3','+5 V zdroje','GND a 0 V zdroje','+ motoru','− motoru'],
    imports:['Pin','PWM'],guide:'Kanál A modulu s aktivním nSLEEP. Rozdíl vstupů určí směr. Před změnou směru zastav. Ověř proudové limity modulu, motoru a zdroje.'},
  stepper:{title:'28BYJ-48 + ULN2003',description:'Krokový motor',pins:['IN1','IN2','IN3','IN4','+5V','GND'],example:['GP2','GP3','GP4','GP5','+5 V zdroje','GND a 0 V zdroje'],
    imports:['Pin'],driver:'Stepper',guide:'Pětivoltová varianta s konektorem motoru v ULN2003. Samostatný zdroj. Záporný počet půlkroků obrací směr. Model počítá 4096 půlkroků na otáčku.'},
  npn:{title:'Tranzistor NPN',description:'Spínání LED',pins:['C','B','E'],example:['Katoda LED','1 kΩ → GP2','GND'],
    imports:['Pin','PWM'],guide:'Model spínače s LED. Anoda LED přes 1 kΩ na 3V3. Báze přes druhý 1 kΩ na GPIO. Ověř pořadí C, B, E v dokumentaci konkrétního tranzistoru.'},
  stick:{title:'Joystick',description:'Dvě osy a tlačítko',pins:['VCC','GND','VRx','VRy','SW'],example:['3V3','GND','GP26','GP27','GP2'],
    imports:['ADC','Pin'],initial:50,guide:'Napájení 3,3 V. Dvě různé osy ADC a tlačítko s Pin.PULL_UP. Při stisku čteš nulu.'},
  strip:{title:'LED pásek WS2812B',description:'Osm adresovatelných RGB LED',pins:['DIN','+5V','GND','3V3'],example:['GP2 přes převodník','+5 V zdroje','GND a 0 V zdroje','3V3'],
    imports:['Pin'],driver:'Strip8',guide:'Model zahrnuje převodník logiky 3,3 → 5 V a sériový rezistor na DIN. Zdroj dimenzuj pro celý pásek. Indexy LED jsou 0 až 7.'},
  keypad:{title:'Klávesnice 4×4',description:'Maticová klávesnice',pins:['R1','R2','R3','R4','C1','C2','C3','C4'],example:Array.from({length:8},(_,i)=>'GP'+(i+2)),
    imports:['Pin'],driver:'Keypad4',guide:'Čtyři řádky a čtyři sloupce v uvedeném pořadí. Čti jednu klávesu. Bez stisku vrací prázdný text.'},
  oled:{title:'OLED SSD1306',description:'Grafický displej 128 × 64',pins:['VCC','GND','SDA','SCL'],example:['3V3','GND','GP4','GP5'],
    imports:['I2C'],driver:'Oled128',guide:'Modul 3,3 V s pull-up rezistory na I²C a adresou 0x3C. Text do 16 znaků ASCII na řádek, souřadnice v pixelech.'}
}
export const driven=Object.entries(extensions).filter(([,d])=>d.driver)
export const commonGround=['servo','stepper','bridgeDC','strip']
export const keys='123A456B789C*0#D'
