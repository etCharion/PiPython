"""Zkouška knihovny public/pie_pi.py s náhradními vývody, sběrnicí a SPI. Spusť: python pikit_driver.py

Nepotvrzuje funkčnost skutečných součástek, kontroluje jen to, co knihovna posílá a jak čte odpověď.
"""
import os
import sys
import types

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public'))
sys.dont_write_bytecode = True


class Lines(types.ModuleType):
    """Náhrada lgpio. Zapisuje úrovně a na dotaz pošle předem připravenou odpověď čidla."""
    BOTH_EDGES, SET_PULL_UP, SET_PULL_DOWN = 3, 32, 64
    error = type('error', (Exception,), {})

    def __init__(self):
        super().__init__('lgpio')
        self.pull = {n: n < 9 for n in range(28)}
        self.level, self.log, self.mode, self.calls, self.reply, self.pressed = {}, [], {}, {}, None, None

    def gpiochip_open(self, n):
        return 7

    def gpio_claim_output(self, chip, pin, level=0, flags=0):
        if self.mode.get(pin) != 'out':  # na už nastaveném výstupu lgpio úroveň nezmění
            self.level[pin] = level
        self.mode[pin] = 'out'

    def gpio_claim_input(self, chip, pin, flags=0):
        self.mode[pin] = 'in'
        if flags:  # bez příznaku zůstane odpor podle výrobce, GPIO0 až 8 k napájení a ostatní k zemi
            self.pull[pin] = flags == self.SET_PULL_UP

    def gpio_write(self, chip, pin, level):
        assert self.mode[pin] == 'out', pin
        self.level[pin] = level
        self.log.append((pin, level))

    def gpio_read(self, chip, pin):
        row, col = self.pressed or (None, None)
        if pin == col:
            if self.mode.get(row) == 'out':
                return self.level[row]
            assert self.pull[row] == self.pull[col], 'Spojené vývody mají opačné odpory, úroveň je neurčitá.'
        return int(self.pull[pin])

    def callback(self, chip, pin, edges, func):
        self.calls[pin] = func

    def gpio_claim_alert(self, chip, pin, edges, flags=0):
        self.mode[pin] = 'in'
        for level, tick in self.reply or []:
            self.calls[pin](chip, pin, level, tick)


pins = sys.modules['lgpio'] = Lines()
sent = []


class Spi:
    def open(self, bus, device):
        assert (bus, device) == (0, 0)

    def xfer2(self, data):
        sent.append(data)


sys.modules['spidev'] = types.SimpleNamespace(SpiDev=Spi)
import pie_pi


def refuses(call, text):
    try:
        call()
    except (ValueError, OSError, RuntimeError) as e:
        assert text in str(e), e
    else:
        raise AssertionError('Prošlo: ' + text)


# TM1637: bajty se skládají z úrovní DIO při náběhu CLK, devátý takt je potvrzení.
def tm_bytes():
    clk, dio, found, bits = 1, 1, [], None
    for pin, level in pins.log:
        if pin == 24:
            if clk and dio and not level:
                bits = []
            if clk and not dio and level:
                bits = None
            dio = level
        elif pin == 23:
            if level and not clk and bits is not None:
                bits.append(dio)
                if len(bits) == 9:
                    found.append(sum(b << i for i, b in enumerate(bits[:8])))
                    bits = []
            clk = level
    pins.log.clear()
    return found


display = pie_pi.TM1637(clk=23, dio=24)
assert tm_bytes() == [0x40, 0xC0, 0, 0, 0, 0, 0x8F]
display.number(42)
assert tm_bytes() == [0x40, 0xC0, 0, 0, 0x66, 0x5B, 0x8F]
display.numbers(12, 30)
assert tm_bytes() == [0x40, 0xC0, 0x06, 0x5B | 128, 0x4F, 0x3F, 0x8F]
display.write([99], 3)
assert tm_bytes() == [0x40, 0xC0, 0x06, 0x5B | 128, 0x4F, 99, 0x8F]
refuses(lambda: display.write([1, 2], 3), 'čtyři místa')
display.brightness(2)
assert tm_bytes()[-1] == 0x8A
display.scroll('AB', delay=0)
pins.log.clear()
refuses(lambda: display.show('ž'), 'neumí znak')

register = pie_pi.Shift595(data=17, clock=27, latch=22)
pins.log.clear()
register.write_byte(170)
state, out = {17: 0}, []
for pin, level in pins.log:
    if pin == 27 and level:
        out.append(state[17])
    state[pin] = level
assert out == [1, 0, 1, 0, 1, 0, 1, 0] and pins.log[-1] == (22, 1)
refuses(lambda: register.write_byte(300), '0 do 255')

# Ozvěna 45 cm trvá 45 * 58 us.
far = pie_pi.GroveRange(5)
pins.reply = [(1, 1_000_000), (0, 1_000_000 + 45 * 58_000)]
assert far.cm() == 45
pins.reply = []
assert far.cm() == 0


def dht(*data):
    tick, reply = 0, []
    for bit in [1] + [byte >> i & 1 for byte in (*data, sum(data) & 255) for i in range(7, -1, -1)] + [None]:
        reply.append((1, tick))
        if bit is not None:
            high = 70_000 if bit else 26_000
            reply.append((0, tick + high))
            tick += high + 50_000
    return reply


room = pie_pi.GroveDHT(4, 22)
assert pins.mode[4] == 'in' and pins.pull[4]  # v klidu je linka nahoře
refuses(room.celsius, 'sample()')
pins.reply = dht(0x02, 0x26, 0x01, 0x04)
room.sample()
assert (room.celsius(), room.relative()) == (26.0, 55.0)
pins.reply = dht(0x02, 0x26, 0x80, 0x0F)
room.sample()
assert room.celsius() == -1.5
pins.reply = pins.reply[:-6]
pie_pi.sleep, slept = lambda s: None, pie_pi.sleep
refuses(room.sample, 'DHT neodpovídá')
old = pie_pi.GroveDHT(4, 11)
pins.reply = dht(40, 0, 22, 0)
old.sample()
assert (old.celsius(), old.relative()) == (22, 40)
pins.reply = None

motor = pie_pi.Stepper(5, 6, 13, 19)
motor.move_steps(-3, 0.002)
pie_pi.atexit.unregister(motor._rest)  # náhradní vývody pak použije klávesnice
assert motor.position == -3 and [pins.level[n] for n in (5, 6, 13, 19)] == [0, 0, 0, 0]
refuses(lambda: motor.move_steps(1, 0.001), '0.002')

strip = pie_pi.Strip8()
strip.paint(0, 255, 0, 1)
frame = sent[-1][90:-90]
assert len(frame) == 72
bits = ''.join(format(b, '08b') for b in frame)
assert bits[:72] == '100' * 8 + '110' * 8 + '100' * 7 + '110' and set(bits[72:][i:i + 3] for i in range(0, 504, 3)) == {'100'}

keys = pie_pi.Keypad4(5, 6, 13, 19, 12, 16, 20, 21)
assert keys.read_key() == ''
pins.pressed = (6, 16)
assert keys.read_key() == '5'
pins.pressed = (19, 21)
assert keys.read_key() == 'D'
assert all(pins.mode[n] == 'in' for n in (5, 6, 13, 19))
refuses(lambda: pie_pi.Keypad4(5, 5, 13, 19, 12, 16, 20, 21), 'osm různých')


class Bus(pie_pi._Bus):
    """Sběrnice s registry jednotlivých zařízení."""

    def __init__(self):
        import threading
        self._lock, self.wrote, self.answers, self.chosen = threading.RLock(), [], {}, {}

    def writeto(self, address, data):
        data = bytes(data)
        self.wrote.append((address, data))
        self.chosen[address] = data
        return len(data)

    def readfrom(self, address, count):
        return self.answers[address](self.chosen[address], count)


bus = pie_pi._shared = Bus()


def crc(pair):
    c = 255
    for n in pair:
        c ^= n
        for _ in range(8):
            c = (c << 1 ^ (0x31 if c & 128 else 0)) & 255
    return bytes(pair) + bytes((c,))


def word(n):
    return crc((n >> 8, n & 255))


bus.answers[0x44] = lambda asked, n: word(round((22 + 45) * 65535 / 175)) + word(round(0.4 * 65535))
climate = pie_pi.SHT31(address=0x44)
assert (climate.temperature(), climate.humidity()) == (22.0, 40.0)
bus.answers[0x23] = lambda asked, n: (420).to_bytes(2, 'big')
assert pie_pi.BH1750(address=0x23).lux() == 350.0
axes = {0x0F: b'\x33', 0xA8: (0).to_bytes(2, 'little'), 0xAC: (1000 << 4).to_bytes(2, 'little')}
bus.answers[0x18] = lambda asked, n: axes[asked[0]][:n]
tilt = pie_pi.LIS3DH(address=0x18)
assert (tilt.accel_x(), tilt.accel_z()) == (0.0, 1.0)

# Příklad výpočtu z katalogového listu Bosch: 25,08 °C a 1006,53 hPa.
from struct import pack
cal = pack('<HhhHhhhhhhhh', 27504, 26435, -1000, 36477, -10685, 3024, 2855, 140, -7, 15500, -14600, 6000)
raw_t, raw_p = 519888, 415148
measured = bytes((raw_p >> 12, raw_p >> 4 & 255, (raw_p & 15) << 4, raw_t >> 12, raw_t >> 4 & 255, (raw_t & 15) << 4, 0x68, 0))
memory = {0xD0: b'\x60', 0x88: cal, 0xA1: b'\x4b', 0xE1: pack('<hBbBbb', 362, 0, 20, 4, 3, 30), 0xF7: measured}
bus.answers[0x76] = lambda asked, n: memory[asked[0]][:n]
weather = pie_pi.BME280(address=0x76)
assert abs(weather.air_temperature() - 25.1) < 0.05 and abs(weather.pressure() - 1006.5) < 0.1, weather._measure()
assert 0 <= weather.air_humidity() <= 100

bus.wrote.clear()
lcd = pie_pi.GroveLCD()
lcd.line(2, 'Ahoj ž')
assert bus.wrote[-2:] == [(0x3E, b'\x80\xc0'), (0x3E, b'@Ahoj ?          ')]
lcd.backlight(1, 2, 3)
assert bus.wrote[-3:] == [(0x62, b'\x04\x01'), (0x62, b'\x03\x02'), (0x62, b'\x02\x03')]

try:
    import PIL
except ImportError:
    print('OLED přeskočeno, chybí Pillow.')
else:
    screen = pie_pi.Oled128()
    bus.wrote.clear()
    screen.dot(5, 9)
    data = b''.join(d[1:] for a, d in bus.wrote if d[:1] == b'@')
    # Bod přenese jen svůj bajt, ne celý obraz.
    assert data == b'\x02' and bus.wrote[0] == (0x3C, bytes((0, 33, 5, 5, 34, 1, 1)))
    bus.wrote.clear()
    screen.draw_text('Ahoj', 0, 0)
    data = b''.join(d[1:] for a, d in bus.wrote if d[:1] == b'@')
    assert len(data) == 1024 and data[128 + 5] & 2
    screen.erase()

# Hledání adres: zařízení potvrdí prázdný zápis, obsazenou adresu odmítne jádro.
def ioctl(file, request, value):
    if request == 0x0703:
        ioctl.chosen = value
        if value == 0x68:
            raise OSError(16, 'busy')
    else:
        assert request == 0x0720 and value[:2] == b'\0\0' and len(value) in (12, 16)
        if ioctl.chosen not in (0x23, 0x44):
            raise OSError(121, 'nic')


real_fcntl, sys.modules['fcntl'] = sys.modules.get('fcntl'), types.SimpleNamespace(ioctl=ioctl)
bus._file = 3
assert pie_pi.i2c_scan() == [0x23, 0x44, 0x68]
sys.modules['fcntl'] = real_fcntl

import pie_vl53  # musí jít načíst i mimo MicroPython
assert pie_vl53.ticks_diff(pie_vl53.ticks_ms(), 0) >= 0
pie_pi._shared = None
refuses(pie_pi.SHT31, 'I2C není zapnutá' if os.name == 'nt' or not os.path.exists('/dev/i2c-1') else '')
print('Knihovna pie_pi.py v pořádku.')
