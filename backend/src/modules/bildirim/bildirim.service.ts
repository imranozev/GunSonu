import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { istanbulSaati } from '../../common/zaman';
import { BildirimSaglayici } from './bildirim-saglayici';

export const BILDIRIM_YARICAPI_M = 3000;

@Injectable()
export class BildirimService {
  private readonly logger = new Logger(BildirimService.name);

  constructor(
    private readonly ds: DataSource,
    private readonly saglayici: BildirimSaglayici,
  ) {}

  /**
   * Yeni ilan: işletmeye 3 km içinde bildirimi açık, onaylı ve askıda olmayan
   * alıcılara gönderilir. İlanı veren isteği bekletmez; hatalar günlüğe yazılır.
   */
  async yeniIlan(ilan: { id: string; isletme_id: string; urun_adi: string; toplam_adet: number; teslim_bitis: Date }) {
    try {
      const alicilar: { id: string; bildirim_tokeni: string; isletme_adi: string }[] = await this.ds.query(
        `SELECT k.id, k.bildirim_tokeni, s.ad AS isletme_adi
         FROM isletme s
         JOIN kullanici k ON k.bildirim_acik AND k.bildirim_tokeni IS NOT NULL
          AND k.rol = 'alici' AND k.dogrulama_durumu = 'onayli'
          AND (k.askiya_alinma_bitis IS NULL OR k.askiya_alinma_bitis < now())
          AND ST_DWithin(k.bildirim_konumu, s.konum, $2)
         WHERE s.id = $1`,
        [ilan.isletme_id, BILDIRIM_YARICAPI_M],
      );
      if (!alicilar.length) return 0;
      const { gecersizTokenlar } = await this.saglayici.gonder(
        alicilar.map((a) => a.bildirim_tokeni),
        {
          baslik: `Yakınında yeni ürün: ${alicilar[0].isletme_adi}`,
          govde: `${ilan.toplam_adet} ${ilan.urun_adi} · ${istanbulSaati(ilan.teslim_bitis)}'e kadar`,
          veri: { ilan_id: ilan.id },
        },
      );
      if (gecersizTokenlar.length) {
        await this.ds.query(
          `UPDATE kullanici SET bildirim_tokeni = NULL, bildirim_acik = false WHERE bildirim_tokeni = ANY($1)`,
          [gecersizTokenlar],
        );
      }
      return alicilar.length;
    } catch (hata) {
      this.logger.error(`Yeni ilan bildirimi gönderilemedi (${ilan.id}): ${hata}`);
      return 0;
    }
  }
}
