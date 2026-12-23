from machine import LabDHT, LabI2C
from time import sleep_ms

sensor = LabDHT(27)
bus = LabI2C(sda=21, scl=22)
while True:
    temp, rh = sensor.read()
    bus.display(0x3C, temp, rh)
    print(temp, "C", rh, "%")
    sleep_ms(2000)
