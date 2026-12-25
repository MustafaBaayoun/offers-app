/** Arabic keyboards can type ٠-٩ or ۰-۹, which the server does not accept. */
export function latinDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) % 16));
}

/** Turns a Lebanese mobile number, typed in any common way, into +961… Returns null for anything else. */
export function lebaneseMobile(input: string): string | null {
  const digits = latinDigits(input).replace(/\D/g, "").replace(/^00/, "").replace(/^961/, "").replace(/^0/, "");
  return /^(3\d{6}|[78]\d{7})$/.test(digits) ? `+961${digits}` : null;
}

/**
 * Reads a bill total typed in Latin or Arabic digits, with or without thousands separators.
 * Returns null when it is not clearly an amount: "1,234" is 1234, "12,50" is 12.5 and "1,2345" is refused.
 */
export function readBill(input: string, currency: "USD" | "LBP"): number | null {
  const text = latinDigits(input).replace(/[\s٬]/g, "").replace("٫", ".");
  // Lebanese pounds have no cents, so every separator there groups thousands.
  const plain = currency === "LBP" && /^\d{1,3}([.,]\d{3})+$/.test(text) ? text.replace(/[.,]/g, "")
    : /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(text) ? text.replaceAll(",", "")
    : text.replace(/^(\d+),(\d{1,2})$/, "$1.$2");
  const amount = Number(plain);
  return (currency === "LBP" ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(plain) && amount > 0 && amount < 1e12 ? amount : null;
}
