#!/usr/bin/env python3
"""Zkouška spojení b(M)acke the Pi s PiCar-X přes Wi-Fi.

Spuštění na Raspberry Pi z terminálu:  python3 picar_server.py
Bez auta, jen pro vyzkoušení spojení:  python3 picar_server.py --simulate

Služba přijímá jen jízdu, zastavení a měření. Nespouští cizí programy.
"""
import argparse
import asyncio
import json
import math
import secrets
import signal
import socket
import time
from concurrent.futures import ThreadPoolExecutor

import websockets

SITE = 'https://etcharion.github.io'
MAX_SPEED = 30
MAX_ANGLE = 30
DEADMAN = 0.6  # bez nového příkazu k jízdě auto po této době zastaví


class FakeCar:
    """Náhradní auto pro test bez hardwaru. Příkazy jen vypisuje."""

    def __init__(self):
        self.moving = None

    def show(self, state):
        if state != self.moving:
            self.moving = state
            print('AUTO', state, flush=True)

    def set_dir_servo_angle(self, angle):
        self.angle = angle

    def forward(self, speed):
        self.show(f'vpřed {speed} úhel {self.angle}')

    def backward(self, speed):
        self.show(f'vzad {speed} úhel {self.angle}')

    def stop(self):
        self.show('stojí')

    def get_distance(self):
        return 42.0

    def get_grayscale_data(self):
        return [900, 400, 910]


def limited(value, limit):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError('Neplatná hodnota.')
    return max(-limit, min(limit, int(value)))


class Service:
    def __init__(self, car, code):
        self.car = car
        self.code = code
        self.client = None
        self.moving = False
        self.last_drive = 0.0
        self.login = asyncio.Lock()
        # Motory a čidla čáry sdílejí I2C, proto běží v jednom vlákně za sebou.
        # Ultrazvuk může čekat na ozvěnu a nesmí zdržet zastavení.
        self.motor = ThreadPoolExecutor(1)
        self.sonar = ThreadPoolExecutor(1)

    def drive(self, speed, angle):
        self.car.set_dir_servo_angle(angle)
        if speed > 0:
            self.car.forward(speed)
        elif speed < 0:
            self.car.backward(-speed)
        else:
            self.car.stop()

    def stop(self):
        self.moving = False
        return self.motor.submit(self.car.stop)

    async def watchdog(self):
        while True:
            await asyncio.sleep(0.05)
            if self.moving and time.monotonic() - self.last_drive > DEADMAN:
                self.stop()
                print('Příkazy přestaly chodit, auto zastavuje.', flush=True)

    async def measure(self, ws):
        loop = asyncio.get_running_loop()
        while True:
            message = {'type': 'sensors'}
            try:
                message['distance'] = await loop.run_in_executor(self.sonar, self.car.get_distance)
                message['line'] = await loop.run_in_executor(self.motor, self.car.get_grayscale_data)
            except Exception as error:
                message = {'type': 'error', 'text': f'Čidla: {error}'}
            await ws.send(json.dumps(message))
            await asyncio.sleep(0.3)

    async def authorize(self, ws):
        first = json.loads(await asyncio.wait_for(ws.recv(), 5))
        given = first.get('code') if isinstance(first, dict) else None
        async with self.login:
            if isinstance(given, str) and secrets.compare_digest(given.encode(), self.code.encode()):
                return True
            await asyncio.sleep(1)  # zpomalí zkoušení kódů
            return False

    async def handle(self, ws, *_):
        measuring = None
        try:
            if not await self.authorize(ws):
                await ws.close(4001, 'Kód nesouhlasí.')
                return
            if self.client is not None:
                await ws.close(4002, 'Auto už ovládá někdo jiný.')
                return
            self.client = ws
            print('Připojeno.', flush=True)
            await ws.send(json.dumps({'type': 'ready', 'simulated': isinstance(self.car, FakeCar)}))
            measuring = asyncio.create_task(self.measure(ws))
            async for raw in ws:
                await self.command(ws, raw)
        except (asyncio.TimeoutError, ValueError, websockets.ConnectionClosed):
            pass
        finally:
            if measuring:
                measuring.cancel()
            if self.client is ws:
                self.stop()
                self.client = None
                print('Odpojeno, auto stojí.', flush=True)

    async def command(self, ws, raw):
        try:
            data = json.loads(raw)
            kind = data['type']
            if kind == 'ping':
                await ws.send(json.dumps({'type': 'pong', 'id': data.get('id')}))
            elif kind == 'stop':
                await asyncio.wrap_future(self.stop())
            elif kind == 'drive':
                speed = limited(data['speed'], MAX_SPEED)
                angle = limited(data['angle'], MAX_ANGLE)
                self.last_drive = time.monotonic()
                self.moving = speed != 0
                await asyncio.wrap_future(self.motor.submit(self.drive, speed, angle))
            else:
                raise ValueError('Neznámý příkaz.')
        except websockets.ConnectionClosed:
            raise
        except Exception as error:
            self.stop()
            await ws.send(json.dumps({'type': 'error', 'text': f'{type(error).__name__}: {error}'}))

    def close(self):
        self.sonar.shutdown(wait=False)
        self.motor.shutdown(wait=True)
        self.car.stop()


def address():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(('192.0.2.1', 9))  # nic neposílá, jen zjistí místní adresu
            return probe.getsockname()[0]
        except OSError:
            return 'nezjištěna, zkus příkaz hostname -I'


async def run(options, car):
    service = Service(car, f'{secrets.randbelow(1_000_000):06d}')
    done = asyncio.Event()
    for name in ('SIGINT', 'SIGTERM', 'SIGHUP'):
        try:
            asyncio.get_running_loop().add_signal_handler(getattr(signal, name), done.set)
        except (AttributeError, NotImplementedError):
            pass  # Windows ukončí službu přes KeyboardInterrupt
    guard = asyncio.create_task(service.watchdog())
    try:
        async with websockets.serve(service.handle, options.host, options.port,
                                    origins=[SITE, *options.origin], max_size=1024,
                                    ping_interval=2, ping_timeout=3, close_timeout=1):
            print(f'Adresa: {address()}\nKód: {service.code}\nUkončení: Ctrl+C', flush=True)
            await done.wait()
    finally:
        guard.cancel()
        service.close()


def main():
    parser = argparse.ArgumentParser(description='Zkouška spojení s PiCar-X přes Wi-Fi')
    parser.add_argument('--simulate', action='store_true', help='náhradní auto bez hardwaru')
    parser.add_argument('--host', default='0.0.0.0')
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--origin', action='append', default=[], help='další povolená adresa webu')
    options = parser.parse_args()
    if options.simulate:
        car = FakeCar()
    else:
        from picarx import Picarx
        car = Picarx()
    try:
        asyncio.run(run(options, car))
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
