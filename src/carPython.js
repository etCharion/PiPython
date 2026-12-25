// Stand-ins for the libraries of the PiCar-X written for the simulation. They keep the names and
// the behaviour described in the SunFounder guide, the code of the original libraries is not used.
import { hatPins } from './piBoard'
export const carSetup = `
import os as _real_os
for _n in ('machine','network','utime','tm1637','wifi_config'): sys.modules.pop(_n, None)
import json as _json
_real_print = print
def _tell(op, *args):
    r = bridge.car(op, _json.dumps(args))
    return _json.loads(r) if r else None
# What waits is written once as a generator. A thread runs it step by step, the main program with _run.
_pie_twins = {}
def _run(gen):
    while True:
        try: pause = next(gen)
        except StopIteration as e: return e.value
        _wait((pause or 0) * 1000)
def _asking(kind, data):
    n = bridge.ask(kind, _json.dumps(data))
    while True:
        r = bridge.answer(n)
        if r: return _json.loads(r)
        yield 0.015
def _ask(kind, **data): return _run(_asking(kind, data))
def _pie_reg(twin):
    def keep(f):
        _pie_twins[f] = twin
        return f
    return keep
class _Lib:
    def __init__(self, gen, plain=None):
        self._pie_gen = gen
        self._plain = plain
    def __call__(self, *args, **named): return self._plain(*args, **named)
def _twin_of(f): return f._pie_gen if isinstance(f, _Lib) else _pie_twins.get(f)
def _pie_call(_pie_f, *args, **named):
    twin = _twin_of(_pie_f)
    if twin: return (yield from twin(*args, **named))
    return _pie_f(*args, **named)
# The function behind a method is found in the class, unless the object has its own value.
def _pie_find(owner, name):
    f = getattr(owner, name)
    if name in getattr(owner, '__dict__', ()): return f, _twin_of(f)
    raw = getattr(type(owner), name, None)
    twin = _pie_twins.get(raw) if raw is not None else None
    if twin is None: return f, _twin_of(f)
    if raw is f: return f, twin
    return f, lambda *args, **named: twin(owner, *args, **named)
def _pie_method(_pie_owner, _pie_name, *args, **named):
    f, twin = _pie_find(_pie_owner, _pie_name)
    if twin: return (yield from twin(*args, **named))
    return f(*args, **named)
def _pie_super(_pie_view, _pie_class, _pie_owner, _pie_name, *args, **named):
    for base in _pie_class.__bases__:
        twin = _pie_twins.get(getattr(base, _pie_name, None))
        if twin: return (yield from twin(_pie_owner, *args, **named))
    return getattr(_pie_view, _pie_name)(*args, **named)
def _pie_bound(owner, name):
    f, twin = _pie_find(owner, name)
    return _Lib(twin, f) if twin else f
def _pie_lambda(f, twin): return _Lib(twin, f)
# Classes of the libraries keep the waiting version of x under the name _t_x.
def _register(*classes):
    for c in classes:
        for name in dir(c):
            if name.startswith('_t_') and hasattr(c, name[3:]):
                _pie_twins[getattr(c, name[3:])] = (lambda name: lambda self, *args, **named: getattr(self, name)(*args, **named))(name)
def _pie_free(lock):
    while getattr(lock, '_held', False) and getattr(lock, '_owner', 0) is not _current: yield 0.005
_open_line = False
# The terminal shows whole rows, so an unfinished one is closed at the end of the program.
def print(*args, flush=False, **rest):
    global _open_line
    _real_print(*args, **rest)
    if args or 'end' in rest: _open_line = not (str(args[-1] if args else '') + rest.get('end', '\\n')).endswith('\\n')
    else: _open_line = False
# Threads take turns with the main program at every command and in every pause.
_threads = []
_inside = False
_thread_line = 0
def _thread_step(line, scope):
    global _thread_line
    _thread_line = line
    if bridge.watch(line): _first_step(line, scope)
def _pie_inside(place):
    global _thread_line
    _thread_line = place
_current = None
def _run_threads():
    global _inside, _current
    if _inside or not _threads:
        return
    _inside = True
    try:
        for t in list(_threads):
            if t._wake > bridge.now():
                continue
            _current = t
            try:
                t._wake = bridge.now() + (next(t._gen) or 0) * 1000
            except StopIteration:
                _threads.remove(t)
            except SystemExit:
                _threads.remove(t)
            except Exception as e:
                _threads.remove(t)
                _real_print('✖ Chyba v souběžné funkci na řádku', _thread_line, '·', type(e).__name__ + ':', e)
    finally:
        _inside = False
        _current = None
_plain_wait = _wait
def _wait(ms):
    if not _threads or _inside:
        return _plain_wait(ms)
    end = bridge.now() + ms
    while True:
        _run_threads()
        left = end - bridge.now()
        if left <= 0:
            return
        near = min([t._wake for t in _threads] or [end]) - bridge.now()
        _plain_wait(max(2, min(left, near)))
def _sleep(s):
    if not isinstance(s,(int,float)):
        raise TypeError("can't convert "+type(s).__name__+" to float")
    if s < 0:
        raise ValueError('sleep length must be non-negative')
    _wait(s*1000)
def _t_sleep(s=0):
    if not isinstance(s,(int,float)): raise TypeError("can't convert "+type(s).__name__+" to float")
    if s < 0: raise ValueError('sleep length must be non-negative')
    yield s
_pie_twins[_sleep] = _t_sleep
_first_step = _step
def _step(line, scope):
    _run_threads()
    _first_step(line, scope)
class Thread:
    def __init__(self, group=None, target=None, name=None, args=(), kwargs=None, daemon=False):
        self.target = target
        self.args = args
        self.kwargs = kwargs or {}
        self.daemon = daemon
        self.name = name or 'Thread'
        self._wake = 0
        self._gen = None
    def setDaemon(self, daemon): self.daemon = daemon
    def start(self):
        if self._gen: raise RuntimeError('threads can only be started once')
        f, twin = _pie_find(self, 'run')
        if self.target is not None and not _twin_of(self.target): twin = None
        if not twin:
            print('Simulace provede tuto funkci celou najednou. Souběžně umí jen funkce napsané v programu.')
            self._gen = iter(())
            f(*self.args, **self.kwargs)
            return
        self._gen = twin(*self.args, **self.kwargs)
        # A lambda without a call returns its value at once.
        if hasattr(self._gen, 'send'): _threads.append(self)
    def _t_run(self, *args, **named):
        if self.target is not None: yield from _pie_call(self.target, *args, **named)
    def run(self, *args, **named):
        if self.target is not None: self.target(*args, **named)
    def is_alive(self): return self in _threads
    def _t_join(self, timeout=None):
        end = bridge.now() + (timeout * 1000 if timeout is not None else 1e12)
        while self in _threads and bridge.now() < end: yield 0.01
    def join(self, timeout=None): _run(self._t_join(timeout))
class Timer(Thread):
    def __init__(self, interval, function, args=(), kwargs=None):
        super().__init__(args=args, kwargs=kwargs)
        self._time = interval
        self._function = function
        self._off = False
    def _t_run(self, *args, **named):
        yield self._time
        if self._off: return
        yield from _pie_call(self._function, *args, **named)
    def cancel(self): self._off = True
class Event:
    def __init__(self): self._flag = False
    def set(self): self._flag = True
    def clear(self): self._flag = False
    def is_set(self): return self._flag
    isSet = is_set
    def _t_wait(self, timeout=None):
        end = bridge.now() + (timeout * 1000 if timeout is not None else 1e12)
        while not self._flag and bridge.now() < end: yield 0.01
        return self._flag
    def wait(self, timeout=None): return _run(self._t_wait(timeout))
class Lock:
    def __init__(self): self._held = False
    def _t_acquire(self, blocking=True, timeout=-1):
        end = bridge.now() + (timeout * 1000 if timeout >= 0 else 1e12)
        while self._held:
            if not blocking or bridge.now() >= end: return False
            yield 0.005
        self._held = True
        return True
    def acquire(self, blocking=True, timeout=-1): return _run(self._t_acquire(blocking, timeout))
    def release(self):
        if not self._held: raise RuntimeError('release unlocked lock')
        self._held = False
    def locked(self): return self._held
    def __enter__(self): self.acquire()
    def __exit__(self, *a): self.release()
def _join_threads():
    while any(not t.daemon for t in _threads):
        _wait(10)
    if _open_line: _real_print()
class RLock(Lock):
    def __init__(self):
        super().__init__()
        self._owner = None
        self._count = 0
    def _t_acquire(self, blocking=True, timeout=-1):
        if self._held and self._owner is _current:
            self._count += 1
            return True
        end = bridge.now() + (timeout * 1000 if timeout >= 0 else 1e12)
        while self._held:
            if not blocking or bridge.now() >= end: return False
            yield 0.005
        self._held = True
        self._owner = _current
        self._count = 1
        return True
    def release(self):
        self._count -= 1
        if self._count <= 0: super().release()
class _Main:
    name = 'MainThread'
    daemon = False
    def is_alive(self): return True
_main = _Main()
_module('threading', Thread=Thread, Timer=Timer, Event=Event, Lock=Lock, RLock=RLock, current_thread=lambda: _current or _main, main_thread=lambda: _main, active_count=lambda: len(_threads) + 1)
class _Empty(Exception): pass
class _Full(Exception): pass
class Queue:
    def __init__(self, maxsize=0):
        self._items = []
        self._max = maxsize
    def qsize(self): return len(self._items)
    def empty(self): return not self._items
    def full(self): return 0 < self._max <= len(self._items)
    def _t_put(self, item, block=True, timeout=None):
        end = bridge.now() + (timeout * 1000 if timeout is not None else 1e12)
        while self.full():
            if not block or bridge.now() >= end: raise _Full()
            yield 0.01
        self._items.append(item)
    def _t_get(self, block=True, timeout=None):
        end = bridge.now() + (timeout * 1000 if timeout is not None else 1e12)
        while not self._items:
            if not block or bridge.now() >= end: raise _Empty()
            yield 0.01
        return self._items.pop(0)
    def put(self, item, block=True, timeout=None): _run(self._t_put(item, block, timeout))
    def get(self, block=True, timeout=None): return _run(self._t_get(block, timeout))
    def put_nowait(self, item): self.put(item, False)
    def get_nowait(self): return self.get(False)
    def task_done(self): pass
_module('queue', Queue=Queue, Empty=_Empty, Full=_Full)

# Files of the car
class _Output:
    def __init__(self, text): self._text = text
    def read(self): return self._text
    readline = read
    def close(self): pass
def _snap(path):
    with open(path, 'w') as f: f.write('jpg')
    _tell('photo', path)
class _Path:
    @staticmethod
    def abspath(p): return p if p.startswith('/') else '/home/pi/picar-x/example/' + p
    @staticmethod
    def exists(p):
        try:
            _os.stat(p)
            return True
        except OSError:
            return False
    @staticmethod
    def join(*p): return '/'.join([x[:-1] if x.endswith('/') and len(x) > 1 else x for x in p])
    @staticmethod
    def basename(p): return p.split('/')[-1]
    @staticmethod
    def dirname(p): return '/'.join(p.split('/')[:-1])
    @staticmethod
    def expanduser(p): return '/home/pi' + (p[1:] if p[1:2] in ('', '/') else p[p.find('/'):] if '/' in p else '') if p.startswith('~') else p
_os = _real_os
_module('os', path=_Path, listdir=_os.listdir, remove=_os.remove, mkdir=_os.mkdir, rename=_os.rename, stat=_os.stat, getcwd=lambda: '/home/pi/picar-x/example',
    getlogin=lambda: 'pi', system=lambda c: 0, environ={'HOME':'/home/pi','USER':'pi'}, makedirs=lambda p, *a, **k: _makedirs(p), geteuid=lambda: 0, popen=lambda c: _Output('/home/pi\\n' if 'getent' in c else '192.168.4.1\\n' if 'hostname' in c else 'pi\\n' if 'USER' in c else ''))
def _makedirs(p):
    path = ''
    for part in p.split('/'):
        if not part: continue
        path += '/' + part
        try: _os.mkdir(path)
        except OSError: pass

# Time
def _now_parts(): return _tell('clock')
def _localtime(s=None): return tuple(_now_parts() if s is None else _tell('clock', s))
_days = ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')
_months = ('January','February','March','April','May','June','July','August','September','October','November','December')
def strftime(form, t=None):
    y, mo, d, h, mi, s, wd, yd = (t or _localtime())[:8]
    table = {'Y':str(y), 'y':'%02d'%(y%100), 'm':'%02d'%mo, 'd':'%02d'%d, 'H':'%02d'%h, 'I':'%02d'%((h-1)%12+1), 'M':'%02d'%mi, 'S':'%02d'%s, 'j':'%03d'%yd,
        'p':'AM' if h<12 else 'PM', 'A':_days[wd], 'a':_days[wd][:3], 'B':_months[mo-1], 'b':_months[mo-1][:3], '%':'%',
        'X':'%02d:%02d:%02d'%(h,mi,s), 'x':'%02d/%02d/%02d'%(mo,d,y%100)}
    out = ''
    i = 0
    while i < len(form):
        if form[i] == '%' and i+1 < len(form):
            i += 1
            out += table.get(form[i], '%'+form[i])
        else:
            out += form[i]
        i += 1
    return out
_module('time', sleep=_sleep, _t_sleep=_t_sleep, time=lambda: _tell('epoch') / 1000, monotonic=lambda: bridge.now()/1000, perf_counter=lambda: bridge.now()/1000, strftime=strftime, localtime=_localtime, gmtime=_localtime)
try:
    import datetime as _dates
    class _Date(_dates.datetime):
        def strftime(self, f): return strftime(f, self.timetuple())
    _dates.datetime = _Date
except ImportError: pass
for _n in ('sleep_ms','sleep_us','ticks_ms','ticks_us','ticks_diff','ticks_add','ticks_cpu'):
    if hasattr(sys.modules['time'], _n): delattr(sys.modules['time'], _n)

# Regular expressions with the flags that MicroPython lacks
import re as _re
def _pattern(p, flags):
    if not isinstance(p, str) or not flags: return p
    out = ''
    i = 0
    inside = False
    while i < len(p):
        c = p[i]
        if c == '\\\\':
            out += p[i:i+2]
            i += 2
            continue
        if c == '[': inside = True
        elif c == ']': inside = False
        if flags & 16 and c == '.' and not inside: out += '[\\\\s\\\\S]'
        elif flags & 2 and c.isalpha(): out += (c.lower() + c.upper()) if inside else '[' + c.lower() + c.upper() + ']'
        else: out += c
        i += 1
    return out
def _findall(p, s, flags=0):
    p = _re.compile(_pattern(p, flags))
    found = []
    while s:
        m = p.search(s)
        if not m: break
        groups = m.groups()
        found.append(m.group(0) if not groups else groups[0] if len(groups) == 1 else groups)
        s = s[max(1, m.end()):]
    return found
_module('re', IGNORECASE=2, I=2, MULTILINE=8, M=8, DOTALL=16, S=16, findall=_findall,
    compile=lambda p, flags=0: _re.compile(_pattern(p, flags)), search=lambda p, s, flags=0: _re.search(_pattern(p, flags), s), match=lambda p, s, flags=0: _re.match(_pattern(p, flags), s),
    sub=lambda p, r, s, count=0, flags=0: _re.sub(_pattern(p, flags), r, s, count), split=lambda p, s, maxsplit=0, flags=0: _re.compile(_pattern(p, flags)).split(s, maxsplit or -1))
_module('pydoc', text=None)
if True:
    _dumps, _dump = _json.dumps, _json.dump
    _module('json', loads=_json.loads, load=_json.load, dumps=lambda v, **k: _dumps(v), dump=lambda v, f, **k: _dump(v, f))

# Keyboard
class key:
    SPACE=' '
    ENTER='\\r'
    CR='\\r'
    LF='\\n'
    TAB='\\t'
    ESC='\\x1b'
    BACKSPACE='\\x7f'
    CTRL_C='\\x03'
    UP='\\x1b[A'
    DOWN='\\x1b[B'
    RIGHT='\\x1b[C'
    LEFT='\\x1b[D'
def _t_readkey():
    _tell('listenKeys', True)
    while True:
        k = _tell('key')
        if k:
            if k == key.CTRL_C: raise KeyboardInterrupt()
            return k
        yield 0.015
def readkey(): return _run(_t_readkey())
_pie_twins[readkey] = _t_readkey
_module('readchar', readkey=readkey, readchar=readkey, key=key, _t_readkey=_t_readkey, _t_readchar=_t_readkey)
def _t_input(prompt=''): return (yield from _asking('input', {'prompt': str(prompt)}))
def _input(prompt=''): return _run(_t_input(prompt))
_pie_twins[_input] = _t_input
builtins.input = _input
_scope.update({'__file__':'/home/pi/picar-x/example/main.py', 'input':_input, 'print':print, '_step':_step, '_pie_step':_thread_step, '_pie_twins':_pie_twins, '_pie_call':_pie_call, '_pie_method':_pie_method, '_pie_bound':_pie_bound, '_pie_lambda':_pie_lambda, '_pie_free':_pie_free, '_pie_reg':_pie_reg, '_pie_super':_pie_super})

# Programs from the library are modules with their own names.
for _n, _f in (('_pie_twins', _pie_twins), ('_pie_call', _pie_call), ('_pie_method', _pie_method), ('_pie_bound', _pie_bound), ('_pie_lambda', _pie_lambda), ('_pie_free', _pie_free), ('_pie_reg', _pie_reg), ('_pie_super', _pie_super), ('_pie_inside', _pie_inside)):
    setattr(builtins, _n, _f)

# Robot HAT, its digital pins are wired to the header of the Raspberry Pi
_hat_pins = ${JSON.stringify(hatPins)}
def _header_pin(name): return int(name[4:]) if name[:4] == 'GPIO' else _hat_pins.get(name, -1)
def _check_pin(name, letter, top, extra=()):
    if isinstance(name, str) and (name in extra or name[:1] == letter and name[1:].isdigit() and int(name[1:]) <= top): return name
    raise ValueError('Vývod ' + repr(name) + ' na Robot HAT není.')
class Pin:
    OUT=1
    IN=2
    PULL_UP=17
    PULL_DOWN=18
    PULL_NONE=None
    IRQ_FALLING=33
    IRQ_RISING=34
    IRQ_RISING_FALLING=35
    def __init__(self, pin, mode=None, pull=None, active_state=None):
        self.pin = _check_pin(pin, 'D', 16, ('LED','USER','RST','BLEINT','BLERST','MCURST','CE')) if isinstance(pin, str) else 'GPIO' + str(pin)
        self.setup(mode, pull)
    def setup(self, mode, pull=None, active_state=None):
        self.mode = mode
        self.pull = pull
        self._v = 0
        if mode: _tell('part', self.pin, 'out' if mode == Pin.OUT else 'in', 1 if pull == Pin.PULL_UP else 0)
    def value(self, v=None):
        if v is None:
            if self.mode is None: self.setup(Pin.IN)
            return self._v if self.mode == Pin.OUT else self._read()
        if self.mode != Pin.OUT: self.setup(Pin.OUT)
        self._v = 1 if v else 0
        _tell('write', self.pin, self._v)
        if _header_pin(self.pin) >= 0: bridge.output(_header_pin(self.pin), 'led', self._v)
        return self._v
    def _read(self):
        v = bridge.input(_header_pin(self.pin), -1)
        return _tell('read', self.pin) if v < 0 else v
    def on(self): return self.value(1)
    def off(self): return self.value(0)
    high = on
    low = off
    __call__ = value
    def name(self): return self.pin
    def close(self): pass
    deinit = close
    def irq(self, handler=None, trigger=None, bouncetime=200, pull=None):
        self.setup(Pin.IN, pull)
        def watch():
            old = self.value()
            while True:
                yield bouncetime / 1000
                new = self.value()
                if new != old and (trigger == Pin.IRQ_RISING_FALLING or trigger == (Pin.IRQ_RISING if new else Pin.IRQ_FALLING)): handler(self)
                old = new
        Thread(target=_Lib(watch), daemon=True).start()
class ADC:
    def __init__(self, chn, address=None):
        self.chn = _check_pin('A' + str(chn) if isinstance(chn, int) else chn, 'A', 7)
        _tell('part', self.chn, 'adc', 2048)
    def read(self): return _tell('read', self.chn)
    def read_voltage(self): return round(self.read() * 3.3 / 4095, 2)
class PWM:
    def __init__(self, channel, address=None):
        self.channel = _check_pin('P' + str(channel) if isinstance(channel, int) else channel, 'P', 19)
        self._freq = 50
        self._percent = 0
        self._arr = 4095
        self._pre = 351
        self._kind = 'pwm'
        self._show()
    def _show(self): _tell('part', self.channel, self._kind, 0); _tell('write', self.channel, self._percent, self._freq)
    def freq(self, f=None):
        if f is None: return self._freq
        self._freq = f
        self._show()
    def prescaler(self, v=None):
        if v is None: return self._pre
        self._pre = v
    def period(self, v=None):
        if v is None: return self._arr
        self._arr = v
    def pulse_width(self, v=None):
        if v is None: return self._percent * self._arr / 100
        self.pulse_width_percent(v * 100 / self._arr)
    def pulse_width_percent(self, v=None):
        if v is None: return self._percent
        self._percent = max(0, min(100, v))
        self._show()
class Servo(PWM):
    def __init__(self, channel, address=None):
        self._angle = 0
        super().__init__(channel)
        self._kind = 'servo'
        self._show()
    def _show(self): _tell('part', self.channel, 'servo', 0); _tell('write', self.channel, self._angle)
    def angle(self, a):
        if not isinstance(a, (int, float)): raise ValueError('Angle value should be int or float value, not ' + str(type(a)))
        self._angle = max(-90, min(90, a))
        self._show()
class Motor:
    def __init__(self, pwm, dir, is_reversed=False, mode=None, freq=100):
        self.pwm = pwm
        self.dir = dir
        self._speed = 0
        self._is_reverse = is_reversed
    def speed(self, speed=None):
        if speed is None: return self._speed
        self._speed = max(-100, min(100, speed))
        v = -self._speed if self._is_reverse else self._speed
        self.pwm.pulse_width_percent(abs(v))
        self.dir.value(1 if v > 0 else 0)
        if self.pwm.channel in ('P13', 'P12'): _tell('wheel', 0 if self.pwm.channel == 'P13' else 1, v if self.pwm.channel == 'P13' else -v)
    def set_is_reverse(self, r): self._is_reverse = r
class Motors:
    def __init__(self, *a, **k):
        self.left = Motor(PWM('P13'), Pin('D4'))
        self.right = Motor(PWM('P12'), Pin('D5'))
    def __getitem__(self, i): return (self.left, self.right)[i-1]
    def stop(self): self.speed(0, 0)
    def speed(self, a, b): self.left.speed(a); self.right.speed(-b)
    def forward(self, s): self.speed(s, s)
    def backward(self, s): self.speed(-s, -s)
    def turn_left(self, s): self.speed(-s, s)
    def turn_right(self, s): self.speed(s, -s)
class Ultrasonic:
    SOUND_SPEED = 343.3
    def __init__(self, trig, echo, timeout=0.02):
        self._pin = trig.pin + '/' + echo.pin
        self._own = trig.pin == 'D2'
        if not self._own: _tell('part', self._pin, 'sonar', 50)
    def read(self, times=10):
        _wait(3)
        return _tell('sonar') if self._own else _tell('read', self._pin)
    def close(self): pass
class Grayscale_Module:
    LEFT=0
    MIDDLE=1
    RIGHT=2
    def __init__(self, a=None, b=None, c=None, reference=None): self._ref = [1000]*3
    def reference(self, ref=None):
        if ref is not None:
            if not isinstance(ref, list) or len(ref) != 3: raise TypeError('ref parameter must be 1*3 list.')
            self._ref = ref
        return self._ref
    def read(self, channel=None):
        d = _tell('gray')
        return d if channel is None else d[channel]
    def read_status(self, datas=None):
        datas = self.read() if datas is None else datas
        return [0 if v > self._ref[i] else 1 for i, v in enumerate(datas)]
class RGB_LED:
    ANODE=1
    CATHODE=0
    def __init__(self, r_pin, g_pin, b_pin, common=1):
        for p in (r_pin, g_pin, b_pin):
            if not isinstance(p, PWM): raise TypeError('pin must be robot_hat.PWM object')
        self._pin = r_pin.channel + '/' + g_pin.channel + '/' + b_pin.channel
        for p in (r_pin, g_pin, b_pin): _tell('drop', p.channel)
        _tell('part', self._pin, 'rgb', '#000000')
    def color(self, color):
        if isinstance(color, str): color = int(color.replace('#',''), 16)
        if isinstance(color, (tuple, list)): r, g, b = color
        elif isinstance(color, int): r, g, b = color >> 16 & 255, color >> 8 & 255, color & 255
        else: raise TypeError('color must be str, int, tuple or list')
        _tell('write', self._pin, '#%02x%02x%02x' % (r, g, b))
class Buzzer:
    def __init__(self, buzzer):
        self.buzzer = buzzer
        self._f = 0
        self._pin = buzzer.channel if isinstance(buzzer, PWM) else buzzer.pin
        _tell('part', self._pin, 'buzzer', 0)
    def on(self): _tell('write', self._pin, self._f or 2000); _tell('tone', self._f or 2000, 0)
    def off(self): _tell('write', self._pin, 0); _tell('tone', 0, 0)
    def freq(self, f): self._f = f
    def _t_play(self, freq, duration=None):
        self.freq(freq)
        self.on()
        if duration:
            yield duration / 2
            self.off()
            yield duration / 2
    def play(self, freq, duration=None): _run(self._t_play(freq, duration))
class ADXL345:
    X=0
    Y=1
    Z=2
    def __init__(self, *a, **k): _tell('part', 'I2C', 'accel', [0, 0, 1])
    def read(self, axis=None):
        v = _tell('read', 'I2C')
        return v if axis is None else v[axis]
class LED:
    def __init__(self, pin='LED'):
        self.led = Pin(pin, mode=Pin.OUT)
        self._stop = None
        self.value = 0
    def on(self): self.blink_stop(); self._set(1)
    def off(self): self.blink_stop(); self._set(0)
    def _set(self, v): self.value = v; self.led.value(v)
    def toggle(self, skip_stop=False):
        if not skip_stop: self.blink_stop()
        self._set(1 - self.value)
    def blink(self, times=1, delay=0.1, pause=0):
        self.blink_stop()
        flag = self._stop = [False]
        def work():
            while not flag[0]:
                for i in range(times * 2):
                    if flag[0]: return
                    self._set(1 - i % 2)
                    yield delay
                yield pause or 0.01
        Thread(target=_Lib(work), daemon=True).start()
    def blink_stop(self):
        if self._stop: self._stop[0] = True
        self._stop = None
    close = off
def mapping(x, in_min, in_max, out_min, out_max): return (x - in_min) * (out_max - out_min) / (in_max - in_min) + out_min
def _volume(v): _tell('volume', max(0, min(100, int(v))))
_hat = dict(Pin=Pin, ADC=ADC, PWM=PWM, Servo=Servo, Motor=Motor, Motors=Motors, Ultrasonic=Ultrasonic, Grayscale_Module=Grayscale_Module, RGB_LED=RGB_LED,
    Buzzer=Buzzer, ADXL345=ADXL345, mapping=mapping, set_volume=_volume, get_ip=lambda ifaces=None: '192.168.4.1', get_battery_voltage=lambda: _tell('battery'),
    enable_speaker=lambda: _tell('speaker', True), disable_speaker=lambda: _tell('speaker', False), reset_mcu=lambda: _wait(20), run_command=lambda c, *a: (0, ''),
    get_username=lambda: 'pi')

# Sound
class Music:
    WHOLE_NOTE=1
    HALF_NOTE=1/2
    QUARTER_NOTE=1/4
    EIGHTH_NOTE=1/8
    SIXTEENTH_NOTE=1/16
    KEY_G_MAJOR=1
    KEY_D_MAJOR=2
    KEY_A_MAJOR=3
    KEY_E_MAJOR=4
    KEY_B_MAJOR=5
    KEY_F_SHARP_MAJOR=6
    KEY_C_SHARP_MAJOR=7
    KEY_F_MAJOR=-1
    KEY_B_FLAT_MAJOR=-2
    KEY_E_FLAT_MAJOR=-3
    KEY_A_FLAT_MAJOR=-4
    KEY_D_FLAT_MAJOR=-5
    KEY_G_FLAT_MAJOR=-6
    KEY_C_FLAT_MAJOR=-7
    def __init__(self):
        self._key = 0
        self._sign = (4, 4)
        self._tempo = (120, 1/4)
        _tell('speaker', True)
    def time_signature(self, top=None, bottom=None):
        if top is None: return self._sign
        self._sign = (top, bottom or top)
        return self._sign
    def key_signature(self, key=None):
        if key is None: return self._key
        if isinstance(key, str): key = len(key) * (1 if '#' in key else -1)
        self._key = key
        return key
    def tempo(self, tempo=None, note_value=1/4):
        if tempo is None: return self._tempo
        self._tempo = (tempo, note_value)
        return self._tempo
    def beat(self, beat): return beat / self._tempo[1] * 60 / self._tempo[0]
    def note(self, note, natural=False):
        if isinstance(note, str):
            names = ('C','C#','D','D#','E','F','F#','G','G#','A','A#','B')
            name, octave = note[:-1], note[-1:]
            if name not in names or not octave.isdigit(): raise ValueError('Note ' + note + ' not found, note must in Music.NOTES')
            index = names.index(name) + 12 * (int(octave) + 1)
        else: index = int(note)
        if not natural:
            index += self._key
            index = max(21, min(108, index))
        return 440 * 2 ** ((index - 69) / 12)
    def _t_sound_play(self, filename, volume=None): yield _tell('sound', filename, volume) / 1000
    def sound_play(self, filename, volume=None): _run(self._t_sound_play(filename, volume))
    def sound_play_threading(self, filename, volume=None): _tell('sound', filename, volume)
    def sound_length(self, filename): return _tell('length', filename) / 1000
    def music_play(self, filename, loops=1, start=0.0, volume=None): _tell('music', 'play', filename, loops, volume)
    def music_set_volume(self, value): _tell('music', 'volume', value)
    def music_stop(self): _tell('music', 'stop')
    def music_pause(self): _tell('music', 'pause')
    def music_resume(self): _tell('music', 'resume')
    music_unpause = music_resume
    def _t_play_tone_for(self, freq, duration):
        _tell('tone', freq, duration * 1000)
        yield duration
    def play_tone_for(self, freq, duration): _run(self._t_play_tone_for(freq, duration))

# Speech
class _Voice:
    _lang = 'en-US'
    def __init__(self, *args, **options):
        self._o = {}
        for k, v in options.items():
            if k in ('model', 'voice'): getattr(self, 'set_' + k)(v)
    def _limit(self, name, value, low, high):
        if not isinstance(value, (int, float)) or not low <= value <= high: raise ValueError('%s should be in %d to %d, not "%s"' % (name, low, high, value))
        self._o[name] = value
    def _t_say(self, words, *a, **k):
        data = {'text': str(words), 'lang': self._lang, 'engine': type(self).__name__}
        data.update(self._o)
        yield from _asking('say', data)
    def say(self, words, *a, **k): _run(self._t_say(words))
class Espeak(_Voice):
    def set_amp(self, v): self._limit('amp', v, 0, 200)
    def set_speed(self, v): self._limit('speed', v, 80, 260)
    def set_gap(self, v): self._limit('gap', v, 0, 200)
    def set_pitch(self, v): self._limit('pitch', v, 0, 99)
class Pico2Wave(_Voice):
    def set_lang(self, lang):
        if lang not in ('en-US','en-GB','de-DE','es-ES','fr-FR','it-IT'): raise ValueError('Pico2Wave tento jazyk neumí. Vyber například en-US.')
        self._lang = lang
class Piper(_Voice):
    def _t_say(self, words, *a, **k):
        if 'model' not in self._o: raise ValueError('Model not set. Nejdřív vyber hlas blokem model hlasu, například cs_CZ-kasandra-medium.')
        yield from super()._t_say(words)
    def set_model(self, model):
        self._o['model'] = model
        self._lang = model.split('-')[0].replace('_', '-')
    def available_countrys(self): return ['cs_CZ', 'de_DE', 'en_GB', 'en_US']
    def available_models(self, country=None): return ['cs_CZ-jirka-low', 'cs_CZ-jirka-medium', 'cs_CZ-kasandra-medium', 'en_US-amy-low', 'en_US-ryan-low']
class EdgeTTS(_Voice):
    def set_voice(self, voice, spare=None):
        self._o['voice'] = voice
        self._lang = '-'.join(voice.split('-')[:2])
    def set_gain(self, v): self._o['gain'] = v
    def available_voices(self=None): return {'cs-CZ-VlastaNeural': 'Vlasta', 'cs-CZ-AntoninNeural': 'Antonín', 'en-US-JennyNeural': 'Jenny'}
class OpenAI_TTS(_Voice):
    _lang = 'cs-CZ'
    def set_voice(self, voice): self._o['voice'] = str(voice)
    def set_model(self, model): self._o['model'] = str(model)
    def set_api_key(self, k): pass
    def set_gain(self, v):
        if not isinstance(v, float): raise ValueError('Gain must be a float')
        self._o['gain'] = v
class TTS(Espeak):
    def lang(self, lang=None):
        if lang: self._lang = lang
        return self._lang
    def supported_lang(self): return ['en-US','en-GB','de-DE','es-ES','fr-FR','it-IT']
class Vosk:
    def __init__(self, language='en-us', *a, **k):
        self._lang = language
        self._words = []
        self._waked = False
        self._run = None
    def set_language(self, language): self._lang = language
    def set_wake_words(self, words): self._words = [words] if isinstance(words, str) else words
    def _hearing(self): return (yield from _asking('listen', {'lang': self._lang})).lower().strip(' .!?')
    def _hear(self): return _run(self._hearing())
    def _t_listen(self, stream=False, device=None, samplerate=None):
        return self._stream() if stream else (yield from self._hearing())
    def listen(self, stream=False, device=None, samplerate=None): return _run(self._t_listen(stream))
    def _stream(self):
        text = self._hear()
        words = text.split()
        for i in range(1, len(words)):
            yield {'done': False, 'partial': ' '.join(words[:i]), 'final': ''}
        yield {'done': True, 'partial': '', 'final': text}
    def _t_wait_until_heard(self, wake_words=None, print_callback=None):
        words = self._words if wake_words is None else [wake_words] if isinstance(wake_words, str) else wake_words
        while True:
            text = yield from self._hearing()
            if text in words: return text
            print('Slyším: ' + text)
    def wait_until_heard(self, wake_words=None, print_callback=None): return _run(self._t_wait_until_heard(wake_words))
    def heard_wake_word(self, print_callback=None): return self._hear() in self._words
    def start_listening_wake_words(self):
        self._waked = False
        flag = self._run = [True]
        _tell('hearing', True)
        def work():
            while flag[0]:
                text = _tell('heard')
                if text and text.lower().strip(' .!?') in self._words:
                    self._waked = True
                    break
                yield 0.05
            _tell('hearing', False)
        Thread(target=_Lib(work), daemon=True).start()
    def is_waked(self): return self._waked
    def stop_listening(self):
        if self._run: self._run[0] = False
        _tell('hearing', False)
    close = stop_listening

# Artificial intelligence
class LLM:
    def __init__(self, api_key=None, model=None, base_url=None, url=None, max_messages=20, authorization=None, **k):
        self.api_key = api_key
        self.model = model
        self.base_url = base_url
        self.max_messages = max_messages
        self.messages = []
        self._p = {}
    def set_api_key(self, k): self.api_key = k
    def set_model(self, m): self.model = m
    def set_base_url(self, u): self.base_url = u
    def set_max_messages(self, n): self.max_messages = n
    def set(self, name, value): self._p[name] = value
    def set_instructions(self, text): self.add_message('system', text)
    def set_welcome(self, text): self.add_message('assistant', text)
    def add_message(self, role, content, image_path=None):
        self.messages.append({'role': role, 'content': content, 'image': image_path})
        while len(self.messages) > self.max_messages:
            self.messages.pop(1 if self.messages[0]['role'] == 'system' and len(self.messages) > 1 else 0)
    def _t_prompt(self, msg, image_path=None, stream=False, **k):
        if not self.model: raise ValueError('Model not set')
        if not self.api_key: raise ValueError('API key not set')
        if isinstance(msg, str): self.add_message('user', msg, image_path)
        elif isinstance(msg, list): self.messages = msg
        else: raise ValueError('Prompt must be a string or a list of messages')
        if image_path and not _Path.exists(image_path): raise OSError('Snímek ' + image_path + ' neexistuje. Nejdřív ho vyfoť.')
        text = yield from _asking('llm', {'model': self.model, 'messages': self.messages, 'options': self._p})
        self.add_message('assistant', text)
        return self._parts(text) if stream else text
    def prompt(self, msg, image_path=None, stream=False, **k): return _run(self._t_prompt(msg, image_path, stream))
    def _parts(self, text):
        for i, word in enumerate(text.split(' ')):
            _wait(40)
            yield (' ' if i else '') + word
class OpenAI(LLM): pass
class Gemini(LLM): pass
class Qwen(LLM): pass
class Grok(LLM): pass
class Deepseek(LLM): pass
class Doubao(LLM): pass
class Ollama(LLM):
    def __init__(self, ip='localhost', *a, api_key='ollama', **k): super().__init__(*a, api_key=api_key, **k)
class VoiceAssistant:
    def __init__(self, llm, name='Buddy', with_image=True, tts_model=None, tts=None, stt_language='en-us', keyboard_enable=True, wake_enable=True,
            wake_word=None, answer_on_wake='Hi there', welcome=None, instructions=None, disable_think=False):
        self.llm = llm
        self.name = name
        self.with_image = with_image
        self.keyboard_enable = keyboard_enable
        self.wake_enable = wake_enable
        self.wake_word = wake_word or ['hey ' + name.lower()]
        self.answer_on_wake = answer_on_wake
        self.welcome = welcome or "Hi, I'm %s. Wake me up with: %s" % (name, ', '.join(self.wake_word))
        self.tts = tts or Piper(model=tts_model or 'en_US-ryan-low')
        self.stt = Vosk(language=stt_language)
        self.stt.set_wake_words(self.wake_word)
        self.llm.set_instructions((instructions or 'You are a helpful assistant, named %s.' % name).replace('{name}', name))
        self.running = False
        self.triggers = []
    def add_trigger(self, f): self.triggers.append(f)
    def on_start(self): pass
    def on_wake(self): pass
    def on_heard(self, text): pass
    def before_listen(self): pass
    def after_listen(self, text): pass
    def before_think(self, text): pass
    def after_think(self, text): pass
    def parse_response(self, text): return text
    def before_say(self, text): pass
    def after_say(self, text): pass
    def on_finish_a_round(self): pass
    def on_stop(self): pass
    def capture_image(self, path): _snap(path)
    def _trigger(self):
        while self.running:
            for f in self.triggers:
                hit, plain, message = f()
                if hit: return message, plain
            typed = self.keyboard_enable and _tell('heardTyped')
            if typed and typed.lower().strip(' .!?') not in self.wake_word: return typed, False
            if self.wake_enable and self.stt.is_waked():
                self.stt.stop_listening()
                self.on_wake()
                if self.answer_on_wake: self.tts.say(self.answer_on_wake)
                self.before_listen()
                text = self.stt.listen()
                print('heard: ' + text)
                self.after_listen(text)
                self.on_heard(text)
                return text, False
            _wait(20)
        return '', False
    def main(self):
        self.running = True
        self.on_start()
        self.tts.say(self.welcome)
        while self.running:
            if self.wake_enable: self.stt.start_listening_wake_words()
            message, plain = self._trigger()
            if self.wake_enable: self.stt.stop_listening()
            if not self.running: break
            self.before_think(message)
            path = None
            if self.with_image and not plain:
                path = './img_input.jpeg'
                self.capture_image(path)
            answer = self.llm.prompt(message, image_path=path).strip()
            print(answer)
            self.after_think(answer)
            answer = self.parse_response(answer)
            if answer:
                self.before_say(answer)
                self.tts.say(answer)
            self.on_finish_a_round()
            _wait(1000)
    def run(self):
        try: self.main()
        except KeyboardInterrupt: pass
        finally:
            self.running = False
            self.stt.stop_listening()
            self.on_stop()

_register(Thread, Timer, Event, Lock, RLock, Queue, Buzzer, Music, _Voice, Espeak, Pico2Wave, Piper, EdgeTTS, OpenAI_TTS, Vosk, LLM)
# The car
def _bound(v, low, high):
    if not isinstance(v, (int, float)): raise TypeError("unsupported type for this operation: '" + type(v).__name__ + "'")
    return max(low, min(high, v))
class Picarx:
    CONFIG='/opt/picar-x/picar-x.conf'
    DEFAULT_LINE_REF=[1000]*3
    DEFAULT_CLIFF_REF=[500]*3
    DIR_MIN=-30
    DIR_MAX=30
    CAM_PAN_MIN=-90
    CAM_PAN_MAX=90
    CAM_TILT_MIN=-35
    CAM_TILT_MAX=65
    def __init__(self, *a, **k):
        self.ultrasonic = Ultrasonic(_Own('D2'), _Own('D3'))
        self.grayscale = Grayscale_Module()
        saved = _tell('config')
        self.cliff_reference = saved.get('cliff') or list(self.DEFAULT_CLIFF_REF)
        self.line_reference = self.grayscale.reference(saved.get('line') or list(self.DEFAULT_LINE_REF))
        self.dir_current_angle = 0
        self.dir_cali_val = saved.get('steer') or 0
        self.cam_pan_cali_val = saved.get('pan') or 0
        self.cam_tilt_cali_val = saved.get('tilt') or 0
        self.cali_dir_value = saved.get('motors') or [1, 1]
        self.cali_speed_value = [0, 0]
        _tell('begin')
        self.set_dir_servo_angle(0)
        self.set_cam_pan_angle(0)
        self.set_cam_tilt_angle(0)
    def set_motor_speed(self, motor, speed):
        speed = _bound(speed, -100, 100)
        if motor not in (1, 2): raise IndexError('Motor je 1 (levý) nebo 2 (pravý).')
        v = speed * self.cali_dir_value[motor-1]
        _tell('wheel', motor-1, v if motor == 1 else -v, self.cali_speed_value[motor-1])
    def set_power(self, speed): self.set_motor_speed(1, speed); self.set_motor_speed(2, speed)
    def _drive(self, speed):
        self.set_motor_speed(1, speed)
        self.set_motor_speed(2, -speed)
    def forward(self, speed): self._drive(_bound(speed, -100, 100))
    def backward(self, speed): self._drive(-_bound(speed, -100, 100))
    def stop(self): self._drive(0); _wait(4)
    def set_dir_servo_angle(self, v): self.dir_current_angle = _bound(v, -30, 30); _tell('servo', 'steer', self.dir_current_angle + self.dir_cali_val)
    def set_cam_pan_angle(self, v): self._pan = _bound(v, -90, 90); _tell('servo', 'pan', self._pan - self.cam_pan_cali_val)
    def set_cam_tilt_angle(self, v): self._tilt = _bound(v, -35, 65); _tell('servo', 'tilt', self._tilt - self.cam_tilt_cali_val)
    def dir_servo_calibrate(self, v): self.dir_cali_val = v; _tell('config', 'steer', v); self.set_dir_servo_angle(0)
    def cam_pan_servo_calibrate(self, v): self.cam_pan_cali_val = v; _tell('config', 'pan', v); self.set_cam_pan_angle(0)
    def cam_tilt_servo_calibrate(self, v): self.cam_tilt_cali_val = v; _tell('config', 'tilt', v); self.set_cam_tilt_angle(0)
    def motor_direction_calibrate(self, motor, v): self.cali_dir_value[motor-1] = 1 if v == 1 else -1; _tell('config', 'motors', self.cali_dir_value)
    def motor_speed_calibration(self, v): raise TypeError("'int' object does not support item assignment")
    def get_distance(self): return self.ultrasonic.read()
    def get_grayscale_data(self): return self.grayscale.read()
    def _three(self, v):
        if not isinstance(v, list) or len(v) != 3: raise ValueError('grayscale reference must be a 1*3 list')
        return v
    def set_line_reference(self, v): self.line_reference = self.grayscale.reference(self._three(v)); _tell('config', 'line', v)
    set_grayscale_reference = set_line_reference
    def set_cliff_reference(self, v): self.cliff_reference = self._three(v); _tell('config', 'cliff', v)
    def get_line_status(self, data): return self.grayscale.read_status(data)
    def get_cliff_status(self, data): return any(data[i] <= self.cliff_reference[i] for i in range(3))
    def reset(self): self.stop(); self.set_dir_servo_angle(0); self.set_cam_tilt_angle(0); self.set_cam_pan_angle(0)
    def close(self): self.reset()
class _Own:
    def __init__(self, pin): self.pin = pin

# Prepared moves are written as (steer, pan, tilt, drive, spin, seconds). None keeps the previous value.
def _moves(id):
    n = None
    return {
        'shake_head': [(n, a, n, n, n, .13) for a in (60,-50,40,-30,20,-10,10,-5,0)],
        'nod': [(n, n, a, n, n, .13) for a in (5,-30,5,-30,0)],
        'wave_hands': [(n, n, 20, n, n, .05)] + [(a, n, n, n, n, .12) for a in (-25,25,-25,25)],
        'resist': [(-a, a, 10, n, n, .12) for a in (15,-15,15,-15,15,-15)],
        'act_cute': [(n, n, -20, (5 if i % 2 else -5), n, .03) for i in range(30)],
        'rub_hands': [(a, n, n, n, n, .45) for a in (-6,6)*5],
        'think': [(i*2, i*3, -i*2, n, n, .05) for i in range(11)] + [(n,n,n,n,n,1), (10,15,-10,n,n,.1)],
        'keep_think': [(i*2, i*3, -i*2, n, n, .05) for i in range(11)],
        'twist_body': [(d*-10, d*-20, n, n, d*20, .1) if d else (0, 0, n, n, 0, .1) for d in (1,0,-1,0)*3],
        'celebrate': [(d*a, d*a*2, 20, n, n, t) for d in (1,-1) for a, t in ((30,.3),(10,.1),(30,.3),(0,.2))],
        'depressed': [(n, n, a, n, n, .12) for a in (20,-22,10,-22,0,-22,-10,-22,-15,-22)] + [(n,n,-22,n,n,1.5)],
        'forward': [(n, n, n, 5, n, 1)], 'backward': [(n, n, n, -5, n, 1)],
    }[id]
def _play(car, id):
    if id not in ('shake_head', 'forward', 'backward'): car.reset()
    for steer, pan, tilt, drive, spin, wait in _moves(id):
        if steer is not None: car.set_dir_servo_angle(steer)
        if pan is not None: car.set_cam_pan_angle(pan)
        if tilt is not None: car.set_cam_tilt_angle(tilt)
        if drive is not None: car._drive(drive)
        if spin is not None: car.set_power(spin)
        yield wait
    if id not in ('keep_think', 'shake_head', 'nod'): car.reset()
    elif id != 'keep_think': car.set_cam_pan_angle(0)
def _gesture(id):
    def act(car): _run(_play(car, id))
    _pie_twins[act] = lambda car: _play(car, id)
    return act
_gestures = {id:_gesture(id) for id in ('shake_head','nod','wave_hands','resist','act_cute','rub_hands','think','keep_think','twist_body','celebrate','depressed','forward','backward')}
_actions = {k.replace('_',' '):v for k,v in _gestures.items() if k != 'keep_think'}
def _honking(music): music.sound_play_threading('../sounds/car-double-horn.wav', 100)
def _engine(music): music.sound_play_threading('../sounds/car-start-engine.wav', 50)
_sounds = {'honking':_honking, 'start engine':_engine}
class ActionStatus:
    STANDBY='standby'
    THINK='think'
    ACTIONS='actions'
    ACTIONS_DONE='actions_done'
class ActionFlow:
    def __init__(self, car):
        self.car = car
        self.music = Music()
        self.queue = []
        self.running = False
        self._busy = self._think = False
        self.status = 'standby'
        self.thread = None
    def start(self):
        self.running = True
        self.queue = []
        def work():
            while self.running:
                if self.queue:
                    self._busy = True
                    name = self.queue.pop(0)
                    if name in _sounds: _sounds[name](self.music)
                    else:
                        for wait in _play(self.car, name.replace(' ','_')): yield wait
                    yield 0.5
                    self._busy = bool(self.queue)
                    if not self.queue: self.status = 'standby'
                elif self._think:
                    self._think = False
                    for wait in _play(self.car, 'keep_think'): yield wait
                yield 0.01
        self.thread = Thread(target=_Lib(work))
        self.thread.start()
    def add_action(self, *actions):
        for a in actions:
            if a in _actions or a in _sounds: self.queue.append(a)
            else: print('action %s not found' % a)
        self.status = 'actions'
    def set_status(self, status):
        if status == 'think' and self.status != 'think': self._think = True
        self.status = status
    def _t_wait_actions_done(self):
        while (self.queue or self._busy) and self.running: yield 0.01
    def wait_actions_done(self): _run(self._t_wait_actions_done())
    def stop(self):
        self.running = False
        if self.thread: self.thread.join()

_register(ActionFlow)
# Camera
class _Seen:
    def __init__(self, what): self._what = what
    def _all(self): return _tell('seen', self._what)
    def __getitem__(self, k):
        d = self._all()
        if k not in d:
            _real_print('Nejdřív zapni hledání, které hodnotu ' + str(k) + ' zjišťuje.')
            raise KeyError(k)
        return d[k]
    def get(self, k, other=None): return self._all().get(k, other)
    def __contains__(self, k): return k in self._all()
    def keys(self): return self._all().keys()
    def items(self): return self._all().items()
class _Objects:
    def _all(self): return _tell('seen', 'objects')
    def __len__(self): return len(self._all())
    def __iter__(self): return iter(self._all())
    def __getitem__(self, i): return self._all()[i]
    def __repr__(self): return repr(self._all())
def _switch(name): return staticmethod(lambda flag=False: _tell('detector', name, bool(flag)))
class Vilib:
    camera_width=640
    camera_height=480
    detect_obj_parameter=_Seen('all')
    image_classification_obj_parameter=_Seen('classify')
    object_detection_list_parameter=_Objects()
    rec_video_set={'name':'default','path':'/home/pi/Videos','fps':30.0,'framesize':(640,480)}
    @staticmethod
    def camera_start(vflip=False, hflip=False, size=None): _tell('camera', True, bool(vflip), bool(hflip))
    @staticmethod
    def camera_close(): _tell('camera', False, False, False)
    @staticmethod
    def display(local=True, web=True): _tell('display', bool(local or web))
    @staticmethod
    def show_fps(*a, **k): _tell('fps', True)
    @staticmethod
    def hide_fps(): _tell('fps', False)
    @staticmethod
    def take_photo(photo_name, path='/home/pi/Pictures'):
        if not _tell('cameraOn'): return False
        while path.endswith('/') and len(path) > 1: path = path[:-1]
        _makedirs(path)
        full = path + '/' + photo_name + '.jpg'
        _snap(full)
        return True
    @staticmethod
    def rec_video_run(): _tell('record', 'ready', Vilib.rec_video_set['path'] + '/' + Vilib.rec_video_set['name'] + '.avi')
    @staticmethod
    def rec_video_start(): _tell('record', 'start')
    @staticmethod
    def rec_video_pause(): _tell('record', 'pause')
    @staticmethod
    def rec_video_stop():
        full = _tell('record', 'stop')
        if full:
            _makedirs(_Path.dirname(full))
            with open(full, 'w') as f: f.write('avi')
    @staticmethod
    def color_detect(color='red'):
        if color != 'close' and color not in ('red','orange','yellow','green','blue','purple','magenta'): raise KeyError(color)
        _tell('detector', 'color', False if color == 'close' else color)
    @staticmethod
    def close_color_detection(): _tell('detector', 'color', False)
    face_detect_switch=_switch('face')
    traffic_detect_switch=_switch('traffic')
    qrcode_detect_switch=_switch('qr')
    hands_detect_switch=_switch('hands')
    pose_detect_switch=_switch('pose')
    object_detect_switch=_switch('objects')
    image_classify_switch=_switch('classify')
    @staticmethod
    def make_qrcode(data, path=None, *a, **k): _tell('qrcode', str(data))
    @staticmethod
    def display_qrcode(local=True, web=True): _tell('qrshow', bool(local or web))
    @staticmethod
    def set_controls(c): pass
    @staticmethod
    def get_controls(): return {}
def _keep_path(path): pass
for _n in ('image_classify_set_model','image_classify_set_labels','object_detect_set_model','object_detect_set_labels'): setattr(Vilib, _n, staticmethod(_keep_path))

class Picamera2:
    def create_still_configuration(self, *a, **k): return {}
    create_preview_configuration = create_video_configuration = create_still_configuration
    def configure(self, c): pass
    def start(self, *a, **k): _tell('camera', True, False, False)
    def stop(self): _tell('camera', False, False, False)
    close = stop
    def capture_file(self, path, *a, **k): _snap(path)
_module('picamera2', Picamera2=Picamera2)

# Remote control from a phone
class SunFounderController:
    def __init__(self, port=8765): self._on = False
    def set_name(self, name=None): _tell('remote', 'name', name)
    def set_type(self, type=None): pass
    def start(self): self._on = True; _tell('remote', 'start')
    def close(self): self._on = False; _tell('remote', 'close')
    def get(self, key='A', default=None):
        v = _tell('remoteGet', key) if self._on else None
        return default if v is None else v
    def getall(self): return _tell('remoteAll') if self._on else {}
    def set(self, key='A_region', value=None): _tell('remote', 'set', key, value)
    @property
    def is_received(self): return self._on

class _Keys:
    def __getattr__(self, name):
        if name.startswith('__'): raise AttributeError(name)
        return 'simulace'
_llms = dict(LLM=LLM, OpenAI=OpenAI, Gemini=Gemini, Qwen=Qwen, Grok=Grok, Deepseek=Deepseek, Doubao=Doubao, Ollama=Ollama)
_voices = dict(Espeak=Espeak, Pico2Wave=Pico2Wave, Piper=Piper, EdgeTTS=EdgeTTS, OpenAI_TTS=OpenAI_TTS, TTS=Piper)
_module('utils', **{k:_hat[k] for k in ('reset_mcu','set_volume','get_ip','get_battery_voltage','mapping','run_command','enable_speaker','disable_speaker')})
_module('robot_hat', Music=Music, TTS=TTS, utils=sys.modules['utils'], **_hat)
sys.modules['robot_hat.utils'] = sys.modules['utils']
del sys.modules['utils']
_module('picarx', Picarx=Picarx, utils=sys.modules['robot_hat.utils'])
sys.modules['picarx.utils'] = sys.modules['robot_hat.utils']
sys.modules['picarx.picarx'] = sys.modules['picarx']
for _n, _names in (('music', dict(Music=Music)), ('tts', _voices), ('stt', dict(Vosk=Vosk, STT=Vosk)), ('llm', _llms), ('voice_assistant', dict(VoiceAssistant=VoiceAssistant)),
        ('led', dict(LED=LED)), ('preset_actions', dict(ActionFlow=ActionFlow, ActionStatus=ActionStatus, actions_dict=_actions, sounds_dict=_sounds, honking=_honking, start_engine=_engine, **_gestures))):
    _module('part_' + _n, **_names)
    for _p in ('picarx.', 'robot_hat.'): sys.modules[_p + _n] = sys.modules['part_' + _n]
    setattr(sys.modules['picarx'], _n, sys.modules['part_' + _n])
    del sys.modules['part_' + _n]
_module('vilib', Vilib=Vilib)
_module('sunfounder_controller', SunFounderController=SunFounderController)
_module('secret', **{k:'simulace' for k in ('MISTRAL_API_KEY','OPENAI_API_KEY','GEMINI_API_KEY','QWEN_API_KEY','GROK_API_KEY','DEEPSEEK_API_KEY','DOUBAO_API_KEY','API_KEY')})
`
// Files that must exist so that MicroPython creates a module for each library.
export const carFiles = ['queue', 'os', 're', 'json', 'pydoc', 'picamera2', 'threading', 'readchar', 'utils', 'robot_hat', 'picarx', 'part_music', 'part_tts', 'part_stt', 'part_llm', 'part_voice_assistant', 'part_led', 'part_preset_actions', 'vilib', 'sunfounder_controller', 'secret']
