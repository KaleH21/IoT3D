// Preserve string literals, comments, and line numbers in compiler diagnostics.
const token = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\bSerial\b(\s*\.\s*)(begin|print|println|available|read)(\s*\()/g
const leadingTrivia = /^(?:\s|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)+/

export function adaptSketch(source: string) {
  return source.replace(token, (match, separator?: string, method?: string, open?: string, offset?: number) => {
    if (separator === undefined || method === undefined || open === undefined || offset === undefined) return match
    const next = source.slice(offset + match.length).replace(leadingTrivia, '')[0]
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
