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
import os
import re
import secrets
import signal
import socket
import sys
from pathlib import Path

SITE = 'https://etcharion.github.io'
SPP = '00001101-0000-1000-8000-00805f9b34fb'
HOME = Path.home() / 'pipython'
EXAMPLES = Path.home() / 'picar-x' / 'example'  # odtud platí cesty ../sounds a ../musics
LIMIT = 400_000
SILENCE = 5  # sekund bez zprávy, potom se program zastaví
POSIX = os.name == 'posix'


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
        HOME.mkdir(exist_ok=True)
        path = HOME / 'main.py'
        path.write_text(code, encoding='utf-8')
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


class Service:
    def __init__(self, options):
        self.options = options
        self.code = f'{secrets.randbelow(1_000_000):06d}'
        self.busy = False
        self.failures = 0
        self.login = asyncio.Lock()

    async def authorize(self, first):
        given = first.get('code') if isinstance(first, dict) else None
        async with self.login:
            if isinstance(given, str) and secrets.compare_digest(given.encode(), self.code.encode()):
                self.failures = 0
                return True
            self.failures += 1
            await asyncio.sleep(min(5, self.failures))  # hádání kódu se rychle zpomalí
            return False

    async def serve(self, receive, send):
        """Společný průběh pro Wi-Fi i Bluetooth. Funkce receive vrací text, send ho odesílá."""
        try:
            first = json.loads(await asyncio.wait_for(receive(), 10))
        except (ValueError, asyncio.TimeoutError):
            return
        if not await self.authorize(first):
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

        program = Program(self.options, tell)
        print('Připojeno.', flush=True)
        try:
            await tell({'type': 'ready', 'simulated': self.options.simulate, 'address': address()})
            while True:
                raw = await asyncio.wait_for(receive(), SILENCE)
                try:
                    await self.command(program, tell, json.loads(raw))
                except (ValueError, KeyError, TypeError, AttributeError, OSError) as error:
                    await tell({'type': 'error', 'text': f'{type(error).__name__}: {error}'})
        except asyncio.TimeoutError:
            print('Prohlížeč se odmlčel.', flush=True)
        finally:
            alive = False
            try:
                await program.stop()
            finally:
                self.busy = False
                print('Odpojeno, program stojí.', flush=True)

    async def command(self, program, tell, data):
        kind = data['type']
        if kind == 'ping':
            await tell({'type': 'pong'})
        elif kind == 'run':
            await program.start(self.source(data))
            await tell({'type': 'started'})
        elif kind == 'stop':
            await program.stop()
        elif kind == 'input':
            if not isinstance(data['text'], str) or len(data['text']) > 2000:
                raise ValueError('Neplatný vstup.')
            await program.write(data['text'])
        elif kind == 'save':
            # Předpona brání tomu, aby projekt zastínil knihovnu, například random.py.
            name = 'projekt_' + (re.sub(r'[^\w-]+', '_', str(data['name'])).strip('_')[:60] or 'program')
            HOME.mkdir(exist_ok=True)
            path = HOME / (name + '.py')
            path.write_text(self.source(data), encoding='utf-8')
            await tell({'type': 'saved', 'path': str(path)})
        else:
            raise ValueError('Neznámý příkaz.')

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
            await service.serve(ws.recv, ws.send)
        except websockets.ConnectionClosed:
            pass

    async with websockets.serve(client, options.host, options.port, origins=[SITE, *options.origin],
                                max_size=LIMIT * 4, ping_interval=2, ping_timeout=3, close_timeout=1):
        print(f'Adresa: {address() or "nezjištěna, zkus příkaz hostname -I"}\nKód: {service.code}\nUkončení: Ctrl+C', flush=True)
        await done.wait()


def main():
    parser = argparse.ArgumentParser(description='Spouštění programů z b(M)acke the Pi v PiCar-X')
    parser.add_argument('--bluetooth', action='store_true', help='přijímat také spojení přes Bluetooth')
    parser.add_argument('--simulate', action='store_true', help='nezastavovat kola skutečného auta')
    parser.add_argument('--host', default='0.0.0.0')
    parser.add_argument('--port', type=int, default=8767)  # 8765 používá ovladač SunFounder, 9000 kamera
    parser.add_argument('--origin', action='append', default=[], help='další povolená adresa webu')
    try:
        asyncio.run(run(parser.parse_args()))
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
