import sys
import time
import _lab

def _call(action, pin, value):
    result = _lab.io(action, pin, value)
    if isinstance(result, str):
        raise ValueError(result)
    return result

class Serial:
    """IoTLab Monitor byte queue. No UART pin or baud emulation."""
    @staticmethod
    def available():
        return _call('available', 0, 0)

    @staticmethod
    def read():
        return _call('serial', 0, 0)

class Pin:
    IN = 0
    OUT = 1
    def __init__(self, pin, mode, *, value=None):
        if type(pin) is not int or mode not in (Pin.IN, Pin.OUT):
            raise ValueError("Pin(number, Pin.IN/OUT)")
        self.pin = pin
        self.mode = mode
        if mode == Pin.OUT:
            _call('write', pin, int(bool(value)))
        else:
            _call('input', pin, 0)

    def value(self, v=None):
        if v is None:
            return _call('read', self.pin, 0)
        if self.mode != Pin.OUT:
            raise ValueError("Pin.IN")
        _call('write', self.pin, int(bool(v)))

    def on(self):
        self.value(1)

    def off(self):
        self.value(0)

def sleep_ms(ms):
    if type(ms) is not int or not 0 <= ms <= 60000:
        raise ValueError("sleep_ms: 0..60000 ms")
    _call('sleep', 0, ms)

time.sleep_ms = sleep_ms
time.sleep = lambda s: sleep_ms(int(s * 1000))
time.ticks_ms = lambda: _call('ticks', 0, 0)
sys.modules['machine'] = sys.modules[__name__]

# IoTLab teaching adapters. These calls are functional models only.
class ADC:
    def __init__(self, pin):
        self.pin = pin

    def read(self):
        return _call('adc', self.pin, 0)

class LabDHT:
    def __init__(self, pin):
        self.pin = pin

    def read(self):
        packed = _call('climate', self.pin, 0)
        return packed // 1000, packed % 1000

def _byte(n):
    if type(n) is not int or not 0 <= n <= 255:
        raise ValueError("0..255")
    return n

class LabI2C:
    def __init__(self, sda, scl):
        self.bus = (_byte(sda) << 16) | (_byte(scl) << 8)

    def display(self, address, temperature, humidity):
        _call('screen', self.bus | _byte(address), _byte(temperature) * 1000 + _byte(humidity))

class I2C:
    """Byte-level I2C controller for ICs on the workbench. No SDA/SCL waveform."""
    def __init__(self, id=0, *, scl, sda, freq=400000):
        self.pins = (_byte(getattr(sda, 'pin', sda)) << 8) | _byte(getattr(scl, 'pin', scl))

    def _op(self, op, byte=0):
        return _call('i2c', self.pins, (op << 8) | _byte(byte))

    def _start(self, address, read):
        if type(address) is not int or not 0x08 <= address <= 0x77:
            raise ValueError("I2C: 0x08..0x77")
        if not self._op(0, (address << 1) | read):
            self._op(3)
            raise OSError(19)

    def scan(self):
        found = []
        for address in range(0x08, 0x78):
            if self._op(0, address << 1):
                found.append(address)
            self._op(3)
        return found

    def writeto(self, address, data):
        self._start(address, 0)
        for byte in data:
            self._op(1, byte)
        self._op(3)
        return len(data)

    def readfrom(self, address, count):
        self._start(address, 1)
        data = bytes([self._op(2) for _ in range(count)])
        self._op(3)
        return data

    def writeto_mem(self, address, register, data):
        self.writeto(address, bytes([_byte(register)]) + bytes(data))

    def readfrom_mem(self, address, register, count):
        self._start(address, 0)
        self._op(1, register)
        return self.readfrom(address, count)

class LabPWM:
    def __init__(self, pin):
        self.pin = pin

    def width_us(self, width):
        _call('pwm', self.pin, width)

    def duty(self, level):
        _call('duty', self.pin, level)

    def tone(self, hz):
        _call('tone', self.pin, hz)

def pulse_us(trigger, echo, timeout):
    return _call('pulse', (_byte(trigger) << 8) | _byte(echo), timeout)

class LabMQTT:
    @staticmethod
    def publish(topic, temperature):
        if type(topic) is not str or type(temperature) is not int or not 0 <= temperature <= 65535:
            raise ValueError('LabMQTT.publish(topic, 0..65535)')
        _call('publish', topic, temperature)

    @staticmethod
    def read(topic):
        if type(topic) is not str:
            raise ValueError('LabMQTT.read(topic)')
        value = _call('receive', topic, 0)
        return None if value < 0 else value
