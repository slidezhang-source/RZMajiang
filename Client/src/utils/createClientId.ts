interface ClientCrypto {
  randomUUID?: () => string;
  getRandomValues?: (array: Uint8Array) => Uint8Array;
}

let fallbackSequence = 0;

function formatUuid(bytes: Uint8Array): string {
  // UUID v4 的版本位和变体位。这里的 ID 仅用于关联客户端请求，不作为安全令牌。
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;

  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0'));
  return [
    hex.slice(0, 4).join(''),
    hex.slice(4, 6).join(''),
    hex.slice(6, 8).join(''),
    hex.slice(8, 10).join(''),
    hex.slice(10, 16).join(''),
  ].join('-');
}

function createFallbackBytes(): Uint8Array {
  const bytes = new Uint8Array(16);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = Math.floor(Math.random() * 256);
  }

  fallbackSequence = (fallbackSequence + 1) >>> 0;
  let timestamp = Date.now();
  for (let index = 0; index < 6; index += 1) {
    bytes[index] ^= timestamp & 0xff;
    timestamp = Math.floor(timestamp / 256);
  }
  for (let index = 0; index < 4; index += 1) {
    bytes[12 + index] ^= (fallbackSequence >>> (index * 8)) & 0xff;
  }

  return bytes;
}

/**
 * 生成仅用于客户端会话和请求关联的唯一 ID。
 * 公网 HTTP 不属于安全上下文，部分浏览器不会提供 crypto.randomUUID()。
 */
export function createClientId(
  cryptoSource: ClientCrypto | null | undefined = globalThis.crypto as ClientCrypto | undefined,
): string {
  if (typeof cryptoSource?.randomUUID === 'function') {
    return cryptoSource.randomUUID();
  }

  if (typeof cryptoSource?.getRandomValues === 'function') {
    return formatUuid(cryptoSource.getRandomValues(new Uint8Array(16)));
  }

  return formatUuid(createFallbackBytes());
}
