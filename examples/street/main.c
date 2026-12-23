#include "iotlab.h"

int main(void) {
    int threshold = 2000;
    gpio_set_direction(25, GPIO_MODE_OUTPUT);
    while (1) {
        int raw = lab_adc(34);
        gpio_set_level(25, raw < threshold);
        delay_ms(200);
    }
    return 0;
}
