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
        if topic != 'greenhouse/temperature' or type(temperature) is not int:
            raise ValueError('greenhouse/temperature')
        _call('publish', 0, temperature)

    @staticmethod
    def read(topic):
        if topic != 'greenhouse/temperature':
            raise ValueError('greenhouse/temperature')
        value = _call('receive', 0, 0)
        return None if value < 0 else value
