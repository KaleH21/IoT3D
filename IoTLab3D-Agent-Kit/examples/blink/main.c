#include <stdio.h>
#include "iotlab.h"

int main(void) {
    int level = 1;
    gpio_set_direction(25, GPIO_MODE_OUTPUT);
    while (1) {
        gpio_set_level(25, level);
        printf("GPIO25 = %d\n", level);
        delay_ms(500);
        level = 1 - level;
    }
    return 0;
}
