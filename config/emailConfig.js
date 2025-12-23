// EmailJS service credentials
// These are used by the backend mailer to send emails via the EmailJS REST API.
module.exports = {
  serviceId: 'service_bwa2g5m',
  templateId: 'template_4kceawu',
  publicKey: 'KYlsaRjZvuD6dEXCT', // Also known as User ID
  // If you want to use a private key (server-only), place it here.
  // Keep this value secret and do NOT commit to a public repo.
  privateKey: '1gx5oMnCwuasfLk-YCBcY',
  // The `selectSeatBaseUrl` will be used to construct the select seats link sent to a user
  selectSeatBaseUrl: 'http://localhost:4200/select-seats',
};
