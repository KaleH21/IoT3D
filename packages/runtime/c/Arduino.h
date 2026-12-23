#ifndef IOTLAB_ARDUINO_H
#define IOTLAB_ARDUINO_H

#include <stdio.h>
#include "iotlab.h"

#define INPUT GPIO_MODE_INPUT
#define OUTPUT GPIO_MODE_OUTPUT
#define LOW 0
#define HIGH 1

static void pinMode(int pin, int mode) { gpio_set_direction(pin, mode); }
static void digitalWrite(int pin, int level) { gpio_set_level(pin, level); }
static int digitalRead(int pin) { return gpio_get_level(pin); }
static void delay(unsigned long ms) { delay_ms(ms > 60000 ? 60001 : (int)ms); }

static void iotlab_serial_begin(unsigned long baud) { (void)baud; }
static void iotlab_serial_print_text(const char *value) { printf("%s", value); }
static void iotlab_serial_print_int(int value) { printf("%d", value); }
static void iotlab_serial_println_text(const char *value) { printf("%s\n", value); }
static void iotlab_serial_println_int(int value) { printf("%d\n", value); }
static void iotlab_serial_newline(void) { printf("\n"); }

#endif
