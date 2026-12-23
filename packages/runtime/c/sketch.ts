// Preserve string literals, comments, and line numbers in compiler diagnostics.
const token = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|#[ \t]*include[ \t]*<Wire\.h>|\b(?:Serial|Wire)\b(\s*\.\s*)(begin|print|println|available|read|beginTransmission|endTransmission|requestFrom|write)(\s*\()/g
const wireMethods=new Map(Object.entries({
  begin:'begin',beginTransmission:'begin_tx',endTransmission:'end_tx',
  write:'write',requestFrom:'request',available:'available',read:'read'
}))
const leadingTrivia = /^(?:\s|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)+/

export function adaptSketch(source: string) {
  return source.replace(token, (match, separator?: string, method?: string, open?: string, offset?: number) => {
    // c2wasm only searches the supplied project files for quoted includes.
    if(match.startsWith('#'))return '#include "Wire.h"'
    if (separator === undefined || method === undefined || open === undefined || offset === undefined) return match
    const next = source.slice(offset + match.length).replace(leadingTrivia, '')[0]
    if(match.startsWith('Wire')){
      const op=wireMethods.get(method)
      if(!op)return match
      return 'lab_i2c_'+op+separator.replace('.', ' ')+open+(method==='begin'&&next===')'?'21,22':'')
    }
    if(!['begin','print','println','available','read'].includes(method))return match
    let name = 'iotlab_serial_begin'
    if (method === 'available'||method === 'read') name='serial_'+method
    else if (method === 'println' && next === ')') name = 'iotlab_serial_newline'
    else if (method !== 'begin') name = 'iotlab_serial_' + method + (next === '"' ? '_text' : '_int')
    return name + separator.replace('.', ' ') + open
  })
}

export const sketchEntry = `#include "Arduino.h"
void setup(void);
void loop(void);
#include "main.ino"

int main(void) {
    setup();
    for (;;) {
        loop();
    }
    return 0;
}
`
