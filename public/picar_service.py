#!/usr/bin/env python3
"""Služba pro b(M)acke the Pi. Spouští v PiCar-X programy odeslané z prohlížeče.

Wi-Fi:      python3 picar_service.py
Bluetooth:  python3 picar_service.py --bluetooth
Bez auta:   python3 picar_service.py --simulate

Každý, kdo zná vypsaný kód, může v Raspberry Pi spustit libovolný Python.
Službu proto zapínej jen na dobu práce a v důvěryhodné síti.
"""
import argparse
import asyncio
import codecs
import json
import math
import os
import re
import secrets
import shutil
import signal
import socket
import sys
from pathlib import Path

SITE = 'https://etcharion.github.io'
SPP = '00001101-0000-1000-8000-00805f9b34fb'
USER = os.environ.get('SUDO_USER', '')  # i přes sudo zůstávají programy a klíče u přihlášeného uživatele
HOME = Path('~' + USER).expanduser() / 'pipython'
EXAMPLES = HOME.parent / 'picar-x' / 'example'  # odtud platí cesty ../sounds a ../musics
LIMIT = 400_000
LIBRARIES = ('pie_pi.py', 'pie_i2c.py', 'pie_vl53.py')  # soubory, které k programu přikládá aplikace
SILENCE = 5  # sekund bez zprávy, potom se program zastaví
REST = 1.2  # sekund bez zprávy, potom se prvky ovladače vrátí do klidu
CONTROLLER = 8765  # port, na kterém v programu čeká knihovna sunfounder_controller
POSIX = os.name == 'posix'


def store(name, text):
    HOME.mkdir(exist_ok=True)
    path = HOME / name
    path.write_text(text, encoding='utf-8')
    if USER:
        for item in (HOME, path):
            shutil.chown(item, USER)
    return path


class Program:
    """Jeden spuštěný program. Na Raspberry Pi má vlastní terminál, aby fungovalo readkey()."""

    def __init__(self, options, tell):
        self.options = options
        self.tell = tell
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
        path = store('main.py', code)
        env = {**os.environ, 'PYTHONUNBUFFERED': '1', 'PYTHONIOENCODING': 'utf-8', 'TERM': 'dumb'}
        where = EXAMPLES if EXAMPLES.is_dir() else HOME
        self.stopping = False
        # Kola mohl roztočit i vlastní modul ve složce s programy.
        own = [code] + [f.read_text('utf-8', 'ignore') for f in HOME.glob('*.py') if re.search(r'\b' + re.escape(f.stem) + r'\b', code)]
        self.moves = any(re.search(r'\b(picarx|robot_hat)\b', text) for text in own)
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
                    sys.executable, str(path), cwd=where, env=env,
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
                sys.executable, str(path), cwd=where, env=env, stdin=asyncio.subprocess.PIPE,
                stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT)
        self.reader = asyncio.create_task(self.follow(self.process))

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
        try:
            async for data in self.chunks(process):
                text = decode(data).replace('\r\n', '\n')
                if text:
                    await self.tell({'type': 'out', 'text': text})
                await asyncio.sleep(0.03)  # rychlý výpis nezahltí spojení
        finally:
            status = await process.wait()
            if self.master is not None:
                os.close(self.master)
            self.master = None
            self.process = None
            await self.brake()
            await self.tell({'type': 'exit', 'status': status, 'stopped': self.stopping})

    async def brake(self):
        """Program mohl skončit s roztočenými koly."""
        if not self.moves:
            return
        if self.options.simulate:
            print('AUTO stojí', flush=True)
            return
        helper = None
        try:
            helper = await asyncio.create_subprocess_exec(
                sys.executable, '-c', 'from picarx import Picarx\nPicarx().stop()',
                stdin=asyncio.subprocess.DEVNULL, stdout=asyncio.subprocess.DEVNULL, stderr=asyncio.subprocess.PIPE)
            _, error = await asyncio.wait_for(helper.communicate(), 8)
            if helper.returncode:
                raise RuntimeError(error.decode('utf-8', 'replace').strip().splitlines()[-1:] or 'neznámá chyba')
        except Exception as error:
            if helper and helper.returncode is None:
                helper.kill()
            await self.tell({'type': 'error', 'text': f'Kola se nepodařilo zastavit: {error}'})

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
        try:
            await asyncio.wait_for(asyncio.shield(reader), 2)
        except asyncio.TimeoutError:
            if self.running:
                self.send(signal.SIGKILL if POSIX else signal.SIGTERM)
            await reader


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


class Service:
    def __init__(self, options):
        self.options = options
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

        program = self.program = Program(self.options, report)
        self.main = tell
        state = {'names': set(), 'heard': asyncio.get_running_loop().time(), 'rested': False}
        watcher = asyncio.create_task(self.watch(state, tell))
        print('Připojeno.', flush=True)
        try:
            await tell({'type': 'ready', 'simulated': self.options.simulate, 'address': address(), 'remote': self.remote_code, 'port': self.options.port})
            await self.count()
            while True:
                raw = await asyncio.wait_for(receive(), SILENCE)
                await self.heard(state, tell)
                try:
                    data = json.loads(raw)
                    if data['type'] == 'remote':
                        await self.drive(state, data, tell)
                    else:
                        await self.command(program, tell, data)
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
            path = store(name + '.py', code)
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
    if options.bluetooth:
        profile = start_bluetooth(service, loop)
        print('Bluetooth čeká. Počítač nejdřív spáruj s Raspberry Pi.', flush=True)
    try:
        import websockets
    except ImportError:
        if not options.bluetooth:
            raise SystemExit('Chybí websockets. Spusť: sudo apt install python3-websockets')
        print(f'Kód: {service.code}\nUkončení: Ctrl+C', flush=True)
        return await done.wait()

    async def client(ws, *_):
        try:
            await service.serve(ws.recv, ws.send, (ws.remote_address or ('?',))[0])
        except websockets.ConnectionClosed:
            pass

    async with websockets.serve(client, options.host, options.port, origins=[SITE, *options.origin],
                                max_size=LIMIT * 4, ping_interval=2, ping_timeout=3, close_timeout=1):
        print(f'Adresa: {address() or "nezjištěna, zkus příkaz hostname -I"}\nKód: {service.code}\nKód jen pro ovladač v telefonu: {service.remote_code}\nUkončení: Ctrl+C', flush=True)
        await done.wait()


def main():
    parser = argparse.ArgumentParser(description='Spouštění programů z b(M)acke the Pi v PiCar-X')
    parser.add_argument('--bluetooth', action='store_true', help='přijímat také spojení přes Bluetooth')
    parser.add_argument('--simulate', action='store_true', help='nezastavovat kola skutečného auta')
    parser.add_argument('--host', default='0.0.0.0')
    parser.add_argument('--port', type=int, default=8767)  # 8765 používá ovladač SunFounder, 9000 kamera
    parser.add_argument('--controller', type=int, default=CONTROLLER, help='port knihovny sunfounder_controller v programu')
    parser.add_argument('--origin', action='append', default=[], help='další povolená adresa webu')
    try:
        asyncio.run(run(parser.parse_args()))
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
