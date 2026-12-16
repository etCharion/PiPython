"""b(M)acke the Pie · spolupracující úlohy pro MicroPython, verze 1."""
import asyncio

_jobs = []
_pending = False


def schedule(action):
    _jobs.append((action, ()))


async def _repeat(ms, action):
    while True:
        await asyncio.sleep_ms(ms)
        await action()


def every(ms, action):
    if not isinstance(ms, int) or ms <= 0:
        raise ValueError("Interval musí být celé kladné číslo v ms.")
    _jobs.append((_repeat, (ms, action)))


async def _watch(pin, level, action):
    previous = pin.value()
    while True:
        await asyncio.sleep_ms(10)
        value = pin.value()
        if value != previous:
            await asyncio.sleep_ms(20)
            if value == pin.value():
                previous = value
                if value == level:
                    await action()


def on_press(pin, action, active=0):
    _jobs.append((_watch, (pin, active, action)))


def on_release(pin, action, active=0):
    _jobs.append((_watch, (pin, 1 - active, action)))


async def _main():
    global _pending
    _pending = False
    jobs = [fn(*args) for fn, args in _jobs]
    _jobs.clear()
    await asyncio.gather(*jobs)


def run_events():
    global _pending
    if not _jobs:
        raise ValueError("Nejprve přidej událost nebo naplánuj úlohu.")
    if hasattr(asyncio, "run"):
        asyncio.run(_main())
    else:
        # WebAssembly spustí hlavní korutinu přes runPythonAsync.
        _pending = True
