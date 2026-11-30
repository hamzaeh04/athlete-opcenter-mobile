export function passwordRules(password: string) {
  return {
    length: password.length >= 8,
    mix: /[a-z]/i.test(password) && /\d/.test(password),
  };
}
