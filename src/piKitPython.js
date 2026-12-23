import { channelPin } from './piBoard'
import { sensors } from './sensors'
// Simulation of the converter, the displays and the sensors of a Raspberry Pi 4. It runs after
// gpioPython.js in the same space. The library for the real board is public/pie_pi.py.
const i2c = Object.values(sensors).map(s => `
class ${s.model}(_Sensor):
    _model = '${s.model}'
    _known = (${s.addresses.join(', ')},)
    def __init__(self, address=${s.addresses[0]}): super().__init__(address)
${s.channels.map((c, i) => `    def _t_${c.method}(self): return (yield from self._measure(${i ? s.model === 'SHT31' ? 'True' : `'${c.method}'` : 'False'}))
    def ${c.method}(self): return _run(self._t_${c.method}())`).join('\n')}`).join('\n')
const addresses = [60, 62, 98, ...Object.values(sensors).flatMap(s => s.addresses)].sort((a, b) => a - b)
// 7seg.txt of gpiozero: digits, then the letters that seven segments can show.
const segmentFont = Object.entries({ ' ': '', 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', A: 'abcefg', B: 'cdefg', C: 'adef', D: 'bcdeg', E: 'adefg', F: 'aefg', G: 'acdef', H: 'bcefg', I: 'ef', J: 'bcd', L: 'def', N: 'abcef', O: 'cdeg', P: 'abefg', Q: 'abcfg', R: 'eg', S: 'acdfg', T: 'defg', U: 'bcdef', Y: 'bcdfg' })
  .map(([sign, on]) => [sign, [...on].reduce((sum, c) => sum + (1 << 'abcdefg'.indexOf(c)), 0)]).sort((a, b) => a[0] < b[0] ? -1 : 1)
export const piKitSetup = `
# Several parts share the pins of one bus, a part of its own must not sit on them.
def _share(kind, *pins):
    for n in pins:
        if _gpio_taken.get(n, kind) != kind: raise RuntimeError('GPIO' + str(n) + ' už používá jiná součástka programu.')
    for n in pins: _gpio_taken[n] = kind
class MCP3008(_Device):
    def __init__(self, channel=0, differential=False, max_voltage=3.3, pin_factory=None, **spi_args):
        if differential: raise ValueError('Rozdíl dvou kanálů simulace neumí. Měř každý kanál zvlášť, nebo to vyzkoušej na Raspberry Pi.')
        usual = {'port':0, 'device':0, 'select_pin':8, 'miso_pin':9, 'mosi_pin':10, 'clock_pin':11}
        if any([usual.get(k) != v for k, v in spi_args.items()]): raise ValueError('Simulace zná převodník jen na GPIO8 až GPIO11.')
        if isinstance(channel, bool) or not isinstance(channel, int) or not 0 <= channel <= 7: raise ValueError('Převodník MCP3008 má kanály 0 až 7.')
        super().__init__()
        _share('MCP3008', 7, 8, 9, 10, 11)
        self.differential = False
        self.channel = channel
        self.max_voltage = max_voltage
    raw_value = property(lambda self: min(1023, bridge.input(${channelPin} + self.channel, 0) >> 6))
    value = property(lambda self: (2 * self.raw_value + 1) / 2047)
    voltage = property(lambda self: self.value * self.max_voltage)
    def __repr__(self): return '<gpiozero.MCP3008 na CH' + str(self.channel) + '>'
class _Group(_Device):
    _driven = True
    def __init__(self, pins, pwm, active_high, start=False):
        super().__init__()
        kind = PWMLED if pwm else LED
        self._leds = tuple([kind(p, active_high, start) for p in pins])
        self._pins = [led._pins[0] for led in self._leds]
        self._pwm = pwm
    leds = property(lambda self: self._leds)
    active_high = property(lambda self: self._leds[0].active_high)
    is_active = property(lambda self: any(self.value))
    is_lit = is_active
    def on(self):
        for led in self._leds: led.on()
    def off(self):
        for led in self._leds: led.off()
    def toggle(self):
        for led in self._leds: led.toggle()
    def __len__(self): return len(self._leds)
    def __iter__(self): return iter(self._leds)
    def __getitem__(self, i): return self._leds[i]
    def close(self):
        for led in self._leds: led.close()
        super().close()
class LEDBarGraph(_Group):
    def __init__(self, *pins, pwm=False, active_high=True, initial_value=0.0, pin_factory=None):
        if not pins: raise ValueError('LED sloupec potřebuje čísla vývodů GPIO.')
        super().__init__(pins, pwm, active_high)
        self._put(initial_value)
    def _get(self):
        total = sum([led.value for led in self._leds])
        return (-total if self._leds[0].value < self._leds[-1].value else total) / len(self)
    def _put(self, v):
        if not isinstance(v, (int, float)): raise TypeError("can't convert " + type(v).__name__ + " to float")
        count = len(self)
        if not -1 <= v <= 1: raise ValueError('LED sloupec má ' + str(count) + ' dílků. Počet zadej od 0 do ' + str(count) + ', hodnotu od 0 do 1.')
        leds = self._leds if v >= 0 else list(reversed(self._leds))
        v = abs(v)
        for i, led in enumerate(leds): led.value = min(1, max(0, count * v - i)) if self._pwm else v >= (i + 1) / count
    value = property(lambda self: self._get(), lambda self, v: self._put(v))
    def _lit(self):
        lit = self._get() * len(self)
        return lit if self._pwm else int(lit)
    def _count(self, n):
        if not isinstance(n, (int, float)): raise TypeError("can't convert " + type(n).__name__ + " to float")
        self._put(n / len(self))
    lit_count = property(lambda self: self._lit(), lambda self, n: self._count(n))
# The signs that the original library knows, in the same order. The bits are the segments a to g.
_digits = ${JSON.stringify(segmentFont)}
class LEDCharDisplay(_Group):
    def __init__(self, *pins, dp=None, font=None, pwm=False, active_high=True, initial_value=' ', pin_factory=None):
        if len(pins) != 7: raise ValueError('Sedmisegment potřebuje sedm vývodů pro úseky a až g, tečka je dp.')
        super().__init__(list(pins) + ([dp] if dp is not None else []), pwm, active_high, 0 if pwm else None)
        self._dot = dp is not None
        self.font = font if font is not None else dict([(c, tuple([n >> i & 1 for i in range(7)])) for c, n in _digits])
        for name, led in zip('abcdefg', self._leds): setattr(self, name, led)
        if self._dot: self.dp = self._leds[7]
        if initial_value is not None: self._put(initial_value)
    def _get(self):
        state = tuple([led.value for led in self._leds])
        found = [c for c, look in self.font.items() if tuple(look) == state[:7]]
        for c in [c for c, _ in _digits] + found:
            if c in found: return c + '.' if self._dot and state[7] else c
    def _put(self, v):
        dot = 0
        if self._dot and len(v) > 1 and v.endswith('.'):
            v = v[:-1]
            dot = 1
        look = tuple(self.font[v]) + ((dot,) if self._dot else ())
        for led, on in zip(self._leds, look): led.value = on
    value = property(lambda self: self._get(), lambda self, v: self._put(v))
_module('gpiozero', MCP3008=MCP3008, LEDBarGraph=LEDBarGraph, LEDCharDisplay=LEDCharDisplay)

# The library pie_pi
def _whole(n):
    if not isinstance(n, int): raise TypeError("can't convert " + type(n).__name__ + " to int")
    return n
_signs = {0:' ', 64:'-', 63:'0', 6:'1', 91:'2', 79:'3', 102:'4', 109:'5', 125:'6', 7:'7', 127:'8', 111:'9', 119:'A', 124:'b', 57:'C', 94:'d', 121:'E', 113:'F', 118:'H', 30:'J', 56:'L', 84:'n', 115:'P', 80:'r', 120:'t', 62:'U', 110:'y', 99:'°'}
class TM1637(_Device):
    def __init__(self, clk, dio, brightness=7):
        super().__init__(clk, dio)
        self._cells = [' '] * 4
        self._colon = False
        self.brightness(brightness)
    def brightness(self, value=None):
        if value is None: return self._bright
        if not 0 <= _whole(value) <= 7: raise ValueError('Jas displeje je od 0 do 7.')
        self._bright = value
        bridge.output(self._pins[0], 'brightness', value)
    def _write(self, text, colon=False):
        self._cells = list((text + '    ')[:4])
        self._colon = colon
        bridge.output(self._pins[0], 'text', text[:2] + ':' + text[2:4] if colon and len(text) > 1 else text[:4])
    def write(self, segments, pos=0):
        codes = [_whole(n) for n in segments]
        if not 0 <= _whole(pos) <= 3: raise ValueError('Displej má pozice 0 až 3.')
        if pos + len(codes) > 4: raise ValueError('Displej má jen čtyři místa.')
        if not all([0 <= n <= 255 for n in codes]): raise ValueError('Úseky popisuje číslo od 0 do 255.')
        for i, n in enumerate(codes):
            self._cells[pos + i] = _signs.get(n & 127, '-')
            if pos + i == 1: self._colon = n > 127
        self._write(''.join(self._cells), self._colon)
    def _check(self, text):
        text = str(text)
        for c in text:
            if not (c in ' -*' or '0' <= c <= '9' or 'a' <= c.lower() <= 'z'): raise ValueError('Displej neumí znak ' + c + '. Použij číslice, písmena bez háčků a čárek, mezeru nebo pomlčku.')
        return text
    def show(self, text, colon=False):
        self._write(self._check(text), colon)
    def number(self, n): self.show('{0: >4d}'.format(max(-999, min(_whole(n), 9999))))
    def numbers(self, a, b, colon=True): self.show('{0:0>2d}{1:0>2d}'.format(max(-9, min(_whole(a), 99)), max(-9, min(_whole(b), 99))), colon)
    def _t_scroll(self, text, delay=0.25):
        text = '    ' + self._check(text) + '    '
        for i in range(len(text) - 3):
            self._write(text[i:i + 4])
            yield delay
    def scroll(self, text, delay=0.25): _run(self._t_scroll(text, delay))
class Shift595(_Device):
    def __init__(self, data, clock, latch):
        super().__init__(data, clock, latch)
        for n in self._pins: bridge.output(n, 'led', 0)
    def write_byte(self, n):
        if not 0 <= _whole(n) <= 255: raise ValueError('Registr má osm bitů. Zadej číslo od 0 do 255.')
        data, clock, latch = self._pins
        bridge.output(latch, 'led', 0)
        for bit in range(7, -1, -1):
            bridge.output(data, 'led', n >> bit & 1)
            bridge.output(clock, 'led', 1)
            bridge.output(clock, 'led', 0)
        bridge.output(latch, 'led', 1)
class GroveRange(_Device):
    def __init__(self, gp): super().__init__(gp)
    def _t_cm(self):
        yield 0.01
        return bridge.input('cm' + str(self._pins[0]), 0)
    def cm(self): return _run(self._t_cm())
class GroveDHT(_Device):
    def __init__(self, gp, model):
        if model not in (11, 22): raise ValueError('Zvol DHT11 nebo DHT22.')
        super().__init__(gp)
        self._t = self._h = None
    def _t_sample(self):
        yield 0.03
        t = bridge.input('temp' + str(self._pins[0]), -999)
        if t == -999: raise OSError('Čidlo DHT neodpovídá. Zkontroluj napájení a signální vodič.')
        self._t = t
        self._h = bridge.input('rh' + str(self._pins[0]), -999)
    def sample(self): _run(self._t_sample())
    def _last(self, v):
        if v is None: raise RuntimeError('Nejdřív změř teplotu a vlhkost příkazem sample().')
        return v
    def celsius(self): return self._last(self._t)
    def relative(self): return self._last(self._h)
class Stepper(_Device):
    def __init__(self, *pins):
        if len(pins) != 4: raise ValueError('Krokový motor potřebuje čtyři vývody, IN1 až IN4.')
        super().__init__(*pins)
        self.position = 0
    def _t_move_steps(self, count, delay=0.002):
        if delay < 0.002: raise ValueError('Mezi půlkroky nech aspoň 0.002 s.')
        way = 1 if count > 0 else -1
        left = abs(int(count))
        while left:
            n = min(left, max(1, int(0.025 / delay)))
            self.position += n * way
            bridge.output(self._pins[0], 'steps', self.position)
            yield n * delay
            left -= n
    def move_steps(self, count, delay=0.002): _run(self._t_move_steps(count, delay))
class Strip8:
    def __init__(self):
        if _gpio_taken.get(10): raise RuntimeError('GPIO10 už používá jiná součástka programu.')
        _share('Strip8', 7, 8, 9, 10, 11)
        for i in range(8): bridge.output(10, 'rgb' + str(i), 0)
    def paint(self, index, r, g, b):
        if not 0 <= _whole(index) < 8 or not all([0 <= _whole(c) <= 255 for c in (r, g, b)]): raise ValueError('LED mají čísla 0 až 7, barvy 0 až 255.')
        bridge.output(10, 'rgb' + str(index), r << 16 | g << 8 | b)
class Keypad4(_Device):
    def __init__(self, *pins):
        if len(pins) != 8: raise ValueError('Klávesnice potřebuje osm vývodů, čtyři řádky a čtyři sloupce.')
        super().__init__(*pins)
    def read_key(self):
        n = bridge.input('key:' + ':'.join([str(p) for p in self._pins]), 0)
        return '123A456B789C*0#D'[n - 1] if n else ''
def _i2c_read(address, channel=False):
    v = bridge.sensor(2, 3, address, channel)
    if v == -999: raise OSError('I2C: na adrese %s nic neodpovídá. Zkontroluj napájení, SDA, SCL a adresu.' % hex(address))
    return v
def i2c_scan():
    _share('I2C', 2, 3)
    return [a for a in ${JSON.stringify(addresses)} if bridge.sensor(2, 3, a, False) != -999]
class _Sensor:
    def __init__(self, address):
        if address not in self._known: raise ValueError('Čidlo ' + self._model + ' má adresu ' + ' nebo '.join([hex(a) for a in self._known]) + '.')
        _share('I2C', 2, 3)
        self.address = address
        _i2c_read(address)
    def _measure(self, channel):
        yield {'SHT31': 0.02, 'BH1750': 0.185, 'BME280': 0.015, 'VL53L0X': 0.03}.get(self._model, 0.001)
        return _i2c_read(self.address, channel)
def _plain_text(text): return ''.join([c if ' ' <= c <= '~' else '?' for c in str(text)])
class GroveLCD:
    def __init__(self):
        _share('I2C', 2, 3)
        _i2c_read(62)
        self.line(1, '')
        self.line(2, '')
        self.backlight(255, 255, 255)
    def line(self, row, text):
        if row not in (1, 2): raise ValueError('Řádek musí být 1 nebo 2.')
        _i2c_read(62)
        bridge.output('lcd:2:3', 'row' + str(row), (_plain_text(text) + ' ' * 16)[:16])
    def backlight(self, r, g, b):
        if not all([0 <= _whole(c) <= 255 for c in (r, g, b)]): raise ValueError('Složky barvy jsou od 0 do 255.')
        _i2c_read(98)
        for reg, value in ((4, r), (3, g), (2, b)): bridge.output('lcd:2:3', 'rgb' + str(reg), value)
class Oled128:
    def __init__(self):
        _share('I2C', 2, 3)
        self.erase()
    def erase(self):
        _i2c_read(60)
        bridge.output('oled:2:3', 'erase', 1)
    def draw_text(self, text, x, y):
        _i2c_read(60)
        bridge.output('oled:2:3', 'text:%d:%d' % (_whole(x), _whole(y)), _plain_text(text))
    def dot(self, x, y):
        _i2c_read(60)
        if 0 <= _whole(x) < 128 and 0 <= _whole(y) < 64: bridge.output('oled:2:3', 'dot:%d:%d' % (x, y), 1)
${i2c}
_register(TM1637, GroveRange, GroveDHT, Stepper, ${Object.values(sensors).map(s => s.model).join(', ')})
_module('pie_pi', i2c_scan=i2c_scan, TM1637=TM1637, Shift595=Shift595, GroveRange=GroveRange, GroveDHT=GroveDHT, GroveLCD=GroveLCD, Oled128=Oled128, Stepper=Stepper, Strip8=Strip8, Keypad4=Keypad4,
    ${Object.values(sensors).map(s => s.model + '=' + s.model).join(', ')})
`
