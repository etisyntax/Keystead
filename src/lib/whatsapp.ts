/* Nigerian numbers in WhatsApp's format: 0803 123 4567 becomes 2348031234567. */
export function toWhatsApp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return `234${digits.slice(1)}`;
  return digits;
}
