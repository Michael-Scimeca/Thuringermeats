/** US phone numbers as 10 digits: "(847) 253-4111" and "+1 847 253 4111" both become "8472534111". */
export function normalizePhone(input: string | null | undefined) {
  const digits = (input ?? "").replace(/\D/g, "");
  const ten = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(ten) ? ten : null;
}

/** 8472534111 → +18472534111, the form SMS providers want. */
export const e164 = (ten: string) => `+1${ten}`;

/** 8472534111 → (847) 253-4111 */
export const prettyPhone = (ten: string) => `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
