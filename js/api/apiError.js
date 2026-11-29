/** Normalised error thrown by both the real and the mock transport. */
export class ApiError extends Error {
  /**
   * @param {string} message  human-readable, safe to show in the UI
   * @param {{status?:number, code?:string, details?:any}} [info]
   */
  constructor(message, { status = 0, code = 'ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;   // HTTP status (0 = network failure)
    this.code = code;       // NETWORK | TIMEOUT | NOT_FOUND | CONFLICT | VALIDATION | SERVER …
    this.details = details; // e.g. { field: 'message' } for validation errors
  }
}

export function codeForStatus(status) {
  if (status === 400 || status === 422) return 'VALIDATION';
  if (status === 401) return 'UNAUTHORIZED';
  if (status === 403) return 'FORBIDDEN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status >= 500) return 'SERVER';
  return 'ERROR';
}
