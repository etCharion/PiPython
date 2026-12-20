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


_sim = getattr(machine, 'bridge', None)


class Stepper:
    def __init__(self, pins):
        if len(pins) != 4 or len(set(pins)) != 4:
            raise ValueError("Použij čtyři různá GPIO.")
        self.signal = pins[0]
        self.outputs = [Pin(n, Pin.OUT, value=0) for n in pins]
        self.position = 0

    def move_steps(self, count, delay):
        if delay < 2:
            raise ValueError("Mezi půlkroky nech alespoň 2 ms.")
        direction = 1 if count > 0 else -1
        left = abs(int(count))
        try:
            while left:
                # Batch only virtual steps to keep the browser responsive.
                n = min(left, max(1, 25 // delay)) if _sim else 1
                self.position += n * direction
                if _sim:
                    _sim.output(self.signal, 'steps', self.position)
                else:
                    bits = (1, 3, 2, 6, 4, 12, 8, 9)[self.position % 8]
                    for i, pin in enumerate(self.outputs):
                        pin.value((bits >> i) & 1)
                sleep_ms(n * delay)
                left -= n
        finally:
            for pin in self.outputs:
                pin.off()


class Strip8:
    def __init__(self, pin):
        self.pin = pin
        if not _sim:
            from neopixel import NeoPixel
            self.leds = NeoPixel(Pin(pin, Pin.OUT), 8)
            self.leds.write()

    def paint(self, index, r, g, b):
        if not 0 <= index < 8 or not all(0 <= c <= 255 for c in (r, g, b)):
            raise ValueError("LED 0 až 7, barvy 0 až 255.")
        if _sim:
            _sim.output(self.pin, 'rgb' + str(index), (r << 16) | (g << 8) | b)
        else:
            self.leds[index] = (r, g, b)
            self.leds.write()


class Keypad4:
    def __init__(self, pins):
        if len(pins) != 8 or len(set(pins)) != 8:
            raise ValueError("Použij osm různých GPIO.")
        self.keys = '123A456B789C*0#D'
        self.id = 'key:' + ':'.join(str(p) for p in pins)
        self.rows = [Pin(n, Pin.IN) for n in pins[:4]]
        self.cols = [Pin(n, Pin.IN, Pin.PULL_UP) for n in pins[4:]]

    def read_key(self):
        if _sim:
            n = _sim.input(self.id, 0)
            return self.keys[n-1] if n else ''
        for i, row in enumerate(self.rows):
            row.init(Pin.OUT, value=0)
            try:
                sleep_ms(1)
                for j, col in enumerate(self.cols):
                    if not col.value():
                        return self.keys[i*4+j]
            finally:
                row.init(Pin.IN)
        return ''


class Oled128:
    def __init__(self, bus):
        self.bus = bus
        if 60 not in bus.scan():
            raise OSError("OLED na adrese 0x3C nenalezen.")
        if _sim:
            self.id = 'oled:%d:%d' % (bus.sda, bus.scl)
        else:
            import framebuf
            self.data = bytearray(1025)
            self.data[0] = 64
            self.fb = framebuf.FrameBuffer(memoryview(self.data)[1:], 128, 64, framebuf.MONO_VLSB)
            self.command([174, 213, 128, 168, 63, 211, 0, 64, 141, 20, 32, 0, 161, 200,
                          218, 18, 129, 127, 217, 241, 219, 64, 164, 166, 175])
        self.erase()

    def command(self, data):
        self.bus.writeto(60, bytes([0] + data))

    def show(self):
        self.command([33, 0, 127, 34, 0, 7])
        self.bus.writeto(60, self.data)

    def erase(self):
        if _sim:
            _sim.output(self.id, 'erase', 1)
        else:
            self.fb.fill(0)
            self.show()

    def draw_text(self, text, x, y):
        if _sim:
            _sim.output(self.id, 'text:%d:%d' % (x, y), str(text))
        else:
            self.fb.text(str(text), x, y)
            self.show()

    def dot(self, x, y):
        if not (0 <= x < 128 and 0 <= y < 64):
            return
        if _sim:
            _sim.output(self.id, 'dot:%d:%d' % (x, y), 1)
        else:
            self.fb.pixel(x, y, 1)
            self.show()
