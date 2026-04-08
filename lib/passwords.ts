export function generateTemporaryPassword(): string {
  const number = Math.floor(1000 + Math.random() * 9000);
  return `SM${number}!`;
}
