/**
 * Nome e identidade do app num só lugar. Para renomear o app, troque aqui,
 * em app.json (name, slug, scheme, bundleIdentifier/package) e nos textos
 * de permissão do app.json.
 */
export const BRAND = {
  name: 'Colo',
  storeName: 'Colo: Gestação e Bebê',
  storageKeyPrefix: 'colo',
  supportEmail: 'contato@colo.app',
  privacyUrl: 'https://colo.app/privacidade',
  termsUrl: 'https://colo.app/termos',
} as const;

/** Quantos documentos cabem no cofre no plano grátis. */
export const FREE_DOCUMENT_LIMIT = 30;
