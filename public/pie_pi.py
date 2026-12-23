"""b(M)acke the Pi · součástky pro Raspberry Pi 4, které neumí knihovna gpiozero.

Aplikace pošle tento soubor do Raspberry Pi spolu s programem. Vývody ovládá knihovna
lgpio, displeje a čidla používají sběrnici I2C 1 (GPIO2 a GPIO3) a pásek rozhraní SPI.
"""
import atexit
import errno
import os
import struct
import threading
from time import monotonic, sleep

import pie_i2c

_chip = None


def _gpio():
    """Knihovna lgpio a otevřený řadič vývodů."""
    global _chip
    try:
        import lgpio
    except ImportError:
        raise OSError('Na Raspberry Pi chybí knihovna lgpio. Nainstaluj ji příkazem sudo apt install python3-lgpio.') from None
    if _chip is None:
        _chip = lgpio.gpiochip_open(0)
    return lgpio, _chip


def _claim(call, pin, *args):
    lgpio, chip = _gpio()
    try:
        getattr(lgpio, call)(chip, pin, *args)
    except lgpio.error as e:
        raise OSError('GPIO%s nejde použít, možná ho už drží jiná součástka nebo program. (%s)' % (pin, e)) from None


class _Out:
    def __init__(self, pin, value=0):
        self.pin = pin
        self.lib, self.chip = _gpio()
        _claim('gpio_claim_output', pin, value)

    def set(self, value):
        self.lib.gpio_write(self.chip, self.pin, 1 if value else 0)


def _different(pins, count, text):
    if len(pins) != count or len(set(pins)) != count:
        raise ValueError(text)


def _whole(value, low, high, text):
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(text)
    return value


class TM1637:
    SEGMENTS = dict(zip('0123456789abcdefghijklmnopqrstuvwxyz -*',
        b'\x3F\x06\x5B\x4F\x66\x6D\x7D\x07\x7F\x6F\x77\x7C\x39\x5E\x79\x71\x3D\x76\x06\x1E\x76\x38\x55\x54\x3F\x73\x67\x50\x6D\x78\x3E\x1C\x2A\x76\x6E\x5B\x00\x40\x63'))

    def __init__(self, clk, dio, brightness=7):
        _different((clk, dio), 2, 'CLK a DIO potřebují dva různé vývody.')
        self._clk, self._dio = _Out(clk, 1), _Out(dio, 1)
        self._data = [0, 0, 0, 0]
        self.brightness(brightness)

    def write(self, segments, pos=0):
        codes = list(segments)
        _whole(pos, 0, 3, 'Displej má pozice 0 až 3.')
        if pos + len(codes) > 4:
            raise ValueError('Displej má jen čtyři místa.')
        for n in codes:
            _whole(n, 0, 255, 'Úseky popisuje číslo od 0 do 255.')
        self._data[pos:pos + len(codes)] = codes
        self._show()

    def _send(self, *data):
        self._dio.set(0)
        for byte in data:
            for bit in range(9):  # devátý takt je potvrzení displeje
                self._clk.set(0)
                sleep(0.00001)
                self._dio.set(byte >> bit & 1 if bit < 8 else 0)
                sleep(0.00001)
                self._clk.set(1)
                sleep(0.00001)
        self._clk.set(0)
        self._dio.set(0)
        sleep(0.00001)
        self._clk.set(1)
        sleep(0.00001)
        self._dio.set(1)
        sleep(0.00001)

    def _show(self):
        self._send(0x40)
        self._send(0xC0, *self._data)
        self._send(0x88 | self._bright)

    def brightness(self, value=None):
        if value is None:
            return self._bright
        self._bright = _whole(value, 0, 7, 'Jas displeje je od 0 do 7.')
        self._show()

    def _codes(self, text):
        text = str(text)
        for c in text:
            if c.lower() not in self.SEGMENTS:
                raise ValueError('Displej neumí znak ' + c + '. Použij číslice, písmena bez háčků a čárek, mezeru nebo pomlčku.')
        return [self.SEGMENTS[c.lower()] for c in text]

    def show(self, text, colon=False):
        self._data = (self._codes(text)[:4] + [0] * 4)[:4]
        if colon:
            self._data[1] |= 128
        self._show()

    def number(self, n):
        self.show('{0: >4d}'.format(max(-999, min(n, 9999))))

    def numbers(self, a, b, colon=True):
        self.show('{0:0>2d}{1:0>2d}'.format(max(-9, min(a, 99)), max(-9, min(b, 99))), colon)

    def scroll(self, text, delay=0.25):
        codes = [0] * 4 + self._codes(text) + [0] * 4
        for i in range(len(codes) - 3):
            self._data = codes[i:i + 4]
            self._show()
            sleep(delay)


class Shift595:
    def __init__(self, data, clock, latch):
        _different((data, clock, latch), 3, 'Použij tři různé vývody GPIO.')
        self._data, self._clock, self._latch = _Out(data), _Out(clock), _Out(latch)

    def write_byte(self, n):
        _whole(n, 0, 255, 'Registr má osm bitů. Zadej číslo od 0 do 255.')
        self._latch.set(0)
        for bit in range(7, -1, -1):
            self._data.set(n >> bit & 1)
            self._clock.set(1)
            self._clock.set(0)
        self._latch.set(1)


class _Edges:
    """Časy změn na jednom vývodu. Zapisuje je jádro, takže je Python nezdrží."""

    def __init__(self, pin, pull):
        self.pin = pin
        self.lib, self.chip = _gpio()
        self.pull = getattr(self.lib, pull)
        self.seen = []
        _claim('gpio_claim_input', pin, self.pull)  # v klidu vývod čidlo neovlivňuje
        self.watch = self.lib.callback(self.chip, pin, self.lib.BOTH_EDGES, self._edge)

    def _edge(self, chip, pin, level, tick):
        self.seen.append((level, tick))

    def ask(self, level, seconds):
        """Pošle do čidla pulz a hned začne poslouchat odpověď."""
        _claim('gpio_claim_output', self.pin, 1 - level)
        self.lib.gpio_write(self.chip, self.pin, 1 - level)
        sleep(0.00001)
        self.lib.gpio_write(self.chip, self.pin, level)
        sleep(seconds)
        self.seen = []
        if level:
            self.lib.gpio_write(self.chip, self.pin, 0)
        self.lib.gpio_claim_alert(self.chip, self.pin, self.lib.BOTH_EDGES, self.pull)


class GroveRange:
    def __init__(self, gp):
        self._line = _Edges(gp, 'SET_PULL_DOWN')

    def cm(self):
        self._line.ask(1, 0.00001)
        end = monotonic() + 0.05
        while monotonic() < end:
            seen = list(self._line.seen)
            start = next((t for level, t in seen if level == 1), None)
            stop = next((t for level, t in seen if level == 0 and start is not None and t > start), None)
            if stop is not None:
                sleep(0.01)  # doznění ozvěny
                distance = round((stop - start) / 58000)
                return distance if distance <= 400 else 0
            sleep(0.001)
        return 0


class GroveDHT:
    def __init__(self, gp, model):
        if model not in (11, 22):
            raise ValueError('Zvol DHT11 nebo DHT22.')
        self._model = model
        self._line = _Edges(gp, 'SET_PULL_UP')
        self._t = self._h = None

    def _read(self):
        self._line.ask(0, 0.018 if self._model == 11 else 0.002)
        sleep(0.03)
        # Bit je dlouhý 76 us (nula) nebo 120 us (jednička) od náběhu k náběhu.
        rises = [t for level, t in list(self._line.seen) if level == 1]
        bits = [1 if b - a > 100000 else 0 for a, b in zip(rises, rises[1:])][-40:]
        if len(bits) < 40:
            return False
        data = [int(''.join(map(str, bits[i:i + 8])), 2) for i in range(0, 40, 8)]
        if sum(data[:4]) & 255 != data[4] or not any(data):
            return False
        if self._model == 11:
            self._h = data[0]
            self._t = -(data[2]) if data[3] & 128 else data[2]
        else:
            self._h = (data[0] << 8 | data[1]) / 10
            self._t = ((data[2] & 127) << 8 | data[3]) / 10 * (-1 if data[2] & 128 else 1)
        return True

    def sample(self):
        for again in range(3):
            if again:
                sleep(2)
            if self._read():
                return
        raise OSError('Čidlo DHT neodpovídá. Zkontroluj napájení, signální vodič a typ čidla.')

    def _last(self, value):
        if value is None:
            raise RuntimeError('Nejdřív změř teplotu a vlhkost příkazem sample().')
        return value

    def celsius(self):
        return self._last(self._t)

    def relative(self):
        return self._last(self._h)


class Stepper:
    def __init__(self, *pins):
        _different(pins, 4, 'Krokový motor potřebuje čtyři různé vývody, IN1 až IN4.')
        self._coils = [_Out(n) for n in pins]
        self.position = 0
        atexit.register(self._rest)

    def _rest(self):
        for coil in self._coils:
            coil.set(0)

    def move_steps(self, count, delay=0.002):
        if delay < 0.002:
            raise ValueError('Mezi půlkroky nech aspoň 0.002 s.')
        way = 1 if count > 0 else -1
        try:
            for _ in range(abs(int(count))):
                self.position += way
                bits = (1, 3, 2, 6, 4, 12, 8, 9)[self.position % 8]
                for i, coil in enumerate(self._coils):
                    coil.set(bits >> i & 1)
                sleep(delay)
        finally:
            self._rest()


class Strip8:
    """Každý bit pásku tvoří tři bity SPI při 2,4 MHz, tedy 100 pro nulu a 110 pro jedničku."""

    def __init__(self):
        try:
            import spidev
        except ImportError:
            raise OSError('Na Raspberry Pi chybí knihovna spidev. Nainstaluj ji příkazem sudo apt install python3-spidev.') from None
        self._spi = spidev.SpiDev()
        try:
            self._spi.open(0, 0)
        except OSError:
            raise OSError('Rozhraní SPI není zapnuté. Zapni ho v terminálu příkazem sudo raspi-config nonint do_spi 0.') from None
        self._spi.max_speed_hz = 2400000
        self._spi.mode = 0
        self._leds = [(0, 0, 0)] * 8
        self._show()

    def _show(self):
        bits = ''.join('110' if byte >> i & 1 else '100' for r, g, b in self._leds for byte in (g, r, b) for i in range(7, -1, -1))
        data = [int(bits[i:i + 8], 2) for i in range(0, len(bits), 8)]
        self._spi.xfer2([0] * 90 + data + [0] * 90)

    def paint(self, index, r, g, b):
        _whole(index, 0, 7, 'LED mají čísla 0 až 7.')
        for c in (r, g, b):
            _whole(c, 0, 255, 'Složky barvy jsou od 0 do 255.')
        self._leds[index] = (r, g, b)
        self._show()


class Keypad4:
    KEYS = '123A456B789C*0#D'

    def __init__(self, *pins):
        _different(pins, 8, 'Klávesnice potřebuje osm různých vývodů, čtyři řádky a čtyři sloupce.')
        self.lib, self.chip = _gpio()
        self._rows, self._cols = pins[:4], pins[4:]
        # Řádky potřebují stejný klidový stav jako sloupce, některé GPIO mají po zapnutí odpor k zemi.
        for n in self._rows + self._cols:
            _claim('gpio_claim_input', n, self.lib.SET_PULL_UP)

    def read_key(self):
        for i, row in enumerate(self._rows):
            self.lib.gpio_claim_output(self.chip, row, 0)
            try:
                sleep(0.001)
                for j, col in enumerate(self._cols):
                    if not self.lib.gpio_read(self.chip, col):
                        return self.KEYS[i * 4 + j]
            finally:
                self.lib.gpio_claim_input(self.chip, row, self.lib.SET_PULL_UP)
        return ''


class _Bus:
    """Sběrnice I2C s metodami jako v MicroPythonu, aby šly použít stejné ovladače čidel."""

    def __init__(self, path='/dev/i2c-1'):
        self._lock = threading.RLock()
        try:
            self._file = os.open(path, os.O_RDWR)
        except OSError:
            raise OSError('Sběrnice I2C není zapnutá. Zapni ji v terminálu příkazem sudo raspi-config nonint do_i2c 0.') from None

    def _do(self, address, work):
        import fcntl
        with self._lock:
            try:
                fcntl.ioctl(self._file, 0x0703, address)  # I2C_SLAVE
                return work()
            except OSError:
                raise OSError('I2C: na adrese %s nic neodpovídá. Zkontroluj napájení, SDA, SCL a adresu.' % hex(address)) from None

    def writeto(self, address, data):
        return self._do(address, lambda: os.write(self._file, bytes(data)))

    def readfrom(self, address, count):
        return self._do(address, lambda: os.read(self._file, count))

    def readfrom_into(self, address, target):
        target[:] = self.readfrom(address, len(target))

    def readfrom_mem(self, address, register, count):
        with self._lock:
            self.writeto(address, (register,))
            return self.readfrom(address, count)

    def writeto_mem(self, address, register, data):
        self.writeto(address, bytes((register,)) + bytes(data))


    def scan(self):
        """Osloví každou adresu prázdným zápisem, stejně jako příkaz i2cdetect."""
        import fcntl
        found = []
        with self._lock:
            for address in range(0x08, 0x78):
                try:
                    fcntl.ioctl(self._file, 0x0703, address)  # I2C_SLAVE
                    fcntl.ioctl(self._file, 0x0720, struct.pack('BBIP', 0, 0, 0, 0))  # I2C_SMBUS, prázdný zápis
                except OSError as e:
                    if e.errno != errno.EBUSY:  # obsazenou adresu používá jádro, zařízení na ní je
                        continue
                found.append(address)
        return found


_shared = None


def _bus():
    global _shared
    if _shared is None:
        _shared = _Bus()
    return _shared


def i2c_scan():
    """Seznam adres všech zařízení na sběrnici I2C."""
    return _bus().scan()


class SHT31(pie_i2c.SHT31):
    def __init__(self, address=0x44):
        super().__init__(_bus(), address)
        self.measure()


class BH1750(pie_i2c.BH1750):
    def __init__(self, address=0x23):
        super().__init__(_bus(), address)
        self.lux()


class BME280(pie_i2c.BME280):
    def __init__(self, address=0x76):
        super().__init__(_bus(), address)


class LIS3DH(pie_i2c.LIS3DH):
    def __init__(self, address=0x18):
        super().__init__(_bus(), address)


class VL53L0X(pie_i2c.VL53L0X):
    def __init__(self, address=0x29):
        super().__init__(_bus(), address)


def _plain(text):
    return ''.join(c if ' ' <= c <= '~' else '?' for c in str(text))


class GroveLCD:
    def __init__(self):
        self._bus = _bus()
        sleep(0.05)
        for command in (0x38, 0x38, 0x38, 0x0C, 1, 6):
            self._bus.writeto(0x3E, (0x80, command))
            sleep(0.005)
        for register, value in ((0, 0), (8, 0xAA), (1, 0x20)):
            self._bus.writeto(0x62, (register, value))
        self.backlight(255, 255, 255)

    def line(self, row, text):
        if row not in (1, 2):
            raise ValueError('Řádek musí být 1 nebo 2.')
        self._bus.writeto(0x3E, (0x80, 0x80 if row == 1 else 0xC0))
        self._bus.writeto(0x3E, b'@' + (_plain(text) + ' ' * 16)[:16].encode())

    def backlight(self, r, g, b):
        for c in (r, g, b):
            _whole(c, 0, 255, 'Složky barvy jsou od 0 do 255.')
        for register, value in ((4, r), (3, g), (2, b)):
            self._bus.writeto(0x62, (register, value))


class Oled128:
    def __init__(self):
        try:
            from PIL import Image, ImageDraw, ImageFont
        except ImportError:
            raise OSError('Na Raspberry Pi chybí knihovna pro kreslení. Nainstaluj ji příkazem sudo apt install python3-pil.') from None
        self._bus = _bus()
        self._picture = Image.new('1', (128, 64))
        self._draw = ImageDraw.Draw(self._picture)
        self._font = ImageFont.load_default()
        self._command(174, 213, 128, 168, 63, 211, 0, 64, 141, 20, 32, 0, 161, 200, 218, 18, 129, 127, 217, 241, 219, 64, 164, 166, 175)
        self.erase()

    def _command(self, *data):
        self._bus.writeto(0x3C, (0,) + data)

    def _show(self, columns=(0, 127), pages=(0, 7)):
        dots = self._picture.load()
        data = bytes(sum(1 << bit for bit in range(8) if dots[x, page * 8 + bit])
                     for page in range(pages[0], pages[1] + 1) for x in range(columns[0], columns[1] + 1))
        self._command(33, *columns, 34, *pages)
        for i in range(0, len(data), 32):
            self._bus.writeto(0x3C, b'@' + data[i:i + 32])

    def erase(self):
        self._draw.rectangle((0, 0, 127, 63), fill=0)
        self._show()

    def draw_text(self, text, x, y):
        self._draw.text((x, y), _plain(text), fill=1, font=self._font)
        self._show()

    def dot(self, x, y):
        if 0 <= x < 128 and 0 <= y < 64:
            self._draw.point((x, y), fill=1)
            self._show((x, x), (y // 8, y // 8))
