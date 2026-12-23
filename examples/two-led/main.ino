void setup() {
    pinMode(25, OUTPUT);
    pinMode(26, OUTPUT);
}

void show(int first, int second) {
    digitalWrite(25, first);
    digitalWrite(26, second);
    delay(500);
}

void loop() {
    show(HIGH, LOW);
    show(LOW, HIGH);
    show(HIGH, HIGH);
    show(LOW, LOW);
}
