# Režim PiCar-X · plán

Druhý režim aplikace pro auto SunFounder PiCar-X s Raspberry Pi 4. Cílem je mít každou funkci z návodu SunFounderu jako blok, v Pythonu i v simulaci.

Zdroj: celý návod https://docs.sunfounder.com/projects/picar-x-v20/en/latest/ (Python, videokurz, Ezblock, AI, hardware) a zdrojové kódy knihoven picar-x 2.1.x, robot-hat 2.5.x, vilib, sunfounder-controller.

## Pravidla

1. Režim drží logiku a strukturu režimu pro Pico. Platí stejný `main` s pěti částmi, pojmenované součástky, bloky `from … import …`, převod bloků a Pythonu tam i zpět, paleta, nápověda, krokování, body zastavení a panely.
2. Liší se jen nabídka bloků, kontroly programu, simulace místo nepájivého pole a spojení s deskou.
3. Projekt má nepovinné pole `platform: "picar"`. Chybějící pole znamená Pico. Staré projekty se nemění.
4. Hlavní je Raspberry Pi 4, auto je jeho rozšíření. Vývody ovládá gpiozero, pohledy Zapojení a Auto se přepínají.
5. Program musí na autě běžet beze změny. Generuje se Python pro knihovny SunFounderu.
6. Kód knihoven SunFounderu (GPL) se do webu nekopíruje. Simulace má vlastní náhradu se stejnými názvy.
7. Klíče k AI službám nepatří do aplikace, projektu ani repozitáře. Na autě se čtou ze `secret.py`.
8. Simulace nepotvrzuje funkci skutečného auta.

## Seznam funkcí

Stav: ☐ chybí, ◐ rozpracováno, ☑ hotovo a otestováno v simulaci. Skutečné auto se zkouší zvlášť.

| Kapitola návodu | Funkce | Blok | Simulace |
| --- | --- | --- | --- |
| Python 1, Ezblock Move | `forward`, `backward`, `stop`, `set_dir_servo_angle` | ☑ | ☑ |
| Kalibrace | `dir_servo_calibrate`, `cam_pan_servo_calibrate`, `cam_tilt_servo_calibrate`, `motor_direction_calibrate`, `motor_speed_calibration` | ☑ | ☑ |
| Python 2 | `readchar.readkey()`, šipky a mezerník, `set_cam_pan_angle`, `set_cam_tilt_angle` | ☑ | ☑ |
| Python 4 | `ultrasonic.read()`, `get_distance()` | ☑ | ☑ |
| Python 5, 6 | `get_grayscale_data`, `get_line_status`, `get_cliff_status`, `set_line_reference`, `set_cliff_reference` | ☑ | ☑ |
| Python 7 | kamera, `display`, snímek, barvy, tváře, QR, značky, gesta | ☑ | ☑ |
| Python 8, 10 | `detect_obj_parameter` (poloha, velikost, počet) | ☑ | ☑ |
| Python 9 | záznam videa: spustit, pozastavit, pokračovat, ukončit | ☑ | ☑ |
| Python 11 | jízda s kamerou a snímky | ☑ | ☑ |
| vilib navíc | `object_detect_switch`, `image_classify_switch`, `hands_detect_switch`, `pose_detect_switch`, `make_qrcode` | ☑ | ☑ |
| Mobilní ovladač | `SunFounderController`: `get`, `set`, `set_name`, `set_type`, `start`, vlastní plocha se jmény v záložce Ovladač | ☑ | ☑ |
| AI 13 | `Music`: zvuky, hudba, hlasitost, pauza, tóny, tempo | ☑ | ☑ |
| AI 14, 15 | `Espeak`, `Pico2Wave`, `Piper`, `OpenAI_TTS`, `EdgeTTS` | ☑ | ☑ |
| AI 16 | `Vosk`: `listen`, `wait_until_heard`, probouzecí slovo | ☑ | ☑ |
| AI 17, 18, 19 | `Ollama`, `OpenAI`, `Gemini`, `Qwen`, `Grok`, `Deepseek`, `Doubao`, `LLM`, `set_instructions`, `set_welcome`, `set_max_messages`, `prompt` s obrázkem i po částech | ☑ | ☑ |
| AI 20 | hledání barevných karet s řečí | ☑ | ☑ |
| AI 21 | `VoiceAssistant`, výrazové pohyby (`ActionFlow`) | ☑ | ☑ |
| Ezblock Remote | joystick, posuvník, tlačítko, přepínač, D-pad, číslo, graf, video | ☑ | ◐ číslo, ukazatel a obraz kamery mají vlastní prvek, graf se nekreslí |
| Panel auta navíc | ruční podněty: vzdálenost, odstíny, věc před kamerou, mikrofon, tlačítko USER, náklon, gamepad počítače | – | ☑ |
| Ezblock Map | přepočet rozsahu `mapping` | ☑ | ☑ |
| Soubory | text a JSON do souboru a zpět | ☑ | ☑ |
| Ezblock Debug | výpis, text z částí | ☑ | ☑ |
| Robot HAT | `Pin`, `ADC`, `PWM`, `Servo`, `Motor`, `Ultrasonic`, `RGB_LED`, `Buzzer`, `ADXL345`, `LED`, napětí baterie | ☑ | ☑ |
| Obecný Python | `sleep`, `time`, `strftime`, `random`, `math`, soubory `json`, `Thread` | ☑ | ☑ |

## Etapy

Po každé etapě ji zkontroluje nezávislý subagent. Nálezy se opraví před další etapou.

1. ☑ Režim, nastavení za přihlášením, bloky a převod tam i zpět
2. ☑ Simulace auta, kamery, zvuku, řeči a AI
3. ☑ Dálkové ovládání a obecné bloky Robot HAT
4. ◐ Spojení přes Wi-Fi a Bluetooth je připravené a vyzkoušené bez auta, chybí zkouška na Raspberry Pi
5. ◐ Závěrečná kontrola všech příkladů z návodu

## Co simulace zjednodušuje

- Pohyb auta, dosah čidel a kamera jsou přibližné. Rozpoznávání vidí jen věci umístěné v místnosti.
- AI odpovídá podle pravidel nebo podle tebe. Hudba a zvuky jsou náhradní.
- Souběžné funkce se střídají po příkazech. Funkce s dekorátorem a hotové funkce knihoven proběhnou najednou.
- MicroPython v prohlížeči neumí všechno z Pythonu na Raspberry Pi, například vnořené uvozovky v textu f"…" nebo knihovnu openai.
- Simulace nemá `UserButton`, `Speaker` a `LineTracker` z knihovny robot_hat, návod k autu je nepoužívá.

## Průběh

- 23. 12. 2026: pročten celý návod a zdrojové kódy knihoven, sepsán tento plán.
- 23. 12. 2026, noc: hotová tabulka příkazů, přepínač režimu, simulace, deset ukázek a služba pro auto. První nezávislá kontrola našla 15 chyb, nejvážnější v souběžných funkcích a ve službě. Všechny jsou opravené a mají test tam, kde šel napsat.
- 23. 12. 2026: druhá nezávislá kontrola našla dalších 15 chyb, hlavně v podtřídách vlákna, v nabídce hlasů a v textech wiki. Všechny jsou opravené. Přibylo klouzání kolem rohů, auto se dřív občas zaseklo.
