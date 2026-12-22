from machine import Pin
from time import sleep_ms

signal = Pin(34, Pin.IN)
led = Pin(25, Pin.OUT)
previous = None
while True:
    level = signal.value()
    if level != previous:
        led.value(level)
        print("IN:", level)
        previous = level
    sleep_ms(100)
