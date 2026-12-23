#ifndef IOTLAB_H
#define IOTLAB_H
#define GPIO_MODE_INPUT 1
#define GPIO_MODE_OUTPUT 2
import int gpio_set_direction(int pin, int mode);
import int gpio_set_level(int pin, int level);
import int gpio_get_level(int pin);
import void delay_ms(int ms);
import int serial_available(void);
import int serial_read(void);
import int lab_i2c_begin(int sda, int scl);
import void lab_i2c_begin_tx(int address);
import int lab_i2c_write(int value);
import int lab_i2c_end_tx(void);
import int lab_i2c_request(int address, int count);
import int lab_i2c_available(void);
import int lab_i2c_read(void);
/* IoTLab functional adapters. DHT packs temperature * 1000 + RH. */
import int lab_adc(int pin);
import int lab_dht(int pin);
import void lab_display(int sda, int scl, int address, int temperature, int humidity);
import int lab_pulse_us(int trigger, int echo, int timeout);
import void lab_pwm_us(int pin, int width);
import void lab_duty(int pin, int level);
import void lab_tone(int pin, int hz);
#endif
