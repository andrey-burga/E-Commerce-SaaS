import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';

type RequestSegment = 'body' | 'query' | 'params';

function createValidator(segment: RequestSegment, schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[segment]);
    if (!result.success) {
      next(result.error);
      return;
    }
    req[segment] = result.data;
    next();
  };
}

export const validateBody = (schema: ZodSchema) => createValidator('body', schema);
export const validateQuery = (schema: ZodSchema) => createValidator('query', schema);
export const validateParams = (schema: ZodSchema) => createValidator('params', schema);
