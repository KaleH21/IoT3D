from machine import Pin
from time import sleep_ms

key = Pin(33, Pin.IN)
led = Pin(25, Pin.OUT)
while True:
    pressed = key.value() == 0
    led.value(pressed)
    sleep_ms(100)
