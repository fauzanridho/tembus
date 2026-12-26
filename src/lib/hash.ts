import crypto from 'crypto';

export function computeQuestionHash(moduleId: string, prompt: string): string {
  return crypto
    .createHash('sha256')
    .update(`${moduleId}::${prompt.trim().toLowerCase()}`)
    .digest('hex');
}

export function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}
