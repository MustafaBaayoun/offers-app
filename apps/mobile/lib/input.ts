/** Arabic keyboards can type ٠-٩ or ۰-۹, which the server does not accept. */
export function latinDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16));
}

export function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Turns a Lebanese mobile number, typed in any common way, into +961… Returns null for anything else. */
export function lebaneseMobile(input: string): string | null {
  const digits = latinDigits(input).replace(/\D/g, "").replace(/^00/, "").replace(/^961/, "").replace(/^0/, "");
  return /^(3\d{6}|[78]\d{7})$/.test(digits) ? `+961${digits}` : null;
}
