import { decodeBase64, encodeBase64 } from '../../lib/encoding/base64';
import { decodeUtf8, encodeUtf8 } from '../../lib/encoding/utf8';

import { decodeBase64Url, encodeBase64Url } from '../../lib/encoding/base64url';

const formats = {
  base64: { encode: encodeBase64, decode: decodeBase64, error: 'Use standard Base64 with canonical padding and no whitespace.' },
  base64url: { encode: encodeBase64Url, decode: decodeBase64Url, error: 'Use Base64URL with canonical or omitted padding and no whitespace.' },
};

export function convertBase64(text: string, mode: 'encode' | 'decode', format: keyof typeof formats = 'base64') {
  try {
    if (mode === 'encode') {
      const bytes = encodeUtf8(text);
      return { valid: true, snapshot: formats[format].encode(bytes), inputBytes: bytes.length } as const;
    }
    const bytes = formats[format].decode(text);
    return { valid: true, snapshot: decodeUtf8(bytes), inputBytes: text.length } as const;
  } catch (error) {
    let message = formats[format].error;
    if (error instanceof RangeError) message = 'Text or decoded data exceeds the 1 MiB limit.';
    else if (mode === 'encode') message = 'Enter valid Unicode text.';
    else if (error instanceof TypeError) message = 'Decoded bytes are not valid UTF-8 text.';
    return { valid: false, message } as const;
  }
}
