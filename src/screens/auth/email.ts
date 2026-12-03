/** A plausible email address: something@domain.tld, no spaces. The API checks it again. */
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());

export const EMAIL_ERROR = 'Enter a valid email address, like you@example.com.';
