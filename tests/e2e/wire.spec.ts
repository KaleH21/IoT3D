import {test,expect} from '@playwright/test'

const programs={
  c:`#include <stdio.h>
#include "iotlab.h"
int main(void) {
  lab_i2c_begin(21,22);
  lab_i2c_begin_tx(0x20);
  lab_i2c_write(254);
  if (lab_i2c_end_tx()) return 1;
  if (lab_i2c_request(0x20,1)==1) printf("PCF=%d\\n",lab_i2c_read());
  delay_ms(5000);
  return 0;
}`,
  arduino:`#include <Wire.h>
void setup() {
  Wire.begin();
  Wire.beginTransmission(0x20);
  Wire.write(254);
  if (Wire.endTransmission()==0) {
    Wire.requestFrom(0x20,1);
    if (Wire.available()) {
      Serial.print("PCF=");
      Serial.println(Wire.read());
    }
  }
}
void loop() { delay(5000); }`
}
for(const [language,source] of Object.entries(programs)){
  test('C04 · I²C PCF8574 qua '+language,async({page})=>{
    const errors:string[]=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto('/')
    await page.getByText('I²C với ADS1115 và PCF8574',{exact:true}).click()
    await page.getByLabel('Ngôn ngữ').selectOption(language)
    await page.locator('.cm-content').click()
    await page.keyboard.press('Control+a')
    await page.keyboard.insertText(source)
    await page.locator('.run').click()
    await expect(page.locator('pre')).toContainText('PCF=254',{timeout:20000})
    await expect(page.locator('.readout')).toContainText('d1 sáng')
    await page.getByTitle('Dừng',{exact:true}).click()
    expect(errors).toEqual([])
  })
}
