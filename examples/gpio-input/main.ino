const int inputPin = 34;
const int ledPin = 25;

void setup() {
    pinMode(inputPin, INPUT);
    pinMode(ledPin, OUTPUT);
    Serial.begin(115200);
}

void loop() {
    int level = digitalRead(inputPin);
    digitalWrite(ledPin, level);
    Serial.print("IN: ");
    Serial.println(level);
    delay(100);
}
