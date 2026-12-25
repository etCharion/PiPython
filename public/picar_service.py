#!/usr/bin/env python3
"""Služba pro b(M)acke the Pi. Spouští v PiCar-X programy odeslané z prohlížeče.

Wi-Fi:      python3 picar_service.py
Bluetooth:  python3 picar_service.py --bluetooth
Bez auta:   python3 picar_service.py --simulate

Funguje se standardní knihovnou SunFounder i s autem připraveným přes EzBlock.

Každý, kdo zná vypsaný kód, může v Raspberry Pi spustit libovolný Python.
Službu proto zapínej jen na dobu práce a v důvěryhodné síti.
"""
import argparse
import asyncio
import base64
import codecs
import errno
import importlib.machinery
import json
import math
import os
import re
import secrets
import select
import shutil
import signal
import socket
import sys
import threading
import time
from pathlib import Path

VERSION = 2  # aplikace podle čísla pozná starší službu
SITE = 'https://etcharion.github.io'
SPP = '00001101-0000-1000-8000-00805f9b34fb'
USER = os.environ.get('SUDO_USER', '')  # i přes sudo zůstávají programy a klíče u přihlášeného uživatele
HOME = Path('~' + USER).expanduser() / 'pipython'
EXAMPLES = HOME.parent / 'picar-x' / 'example'  # odtud platí cesty ../sounds a ../musics
LIMIT = 400_000
LIBRARIES = ('pie_pi.py', 'pie_i2c.py', 'pie_vl53.py')  # soubory, které k programu přikládá aplikace
SILENCE = 3  # sekund bez zprávy, potom se program zastaví
IDLE = 600  # sekund bez zprávy, když žádný program neběží, třeba při otevřeném dialogu v prohlížeči
PATIENCE = 0.8  # sekund na úklid po Stop u programu, který řídí auto, potom ho služba ukončí násilím
REST = 1.2  # sekund bez zprávy, potom se prvky ovladače vrátí do klidu
CONTROLLER = 8765  # port, na kterém v programu čeká knihovna sunfounder_controller
POSIX = os.name == 'posix'
EZBLOCK = Path(os.environ.get('PIE_EZBLOCK', '/opt/ezblock'))
BRIDGE = HOME / '.ezblock'  # sem služba zapíše náhradní moduly picarx a robot_hat
START = HOME / '.sunfounder'  # a sem doplněk ke skutečné knihovně picarx
# Motory řídí čip na Robot HAT přes I²C. Nula v registru kanálu vypne motor ve standardní knihovně i v EzBlocku.
HAT = (0x14, 0x15, 0x16)
WHEELS = (0x2D, 0x2C)  # P13 levý motor, P12 pravý motor
SPARE = (0x2E, 0x2F)  # P14 a P15, druhé vodiče motorů na Robot HAT 5
CAR = re.compile(r'\b(picarx|robot_hat|ezblock)\b', re.I)


def store(name, text):
    HOME.mkdir(exist_ok=True)
    path = HOME / name
    path.write_text(text, encoding='utf-8')
    if USER:
        for item in (HOME, path):
            shutil.chown(item, USER)
    return path


bus_lock = threading.Lock()


def zero():
    """Vypne oba motory přímým zápisem. Nevytváří auto, nehýbe servy a nepotřebuje žádnou knihovnu.

    Vrací prázdný text, nebo důvod, proč se zápis nepovedl. Skutečné zastavení kol ověřit neumí.
    """
    if not POSIX:
        return 'tento počítač neovládá motory'
    import fcntl

    def write(bus, register):
        for _ in range(3):
            try:
                os.write(bus, bytes([register, 0, 0]))
                return True
            except OSError:
                time.sleep(0.002)
        return False

    with bus_lock:
        try:
            bus = os.open('/dev/i2c-1', os.O_RDWR)
        except FileNotFoundError:
            return 'sběrnice I²C není zapnutá, zapni ji příkazem sudo raspi-config nonint do_i2c 0'
        except OSError as error:
            return f'sběrnici I²C nejde otevřít ({error.strerror})'
        try:
            for address in HAT:
                try:
                    fcntl.ioctl(bus, 0x0703, address)  # I2C_SLAVE
                except OSError:
                    continue
                done = [write(bus, register) for register in WHEELS]  # porucha jednoho motoru nesmí zdržet druhý
                if any(done):
                    for register in SPARE:
                        write(bus, register)
                    return '' if all(done) else 'jeden z motorů neodpověděl'
            return 'deska Robot HAT neodpovídá, zkontroluj vypínač a baterii auta'
        finally:
            os.close(bus)


def end_group(pid):
    """Ukončí i to, co program nechal běžet na pozadí, třeba přehrávač nebo kameru."""
    try:
        os.killpg(pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass


def guard():
    """Samostatný proces, který zastaví auto i po pádu nebo zamrznutí služby."""
    for kind in (signal.SIGINT, signal.SIGTERM, signal.SIGHUP):
        signal.signal(kind, signal.SIG_IGN)
    pid, moves, text = 0, False, b''
    while True:
        ready = select.select([0], [], [], SILENCE if pid else None)[0]
        data = os.read(0, 4096) if ready else b''
        if data:
            *rows, text = (text + data).split(b'\n')
            for row in rows:
                if row.startswith(b'run '):
                    _, pid, moves = map(int, row.replace(b'run', b'0').split())
                elif row == b'idle':
                    pid = 0
            continue
        if pid:
            end_group(pid)
            for _ in range(4 if moves else 0):
                zero()
                time.sleep(0.035)
        pid = 0
        if ready:  # služba skončila
            return


class Guard:
    """Spojení služby s hlídačem. Mlčení nebo zavřená roura znamená, že má zasáhnout."""

    def __init__(self):
        self.process = None

    async def watch(self):
        while True:
            self.say('alive')
            await asyncio.sleep(0.3)

    async def ready(self):
        if POSIX and (self.process is None or self.process.returncode is not None):
            self.process = await asyncio.create_subprocess_exec(
                sys.executable, os.path.abspath(__file__), '--guard', stdin=asyncio.subprocess.PIPE, start_new_session=True)

    def say(self, text):
        if self.process and self.process.returncode is None:
            try:
                self.process.stdin.write(text.encode() + b'\n')
            except (OSError, RuntimeError):
                pass


def installed(name):
    """Najde modul bez jeho spuštění. Vynechá složku se službou a náhradní moduly, které služba sama zapsala."""
    spec = importlib.machinery.PathFinder.find_spec(name, [path for path in sys.path[1:] if Path(path) not in (BRIDGE, START)])
    return bool(spec and spec.origin)


def library(prefer_ezblock=False):
    """Která knihovna auta v Raspberry Pi je. Nic nespouští, serva se proto nepohnou."""
    ezblock = installed('ezblock') and (EZBLOCK / 'picarx.py').is_file()
    if installed('picarx') and installed('robot_hat') and not (prefer_ezblock and ezblock):
        return 'sunfounder'
    return 'ezblock' if ezblock else ''


def parts(kind):
    """Co v Raspberry Pi pro výukové projekty je a co chybí. Hledá jen soubory, nic nespouští."""
    def inside(name):
        spec = importlib.machinery.PathFinder.find_spec('picarx', sys.path[1:])
        return any((Path(place) / f'{name}.py').is_file() for place in (spec and spec.submodule_search_locations) or [])

    importlib.invalidate_caches()  # knihovna mohla přibýt za běhu služby
    ezblock = kind == 'ezblock'
    found = {name: installed(name) for name in ('gpiozero', 'lgpio', 'spidev', 'PIL', 'vilib', 'readchar', 'sunfounder_controller')}
    found.update({name: not ezblock and inside(name) for name in ('stt', 'llm', 'preset_actions')})
    if ezblock:
        # Kameru, klávesy a ovladač doplňuje náhradní vrstva.
        found.update(vilib=(EZBLOCK / 'vilib.py').is_file(), readchar=True, sunfounder_controller=True)
    return {**found, 'car': bool(kind), 'i2c': os.path.exists('/dev/i2c-1'), 'video': found['vilib'] and not ezblock}


def at_home(code):
    """Ukázky počítají s uživatelem pi. Pokud v Raspberry Pi není, míří jejich cesty do složky přihlášeného."""
    if Path('/home/pi').is_dir() or not POSIX:
        return code
    return re.sub(r'/home/pi(?=[/"\'])', lambda _: str(HOME.parent), code)


def farewell(text):
    """Výpis po Stop bez hlášení o přerušení. Stop není chyba a dlouhý výpis Pythonu by mátl."""
    noise = re.search(r'^(?:\^C)?(?:Traceback \(most recent call last\):|Process [\w-]+:|Exception ignored in)', text, re.M)
    return text[:noise.start()] if noise and 'KeyboardInterrupt' in text else text


class Refused(Exception):
    """Srozumitelný důvod, proč služba program nespustila."""


class Program:
    """Jeden spuštěný program. Na Raspberry Pi má vlastní terminál, aby fungovalo readkey()."""

    def __init__(self, options, tell, guard, library):
        self.options = options
        self.tell = tell
        self.guard = guard
        self.library = library
        self.process = None
        self.master = None
        self.reader = None
        self.stopping = False
        self.moves = False

    @property
    def running(self):
        return self.process is not None

    async def start(self, code):
        await self.stop()
        where = EXAMPLES if EXAMPLES.is_dir() else HOME
        self.stopping = False
        # Kola mohl roztočit i vlastní modul ve složce s programy.
        own = [code] + [f.read_text('utf-8', 'ignore') for f in HOME.glob('*.py') if re.search(r'\b' + re.escape(f.stem) + r'\b', code)]
        self.moves = any(CAR.search(text) for text in own)
        if self.moves and not self.options.simulate:
            # Program, který by nešlo zastavit, se nesmí rozjet.
            reason = await self.zero()
            if reason:
                raise Refused(f'Program pro auto jsem nespustil, protože by nešly vypnout motory: {reason}.')
        await self.guard.ready()
        path = store('main.py', at_home(code))
        if POSIX:
            import fcntl
            import pty
            import termios
            master, slave = pty.openpty()
            settings = termios.tcgetattr(slave)
            settings[3] &= ~termios.ECHO
            termios.tcsetattr(slave, termios.TCSANOW, settings)

            def own_terminal():
                os.setsid()
                fcntl.ioctl(0, termios.TIOCSCTTY, 0)

            try:
                self.process = await asyncio.create_subprocess_exec(
                    sys.executable, str(path), cwd=where, env=self.environment(),
                    stdin=slave, stdout=slave, stderr=slave, preexec_fn=own_terminal)
            except BaseException:
                os.close(master)
                raise
            finally:
                os.close(slave)
            os.set_blocking(master, False)
            self.master = master
        else:
            self.process = await asyncio.create_subprocess_exec(
                sys.executable, str(path), cwd=where, env=self.environment(), stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT)
        self.guard.say(f'run {self.process.pid} {int(self.moves and not self.options.simulate)}')
        self.reader = asyncio.create_task(self.follow(self.process))

    def environment(self):
        env = {**os.environ, 'PYTHONUNBUFFERED': '1', 'PYTHONIOENCODING': 'utf-8', 'TERM': 'dumb'}
        env['PYTHONWARNINGS'] = 'ignore::DeprecationWarning'  # hlášky pro autory knihoven by žáka mátly
        if self.library:
            env['PIE_CONTROLLER'] = str(self.options.controller)
            env['PYTHONPATH'] = os.pathsep.join(filter(None, [str(BRIDGE if self.library == 'ezblock' else START), env.get('PYTHONPATH')]))
        return env

    @staticmethod
    async def zero():
        return await asyncio.get_running_loop().run_in_executor(None, zero)

    async def chunks(self, process):
        if self.master is None:
            while data := await process.stdout.read(4096):
                yield data
            return
        loop = asyncio.get_running_loop()
        ready = asyncio.Event()

        def wake():
            loop.remove_reader(self.master)  # hlásí se jen jednou, jinak by smyčka běžela naprázdno
            ready.set()

        try:
            while True:
                try:
                    data = os.read(self.master, 4096)
                except BlockingIOError:
                    if process.returncode is not None:
                        return
                    ready.clear()
                    loop.add_reader(self.master, wake)
                    try:
                        await asyncio.wait_for(ready.wait(), 0.3)
                    except asyncio.TimeoutError:
                        loop.remove_reader(self.master)
                    continue
                except OSError:  # program zavřel terminál
                    return
                if not data:
                    return
                yield data
        finally:
            loop.remove_reader(self.master)

    async def follow(self, process):
        decode = codecs.getincrementaldecoder('utf-8')('replace').decode
        last = ''
        try:
            async for data in self.chunks(process):
                text = decode(data).replace('\r\n', '\n')
                if self.stopping:
                    last = (last + text)[-20_000:]
                elif text:
                    await self.tell({'type': 'out', 'text': text})
                await asyncio.sleep(0.03)  # rychlý výpis nezahltí spojení
        finally:
            status = await process.wait()
            if self.master is not None:
                os.close(self.master)
            self.master = None
            self.process = None
            if POSIX:
                end_group(process.pid)
            wheels = await self.brake()
            if last := farewell(last):
                await self.tell({'type': 'out', 'text': last})
            self.guard.say('idle')
            await self.tell({'type': 'exit', 'status': status, 'stopped': self.stopping, 'wheels': wheels})

    async def brake(self):
        """Program mohl skončit s roztočenými koly. Vrací, zda motory dostaly nulu, nebo None bez auta."""
        if not self.moves:
            return None
        if self.options.simulate:
            print('AUTO stojí', flush=True)
            return True
        for _ in range(4):
            reason = await self.zero()
            await asyncio.sleep(0.035)
        if not reason:
            return True
        await self.tell({'type': 'error', 'text': f'Motory se nepodařilo vypnout: {reason}. Zvedni auto a vypni ho vypínačem.'})
        return False

    async def hold(self):
        """Dokud zastavovaný program neskončí, vrací mu každý nový povel k jízdě na nulu."""
        while self.running:
            await self.zero()
            await asyncio.sleep(0.01)

    async def write(self, text):
        data = text.encode('utf-8')
        if self.master is not None:
            os.write(self.master, data)
        elif self.process and self.process.stdin:
            self.process.stdin.write(data.replace(b'\r', b'\n'))
            await self.process.stdin.drain()

    def send(self, kind):
        try:
            if POSIX:
                os.killpg(self.process.pid, kind)
            else:
                self.process.kill()
        except ProcessLookupError:
            pass

    async def stop(self):
        if not self.running:
            if self.reader:
                await self.reader  # kola se ještě zastavují
            return
        self.stopping = True
        reader = self.reader
        self.send(signal.SIGINT)
        holding = asyncio.create_task(self.hold()) if self.moves and not self.options.simulate else None
        try:
            await asyncio.wait_for(asyncio.shield(reader), PATIENCE if self.moves else 2)
        except asyncio.TimeoutError:
            if self.running:
                self.send(signal.SIGKILL if POSIX else signal.SIGTERM)
            await reader
        finally:
            if holding:
                await holding


def checked(values):
    """Hodnoty prvků: číslo, text, ano nebo ne a poloha páčky."""
    def simple(v):
        return v is None or isinstance(v, (bool, int, float)) and math.isfinite(v) or isinstance(v, str) and len(v) <= 300
    if not isinstance(values, dict) or len(values) > 60:
        raise ValueError('Neplatné hodnoty ovladače.')
    for name, v in values.items():
        if not 0 < len(name) <= 31 or not (simple(v) or isinstance(v, list) and len(v) <= 4 and all(map(simple, v))):
            raise ValueError('Neplatná hodnota ovladače.')
    return values


class Controller:
    """Předává prvky ovladače programu a vrací hodnoty, které program ukazuje.

    Knihovna sunfounder_controller si po odpojení pamatuje poslední polohu páčky a auto by jelo dál.
    Proto s ní mluví jen tato služba a při výpadku ovladače pošle klidové hodnoty.
    """

    def __init__(self, show, port):
        self.show = show
        self.port = port
        self.values = {}
        self.idle = {}
        self.current = {}
        self.pad = None
        self.changed = asyncio.Event()
        self.task = None

    def update(self, values):
        self.values.update(values)
        self.changed.set()

    def rest(self, names):
        held = {n: self.idle[n] for n in names if n in self.idle and self.values.get(n) != self.idle[n]}
        if held:
            self.update(held)
        return bool(held)

    def arrange(self, pad, idle):
        """Nové rozložení. Prvek, který zmizel, už nikdo nepustí, třeba když je telefon bez signálu."""
        items = pad.get('items')
        names = {i.get('name') for i in items if isinstance(i, dict) and isinstance(i.get('name'), str)} if isinstance(items, list) else set()
        gone = {n: v for n, v in self.idle.items() if n not in idle and n not in names}
        self.rest(gone)
        # Opožděná zpráva z telefonu ho může ještě stisknout, klidová hodnota proto platí do dalšího spuštění.
        self.idle = {**gone, **idle}
        self.current = idle
        self.pad = pad

    def start(self, code):
        self.stop()
        self.values = {}
        self.idle = self.current
        if re.search(r'\bsunfounder_controller\b', code):
            self.task = asyncio.create_task(self.follow())

    def stop(self):
        if self.task:
            self.task.cancel()
        self.task = None

    async def follow(self):
        try:
            import websockets
        except ImportError:
            return
        while True:
            try:
                async with websockets.connect(f'ws://127.0.0.1:{self.port}', open_timeout=2, max_size=LIMIT) as link:
                    self.changed.set()
                    sender = asyncio.create_task(self.send(link))
                    try:
                        await self.receive(link)
                    finally:
                        sender.cancel()
            except (OSError, asyncio.TimeoutError, websockets.WebSocketException):
                pass
            await asyncio.sleep(0.3)  # program ovladač teprve spouští

    async def send(self, link):
        while True:
            await self.changed.wait()
            self.changed.clear()
            # Knihovna zapomene vše, co v poslední zprávě chybí, proto jdou všechny hodnoty najednou.
            await link.send(json.dumps(self.values))
            await asyncio.sleep(0.02)

    async def receive(self, link):
        shown, sent = None, 0
        loop = asyncio.get_running_loop()
        async for raw in link:  # knihovna posílá stokrát za sekundu totéž
            if loop.time() - sent < 0.1:
                continue
            try:
                data = {k: v for k, v in json.loads(raw).items() if k not in ('Name', 'Type', 'Check', 'Heart', 'video')}
            except (ValueError, AttributeError):
                continue
            if data != shown:
                shown, sent = data, loop.time()
                await self.show(data)


# Programy z aplikace používají jména standardní knihovny. Tyto moduly je na autě s EzBlockem převádějí na jeho knihovnu.
BRIDGE_CAR = '''"""Jména standardní knihovny PiCar-X nad knihovnou EzBlock. Soubor zapisuje picar_service.py, vlastní úpravy přepíše."""
import importlib.util
import math
import os
import subprocess
import sys
import tempfile
import threading
import time

import ezblock
from ezblock import fileDB

FOLDER = os.environ.get('PIE_EZBLOCK', '/opt/ezblock')


def load(name):
    """Načte původní modul EzBlocku pod jiným jménem, aby se nepletl s tímto."""
    spec = importlib.util.spec_from_file_location('ezblock_' + name, os.path.join(FOLDER, name + '.py'))
    module = sys.modules[spec.name] = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


PiCarX = load('picarx').PiCarX


def limit(value, low, high):
    return max(low, min(high, value))


def number(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise TypeError(name + ' musí být číslo, ne ' + type(value).__name__)
    return value


class _Shared:
    """LED na desce drží i služba EzBlocku a druhému programu ji nepůjčí. Příkaz pinctrl ji přepne i tak."""
    pin = None

    def __init__(self, number): self.number, self.value = str(number), 0
    def on(self): self._set(1)
    def off(self): self._set(0)
    def close(self): pass

    def _set(self, value):
        self.value = value
        quiet('pinctrl', 'set', self.number, 'op', 'dh' if value else 'dl')


class Pin(ezblock.Pin):
    pin_dict = {**ezblock.Pin.pin_dict, 'USER': 25, 'D13': 16}

    def __init__(self, pin, mode=None, pull=None, active_state=None):
        self._level = 0
        super().__init__(pin, mode, pull)

    def init(self, mode, pull=None, bouncetime=None):
        try:
            super().init(mode, pull, bouncetime)
        except Exception as error:
            if self._pin != self.pin_dict['LED'] or mode == self.IN or 'busy' not in str(error):
                raise
            self.gpio = _Shared(self._pin)

    def value(self, value=None):
        """Bez hodnoty vrátí skutečnou úroveň vývodu. EzBlock ji u vstupu bez vnitřního zdvihu obrací."""
        if value is not None:
            self._level = 1 if value else 0
            return super().value(self._level)
        if self._mode != self.IN:
            return self._level
        active = 1 if self.gpio.value else 0
        return active if self._pull == self.PULL_DOWN else 1 - active

    def __call__(self, value=None):
        return self.value(value)


class PWM(ezblock.PWM):
    def __init__(self, channel, address=None):
        super().__init__(channel)


class ADC(ezblock.ADC):
    def __init__(self, chn, address=None):
        super().__init__(chn)

    def read_voltage(self):
        return self.read() * 3.3 / 4095


class Servo(ezblock.Servo):
    def __init__(self, channel, address=None):
        super().__init__(channel if isinstance(channel, ezblock.PWM) else PWM(channel))


class Motor:
    def __init__(self, pwm, dir, is_reversed=False, mode=None, freq=100):
        self.pwm, self.dir = pwm, dir
        self._speed, self._is_reverse = 0, is_reversed
        self.pwm.freq(freq)
        self.pwm.pulse_width_percent(0)

    def speed(self, speed=None):
        if speed is None:
            return self._speed
        self._speed = limit(number(speed, 'Rychlost'), -100, 100)
        self.pwm.pulse_width_percent(abs(self._speed))
        self.dir.value((self._speed > 0) != self._is_reverse)

    def set_is_reverse(self, is_reverse):
        self._is_reverse = is_reverse


class Motors:
    def __init__(self):
        self.left, self.right = Motor(PWM('P13'), Pin('D4')), Motor(PWM('P12'), Pin('D5'))

    def __getitem__(self, index):
        return (self.left, self.right)[index - 1]

    def speed(self, left, right):
        self.left.speed(left)
        self.right.speed(-right)

    def stop(self): self.speed(0, 0)
    def forward(self, speed): self.speed(speed, speed)
    def backward(self, speed): self.speed(-speed, -speed)
    def turn_left(self, speed): self.speed(-speed, speed)
    def turn_right(self, speed): self.speed(speed, -speed)


class Ultrasonic(ezblock.Ultrasonic):
    def read(self, times=10):
        """Krátkou poruchu, kterou čidlo hlásí hlavně po startu, zkusí změřit znovu. Bez ozvěny vrátí -1."""
        for _ in range(times):
            distance = self._read()
            if distance > 0:
                return distance
        return -1

    def close(self):
        self.trig.close()
        self.echo.close()


class Grayscale_Module:
    LEFT, MIDDLE, RIGHT = 0, 1, 2

    def __init__(self, pin0, pin1, pin2, reference=None):
        self.pins, self._reference = (pin0, pin1, pin2), reference or [1000] * 3

    def reference(self, ref=None):
        if ref is not None:
            if not isinstance(ref, list) or len(ref) != 3:
                raise TypeError('ref parameter must be 1*3 list.')
            self._reference = ref
        return self._reference

    def read(self, channel=None):
        return [pin.read() for pin in self.pins] if channel is None else self.pins[channel].read()

    def read_status(self, datas=None):
        datas = self.read() if datas is None else datas
        return [0 if value > edge else 1 for value, edge in zip(datas, self._reference)]


class RGB_LED(ezblock.RGB_LED):
    ANODE, CATHODE = 1, 0

    def color(self, color):
        if isinstance(color, (tuple, list)):
            color = (color[0] << 16) + (color[1] << 8) + color[2]
        self.write(color)


class Buzzer:
    def __init__(self, buzzer):
        self.buzzer = buzzer

    def _set(self, on):
        if isinstance(self.buzzer, ezblock.PWM):
            self.buzzer.pulse_width_percent(50 if on else 0)
        else:
            self.buzzer.value(on)

    def on(self): self._set(1)
    def off(self): self._set(0)
    def freq(self, freq): self.buzzer.freq(freq)

    def play(self, freq, duration=None):
        self.freq(freq)
        self.on()
        if duration:
            time.sleep(duration / 2)
            self.off()
            time.sleep(duration / 2)


class ADXL345(ezblock.ADXL345):
    def read(self, axis=None):
        return [super(ADXL345, self).read(i) for i in range(3)] if axis is None else super().read(axis)


class LED:
    def __init__(self, pin='LED'):
        self.led, self.value, self._stop = Pin(pin, Pin.OUT), 0, None

    def _set(self, value):
        self.value = value
        self.led.value(value)

    def on(self):
        self.blink_stop()
        self._set(1)

    def off(self):
        self.blink_stop()
        self._set(0)

    def toggle(self):
        self.blink_stop()
        self._set(1 - self.value)

    def blink(self, times=1, delay=0.1, pause=0):
        self.blink_stop()
        stop = self._stop = threading.Event()

        def work():
            while not stop.is_set():
                for i in range(times * 2):
                    self._set(1 - i % 2)
                    if stop.wait(delay):
                        return
                stop.wait(pause or 0.01)
        threading.Thread(target=work, daemon=True).start()

    def blink_stop(self):
        if self._stop:
            self._stop.set()
        self._stop = None

    close = off


def get_battery_voltage():
    return ADC('A4').read_voltage() * 3


def get_ip(ifaces=('wlan0', 'eth0')):
    return ezblock.getIP(ifaces)


def mapping(x, in_min, in_max, out_min, out_max):
    return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min


def quiet(*command):
    try:
        return subprocess.run(command, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=5).returncode == 0
    except (OSError, subprocess.TimeoutExpired):
        return False


def set_volume(value):
    level = str(int(limit(value, 0, 100))) + '%'
    if not (quiet('amixer', '-M', 'sset', 'PCM', level) or quiet('amixer', '-M', 'sset', 'Master', level)):
        print('Hlasitost tohoto reproduktoru nejde programem změnit.')


def enable_speaker(): quiet('pinctrl', 'set', '20', 'op', 'dh')
def disable_speaker(): quiet('pinctrl', 'set', '20', 'op', 'dl')
def reset_mcu(): ezblock.reset_mcu()


class Music:
    """Zvuk přes pygame. Délky jsou v sekundách a noty se píší C4, stejně jako ve standardní knihovně."""
    WHOLE_NOTE, HALF_NOTE, QUARTER_NOTE, EIGHTH_NOTE, SIXTEENTH_NOTE = 1, 1/2, 1/4, 1/8, 1/16
    RATE = 44100
    NAMES = ('C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B')

    def __init__(self):
        os.environ.setdefault('PYGAME_HIDE_SUPPORT_PROMPT', '1')
        import pygame
        self.mixer = pygame.mixer
        self.mixer.init(self.RATE, -16, 2, 1024)
        self._sign, self._key, self._tempo = (4, 4), 0, (120, 1/4)
        enable_speaker()

    @staticmethod
    def _file(name):
        name = str(name)
        home = getattr(ezblock, 'USER_HOME', '') or os.path.expanduser('~')
        for path in (name, *(os.path.join(home, folder, os.path.basename(name)) for folder in ('Sound', 'Music'))):
            if os.path.isfile(path):
                return path
        raise FileNotFoundError('Zvuk ' + name + ' v autě není. Nahraj ho do složky ' + os.path.join(home, 'Sound') + '.')

    def time_signature(self, top=None, bottom=None):
        if top is not None:
            self._sign = (top, bottom or top)
        return self._sign

    def key_signature(self, key=None):
        if key is not None:
            self._key = len(key) * (1 if '#' in key else -1) if isinstance(key, str) else key
        return self._key

    def tempo(self, tempo=None, note_value=1/4):
        if tempo is not None:
            self._tempo = (tempo, note_value)
        return self._tempo

    def beat(self, beat):
        return beat / self._tempo[1] * 60 / self._tempo[0]

    def note(self, note, natural=False):
        if isinstance(note, str):
            if note[:-1] not in self.NAMES or not note[-1:].isdigit():
                raise ValueError('Nota ' + note + ' neexistuje, piš například C4 nebo F#4.')
            index = self.NAMES.index(note[:-1]) + 12 * (int(note[-1]) + 1)
        else:
            index = int(note)
        return 440 * 2 ** ((index + (0 if natural else self._key) - 69) / 12)

    def _sound(self, filename, volume):
        sound = self.mixer.Sound(self._file(filename))
        if volume is not None:
            sound.set_volume(limit(volume, 0, 100) / 100)
        sound.play()
        return sound

    def sound_play(self, filename, volume=None):
        time.sleep(self._sound(filename, volume).get_length())

    def sound_play_threading(self, filename, volume=None):
        self._sound(filename, volume)

    def sound_length(self, filename):
        return round(self.mixer.Sound(self._file(filename)).get_length(), 2)

    def music_play(self, filename, loops=1, start=0.0, volume=None):
        if volume is not None:
            self.music_set_volume(volume)
        self.mixer.music.load(self._file(filename))
        self.mixer.music.play(loops, start)

    def music_set_volume(self, value): self.mixer.music.set_volume(limit(value, 0, 100) / 100)
    def music_stop(self): self.mixer.music.stop()
    def music_pause(self): self.mixer.music.pause()
    def music_resume(self): self.mixer.music.unpause()
    music_unpause = music_resume

    def play_tone_for(self, freq, duration):
        import numpy
        count = max(1, int(self.RATE * duration))
        wave = numpy.sin(2 * math.pi * freq * numpy.arange(count) / self.RATE) * 12000
        edge = min(count // 2, self.RATE // 200)  # bez náběhu by tón na začátku a na konci lupl
        if edge:
            wave[:edge] *= numpy.linspace(0, 1, edge)
            wave[-edge:] *= numpy.linspace(1, 0, edge)
        self.mixer.Sound(buffer=numpy.repeat(wave.astype(numpy.int16), 2).tobytes()).play()
        time.sleep(duration)


def play_wave(data):
    enable_speaker()
    subprocess.run(['aplay', '-q', '-'], input=data, check=True)


class Espeak:
    _language = 'en'

    def __init__(self, *args, **options):
        self._values = {}

    def _limit(self, name, letter, value, low, high):
        if not isinstance(value, (int, float)) or not low <= value <= high:
            raise ValueError('%s should be in %d to %d, not "%s"' % (name, low, high, value))
        self._values[letter] = str(int(value))

    def set_amp(self, value): self._limit('amp', '-a', value, 0, 200)
    def set_speed(self, value): self._limit('speed', '-s', value, 80, 260)
    def set_gap(self, value): self._limit('gap', '-g', value, 0, 200)
    def set_pitch(self, value): self._limit('pitch', '-p', value, 0, 99)

    def say(self, words, *args, **options):
        # Text jde vstupem, žádný příkaz se z něj neskládá.
        choices = [part for pair in self._values.items() for part in pair]
        done = subprocess.run(['espeak', '-v', self._language, *choices, '--stdin', '--stdout'], input=str(words).encode('utf-8'), capture_output=True)
        if done.returncode or not done.stdout:
            raise RuntimeError('Espeak větu nepřečetl: ' + done.stderr.decode('utf-8', 'replace').strip()[:200])
        play_wave(done.stdout)


class Pico2Wave:
    LANGUAGES = ('en-US', 'en-GB', 'de-DE', 'es-ES', 'fr-FR', 'it-IT')

    def __init__(self, *args, **options):
        self._language = 'en-US'

    def set_lang(self, lang):
        if lang not in self.LANGUAGES:
            raise ValueError('Pico2Wave tento jazyk neumí. Vyber například en-US.')
        self._language = lang

    def say(self, words, *args, **options):
        with tempfile.TemporaryDirectory() as folder:
            path = os.path.join(folder, 'veta.wav')
            subprocess.run(['pico2wave', '-l', self._language, '-w', path, '--', str(words)], check=True)
            with open(path, 'rb') as file:
                play_wave(file.read())


class _Stand_in(Espeak):
    """Hlasy, které EzBlock nemá, přečte espeak ve stejném jazyce."""

    def __init__(self, *args, **options):
        super().__init__()
        print('Hlas ' + type(self).__name__ + ' v EzBlocku není, větu přečte espeak.')
        for name in ('model', 'voice'):
            if options.get(name):
                self.set_model(options[name])

    def set_model(self, model): self._language = str(model)[:2].lower()
    def set_voice(self, voice, spare=None): self.set_model(voice)
    def set_gain(self, value): pass


class Piper(_Stand_in):
    def available_models(self, country=None): return ['cs_CZ-kasandra-medium', 'cs_CZ-jirka-medium', 'en_US-amy-low']


class EdgeTTS(_Stand_in):
    def available_voices(self): return {'cs-CZ-VlastaNeural': 'Vlasta', 'en-US-JennyNeural': 'Jenny'}


class OpenAI_TTS:
    def __init__(self, *args, **options):
        raise RuntimeError('V autě je EzBlock a ten hlas OpenAI nemá. Vyber hlas Piper nebo Espeak.')


class Picarx(PiCarX):
    """Metody standardního auta. Kalibraci serv a motorů čte původní třída ze svého souboru."""
    DEFAULT_LINE_REF, DEFAULT_CLIFF_REF = [1000] * 3, [500] * 3
    DIR_MIN, DIR_MAX = -30, 30

    def __init__(self, *args, **options):
        super().__init__()
        self.grayscale = Grayscale_Module(self.S0, self.S1, self.S2)
        self.line_reference = self.grayscale.reference(self._saved('line_reference', self.DEFAULT_LINE_REF))
        self.cliff_reference = self._saved('cliff_reference', self.DEFAULT_CLIFF_REF)
        self.ultrasonic = Ultrasonic(Pin('D2'), Pin('D3', Pin.IN, Pin.PULL_DOWN))

    def _saved(self, name, default):
        try:
            values = [float(part) for part in self.db.get(name, default_value='').strip('[]').split(',')]
        except ValueError:
            values = []
        return values if len(values) == 3 else list(default)

    def _keep(self, name, value):
        if not isinstance(value, list) or len(value) != 3:
            raise ValueError('grayscale reference must be a 1*3 list')
        try:
            self.db.set(name, value)
        except OSError:
            pass  # soubor patří správci, hodnota pak platí jen do konce programu
        return value

    def set_motor_speed(self, motor, speed):
        speed = limit(number(speed, 'Rychlost'), -100, 100)
        index = motor - 1
        # Nula musí motor vypnout bez ohledu na korekci.
        power = max(0, int(abs(speed) / 2) + 50 - self.cali_speed_value[index]) if speed else 0
        if speed:
            self.motor_direction_pins[index].value(speed * self.cali_dir_value[index] < 0)
        self.motor_speed_pins[index].pulse_width_percent(power)

    def stop(self):
        failure = None
        for _ in range(2):
            for pin in self.motor_speed_pins:
                try:
                    pin.pulse_width_percent(0)
                except OSError as error:
                    failure = error
            time.sleep(0.002)
        if failure:
            raise failure

    def set_dir_servo_angle(self, value): self.set_steering_angle(number(value, 'Úhel'))
    def set_cam_pan_angle(self, value): self.set_camera_pan_angle(number(value, 'Úhel'))
    def set_cam_tilt_angle(self, value): self.set_camera_tilt_angle(number(value, 'Úhel'))
    def dir_servo_calibrate(self, value): self.dir_servo_angle_calibration(value)
    def cam_pan_servo_calibrate(self, value): self.camera_servo1_angle_calibration(value)
    def cam_tilt_servo_calibrate(self, value): self.camera_servo2_angle_calibration(value)

    def motor_direction_calibrate(self, motor, value):
        self.cali_dir_value[motor - 1] = 1 if value == 1 else -1
        self.db.set('picarx_dir_motor', self.cali_dir_value)

    def get_distance(self): return self.ultrasonic.read()
    def get_grayscale_data(self): return self.grayscale.read()
    def get_line_status(self, data): return self.grayscale.read_status(data)
    def get_cliff_status(self, data): return any(value <= edge for value, edge in zip(data, self.cliff_reference))
    def set_line_reference(self, value): self.line_reference = self.grayscale.reference(self._keep('line_reference', value))
    set_grayscale_reference = set_line_reference
    def set_cliff_reference(self, value): self.cliff_reference = self._keep('cliff_reference', value)

    def reset(self):
        self.stop()
        self.set_dir_servo_angle(0)
        self.set_cam_tilt_angle(0)
        self.set_cam_pan_angle(0)

    def close(self):
        self.reset()
        self.ultrasonic.close()
'''

BRIDGE_CAMERA = '''"""Jména standardní knihovny vilib nad kamerou z EzBlocku. Soubor zapisuje picar_service.py, vlastní úpravy přepíše."""
import contextlib
import io
import logging
import os
import threading
import time

from pie_ezblock import load

with contextlib.redirect_stdout(io.StringIO()):  # úvodní hlášky knihovny žákovi nic neřeknou
    _camera = load('vilib')
logging.getLogger('werkzeug').setLevel(logging.ERROR)
try:
    import flask.cli
    flask.cli.show_server_banner = lambda *args, **options: None
except ImportError:
    pass
_Vilib = _camera.Vilib


class _Names(type):
    def __getattr__(cls, name):
        if name.startswith('_'):
            raise AttributeError(name)
        raise RuntimeError('Kamera v EzBlocku příkaz ' + name + ' neumí. Projekt potřebuje knihovny SunFounder.')


class Vilib(metaclass=_Names):
    detect_obj_parameter = _Vilib.detect_obj_parameter
    rec_video_set = {}
    _runs = False

    @staticmethod
    def camera_start(vflip=False, hflip=False, size=None):
        if Vilib._runs:
            return
        Vilib._runs = True
        # Vlákna EzBlocku by program po posledním řádku nenechala skončit, proto běží jako vedlejší.
        _Vilib.detect_obj_parameter['camera_flip'] = bool(vflip)
        threading.Thread(target=_camera.web_camera_start, daemon=True).start()
        threading.Thread(target=_Vilib.camera_clone, daemon=True).start()
        time.sleep(1)

    @staticmethod
    def display(local=True, web=True): pass  # obraz je vždy na adrese auta, port 9000, cesta /mjpg

    @staticmethod
    def show_fps(color=None, fps_size=None, fps_origin=None): pass

    @staticmethod
    def hide_fps(): pass

    @staticmethod
    def camera_close(): pass  # kamera skončí s programem

    @staticmethod
    def color_detect(color='red'): _Vilib.detect_color_name(color or 'close')

    @staticmethod
    def close_color_detection(): _Vilib.detect_color_name('close')

    @staticmethod
    def face_detect_switch(flag=False): _Vilib.human_detect_switch(flag)

    @staticmethod
    def traffic_detect_switch(flag=False): _Vilib.traffic_sign_detect_switch(flag)

    @staticmethod
    def qrcode_detect_switch(flag=False): _Vilib.qrcode_detect_switch(flag)

    @staticmethod
    def take_photo(photo_name, path='.'):
        # Vlastní focení EzBlocku spadne i s kamerou, když chybí jeho složka. Stačí uložit poslední obraz.
        for _ in range(100):
            image = _Vilib.img_array[0]
            if hasattr(image, 'shape'):
                os.makedirs(path, exist_ok=True)
                return bool(_camera.cv2.imwrite(os.path.join(path, photo_name + '.jpg'), image))
            time.sleep(0.05)
        print('Fotka se nepovedla, zkontroluj kameru.')
        return False
'''

BRIDGE_KEYS = '''"""Čtení kláves pro program z aplikace. Soubor zapisuje picar_service.py, když v autě knihovna readchar není."""
import atexit
import os
import select
import sys
import termios
import tty

ESCAPE = chr(27)


class key:
    SPACE, TAB, LF, CR, ESC = ' ', chr(9), chr(10), chr(13), ESCAPE
    ENTER, BACKSPACE, CTRL_C = chr(13), chr(127), chr(3)
    UP, DOWN, RIGHT, LEFT = (ESCAPE + '[' + letter for letter in 'ABCD')


def _listen():
    """Klávesy čte hned po stisku. Terminál zůstane přepnutý až do konce, jinak by se rychlé stisky ztrácely."""
    if _listen.before is None and sys.stdin.isatty():
        _listen.before = termios.tcgetattr(sys.stdin)
        atexit.register(termios.tcsetattr, sys.stdin, termios.TCSANOW, _listen.before)
        tty.setcbreak(sys.stdin, termios.TCSANOW)


_listen.before = None


def _byte(wait=True):
    if not wait and not select.select([sys.stdin], [], [], 0.05)[0]:
        return b''
    data = os.read(sys.stdin.fileno(), 1)
    if not data:
        raise EOFError('Klávesnice není připojená.')
    return data


def readchar():
    _listen()
    data = _byte()
    while data[0] > 127:  # písmeno s diakritikou má víc bajtů
        try:
            return data.decode('utf-8')
        except UnicodeDecodeError:
            data += _byte()
            if len(data) > 4:
                break
    return chr(13) if data == bytes([10]) else data.decode('utf-8', 'replace')


def readkey():
    char = readchar()
    if char == key.CTRL_C:
        raise KeyboardInterrupt
    if char == ESCAPE:
        while part := _byte(False).decode('ascii', 'ignore'):
            char += part
            if part.isalpha() or part == '~':
                break
    return char
'''

BRIDGE_PAD = '''"""Prvky ovladače z aplikace. Soubor zapisuje picar_service.py, když v autě knihovna sunfounder_controller není.

Poslouchá jen uvnitř Raspberry Pi, hodnoty jí předává služba. Aplikace SunFounder Controller v telefonu se proto nepřipojí.
"""
import asyncio
import json
import os
import threading

import websockets


class SunFounderController:
    PORT = int(os.environ.get('PIE_CONTROLLER', 8765))

    def __init__(self):
        self._values, self._shown = {}, {'Name': '', 'Type': None, 'Check': 'SunFounder Controller'}

    def set_name(self, name): self._shown['Name'] = name
    def set_type(self, type): self._shown['Type'] = type
    def set(self, region, value, *args, **options): self._shown[region] = value

    def get(self, key, default=None):
        value = self._values.get(key)
        return default if value is None else value

    def getall(self): return dict(self._values)

    def start(self):
        threading.Thread(target=lambda: asyncio.run(self._run()), daemon=True).start()

    def close(self): pass

    async def _run(self):
        async with websockets.serve(self._client, '127.0.0.1', self.PORT):
            await asyncio.Future()

    async def _client(self, link, *_):
        sender = asyncio.create_task(self._send(link))
        try:
            async for text in link:
                self._values = json.loads(text)
        except websockets.ConnectionClosed:
            pass
        finally:
            sender.cancel()

    async def _send(self, link):
        while True:
            await link.send(json.dumps(dict(self._shown)))
            await asyncio.sleep(0.05)
'''

# Skutečné auto při startu restartuje čip desky. Čidla pak asi sekundu vracejí nesmysly, i když servy a motory jdou ovládat hned.
START_CAR = '''"""Doplněk ke knihovně picarx, zapisuje ho picar_service.py. Všechno ostatní dělá skutečná knihovna."""
import importlib.machinery
import os
import sys
import time

_here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_real = importlib.machinery.PathFinder.find_spec('picarx', [path for path in sys.path if os.path.abspath(path or '.') != _here])
__path__ = [os.path.dirname(os.path.abspath(__file__)), *_real.submodule_search_locations]  # hlasy v tts.py mají zálohu

from robot_hat import ADC
from .picarx import Picarx as _Picarx


class Picarx(_Picarx):
    def __init__(self, *args, **options):
        super().__init__(*args, **options)
        battery, end = ADC('A4'), time.monotonic() + 2
        while battery.read() > 4095 and time.monotonic() < end:  # převodník má jen 12 bitů
            time.sleep(0.02)

    def get_distance(self):
        """Krátkou poruchu změří znovu. Bez ozvěny vrátí -1."""
        for _ in range(3):
            distance = super().get_distance()
            if distance > 0:
                return distance
            time.sleep(0.03)  # čidlo ještě drží signál z minulého měření
        return -1
'''

START_VOICE = '''"""Hlasy knihovny picarx se zálohou bez internetu. Soubor zapisuje picar_service.py."""
import time

from robot_hat.tts import EdgeTTS as _EdgeTTS
from robot_hat.tts import Espeak, OpenAI_TTS, Pico2Wave
from robot_hat.tts import Piper as _Piper


class Piper(_Piper):
    def set_model(self, model):
        if model not in self.available_models():
            self.update_model_list()  # novější hlasy, třeba Kasandra, jsou jen v seznamu na internetu
        super().set_model(model)


class EdgeTTS(_EdgeTTS):
    """Větu vytvoří server na internetu. Když neodpoví, přečte ji Piper přímo v autě."""
    _piper = None
    _spare = 'cs_CZ-kasandra-medium'
    _silent = 0

    def set_voice(self, voice, spare='cs_CZ-kasandra-medium'):
        super().set_voice(voice)
        self._spare, self._piper = spare, None
        if spare:
            try:
                self._prepare()  # záložní hlas se musí stáhnout, dokud internet je
            except Exception:
                print('Záložní hlas ' + spare + ' v autě ještě není a teď ho nejde stáhnout.')

    def say(self, words, *args, **options):
        if time.monotonic() >= self._silent:
            try:
                return super().say(str(words), *args, **options)
            except Exception as error:
                if not self._spare:
                    raise RuntimeError('Hlas EdgeTTS potřebuje internet.') from error
                try:
                    self._prepare()
                except Exception:
                    raise RuntimeError('Hlas EdgeTTS potřebuje internet a záložní hlas v autě není.') from error
                print('Hlas z internetu se neozval, větu přečte záložní hlas.')
                self._silent = time.monotonic() + 60  # každá další věta by zase dlouho čekala
        self._piper.say(str(words))

    def _prepare(self):
        if self._piper is None:
            piper = Piper()
            if not piper.is_model_downloaded(self._spare):
                print('Stahuji záložní hlas do auta, stačí to jednou.')
            piper.set_model(self._spare)
            self._piper = piper
'''

BRIDGE_NAMES = {
    'robot_hat/__init__.py': 'Pin, ADC, PWM, Servo, Motor, Motors, Ultrasonic, Grayscale_Module, RGB_LED, Buzzer, ADXL345, Music, fileDB, '
                             'get_battery_voltage, get_ip, mapping, set_volume, enable_speaker, disable_speaker, reset_mcu',
    'robot_hat/music.py': 'Music',
    'picarx/__init__.py': 'Picarx, PiCarX',
    'picarx/music.py': 'Music',
    'picarx/led.py': 'LED',
    'picarx/tts.py': 'Espeak, Pico2Wave, Piper, EdgeTTS, OpenAI_TTS',
}
BRIDGE_MISSING = {'stt': 'rozpoznávání řeči', 'llm': 'umělou inteligenci', 'voice_assistant': 'hlasového asistenta', 'preset_actions': 'hotové pohyby'}


def write_bridge(kind):
    if kind == 'sunfounder':
        return write_modules(START, {'picarx/__init__.py': START_CAR, 'picarx/tts.py': START_VOICE})
    files = {'pie_ezblock.py': BRIDGE_CAR, 'vilib.py': BRIDGE_CAMERA}
    for path, names in BRIDGE_NAMES.items():
        files[path] = f'from pie_ezblock import {names}\n'
    for name, what in BRIDGE_MISSING.items():
        files[f'picarx/{name}.py'] = f'raise ImportError("V autě je EzBlock a ten {what} nemá. Projekt potřebuje knihovny SunFounder.")\n'
    # Skutečná knihovna má přednost, pokud ji někdo do auta doinstaloval.
    for name, text in (('readchar', BRIDGE_KEYS), ('sunfounder_controller', BRIDGE_PAD)):
        if installed(name):
            (BRIDGE / f'{name}.py').unlink(missing_ok=True)
        else:
            files[f'{name}.py'] = text
    write_modules(BRIDGE, files)


def write_modules(folder, files):
    HOME.mkdir(exist_ok=True)
    for path, text in files.items():
        target = folder / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding='utf-8')
    if USER:
        for item in (HOME, folder, *folder.rglob('*')):
            shutil.chown(item, USER)


class Service:
    def __init__(self, options):
        self.options = options
        self.guard = Guard()
        self.library = library(options.ezblock)
        if self.library:
            write_bridge(self.library)
        self.code = f'{secrets.randbelow(1_000_000):06d}'
        # Druhý kód otevře jen ovladač, program spustit neumí.
        self.remote_code = self.code
        while self.remote_code == self.code:
            self.remote_code = f'{secrets.randbelow(1_000_000):06d}'
        self.controller = Controller(self.show, options.controller)
        self.main = None
        self.remotes = {}
        self.program = None
        self.busy = False
        self.failures = {}
        self.logins = {}

    async def authorize(self, first, who):
        given = first.get('code') if isinstance(first, dict) else None
        # Každé zařízení čeká samo za sebe, zapomenutý telefon tak nezdržuje ostatní.
        async with self.logins.setdefault(who, asyncio.Lock()):
            if isinstance(given, str):
                if secrets.compare_digest(given.encode(), self.code.encode()):
                    self.failures.pop(who, None)
                    return 'main'
                if secrets.compare_digest(given.encode(), self.remote_code.encode()):
                    return 'remote'  # počítadlo chyb zůstává, kód ovladače nesmí pomoci s hádáním hlavního
            self.failures[who] = self.failures.get(who, 0) + 1
            await asyncio.sleep(min(5, self.failures[who]))  # hádání kódu se rychle zpomalí
            return ''

    async def show(self, values):
        await self.tell_all({'type': 'shown', 'values': values}, True)

    async def tell_all(self, message, main=False):
        for tell in [*([self.main] if main and self.main else []), *self.remotes.values()]:
            await tell(message)

    async def count(self):
        if self.main:
            await self.main({'type': 'remotes', 'count': len(self.remotes)})

    def kept(self, values):
        """Posuvníky a přepínače, tedy prvky bez klidové hodnoty."""
        return {k: v for k, v in values.items() if k not in self.controller.idle}

    async def drive(self, state, data, source):
        values = checked(data['values'])
        state['names'].update(values)
        self.controller.update(values)
        moved = self.kept(values)
        for tell in [self.main, *self.remotes.values()]:
            if moved and tell and tell is not source:  # na ostatních obrazovkách se posunou také
                await tell({'type': 'moved', 'values': moved})

    async def watch(self, state, tell):
        """Ovladač, který se odmlčel, nesmí nechat auto jet."""
        loop = asyncio.get_running_loop()
        while True:
            await asyncio.sleep(0.2)
            if loop.time() - state['heard'] > REST and self.controller.rest(state['names']):
                state['rested'] = True

    async def heard(self, state, tell):
        state['heard'] = asyncio.get_running_loop().time()
        if state['rested']:
            state['rested'] = False
            await tell({'type': 'rested'})

    async def serve_remote(self, receive, send):
        """Telefon nebo druhý počítač jako ovladač. Umí jen měnit prvky a zastavit program."""
        lock = asyncio.Lock()
        key = object()

        async def tell(message):
            async with lock:
                try:
                    await send(json.dumps(message, ensure_ascii=False))
                except Exception:
                    pass  # odpojení řeší příjem zpráv

        if len(self.remotes) >= 4:
            return await tell({'type': 'denied', 'text': 'K autu jsou připojené už čtyři ovladače.'})
        state = {'names': set(), 'heard': asyncio.get_running_loop().time(), 'rested': False}
        await tell({'type': 'ready', 'role': 'remote', 'simulated': self.options.simulate, 'address': address(), 'pad': self.controller.pad, 'values': self.kept(self.controller.values),
                    'running': bool(self.program and self.program.running)})
        self.remotes[key] = tell
        await self.count()
        watcher = asyncio.create_task(self.watch(state, tell))
        try:
            while True:
                raw = await asyncio.wait_for(receive(), SILENCE)
                await self.heard(state, tell)
                try:
                    data = json.loads(raw)
                    if data['type'] == 'remote':
                        await self.drive(state, data, tell)
                    elif data['type'] == 'stop' and self.program:
                        await self.program.stop()
                except (ValueError, KeyError, TypeError, AttributeError, RecursionError, OverflowError) as error:
                    await tell({'type': 'error', 'text': f'{type(error).__name__}: {error}'})
        except asyncio.TimeoutError:
            pass
        finally:
            watcher.cancel()
            self.controller.rest(state['names'])
            del self.remotes[key]
            await self.count()

    async def serve(self, receive, send, who='bluetooth'):
        """Společný průběh pro Wi-Fi i Bluetooth. Funkce receive vrací text, send ho odesílá."""
        try:
            first = json.loads(await asyncio.wait_for(receive(), 10))
        except (ValueError, RecursionError, asyncio.TimeoutError):
            return
        role = await self.authorize(first, who)
        if role == 'remote':
            return await self.serve_remote(receive, send)
        if not role:
            await send(json.dumps({'type': 'denied', 'text': 'Kód nesouhlasí. Opiš ho znovu z terminálu na Raspberry Pi.'}))
            return
        if self.busy:
            await send(json.dumps({'type': 'denied', 'text': 'Auto už ovládá někdo jiný.'}))
            return
        self.busy = True
        lock = asyncio.Lock()
        alive = True

        async def tell(message):
            if not alive:
                return
            async with lock:
                try:
                    await send(json.dumps(message, ensure_ascii=False))
                except Exception:
                    pass  # odpojení řeší příjem zpráv

        async def report(message):
            if message['type'] == 'exit':
                self.controller.stop()
                await self.tell_all({'type': 'running', 'on': False})
            await tell(message)

        program = self.program = Program(self.options, report, self.guard, self.library)
        self.main = tell
        state = {'names': set(), 'heard': asyncio.get_running_loop().time(), 'rested': False}
        watcher = asyncio.create_task(self.watch(state, tell))
        print('Připojeno.', flush=True)
        try:
            await tell({'type': 'ready', 'simulated': self.options.simulate, 'address': address(), 'remote': self.remote_code, 'port': self.options.port,
                        'version': VERSION, 'library': self.library, 'parts': parts(self.library)})
            await self.count()
            while True:
                try:
                    raw = await asyncio.wait_for(receive(), SILENCE)
                except asyncio.TimeoutError:
                    if program.running or asyncio.get_running_loop().time() - state['heard'] > IDLE:
                        raise
                    continue
                await self.heard(state, tell)
                try:
                    data = json.loads(raw)
                    if data['type'] == 'remote':
                        await self.drive(state, data, tell)
                    else:
                        await self.command(program, tell, data)
                except Refused as error:
                    await tell({'type': 'error', 'text': str(error)})
                except (ValueError, KeyError, TypeError, AttributeError, OSError, RecursionError, OverflowError) as error:
                    await tell({'type': 'error', 'text': f'{type(error).__name__}: {error}'})
        except asyncio.TimeoutError:
            print('Prohlížeč se odmlčel.', flush=True)
        finally:
            alive = False
            watcher.cancel()
            try:
                await program.stop()
            finally:
                self.controller.stop()
                self.main = self.program = None
                self.busy = False
                print('Odpojeno, program stojí.', flush=True)

    async def command(self, program, tell, data):
        kind = data['type']
        if kind == 'ping':
            await tell({'type': 'pong'})
        elif kind == 'parts':
            await tell({'type': 'parts', 'parts': parts(program.library)})
        elif kind == 'run':
            code = self.source(data)
            self.libraries(data)
            await program.start(code)
            self.controller.start(code)
            await tell({'type': 'started'})
            await self.tell_all({'type': 'running', 'on': True})
        elif kind == 'pad':
            # Rozložení ovladače pro telefon a klidové hodnoty jeho prvků.
            if not isinstance(data['pad'], dict) or len(json.dumps(data['pad'])) > 40_000:
                raise ValueError('Neplatný ovladač.')
            self.controller.arrange(data['pad'], checked(data['idle']))
            await self.tell_all({'type': 'pad', 'pad': data['pad']})
        elif kind == 'stop':
            await program.stop()
        elif kind == 'input':
            if not isinstance(data['text'], str) or len(data['text']) > 2000:
                raise ValueError('Neplatný vstup.')
            await program.write(data['text'])
        elif kind == 'save':
            # Předpona brání tomu, aby projekt zastínil knihovnu, například random.py.
            name = 'projekt_' + (re.sub(r'[^\w-]+', '_', str(data['name'])).strip('_')[:60] or 'program')
            code = self.source(data)
            self.libraries(data)
            path = store(name + '.py', at_home(code))
            await tell({'type': 'saved', 'path': str(path)})
        else:
            raise ValueError('Neznámý příkaz.')

    @staticmethod
    def libraries(data):
        files = data.get('files') or {}
        if not isinstance(files, dict) or any(name not in LIBRARIES or not isinstance(text, str) or len(text) > LIMIT for name, text in files.items()):
            raise ValueError('Neplatná knihovna.')
        for name, text in files.items():
            store(name, text)

    @staticmethod
    def source(data):
        code = data['code']
        if not isinstance(code, str) or len(code) > LIMIT:
            raise ValueError('Neplatný program.')
        return code


def offer(code, where, port):
    """Po spuštění pošle kód do schránky počítače nebo telefonu a vypíše odkaz, který vyplní připojení."""
    if where:
        print(f'\nPřipojení jedním kliknutím:\n{SITE}/PiPython/#auto={where}:{port}/{code}', flush=True)
    # Značku OSC 52 si přebere terminál, ze kterého se píše. Monitor připojený k Raspberry Pi by ji vypsal jako text.
    if sys.stdout.isatty() and os.environ.get('TERM', 'linux') not in ('linux', 'dumb'):
        sys.stdout.write('\033]52;c;' + base64.b64encode(code.encode()).decode() + '\a')
        print('Kód jsem poslal do schránky. Když ho tvůj terminál nepřevezme, opiš ho.', flush=True)


def address():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(('192.0.2.1', 9))  # nic neposílá, jen zjistí místní adresu
            return probe.getsockname()[0]
        except OSError:
            return ''


async def bluetooth_client(service, handle):
    """Jedno spojení sériovým profilem. Zprávy odděluje konec řádku."""
    loop = asyncio.get_running_loop()
    link = socket.socket(fileno=handle)
    link.setblocking(False)
    waiting = b''

    async def receive():
        nonlocal waiting
        while b'\n' not in waiting:
            data = await loop.sock_recv(link, 4096)
            if not data:
                raise ConnectionError('Bluetooth se odpojil.')
            waiting += data
            if len(waiting) > LIMIT * 4:
                raise ConnectionError('Příliš dlouhá zpráva.')
        line, waiting = waiting.split(b'\n', 1)
        return line.decode('utf-8', 'replace')

    async def send(text):
        await loop.sock_sendall(link, text.encode('utf-8') + b'\n')

    try:
        await service.serve(receive, send)
    except (ConnectionError, OSError):
        pass
    finally:
        link.close()


def start_bluetooth(service, loop):
    """Zaregistruje sériový profil v BlueZ. Hlavní smyčka GLib běží ve vlastním vlákně."""
    import threading

    import dbus
    import dbus.mainloop.glib
    import dbus.service
    from gi.repository import GLib

    dbus.mainloop.glib.DBusGMainLoop(set_as_default=True)
    dbus.mainloop.glib.threads_init()
    bus = dbus.SystemBus()

    class Profile(dbus.service.Object):
        @dbus.service.method('org.bluez.Profile1', in_signature='', out_signature='')
        def Release(self):
            pass

        @dbus.service.method('org.bluez.Profile1', in_signature='oha{sv}', out_signature='')
        def NewConnection(self, device, handle, properties):
            asyncio.run_coroutine_threadsafe(bluetooth_client(service, handle.take()), loop)

        @dbus.service.method('org.bluez.Profile1', in_signature='o', out_signature='')
        def RequestDisconnection(self, device):
            pass

    profile = Profile(bus, '/cz/pipython/serial')
    manager = dbus.Interface(bus.get_object('org.bluez', '/org/bluez'), 'org.bluez.ProfileManager1')
    manager.RegisterProfile('/cz/pipython/serial', SPP, {
        'Name': 'b(M)acke the Pi', 'Role': 'server', 'Channel': dbus.UInt16(22),
        'RequireAuthentication': True, 'RequireAuthorization': False})
    threading.Thread(target=GLib.MainLoop().run, daemon=True).start()
    return profile


async def run(options):
    service = Service(options)
    done = asyncio.Event()
    loop = asyncio.get_running_loop()
    for name in ('SIGINT', 'SIGTERM', 'SIGHUP'):
        try:
            loop.add_signal_handler(getattr(signal, name), done.set)
        except (AttributeError, NotImplementedError):
            pass  # Windows ukončí službu přes KeyboardInterrupt
    beat = asyncio.create_task(service.guard.watch())
    if not options.simulate:
        print({'sunfounder': 'Knihovna auta: SunFounder', 'ezblock': 'Knihovna auta: EzBlock'}.get(service.library, 'Knihovna auta PiCar-X tu není, fungují jen vývody GPIO.'), flush=True)
    if options.bluetooth:
        profile = start_bluetooth(service, loop)
        print('Bluetooth čeká. Počítač nejdřív spáruj s Raspberry Pi.', flush=True)
    try:
        import websockets
    except ImportError:
        if not options.bluetooth:
            raise SystemExit('Chybí websockets. Spusť: sudo apt install python3-websockets')
        print(f'Kód: {service.code}\nUkončení: Ctrl+C', flush=True)
        offer(service.code, '', options.port)
        return await done.wait()

    async def client(ws, *_):
        try:
            await service.serve(ws.recv, ws.send, (ws.remote_address or ('?',))[0])
        except websockets.ConnectionClosed:
            pass

    try:
        server = await websockets.serve(client, options.host, options.port, origins=[SITE, *options.origin],
                                        max_size=LIMIT * 4, ping_interval=2, ping_timeout=3, close_timeout=1)
    except OSError as error:
        if error.errno != errno.EADDRINUSE:
            raise
        raise SystemExit('Služba už běží v jiném okně. Ukonči ji tam klávesami Ctrl+C a spusť ji znovu.')
    async with server:
        where = address()
        print(f'Adresa: {where or "nezjištěna, zkus příkaz hostname -I"}\nKód: {service.code}\nKód jen pro ovladač v telefonu: {service.remote_code}\nUkončení: Ctrl+C', flush=True)
        offer(service.code, where, options.port)
        await done.wait()


def main():
    parser = argparse.ArgumentParser(description='Spouštění programů z b(M)acke the Pi v PiCar-X')
    parser.add_argument('--bluetooth', action='store_true', help='přijímat také spojení přes Bluetooth')
    parser.add_argument('--simulate', action='store_true', help='nezastavovat kola skutečného auta')
    parser.add_argument('--ezblock', action='store_true', help='použít EzBlock, i když je v autě také knihovna SunFounder')
    parser.add_argument('--guard', action='store_true', help=argparse.SUPPRESS)
    parser.add_argument('--host', default='0.0.0.0')
    parser.add_argument('--port', type=int, default=8767)  # 8765 používá ovladač SunFounder, 9000 kamera
    parser.add_argument('--controller', type=int, default=CONTROLLER, help='port knihovny sunfounder_controller v programu')
    parser.add_argument('--origin', action='append', default=[], help='další povolená adresa webu')
    options = parser.parse_args()
    if options.guard:
        return guard()
    try:
        asyncio.run(run(options))
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
