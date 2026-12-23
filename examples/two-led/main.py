from machine import Pin
from time import sleep_ms

left = Pin(25, Pin.OUT)
right = Pin(26, Pin.OUT)

def show(first, second):
    left.value(first)
    right.value(second)
    sleep_ms(2 * 250)

while True:
    show(1, 0)
    show(0, 1)
    show(1, 1)
    show(0, 0)
