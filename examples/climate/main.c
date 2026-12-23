#include "iotlab.h"

int main(void) {
    while (1) {
        int sample = lab_dht(27);
        lab_display(21, 22, 0x3C, sample / 1000, sample % 1000);
        delay_ms(2000);
    }
    return 0;
}
