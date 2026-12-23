#include "iotlab.h"

void show(int first, int second) {
    gpio_set_level(25, first);
    gpio_set_level(26, second);
    delay_ms(500);
}

int main(void) {
    gpio_set_direction(25, GPIO_MODE_OUTPUT);
    gpio_set_direction(26, GPIO_MODE_OUTPUT);
    while (1) {
        show(1, 0);
        show(0, 1);
        show(1, 1);
        show(0, 0);
    }
    return 0;
}
