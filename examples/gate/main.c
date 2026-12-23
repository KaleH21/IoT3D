#include "iotlab.h"

int main(void) {
    while (1) {
        int echo = lab_pulse_us(26, 34, 20000);
        lab_pwm_us(25, echo > 0 && echo < 30 * 58 ? 2000 : 1000);
        delay_ms(200);
    }
    return 0;
}
