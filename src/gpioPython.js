import { piHeader } from './piBoard'
import { piKitSetup } from './piKitPython.js'
// Stand-in for gpiozero written for the simulation. It keeps the names and the behaviour described
// in its documentation, the code of the original library is not used.
export const gpioSetup = `
import math
class _GpioPin:
    def __init__(self, n): self.number = n
    def __repr__(self): return 'GPIO' + str(self.number)
_gpio_taken = {}
_gpio_header = ${JSON.stringify(piHeader.map(n => n.startsWith('GP') ? Number(n.slice(2)) : 0))}
def _gpio_number(pin):
    if isinstance(pin, str):
        s = pin.upper()
        for start in ('GPIO', 'BCM'):
            if s.startswith(start): s = s[len(start):]
        if s.startswith('BOARD') and s[5:].isdigit() and 0 < int(s[5:]) < 41: pin = _gpio_header[int(s[5:]) - 1]
        elif s.isdigit(): pin = int(s)
        else: raise ValueError('Vývod ' + repr(pin) + ' na Raspberry Pi není. Piš číslo GPIO, například 17.')
    if pin is None: raise ValueError('Chybí číslo vývodu GPIO.')
    if isinstance(pin, bool) or not isinstance(pin, int) or not 2 <= pin <= 27: raise ValueError('GPIO ' + str(pin) + ' na Raspberry Pi není. Vyber GPIO2 až GPIO27.')
    return pin
def _gpio_level(v):
    if isinstance(v, bool): v = int(v)
    if not isinstance(v, (int, float)): raise TypeError("can't convert " + type(v).__name__ + " to float")
    if not 0 <= v <= 1: raise ValueError('Hodnota ' + str(v) + ' je mimo rozsah. Zadej číslo od 0 do 1.')
    return v
class _Device:
    def __init__(self, *pins):
        numbers = [_gpio_number(p) for p in pins]
        for i, n in enumerate(numbers):
            if n in _gpio_taken or n in numbers[:i]: raise RuntimeError('GPIO' + str(n) + ' už používá jiná součástka programu.')
        for n in numbers: _gpio_taken[n] = self
        self._pins = numbers
        self._job = None
        self._fed = None
        self.closed = False
    # The value of one part can follow another part or a list, 50 times a second.
    _driven = False
    def _values(self):
        while True: yield self.value
    values = property(lambda self: self._values())
    def _follow(self, source):
        if not self._driven: raise AttributeError("'" + type(self).__name__ + "' object has no attribute 'source'")
        if self._fed: self._fed[0] = True
        self._fed = None
        if source is None: return
        if isinstance(source, _Device): source = source.values
        flag = self._fed = [False, source]
        def work():
            for v in source:
                if flag[0] or self.closed: return
                self.value = v
                yield 0.02
        Thread(target=_Lib(work), daemon=True).start()
    source = property(lambda self: self._fed[1] if self._fed else None, lambda self, s: self._follow(s))
    pin = property(lambda self: _GpioPin(self._pins[0]))
    is_active = property(lambda self: bool(self.value))
    def _halt(self):
        if self._job: self._job[0] = True
        self._job = None
    def _start(self, steps):
        self._halt()
        flag = self._job = [False]
        def work():
            for pause in steps:
                if flag[0]: return
                left = pause
                while left > 0:
                    yield min(left, 0.02)
                    if flag[0]: return
                    left -= 0.02
        Thread(target=_Lib(work), daemon=True).start()
    def _work(self, steps, background):
        if background: self._start(steps)
        else:
            self._halt()
            for pause in steps: yield pause
    def close(self):
        self._halt()
        for n in self._pins: _gpio_taken.pop(n, None)
        self.closed = True
    def __enter__(self): return self
    def __exit__(self, *a): self.close()
    def __repr__(self): return '<gpiozero.' + type(self).__name__ + ' na ' + ', '.join(['GPIO' + str(n) for n in self._pins]) + '>'
class OutputDevice(_Device):
    _driven = True
    def __init__(self, pin=None, active_high=True, initial_value=False, pin_factory=None):
        super().__init__(pin)
        self.active_high = active_high
        self._v = 0
        if initial_value is not None: self._set(1 if initial_value else 0)
    def _set(self, v):
        self._v = v
        bridge.output(self._pins[0], 'led', v if self.active_high else 1 - v)
    def _get(self): return self._v
    def _put(self, v):
        self._halt()
        self._set(1 if v else 0)
    value = property(lambda self: self._get(), lambda self, v: self._put(v))
    def on(self): self._halt(); self._set(1)
    def off(self): self._halt(); self._set(0)
    def toggle(self):
        old = self._get()
        self._halt()
        self._set(0 if old else 1)
class DigitalOutputDevice(OutputDevice):
    def _flashes(self, on_time, off_time, n):
        i = 0
        while n is None or i < n:
            self._set(1)
            yield on_time
            self._set(0)
            yield off_time
            i += 1
    def _t_blink(self, on_time=1, off_time=1, n=None, background=True): yield from self._work(self._flashes(on_time, off_time, n), background)
    def blink(self, on_time=1, off_time=1, n=None, background=True): _run(self._t_blink(on_time, off_time, n, background))
class LED(DigitalOutputDevice):
    is_lit = property(lambda self: bool(self.value))
class Buzzer(DigitalOutputDevice):
    # An active buzzer makes its own tone, the wiring view plays it as 2 kHz.
    def _set(self, v):
        self._v = v
        bridge.output(self._pins[0], 'hz', 2000)
        bridge.output(self._pins[0], 'duty', 32768 if v else 0)
    beep = DigitalOutputDevice.blink
    _t_beep = DigitalOutputDevice._t_blink
class PWMOutputDevice(OutputDevice):
    def __init__(self, pin=None, active_high=True, initial_value=0, frequency=100, pin_factory=None):
        _gpio_level(initial_value)
        self._hz = frequency
        super().__init__(pin, active_high, None)
        self._set(initial_value)
    def _set(self, v):
        self._v = v
        bridge.output(self._pins[0], 'hz', round(self._hz))
        bridge.output(self._pins[0], 'duty', round((v if self.active_high else 1 - v) * 65535))
    def _put(self, v):
        v = _gpio_level(v)
        self._halt()
        self._set(v)
    def toggle(self):
        self._halt()
        self._set(1 - self._v)
    def _frequency(self, f):
        self._hz = f
        self._set(self._v)
    frequency = property(lambda self: self._hz, lambda self, f: self._frequency(f))
    def _waves(self, on_time, off_time, fade_in, fade_out, n):
        i = 0
        while n is None or i < n:
            for k in range(round(fade_in * 25)):
                self._set(k / (fade_in * 25))
                yield 0.04
            self._set(1)
            yield on_time
            for k in range(round(fade_out * 25)):
                self._set(1 - k / (fade_out * 25))
                yield 0.04
            self._set(0)
            yield off_time
            i += 1
    def _t_blink(self, on_time=1, off_time=1, fade_in_time=0, fade_out_time=0, n=None, background=True): yield from self._work(self._waves(on_time, off_time, fade_in_time, fade_out_time, n), background)
    def blink(self, on_time=1, off_time=1, fade_in_time=0, fade_out_time=0, n=None, background=True): _run(self._t_blink(on_time, off_time, fade_in_time, fade_out_time, n, background))
    def _t_pulse(self, fade_in_time=1, fade_out_time=1, n=None, background=True): yield from self._t_blink(0.01, 0.01, fade_in_time, fade_out_time, n, background)
    def pulse(self, fade_in_time=1, fade_out_time=1, n=None, background=True): _run(self._t_pulse(fade_in_time, fade_out_time, n, background))
class PWMLED(PWMOutputDevice):
    is_lit = property(lambda self: bool(self.value))
class RGBLED(_Device):
    _driven = True
    def __init__(self, red=None, green=None, blue=None, active_high=True, initial_value=(0, 0, 0), pwm=True, pin_factory=None):
        super().__init__(red, green, blue)
        self.active_high = active_high
        self._pwm = pwm
        self._put(initial_value)
    def _set(self, color):
        self._v = tuple(color)
        for n, v in zip(self._pins, self._v): bridge.output(n, 'duty', round((v if self.active_high else 1 - v) * 65535))
    def _put(self, color):
        if not isinstance(color, (tuple, list)) or len(color) != 3: raise ValueError('Barvu zapiš jako tři čísla od 0 do 1, například (1, 0, 0).')
        color = [_gpio_level(v) for v in color]
        self._halt()
        self._set(color)
    value = property(lambda self: self._v, lambda self, v: self._put(v))
    color = value
    is_lit = property(lambda self: any(self._v))
    is_active = is_lit
    def _one(self, i, v):
        c = list(self._v)
        c[i] = v
        self._put(c)
    red = property(lambda self: self._v[0], lambda self, v: self._one(0, v))
    green = property(lambda self: self._v[1], lambda self, v: self._one(1, v))
    blue = property(lambda self: self._v[2], lambda self, v: self._one(2, v))
    def on(self): self._put((1, 1, 1))
    def off(self): self._put((0, 0, 0))
    def toggle(self): self._put([1 - v for v in self._v])
    def _waves(self, on_time, off_time, fade_in, fade_out, on_color, off_color, n):
        def mix(k): return [a + (b - a) * k for a, b in zip(off_color, on_color)]
        i = 0
        while n is None or i < n:
            for k in range(round(fade_in * 25)):
                self._set(mix(k / (fade_in * 25)))
                yield 0.04
            self._set(on_color)
            yield on_time
            for k in range(round(fade_out * 25)):
                self._set(mix(1 - k / (fade_out * 25)))
                yield 0.04
            self._set(off_color)
            yield off_time
            i += 1
    def _t_blink(self, on_time=1, off_time=1, fade_in_time=0, fade_out_time=0, on_color=(1, 1, 1), off_color=(0, 0, 0), n=None, background=True): yield from self._work(self._waves(on_time, off_time, fade_in_time, fade_out_time, on_color, off_color, n), background)
    def blink(self, *a, **k): _run(self._t_blink(*a, **k))
    def _t_pulse(self, fade_in_time=1, fade_out_time=1, on_color=(1, 1, 1), off_color=(0, 0, 0), n=None, background=True): yield from self._t_blink(0.01, 0.01, fade_in_time, fade_out_time, on_color, off_color, n, background)
    def pulse(self, *a, **k): _run(self._t_pulse(*a, **k))

# Inputs. A handler runs beside the program, the same way as a thread.
def _t_handle(f, device):
    twin = _twin_of(f)
    try: gen = twin() if twin else f()
    except TypeError as e:
        if 'argument' not in str(e): raise
        gen = twin(device) if twin else f(device)
    if twin and hasattr(gen, 'send'): yield from gen
class InputDevice(_Device):
    def __init__(self, pin=None, pull_up=False, active_state=None, pin_factory=None):
        super().__init__(pin)
        self._up = pull_up
        self._active = active_state if pull_up is None else not pull_up
        self._calls = {}
        self._watched = False
        if pull_up is None and active_state is None: raise ValueError('S pull_up=None nastav také active_state.')
    pull_up = property(lambda self: self._up)
    def _now(self):
        level = bridge.input(self._pins[0], 1 if self._up or self._up is None and not self._active else 0)
        return 1 if bool(level) == bool(self._active) else 0
    value = property(lambda self: self._now())
    def _hook(self, name, f):
        if f is not None and not callable(f): raise ValueError('Napiš jméno funkce bez závorek.')
        self._calls[name] = f
        if not self._watched:
            self._watched = True
            Thread(target=_Lib(self._watch), daemon=True).start()
    def _watch(self):
        old = self._now()
        since = bridge.now()
        held = False
        while not self.closed:
            yield 0.01
            new = self._now()
            if new != old:
                old = new
                since = bridge.now()
                held = False
                f = self._calls.get('on' if new else 'off')
                if f: yield from _t_handle(f, self)
            elif new and not held and self._calls.get('held') and bridge.now() - since >= self._hold * 1000:
                held = not self._repeat
                since = bridge.now()
                yield from _t_handle(self._calls['held'], self)
    _hold = 1
    _repeat = False
    def _t_until(self, level, timeout):
        end = bridge.now() + (timeout * 1000 if timeout is not None else 1e12)
        while self._now() != level:
            if bridge.now() >= end: return False
            yield 0.01
        return True
    def _t_wait_for_active(self, timeout=None): return (yield from self._t_until(1, timeout))
    def _t_wait_for_inactive(self, timeout=None): return (yield from self._t_until(0, timeout))
    def wait_for_active(self, timeout=None): return _run(self._t_until(1, timeout))
    def wait_for_inactive(self, timeout=None): return _run(self._t_until(0, timeout))
    when_activated = property(lambda self: self._calls.get('on'), lambda self, f: self._hook('on', f))
    when_deactivated = property(lambda self: self._calls.get('off'), lambda self, f: self._hook('off', f))
class DigitalInputDevice(InputDevice):
    def __init__(self, pin=None, pull_up=False, active_state=None, bounce_time=None, pin_factory=None): super().__init__(pin, pull_up, active_state)
class Button(InputDevice):
    def __init__(self, pin=None, pull_up=True, active_state=None, bounce_time=None, hold_time=1, hold_repeat=False, pin_factory=None):
        super().__init__(pin, pull_up, active_state)
        self._hold = hold_time
        self._repeat = hold_repeat
    is_pressed = property(lambda self: bool(self._now()))
    when_pressed = property(lambda self: self._calls.get('on'), lambda self, f: self._hook('on', f))
    when_released = property(lambda self: self._calls.get('off'), lambda self, f: self._hook('off', f))
    when_held = property(lambda self: self._calls.get('held'), lambda self, f: self._hook('held', f))
    def _t_wait_for_press(self, timeout=None): return (yield from self._t_until(1, timeout))
    def _t_wait_for_release(self, timeout=None): return (yield from self._t_until(0, timeout))
    def wait_for_press(self, timeout=None): return _run(self._t_until(1, timeout))
    def wait_for_release(self, timeout=None): return _run(self._t_until(0, timeout))
class MotionSensor(InputDevice):
    def __init__(self, pin=None, pull_up=False, active_state=None, queue_len=1, sample_rate=10, threshold=0.5, partial=False, pin_factory=None): super().__init__(pin, pull_up, active_state)
    motion_detected = property(lambda self: bool(self._now()))
    when_motion = property(lambda self: self._calls.get('on'), lambda self, f: self._hook('on', f))
    when_no_motion = property(lambda self: self._calls.get('off'), lambda self, f: self._hook('off', f))
    def _t_wait_for_motion(self, timeout=None): return (yield from self._t_until(1, timeout))
    def _t_wait_for_no_motion(self, timeout=None): return (yield from self._t_until(0, timeout))
    def wait_for_motion(self, timeout=None): return _run(self._t_until(1, timeout))
    def wait_for_no_motion(self, timeout=None): return _run(self._t_until(0, timeout))

# Sound and movement
_notes = {'C':0, 'D':2, 'E':4, 'F':5, 'G':7, 'A':9, 'B':11}
class Tone:
    def __init__(self, value=None, frequency=None, midi=None, note=None):
        if note is not None: value = note
        if midi is not None: value = 440 * 2 ** ((midi - 69) / 12)
        if frequency is not None: value = frequency
        if isinstance(value, Tone): value = value.frequency
        if isinstance(value, str):
            s = value
            if len(s) not in (2, 3) or s[0].upper() not in _notes or not s[-1].isdigit() or len(s) == 3 and s[1] not in '#b': raise ValueError('Notu ' + repr(value) + ' neznám. Piš například "A4" nebo "C#5".')
            value = 440 * 2 ** ((_notes[s[0].upper()] + (len(s) == 3) * (1 if s[1] == '#' else -1) + 12 * int(s[-1]) - 57) / 12)
        elif isinstance(value, int) and 0 < value < 128 and frequency is None: value = 440 * 2 ** ((value - 69) / 12)
        if not isinstance(value, (int, float)): raise TypeError("can't convert " + type(value).__name__ + " to float")
        self.frequency = value
    def __repr__(self): return '<Tone ' + str(round(self.frequency, 2)) + ' Hz>'
class TonalBuzzer(_Device):
    _driven = True
    def __init__(self, pin=None, initial_value=None, mid_tone=None, octaves=1, pin_factory=None):
        super().__init__(pin)
        mid = Tone(mid_tone or 'A4').frequency
        self._low = mid / 2 ** octaves
        self._high = mid * 2 ** octaves
        self._mid = mid
        self._octaves = octaves
        self._tone = None
        self._put(initial_value)
    min_tone = property(lambda self: Tone(frequency=self._low))
    max_tone = property(lambda self: Tone(frequency=self._high))
    tone = property(lambda self: self._tone, lambda self, t: self.play(t))
    # From -1 for the lowest tone to 1 for the highest, None is silence.
    def _get(self): return None if self._tone is None else math.log(self._tone.frequency / self._mid) / math.log(2) / self._octaves
    def _put(self, v):
        if v is None: return self.stop()
        if not -1 <= v <= 1: raise ValueError('Hodnota bzučáku je od -1 do 1.')
        self.play(Tone(frequency=self._mid * 2 ** (self._octaves * v)))
    value = property(lambda self: self._get(), lambda self, v: self._put(v))
    is_active = property(lambda self: self._tone is not None)
    def play(self, tone):
        if tone is None: return self.stop()
        tone = Tone(tone)
        if not self._low - 0.5 <= tone.frequency <= self._high + 0.5: raise ValueError('Tón ' + str(round(tone.frequency)) + ' Hz je mimo rozsah bzučáku. Zahraje ' + str(round(self._low)) + ' až ' + str(round(self._high)) + ' Hz.')
        self._tone = tone
        bridge.output(self._pins[0], 'hz', round(tone.frequency))
        bridge.output(self._pins[0], 'duty', 32768)
    def stop(self):
        self._tone = None
        bridge.output(self._pins[0], 'duty', 0)
class Servo(_Device):
    _driven = True
    def __init__(self, pin=None, initial_value=0, min_pulse_width=0.001, max_pulse_width=0.002, frame_width=0.02, pin_factory=None):
        super().__init__(pin)
        self._low = min_pulse_width
        self._high = max_pulse_width
        self._frame = frame_width
        self._put(initial_value)
    def _put(self, v):
        if v is not None and not -1 <= v <= 1: raise ValueError('Polohu serva zadej od -1 do 1.')
        self._v = v
        bridge.output(self._pins[0], 'hz', round(1 / self._frame))
        bridge.output(self._pins[0], 'duty', 0 if v is None else round((self._low + (v + 1) / 2 * (self._high - self._low)) / self._frame * 65535))
    value = property(lambda self: self._v, lambda self, v: self._put(v))
    is_active = property(lambda self: self._v is not None)
    def min(self): self._put(-1)
    def mid(self): self._put(0)
    def max(self): self._put(1)
    def detach(self): self._put(None)
class AngularServo(Servo):
    def __init__(self, pin=None, initial_angle=0, min_angle=-90, max_angle=90, min_pulse_width=0.001, max_pulse_width=0.002, frame_width=0.02, pin_factory=None):
        self.min_angle = min_angle
        self.max_angle = max_angle
        super().__init__(pin, None, min_pulse_width, max_pulse_width, frame_width)
        self._turn(initial_angle)
    def _turn(self, a):
        if a is None: return self._put(None)
        if not isinstance(a, (int, float)): raise TypeError("can't convert " + type(a).__name__ + " to float")
        if not min(self.min_angle, self.max_angle) <= a <= max(self.min_angle, self.max_angle): raise ValueError('Úhel ' + str(a) + ' je mimo rozsah. Zadej číslo od ' + str(self.min_angle) + ' do ' + str(self.max_angle) + '.')
        self._put(2 * (a - self.min_angle) / (self.max_angle - self.min_angle) - 1)
    angle = property(lambda self: None if self._v is None else (self._v + 1) / 2 * (self.max_angle - self.min_angle) + self.min_angle, lambda self, a: self._turn(a))
class _PinMotor(_Device):
    def __init__(self, forward=None, backward=None, enable=None, pwm=True, pin_factory=None):
        super().__init__(forward, backward)
        self._put(0)
    def _put(self, v):
        if not -1 <= v <= 1: raise ValueError('Rychlost motoru je od 0 do 1.')
        self._v = v
        bridge.output(self._pins[0], 'duty', round(max(0, v) * 65535))
        bridge.output(self._pins[1], 'duty', round(max(0, -v) * 65535))
    value = property(lambda self: self._v, lambda self, v: self._put(v))
    def forward(self, speed=1): self._put(_gpio_level(speed))
    def backward(self, speed=1): self._put(-_gpio_level(speed))
    def reverse(self): self._put(-self._v)
    def stop(self): self._put(0)
_register(DigitalOutputDevice, LED, Buzzer, PWMOutputDevice, PWMLED, RGBLED, InputDevice, DigitalInputDevice, Button, MotionSensor)
_module('gpiozero', OutputDevice=OutputDevice, DigitalOutputDevice=DigitalOutputDevice, LED=LED, Buzzer=Buzzer, PWMOutputDevice=PWMOutputDevice, PWMLED=PWMLED, RGBLED=RGBLED,
    InputDevice=InputDevice, DigitalInputDevice=DigitalInputDevice, Button=Button, MotionSensor=MotionSensor, TonalBuzzer=TonalBuzzer, Servo=Servo, AngularServo=AngularServo, Motor=_PinMotor)
_module('gpiozero_tones', Tone=Tone)
sys.modules['gpiozero.tones'] = sys.modules['gpiozero_tones']
def _t_pause():
    while True: yield 0.05
def _pause(): _run(_t_pause())
_pie_twins[_pause] = _t_pause
_module('signal', pause=_pause, SIGINT=2, SIGTERM=15, signal=lambda *a: None)
` + piKitSetup
export const gpioFiles = ['gpiozero', 'gpiozero_tones', 'signal', 'pie_pi']
