export class AppError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code = 'APP_ERROR',
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (message: string, details?: unknown) =>
  new AppError(400, message, 'BAD_REQUEST', details);
export const unauthorized = (message = 'Autenticação necessária') =>
  new AppError(401, message, 'UNAUTHORIZED');
export const forbidden = (message = 'Você não tem permissão para esta ação') =>
  new AppError(403, message, 'FORBIDDEN');
export const notFound = (message = 'Recurso não encontrado') =>
  new AppError(404, message, 'NOT_FOUND');
export const conflict = (message: string) => new AppError(409, message, 'CONFLICT');
