import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { errorMiddleware, notFoundMiddleware } from './middlewares/error.middleware';
import { adminOrderRouter } from './routes/adminOrder.routes';
import { authRouter } from './routes/auth.routes';
import { catalogRouter } from './routes/catalog.routes';
import { configRouter } from './routes/config.routes';
import { orderRouter } from './routes/order.routes';
import { paymentRouter } from './routes/payment.routes';
import { shippingRouter } from './routes/shipping.routes';
import { uploadRouter } from './routes/upload.routes';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ? env.corsOrigins : true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-order-token'],
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/config', configRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/catalog', catalogRouter);
app.use('/api/shipping', shippingRouter);
app.use('/api/orders', orderRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/admin/orders', adminOrderRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export { app };
