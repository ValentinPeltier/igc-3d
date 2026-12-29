import type { MessageKey, MessageParams } from './i18n';

/** Error whose user-facing text comes from the translation file. */
export class AppError extends Error {
  constructor(readonly messageKey: MessageKey, readonly params?: MessageParams) {
    super(messageKey);
    this.name = 'AppError';
  }
}
