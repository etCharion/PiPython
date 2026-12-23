"""b(M)acke the Pi · ovladače I²C pro MicroPython, verze 3."""
try:
    from time import sleep_ms
except ImportError:  # Python na Raspberry Pi 4
    from time import sleep

    def sleep_ms(ms):
        sleep(ms / 1000)


def _word(data, offset):
    crc = 0xff
    for byte in data[offset:offset + 2]:
        crc ^= byte
        for _ in range(8):
            crc = ((crc << 1) ^ (0x31 if crc & 0x80 else 0)) & 0xff
    if crc != data[offset + 2]:
        raise OSError("SHT31: chyba kontrolního součtu CRC")
    return (data[offset] << 8) | data[offset + 1]


class SHT31:
    def __init__(self, bus, address=0x44):
        self.bus = bus
        self.address = address

    def measure(self):
        self.bus.writeto(self.address, b'\x24\x00')
        sleep_ms(20)
        return self._result()

    async def measure_async(self):
        import asyncio
        self.bus.writeto(self.address, b'\x24\x00')
        await asyncio.sleep_ms(20)
        return self._result()

    def _result(self):
        data = self.bus.readfrom(self.address, 6)
        t = -45 + 175 * _word(data, 0) / 65535
        rh = 100 * _word(data, 3) / 65535
        return round(t, 1), round(rh, 1)

    def temperature(self):
        return self.measure()[0]

    def humidity(self):
        return self.measure()[1]


class BH1750:
    def __init__(self, bus, address=0x23):
        self.bus = bus
        self.address = address

    def lux(self):
        self.bus.writeto(self.address, b'\x20')
        sleep_ms(185)
        return self._result()

    async def lux_async(self):
        import asyncio
        self.bus.writeto(self.address, b'\x20')
        await asyncio.sleep_ms(185)
        return self._result()

    def _result(self):
        data = self.bus.readfrom(self.address, 2)
        return round(((data[0] << 8) | data[1]) / 1.2, 1)

class _Module:
    def __init__(self, bus, address):
        self.bus = bus
        self.address = address
        self.sim = getattr(bus, "_pie_read", None)
        if self.sim:
            self.sim(address, self.model, "")
        else:
            self._init()

    def _read(self, reg, n):
        return self.bus.readfrom_mem(self.address, reg, n)

    def _write(self, reg, value):
        self.bus.writeto_mem(self.address, reg, bytes((value,)))


class BME280(_Module):
    model = "BME280"

    def _init(self):
        from struct import unpack
        sleep_ms(5)
        if self._read(0xd0, 1)[0] != 0x60:
            raise OSError("Na adrese není BME280")
        self.cal = unpack("<HhhHhhhhhhhh", self._read(0x88, 24))
        h1 = self._read(0xa1, 1)[0]
        h2, h3, a, b, c, h6 = unpack("<hBbBbb", self._read(0xe1, 7))
        self.h = h1, h2, h3, a * 16 + (b & 15), c * 16 + (b >> 4), h6
        self._write(0xf2, 1)

    def _measure(self):
        if self.sim:
            return tuple(self.sim(self.address, self.model, k) for k in ("", "air_temperature", "air_humidity"))
        self._write(0xf4, 0x25)  # forced, pressure and temperature x1
        sleep_ms(15)
        d = self._read(0xf7, 8)
        raw_p = (d[0] << 12) | (d[1] << 4) | (d[2] >> 4)
        raw_t = (d[3] << 12) | (d[4] << 4) | (d[5] >> 4)
        raw_h = d[6] * 256 + d[7]
        # Bosch BME280 datasheet, appendix 8.1. All channels use t_fine.
        t1, t2, t3, p1, p2, p3, p4, p5, p6, p7, p8, p9 = self.cal
        delta = raw_t / 131072 - t1 / 8192
        fine = delta * (8 * t2 + delta * t3)
        v = fine / 2 - 64000
        offset = v * v * p6 / 131072 + v * p5 / 2 + p4 * 65536
        scale = (1 + (p3 * v * v / 524288 + p2 * v) / 17179869184) * p1
        if not scale:
            raise OSError("BME280: chyba kalibrace")
        p = (1048576 - raw_p - offset / 4096) * 6250 / scale
        p += (p9 * p * p / 2147483648 + p8 * p / 32768 + p7) / 16
        h1, h2, h3, h4, h5, h6 = self.h
        h = fine - 76800
        h = (raw_h - h4 * 64 - h5 * h / 16384) * h2 / 65536 * (1 + h6 * h / 67108864 * (1 + h3 * h / 67108864))
        h *= 1 - h1 * h / 524288
        return round(p / 100, 1), round(fine / 5120, 1), round(max(0, min(100, h)), 1)

    def pressure(self):
        return self._measure()[0]

    def air_temperature(self):
        return self._measure()[1]

    def air_humidity(self):
        return self._measure()[2]


class LIS3DH(_Module):
    model = "LIS3DH"

    def _init(self):
        if self._read(0x0f, 1)[0] != 0x33:
            raise OSError("Na adrese není LIS3DH")
        self._write(0x23, 0x88)  # BDU, ±2 g, high resolution
        self._write(0x20, 0x57)  # 100 Hz, XYZ
        sleep_ms(80)

    def _axis(self, i):
        if self.sim:
            return self.sim(self.address, self.model, ("", "accel_y", "accel_z")[i])
        from struct import unpack
        raw = unpack("<h", self._read(0xa8 + i * 2, 2))[0]
        return (raw >> 4) / 1000

    def accel_x(self):
        return self._axis(0)

    def accel_y(self):
        return self._axis(1)

    def accel_z(self):
        return self._axis(2)


class VL53L0X(_Module):
    model = "VL53L0X"

    def _init(self):
        from pie_vl53 import VL53L0X as Driver
        self.driver = Driver(self.bus, self.address, io_timeout_ms=500)

    def distance(self):
        mm = self.sim(self.address, self.model, "") if self.sim else self.driver.range
        return mm if 0 < mm <= 2000 else 0
