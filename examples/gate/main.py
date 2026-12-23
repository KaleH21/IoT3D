from machine import LabPWM, pulse_us
from time import sleep_ms

door = LabPWM(25)
while True:
    echo = pulse_us(26, 34, 20000)
    near = 0 < echo < 30 * 58
    door.width_us(2000 if near else 1000)
    print("Echo", echo)
    sleep_ms(200)
