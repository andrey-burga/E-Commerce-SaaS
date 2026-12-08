import { Response } from 'express';
import { StoreRequest } from '../middlewares/auth.middleware';
import { asyncHandler } from '../utils/asyncHandler';

export const getPublicConfig = asyncHandler(async (req: StoreRequest, res: Response) => {
  const store = req.store;
  if (!store) {
    res.status(404).json({ success: false, error: { message: 'Tienda no encontrada' } });
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      storeName: store.name,
      slug: store.slug,
      customDomain: store.customDomain,
      logoUrl: store.logoUrl,
      faviconUrl: store.faviconUrl,
      heroBannerUrl: store.heroBannerUrl,
      heroTitle: store.heroTitle,
      heroSubtitle: store.heroSubtitle,
      primaryColor: store.primaryColor,
      secondaryColor: store.secondaryColor,
      accentColor: store.accentColor,
      backgroundColor: store.backgroundColor,
      fontFamily: store.fontFamily,
      announcementText: store.announcementText,
      announcementBgColor: store.announcementBgColor,
      cardStyle: store.cardStyle,
      borderRadius: store.borderRadius,
      currency: store.currency,
      whatsappNumber: store.whatsappNumber,
      contactEmail: store.contactEmail,
      instagramUrl: store.instagramUrl,
      footerText: store.footerText,
      bankDetails: store.bankDetails,
      mercadopagoPublicKey: store.mercadopagoPublicKey,
      activePaymentMethods: store.activePaymentMethods,
      updatedAt: store.updatedAt,
    },
  });
});
