from machine import Pin
from time import sleep_ms

left = Pin(25, Pin.OUT)
right = Pin(26, Pin.OUT)
near = Pin(34, Pin.IN)

while True:
    drive = 1 - near.value()
    left.value(drive)
    right.value(drive)
    sleep_ms(50)
