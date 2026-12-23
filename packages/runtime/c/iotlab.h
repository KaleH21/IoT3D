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
#endif
