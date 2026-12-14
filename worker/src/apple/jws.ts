/**
 * Apple JWS verification for StoreKit 2 transactions and App Store Server
 * Notifications V2, with WebCrypto and no dependencies.
 *
 * 1. Decode the JWS (header.payload.signature, base64url); `alg` must be ES256.
 * 2. Take the x5c chain from the header: leaf, intermediate, root.
 * 3. The root must be byte-equal to the trust anchor (Apple Root CA - G3 unless
 *    a test passes its own), each certificate must be signed by the next, the
 *    root by itself, and every certificate must be valid at the payload's
 *    `signedDate`.
 * 4. The intermediate must carry Apple's intermediate marker extension and the
 *    leaf Apple's App Store signing marker, so a certificate Apple issued for
 *    anything else under the same root (Apple Pay, developer certificates) can
 *    never sign a notification.
 * 5. The JWS signature must verify with the leaf's P-256 key.
 */

// Apple Root CA - G3 (DER, base64). Source:
// https://www.apple.com/certificateauthority/AppleRootCA-G3.cer (583 bytes;
// SHA-256 63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:
// 17:B3:A8:C4:88:C3:65:3E:91:79). Pinned by test/apple.test.ts against that
// fingerprint. Regenerate with: base64 -i AppleRootCA-G3.cer | tr -d '\n'
export const APPLE_ROOT_CA_G3_BASE64 =
  'MIICQzCCAcmgAwIBAgIILcX8iNLFS5UwCgYIKoZIzj0EAwMwZzEbMBkGA1UEAwwS' +
  'QXBwbGUgUm9vdCBDQSAtIEczMSYwJAYDVQQLDB1BcHBsZSBDZXJ0aWZpY2F0aW9u' +
  'IEF1dGhvcml0eTETMBEGA1UECgwKQXBwbGUgSW5jLjELMAkGA1UEBhMCVVMwHhcN' +
  'MTQwNDMwMTgxOTA2WhcNMzkwNDMwMTgxOTA2WjBnMRswGQYDVQQDDBJBcHBsZSBS' +
  'b290IENBIC0gRzMxJjAkBgNVBAsMHUFwcGxlIENlcnRpZmljYXRpb24gQXV0aG9y' +
  'aXR5MRMwEQYDVQQKDApBcHBsZSBJbmMuMQswCQYDVQQGEwJVUzB2MBAGByqGSM49' +
  'AgEGBSuBBAAiA2IABJjpLz1AcqTtkyJygRMc3RCV8cWjTnHcFBbZDuWmBSp3ZHtf' +
  'TjjTuxxEtX/1H7YyYl3J6YRbTzBPEVoA/VhYDKX1DyxNB0cTddqXl5dvMVztK517' +
  'IDvYuVTZXpmkOlEKMaNCMEAwHQYDVR0OBBYEFLuw3qFYM4iapIqZ3r6966/ayySr' +
  'MA8GA1UdEwEB/wQFMAMBAf8wDgYDVR0PAQH/BAQDAgEGMAoGCCqGSM49BAMDA2gA' +
  'MGUCMQCD6cHEFl4aXTQY2e3v9GwOAEZLuN+yRhHFD/3meoyhpmvOwgPUnPWTxnS4' +
  'at+qIxUCMG1mihDK1A3UT82NQz60imOlM27jbdoXt2QfyFMm+YhidDkLF1vLUagM' +
  '6BgD56KyKA=='

/** Apple marks the intermediate that issues App Store signing certificates. */
export const APPLE_INTERMEDIATE_MARKER_OID = '1.2.840.113635.100.6.2.1'
/** Apple marks the leaf that signs App Store receipts, transactions and notifications. */
export const APPLE_LEAF_MARKER_OID = '1.2.840.113635.100.6.11.1'

const OID_EC_PUBLIC_KEY = '1.2.840.10045.2.1'
const OID_P256 = '1.2.840.10045.3.1.7'
const OID_P384 = '1.3.132.0.34'
const OID_ECDSA_SHA256 = '1.2.840.10045.4.3.2'
const OID_ECDSA_SHA384 = '1.2.840.10045.4.3.3'

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64)
  return Uint8Array.from(binary, (c) => c.charCodeAt(0))
}

export function base64urlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4)
  return base64ToBytes(padded)
}

function bufferOf(bytes: Uint8Array): ArrayBuffer {
  const buf = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(buf).set(bytes)
  return buf
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Decodes a JWS payload without checking anything. Never trust its result. */
export function decodeJWSPayload(jws: string): Record<string, unknown> {
  const parts = jws.split('.')
  if (parts.length !== 3) throw new Error('Invalid JWS format: expected 3 parts')
  const parsed: unknown = JSON.parse(new TextDecoder().decode(base64urlToBytes(parts[1] ?? '')))
  if (!isRecord(parsed)) throw new Error('JWS payload is not a JSON object')
  return parsed
}

// --- a minimal DER reader ---------------------------------------------------

interface Der {
  tag: number
  /** The value bytes. */
  contents: Uint8Array
  /** The whole element: tag, length and value. */
  raw: Uint8Array
}

function readDer(data: Uint8Array, offset: number): Der {
  const tag = data[offset]
  const first = data[offset + 1]
  if (tag === undefined || first === undefined) throw new Error('DER: truncated element')
  let length = 0
  let header = 2
  if (first < 0x80) {
    length = first
  } else {
    const n = first & 0x7f
    if (n === 0 || n > 4) throw new Error('DER: unsupported length')
    for (let i = 0; i < n; i++) {
      const b = data[offset + 2 + i]
      if (b === undefined) throw new Error('DER: truncated length')
      length = length * 256 + b
    }
    header = 2 + n
  }
  const end = offset + header + length
  if (end > data.length) throw new Error('DER: element runs past its parent')
  return { tag, contents: data.subarray(offset + header, end), raw: data.subarray(offset, end) }
}

function children(parent: Uint8Array): Der[] {
  const out: Der[] = []
  let offset = 0
  while (offset < parent.length) {
    const el = readDer(parent, offset)
    out.push(el)
    offset += el.raw.length
  }
  return out
}

function oidString(contents: Uint8Array): string {
  const first = contents[0]
  if (first === undefined) throw new Error('DER: empty OID')
  const parts = [Math.floor(first / 40), first % 40]
  let value = 0
  for (let i = 1; i < contents.length; i++) {
    const b = contents[i] ?? 0
    value = value * 128 + (b & 0x7f)
    if ((b & 0x80) === 0) {
      parts.push(value)
      value = 0
    }
  }
  return parts.join('.')
}

function expectTag(el: Der | undefined, tag: number, what: string): Der {
  if (!el || el.tag !== tag) throw new Error(`Certificate: ${what} missing or malformed`)
  return el
}

/** The fields of an X.509 certificate the verifier needs. */
interface ParsedCert {
  tbs: Uint8Array
  signatureAlgorithm: string
  signature: Uint8Array
  spki: Uint8Array
  curve: 'P-256' | 'P-384'
  notBefore: number
  notAfter: number
  extensions: Set<string>
}

function parseTime(el: Der): number {
  const text = new TextDecoder().decode(el.contents)
  let m: RegExpExecArray | null
  if (el.tag === 0x17) {
    // UTCTime YYMMDDHHMMSSZ; years 50-99 are 19xx.
    m = /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(text)
    if (!m) throw new Error('Certificate: bad UTCTime')
    const yy = Number(m[1])
    return Date.UTC(yy >= 50 ? 1900 + yy : 2000 + yy, Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]))
  }
  if (el.tag === 0x18) {
    m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(text)
    if (!m) throw new Error('Certificate: bad GeneralizedTime')
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]))
  }
  throw new Error('Certificate: validity is not a time')
}

export function parseCertificate(der: Uint8Array): ParsedCert {
  const cert = expectTag(readDer(der, 0), 0x30, 'certificate')
  const [tbsEl, sigAlgEl, sigEl] = children(cert.contents)
  const tbs = expectTag(tbsEl, 0x30, 'tbsCertificate')
  const sigAlg = expectTag(sigAlgEl, 0x30, 'signatureAlgorithm')
  const sigBits = expectTag(sigEl, 0x03, 'signatureValue')

  const fields = children(tbs.contents)
  // version [0] is optional in DER; every Apple certificate is v3 and carries it.
  const start = fields[0]?.tag === 0xa0 ? 1 : 0
  const validity = expectTag(fields[start + 3], 0x30, 'validity')
  const spkiEl = expectTag(fields[start + 5], 0x30, 'subjectPublicKeyInfo')
  const [notBeforeEl, notAfterEl] = children(validity.contents)
  if (!notBeforeEl || !notAfterEl) throw new Error('Certificate: validity malformed')

  const [algId] = children(spkiEl.contents)
  const [keyType, curveOid] = children(expectTag(algId, 0x30, 'SPKI algorithm').contents)
  if (oidString(expectTag(keyType, 0x06, 'SPKI key type').contents) !== OID_EC_PUBLIC_KEY) {
    throw new Error('Certificate: key is not an EC key')
  }
  const curveName = oidString(expectTag(curveOid, 0x06, 'SPKI curve').contents)
  const curve = curveName === OID_P256 ? 'P-256' : curveName === OID_P384 ? 'P-384' : null
  if (!curve) throw new Error(`Certificate: unsupported curve ${curveName}`)

  const extensions = new Set<string>()
  const extWrapper = fields.slice(start + 6).find((f) => f.tag === 0xa3)
  if (extWrapper) {
    const extSeq = expectTag(children(extWrapper.contents)[0], 0x30, 'extensions')
    for (const ext of children(extSeq.contents)) {
      const [id] = children(ext.contents)
      extensions.add(oidString(expectTag(id, 0x06, 'extension id').contents))
    }
  }

  const [sigAlgOid] = children(sigAlg.contents)
  return {
    tbs: tbs.raw,
    signatureAlgorithm: oidString(expectTag(sigAlgOid, 0x06, 'signature algorithm').contents),
    // BIT STRING: a leading unused-bits byte, then the DER ECDSA-Sig-Value.
    signature: sigBits.contents.subarray(1),
    spki: spkiEl.raw,
    curve,
    notBefore: parseTime(notBeforeEl),
    notAfter: parseTime(notAfterEl),
    extensions,
  }
}

/** The SubjectPublicKeyInfo (whole TLV) of a DER certificate. */
export function extractSPKIFromCert(certDer: Uint8Array): Uint8Array {
  return parseCertificate(certDer).spki
}

/**
 * A DER ECDSA signature (SEQUENCE { INTEGER r, INTEGER s }) as the raw
 * fixed-width r‖s WebCrypto expects. X.509 signatures are DER; JWS ones raw.
 */
export function derEcdsaSignatureToRaw(der: Uint8Array, componentLength: number): Uint8Array {
  const seq = readDer(der, 0)
  if (seq.tag !== 0x30) throw new Error('ECDSA signature is not a DER SEQUENCE')
  const [r, s] = children(seq.contents)
  if (r?.tag !== 0x02 || s?.tag !== 0x02) throw new Error('ECDSA signature components are not INTEGERs')
  const out = new Uint8Array(componentLength * 2)
  for (const [idx, int] of [r, s].entries()) {
    let bytes = int.contents
    while (bytes.length > componentLength && bytes[0] === 0x00) bytes = bytes.subarray(1)
    if (bytes.length > componentLength) throw new Error('ECDSA signature component too long')
    out.set(bytes, idx * componentLength + (componentLength - bytes.length))
  }
  return out
}

function importKey(cert: ParsedCert): Promise<CryptoKey> {
  return crypto.subtle.importKey('spki', bufferOf(cert.spki), { name: 'ECDSA', namedCurve: cert.curve }, false, ['verify'])
}

/** True when `certDer` was signed by the key in `issuerDer`. */
export async function verifyCertSignature(certDer: Uint8Array, issuerDer: Uint8Array): Promise<boolean> {
  const cert = parseCertificate(certDer)
  const issuer = parseCertificate(issuerDer)
  const hash = cert.signatureAlgorithm === OID_ECDSA_SHA384 ? 'SHA-384' : cert.signatureAlgorithm === OID_ECDSA_SHA256 ? 'SHA-256' : null
  if (!hash) throw new Error(`Unsupported certificate signature algorithm ${cert.signatureAlgorithm}`)
  const raw = derEcdsaSignatureToRaw(cert.signature, issuer.curve === 'P-384' ? 48 : 32)
  return crypto.subtle.verify({ name: 'ECDSA', hash }, await importKey(issuer), bufferOf(raw), bufferOf(cert.tbs))
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0)
  return diff === 0
}

/**
 * Verifies an Apple-signed JWS and returns its payload. Throws on any failure.
 * `trustAnchorDer` replaces Apple Root CA - G3; only tests pass it.
 */
export async function verifyAppleJWS(jws: string, trustAnchorDer?: Uint8Array): Promise<Record<string, unknown>> {
  const parts = jws.split('.')
  if (parts.length !== 3) throw new Error('Invalid JWS format: expected 3 parts')
  const [headerB64 = '', payloadB64 = '', signatureB64 = ''] = parts

  const header: unknown = JSON.parse(new TextDecoder().decode(base64urlToBytes(headerB64)))
  if (!isRecord(header)) throw new Error('JWS header is not a JSON object')
  if (header.alg !== 'ES256') throw new Error(`Unexpected JWS algorithm: ${String(header.alg)}`)
  const x5c = header.x5c
  if (!Array.isArray(x5c) || x5c.length !== 3 || !x5c.every((c): c is string => typeof c === 'string')) {
    throw new Error('JWS header must carry an x5c chain of exactly 3 certificates')
  }

  const ders = x5c.map(base64ToBytes)
  const [leafDer, intermediateDer, rootDer] = ders as [Uint8Array, Uint8Array, Uint8Array]
  const anchor = trustAnchorDer ?? base64ToBytes(APPLE_ROOT_CA_G3_BASE64)
  if (!bytesEqual(rootDer, anchor)) throw new Error('Certificate chain root does not match the trust anchor')

  const payload = decodeJWSPayload(jws)
  const at = typeof payload.signedDate === 'number' ? payload.signedDate : Date.now()

  const leaf = parseCertificate(leafDer)
  const intermediate = parseCertificate(intermediateDer)
  const root = parseCertificate(rootDer)
  for (const [name, cert] of [['leaf', leaf], ['intermediate', intermediate], ['root', root]] as const) {
    if (at < cert.notBefore || at > cert.notAfter) throw new Error(`Certificate ${name} is not valid at the payload's signedDate`)
  }
  if (!intermediate.extensions.has(APPLE_INTERMEDIATE_MARKER_OID)) throw new Error('Intermediate certificate lacks the Apple marker extension')
  if (!leaf.extensions.has(APPLE_LEAF_MARKER_OID)) throw new Error('Leaf certificate lacks the Apple App Store marker extension')

  if (!(await verifyCertSignature(leafDer, intermediateDer))) throw new Error('Certificate chain verification failed at the leaf')
  if (!(await verifyCertSignature(intermediateDer, rootDer))) throw new Error('Certificate chain verification failed at the intermediate')
  if (!(await verifyCertSignature(rootDer, rootDer))) throw new Error('Root certificate is not self-signed')

  if (leaf.curve !== 'P-256') throw new Error('Leaf key is not P-256, as ES256 requires')
  const ok = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    await importKey(leaf),
    bufferOf(base64urlToBytes(signatureB64)),
    bufferOf(new TextEncoder().encode(`${headerB64}.${payloadB64}`)),
  )
  if (!ok) throw new Error('JWS signature verification failed')
  return payload
}
