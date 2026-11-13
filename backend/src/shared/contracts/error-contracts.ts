export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function invariant(
  condition: unknown,
  status: number,
  code: string,
  detail: string,
): asserts condition {
  if (!condition) throw new AppError(status, code, detail);
}

export interface ProblemDetailsInvalidParam {
  name: string;
  reason: string;
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance: string;
  code: string;
  traceId?: string;
  invalidParams?: ProblemDetailsInvalidParam[];
  timestamp?: string;
}

export type ProblemDetailsResponse = ProblemDetails;

export class DomainHttpException extends AppError {
  public readonly type: string;
  public readonly detail: string;
  public readonly invalidParams?: ProblemDetailsInvalidParam[];

  constructor(params: {
    status: number;
    code: string;
    title: string;
    detail: string;
    type?: string;
    invalidParams?: ProblemDetailsInvalidParam[];
  }) {
    super(params.status, params.code, params.detail);
    this.name = 'DomainHttpException';
    this.type = params.type || `https://troki.app/errors/${params.code.toLowerCase().replace(/_/g, '-')}`;
    this.detail = params.detail;
    this.invalidParams = params.invalidParams;
  }

  public toProblemDetails(instance: string): ProblemDetails {
    return {
      type: this.type,
      title: this.message,
      status: this.status,
      code: this.code,
      detail: this.detail,
      instance,
      invalidParams: this.invalidParams,
      timestamp: new Date().toISOString(),
    };
  }
}

export class InsufficientBalanceException extends DomainHttpException {
  constructor(available: number, required: number) {
    super({
      status: 422,
      code: 'ERR_INSUFFICIENT_FUNDS',
      title: 'Saldo de Trokilines Insuficiente',
      detail: `La operación requiere ${required} TL, pero tu saldo disponible actual es de ${available} TL.`,
    });
  }
}

export class EntityNotFoundException extends DomainHttpException {
  constructor(entityName: string, id: string) {
    super({
      status: 404,
      code: 'ERR_NOT_FOUND',
      title: `${entityName} no encontrado`,
      detail: `No se encontró ${entityName} con el identificador ${id}.`,
    });
  }
}

export class InvalidOperationException extends DomainHttpException {
  constructor(code: string, detail: string) {
    super({
      status: 422,
      code,
      title: 'Operación no permitida',
      detail,
    });
  }
}
