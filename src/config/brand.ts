/**
 * Nome e identidade do app num só lugar. Para renomear o app, troque aqui,
 * em app.json (name, slug, scheme, bundleIdentifier/package) e nos textos
 * de permissão do app.json.
 */
export const BRAND = {
  name: 'Cetrus',
  storeName: 'Cetrus: Gestação e Bebê',
  storageKeyPrefix: 'cetrus',
  supportEmail: 'contato@cetrus.app',
  privacyUrl: 'https://cetrus.app/privacidade',
  termsUrl: 'https://cetrus.app/termos',
} as const;

/** Quantos documentos cabem no cofre no plano grátis. */
export const FREE_DOCUMENT_LIMIT = 30;
