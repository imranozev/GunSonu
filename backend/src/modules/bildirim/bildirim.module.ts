import { Global, Module } from '@nestjs/common';
import { BildirimSaglayici, FcmBildirimSaglayici, SahteBildirimSaglayici } from './bildirim-saglayici';
import { BildirimService } from './bildirim.service';

@Global()
@Module({
  providers: [
    BildirimService,
    {
      provide: BildirimSaglayici,
      // FCM_HIZMET_HESABI verilirse gerçek Firebase, yoksa sahte (günlüğe yazar)
      useFactory: () => {
        const yol = process.env.FCM_HIZMET_HESABI;
        return yol ? FcmBildirimSaglayici.dosyadan(yol) : new SahteBildirimSaglayici();
      },
    },
  ],
  exports: [BildirimService, BildirimSaglayici],
})
export class BildirimModule {}
