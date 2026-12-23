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
