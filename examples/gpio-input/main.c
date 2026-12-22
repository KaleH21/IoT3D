#include <stdio.h>
#include "iotlab.h"

int main(void) {
    int previous = -1;
    gpio_set_direction(34, GPIO_MODE_INPUT);
    gpio_set_direction(25, GPIO_MODE_OUTPUT);
    while (1) {
        int level = gpio_get_level(34);
        if (level != previous) {
            gpio_set_level(25, level);
            printf("IN: %d\n", level);
            previous = level;
        }
        delay_ms(100);
    }
    return 0;
}
