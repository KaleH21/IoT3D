#include "iotlab.h"

int main(void) {
    gpio_set_direction(33, GPIO_MODE_INPUT);
    gpio_set_direction(25, GPIO_MODE_OUTPUT);
    while (1) {
        gpio_set_level(25, gpio_get_level(33) == 0);
        delay_ms(100);
    }
    return 0;
}
