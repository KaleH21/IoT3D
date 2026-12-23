from machine import Pin, ADC
from time import sleep_ms

light = ADC(34)
lamp = Pin(25, Pin.OUT)
threshold = 2000
while True:
    raw = light.read()
    lamp.value(raw < threshold)
    print("ADC", raw)
    sleep_ms(200)
