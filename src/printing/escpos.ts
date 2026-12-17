// ESC/POS byte builder for 58mm (32 chars) and 80mm (48 chars) thermal printers

const ESC = 0x1b;
const GS = 0x1d;

export function toAsciiSafe(text: string): string {
  return text
    .replace(/[—–]/g, '-')
    .replace(/[•·]/g, '*')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E\n]/g, '');
}

export class EscPosBuilder {
  private bytes: number[] = [];

  init(): this {
    this.bytes.push(ESC, 0x40); // ESC @
    return this;
  }

  align(mode: 'left' | 'center' | 'right'): this {
    const n = mode === 'left' ? 0 : mode === 'center' ? 1 : 2;
    this.bytes.push(ESC, 0x61, n);
    return this;
  }

  bold(enabled: boolean): this {
    this.bytes.push(ESC, 0x45, enabled ? 1 : 0);
    return this;
  }

  textSize(mode: 'normal' | 'doubleHeight' | 'doubleBoth'): this {
    const n = mode === 'normal' ? 0x00 : mode === 'doubleHeight' ? 0x01 : 0x11;
    this.bytes.push(GS, 0x21, n);
    return this;
  }

  text(str: string): this {
    const clean = toAsciiSafe(str);
    for (let i = 0; i < clean.length; i += 1) {
      this.bytes.push(clean.charCodeAt(i) & 0x7f);
    }
    return this;
  }

  line(str = ''): this {
    return this.text(str + '\n');
  }

  hr(width: number, char = '-'): this {
    return this.line(char.repeat(width));
  }

  twoCol(left: string, right: string, width: number): this {
    const l = toAsciiSafe(left);
    const r = toAsciiSafe(right);
    const space = Math.max(1, width - l.length - r.length);
    if (l.length + r.length + 1 <= width) {
      return this.line(l + ' '.repeat(space) + r);
    }
    const maxL = Math.max(4, width - r.length - 1);
    return this.line(l.slice(0, maxL) + ' ' + r);
  }

  feed(lines = 3): this {
    this.bytes.push(ESC, 0x64, Math.max(0, Math.min(10, lines)));
    return this;
  }

  cut(): this {
    this.bytes.push(GS, 0x56, 0x00);
    return this;
  }

  build(): Uint8Array {
    return new Uint8Array(this.bytes);
  }
}
