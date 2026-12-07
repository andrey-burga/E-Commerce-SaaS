import { NextFunction, Request, Response } from 'express';

type AsyncRouteHandler<TReq extends Request = Request> = (
  req: TReq,
  res: Response,
  next: NextFunction
) => Promise<void>;

export const asyncHandler =
  <TReq extends Request = Request>(fn: AsyncRouteHandler<TReq>) =>
  (req: TReq, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
