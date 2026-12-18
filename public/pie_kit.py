"""MicroPython drivers for the classroom kit."""
import machine
from machine import Pin
from time import sleep_ms


class _Lights:
    def __init__(self, pins):
        if len(pins) != self.size or len(set(pins)) != self.size:
            raise ValueError("Zkontroluj počet a pořadí GPIO.")
        self.outputs = [Pin(n, Pin.OUT, value=0) for n in pins]

    def _show(self, bits):
        for i, pin in enumerate(self.outputs):
            pin.value((bits >> i) & 1)


class LedBar(_Lights):
    size = 10

    def level(self, count):
        self._show((1 << max(0, min(10, int(count)))) - 1)

    def bars(self, bits):
        self._show(bits)


class SevenSegment(_Lights):
    size = 8

    def digit(self, n):
        if not 0 <= n <= 9:
            raise ValueError("Číslice musí být 0 až 9.")
        self._show((63, 6, 91, 79, 102, 109, 125, 7, 127, 111)[n])

    def segments(self, bits):
        self._show(bits)


class Shift595:
    def __init__(self, data, clock, latch):
        if len({data, clock, latch}) != 3:
            raise ValueError('Použij tři různé GPIO.')
        self.data = Pin(data, Pin.OUT, value=0)
        self.clock = Pin(clock, Pin.OUT, value=0)
        self.latch = Pin(latch, Pin.OUT, value=0)

    def write_byte(self, n):
        self.latch.off()
        for bit in range(7, -1, -1):
            self.data.value((n >> bit) & 1)
            self.clock.on()
            self.clock.off()
        self.latch.on()


class GroveRange:
    def __init__(self, gp):
        self.gp = gp

    def cm(self):
        if hasattr(machine, 'bridge'):
            return machine.bridge.input('cm'+str(self.gp), 0)
        from time import sleep_us
        pin = Pin(self.gp, Pin.OUT, value=0)
        sleep_us(2)
        pin.on()
        sleep_us(12)
        pin.off()
        pin.init(Pin.IN)
        pulse = machine.time_pulse_us(pin, 1, 30000)
        return round(pulse / 58) if pulse > 0 else 0


class GroveDHT:
    def __init__(self, gp, model):
        self.gp = str(gp)
        if model not in (11, 22):
            raise ValueError("Zvol DHT11 nebo DHT22.")
        if not hasattr(machine, 'bridge'):
            import dht
            self.sensor = (dht.DHT11 if model == 11 else dht.DHT22)(Pin(gp))

    def sample(self):
        if hasattr(machine, 'bridge'):
            self.t = machine.bridge.input('temp'+self.gp, -999)
            self.h = machine.bridge.input('rh'+self.gp, -999)
            if self.t == -999:
                raise OSError("Zkontroluj připojení DHT.")
        else:
            self.sensor.measure()
            self.t = self.sensor.temperature()
            self.h = self.sensor.humidity()

    def celsius(self):
        return self.t

    def relative(self):
        return self.h


class GroveLCD:
    def __init__(self, bus):
        self.bus = bus
        sleep_ms(50)
        for cmd in (0x38, 0x38, 0x38, 0x0C, 1, 6):
            bus.writeto(0x3e, bytes((0x80, cmd)))
            sleep_ms(5)
        for reg, value in ((0, 0), (8, 0xaa), (1, 0x20)):
            bus.writeto(0x62, bytes((reg, value)))
        self.backlight(255, 255, 255)

    def line(self, row, text):
        if row not in (1, 2):
            raise ValueError("Řádek musí být 1 nebo 2.")
        self.bus.writeto(0x3e, bytes((0x80, 0x80 if row == 1 else 0xc0)))
        data = (str(text) + ' ' * 16)[:16]
        self.bus.writeto(0x3e, b'@' + bytes([ord(c) if 32 <= ord(c) <= 126 else 63 for c in data]))

    def backlight(self, r, g, b):
        for reg, value in ((4, r), (3, g), (2, b)):
            self.bus.writeto(0x62, bytes((reg, value)))
