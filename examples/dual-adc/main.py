from machine import ADC
from time import sleep_ms

light = ADC(34)
dial = ADC(35)
while True:
    print("LDR", light.read(), "POT", dial.read())
    sleep_ms(500)
