const int ledPin = 25;

void setup() {
    pinMode(ledPin, OUTPUT);
    Serial.begin(115200);
}

void loop() {
    digitalWrite(ledPin, HIGH);
    Serial.println("GPIO25 = 1");
    delay(500);

    digitalWrite(ledPin, LOW);
    Serial.println("GPIO25 = 0");
    delay(500);
}
