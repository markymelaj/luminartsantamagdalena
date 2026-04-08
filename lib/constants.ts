export const INTERNAL_ROLES = ['admin', 'auditor'] as const;
export const ROLE_OPTIONS = [
  { value: 'cliente', label: 'Cliente' },
  { value: 'auditor', label: 'Auditor' }
] as const;
export const MAX_FILE_SIZE = 3 * 1024 * 1024;
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'] as const;
export const PROJECT_TOTAL_DEFAULT = 1_850_000;
export const PAYMENT_TRANSFER_DETAILS = {
  company: 'Luminart Instalaciones Y Montajes Ltda',
  rut: '77.045.838-2',
  bank: 'Banco Santander',
  accountType: 'Cuenta Corriente',
  accountNumber: '0-000-8643519-5',
  email: 'tenoriohenriquez@gmail.com',
  whatsapp: '+56 9 8267 5903'
} as const;
