import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse = isHttp ? exception.getResponse() : null;

    let message = 'Internal server error';
    let details: unknown = undefined;
    let code = HttpStatus[status] || 'ERROR';

    if (typeof exceptionResponse === 'string') {
      message = exceptionResponse;
    } else if (exceptionResponse && typeof exceptionResponse === 'object') {
      const r = exceptionResponse as Record<string, unknown>;
      message = (r.message as string) || message;
      details = r.message instanceof Array ? r.message.map((m) => ({ message: m })) : r.details;
      code = (r.error as string) || code;
      if (Array.isArray(r.message)) {
        message = 'Validation failed';
        code = 'VALIDATION_ERROR';
        details = r.message.map((m) => ({ message: String(m) }));
      }
    } else if (exception instanceof Error && status === HttpStatus.INTERNAL_SERVER_ERROR) {
      // Do not leak internal error details
      message = 'Internal server error';
    }

    response.status(status).json({
      success: false,
      error: {
        code,
        message,
        details,
        path: request.url,
        timestamp: new Date().toISOString(),
      },
    });
  }
}
