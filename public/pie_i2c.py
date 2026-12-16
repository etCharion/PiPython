"""b(M)acke the Pie · ovladače SHT31 a BH1750 pro MicroPython, verze 2."""
from time import sleep_ms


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
