import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DogrulamaDurumu, KullaniciRol, RezervasyonDurumu } from '../../common/enums';
import { sayfalama } from '../../common/sayfalama';
import { SQL_GUN_BASI } from '../../common/zaman';
import { Isletme } from '../isletme/isletme.entity';
import { isletmeGorunumu } from '../isletme/isletme-gorunumu';
import { Kullanici } from '../kullanici/kullanici.entity';
import { kullaniciGorunumu, kullaniciYonetimGorunumu } from '../kullanici/kullanici-gorunumu';

type Sorgu = Record<string, string | undefined>;

const enumDegeri = <T extends string>(deger: string | undefined, liste: Record<string, T>, ad: string) => {
  if (deger === undefined || deger === '') return null;
  if (!Object.values(liste).includes(deger as T)) {
    throw new BadRequestException(`${ad} şunlardan biri olmalı: ${Object.values(liste).join(', ')}`);
  }
  return deger as T;
};

@Injectable()
export class YonetimService {
  constructor(private readonly ds: DataSource) {}

  async ozet() {
    const [satir] = await this.ds.query(`
      SELECT
        (SELECT count(*) FROM kullanici WHERE rol = 'alici' AND dogrulama_durumu = 'beklemede' AND basvuru_zamani IS NOT NULL)::int AS bekleyen_kullanici,
        (SELECT count(*) FROM isletme WHERE NOT onayli_mi)::int AS bekleyen_isletme,
        (SELECT count(*) FROM ilan WHERE kaldirilma_zamani IS NULL AND teslim_bitis > now())::int AS aktif_ilan,
        (SELECT count(*) FROM rezervasyon WHERE olusma_zamani >= ${SQL_GUN_BASI})::int AS bugunku_rezervasyon,
        (SELECT coalesce(sum(adet), 0) FROM rezervasyon WHERE durum = 'teslim')::int AS kurtarilan_urun,
        (SELECT count(*) FROM degerlendirme WHERE sikayet_mi AND inceleme_zamani IS NULL)::int AS acik_sikayet
    `);
    return satir;
  }

  // ---- Kullanıcılar ----

  async kullanicilar(sorgu: Sorgu) {
    const { sayfa, adet, atla } = sayfalama(sorgu);
    const dogrulama = enumDegeri(sorgu.dogrulama, DogrulamaDurumu, 'dogrulama');
    const rol = enumDegeri(sorgu.rol, KullaniciRol, 'rol');
    const ara = sorgu.ara?.trim() || null;
    const basvuru = sorgu.basvuru ?? null;
    if (basvuru !== null && basvuru !== 'var' && basvuru !== 'yok') {
      throw new BadRequestException('basvuru var ya da yok olmalı');
    }
    const q = this.ds
      .getRepository(Kullanici)
      .createQueryBuilder('k')
      .orderBy('k.olusturulma_zamani', 'DESC')
      .skip(atla)
      .take(adet);
    if (dogrulama) q.andWhere('k.dogrulama_durumu = :dogrulama', { dogrulama });
    if (rol) q.andWhere('k.rol = :rol', { rol });
    if (basvuru) q.andWhere(`k.basvuru_zamani IS ${basvuru === 'var' ? 'NOT ' : ''}NULL`);
    if (ara) q.andWhere('(k.ad_soyad ILIKE :ara OR k.telefon LIKE :ara)', { ara: `%${ara}%` });
    const [liste, toplam] = await q.getManyAndCount();
    return {
      toplam,
      sayfa,
      adet,
      kayitlar: liste.map(kullaniciYonetimGorunumu),
    };
  }

  /** Onay, askı ve rol. Yönetici kendi rolünü değiştiremez ve kendini askıya alamaz. */
  async kullaniciGuncelle(yoneticiId: string, id: string, govde: Record<string, unknown>) {
    const izinli = ['dogrulama_durumu', 'askiya_alinma_bitis', 'rol'];
    const izinsiz = Object.keys(govde).filter((a) => !izinli.includes(a));
    if (izinsiz.length) throw new BadRequestException(`Değiştirilemeyen alan: ${izinsiz.join(', ')}`);

    const repo = this.ds.getRepository(Kullanici);
    const kullanici = await repo.findOne({ where: { id } });
    if (!kullanici) throw new NotFoundException('Kullanıcı bulunamadı');

    const degisiklik: Partial<Kullanici> = {};
    if ('dogrulama_durumu' in govde) {
      degisiklik.dogrulama_durumu = enumDegeri(String(govde.dogrulama_durumu), DogrulamaDurumu, 'dogrulama_durumu')!;
      // Onayı başvuranı yönlendiren kurum verir: başvurusu olmayan alıcı onaylanamaz
      const rol = (govde.rol as KullaniciRol | undefined) ?? kullanici.rol;
      if (
        degisiklik.dogrulama_durumu === DogrulamaDurumu.ONAYLI &&
        rol === KullaniciRol.ALICI &&
        !kullanici.basvuru_zamani &&
        kullanici.dogrulama_durumu !== DogrulamaDurumu.ONAYLI
      ) {
        throw new ConflictException('Başvurusu olmayan kullanıcı onaylanamaz; önce mobilden başvuru yapmalı');
      }
    }
    if ('rol' in govde) {
      degisiklik.rol = enumDegeri(String(govde.rol), KullaniciRol, 'rol')!;
      if (id === yoneticiId && degisiklik.rol !== kullanici.rol) {
        throw new ForbiddenException('Kendi rolünüzü değiştiremezsiniz');
      }
    }
    if ('askiya_alinma_bitis' in govde) {
      const deger = govde.askiya_alinma_bitis;
      if (deger === null) {
        degisiklik.askiya_alinma_bitis = null;
        degisiklik.ihlal_sayisi = 0;
      } else {
        const bitis = new Date(String(deger));
        if (Number.isNaN(bitis.getTime()) || bitis <= new Date()) {
          throw new BadRequestException('askiya_alinma_bitis gelecekte bir tarih ya da null olmalı');
        }
        if (id === yoneticiId) throw new ForbiddenException('Kendinizi askıya alamazsınız');
        degisiklik.askiya_alinma_bitis = bitis;
      }
    }
    if (Object.keys(degisiklik).length === 0) throw new BadRequestException('Değiştirilecek alan yok');
    await repo.update(id, degisiklik);
    return kullaniciGorunumu((await repo.findOne({ where: { id } }))!);
  }

  // ---- İşletmeler ----

  async isletmeler(sorgu: Sorgu) {
    const { sayfa, adet, atla } = sayfalama(sorgu);
    const q = this.ds
      .getRepository(Isletme)
      .createQueryBuilder('i')
      .leftJoinAndSelect('i.sahip', 's')
      .orderBy('i.onayli_mi', 'ASC')
      .addOrderBy('i.olusturulma_zamani', 'DESC')
      .skip(atla)
      .take(adet);
    if (sorgu.onayli === 'true' || sorgu.onayli === 'false') {
      q.andWhere('i.onayli_mi = :onayli', { onayli: sorgu.onayli === 'true' });
    }
    const [liste, toplam] = await q.getManyAndCount();
    return {
      toplam,
      sayfa,
      adet,
      kayitlar: liste.map((i) => ({
        ...isletmeGorunumu(i),
        sahip: { id: i.sahip.id, ad_soyad: i.sahip.ad_soyad, telefon: i.sahip.telefon },
      })),
    };
  }

  /** Onaylanınca sahibi (alıcıysa) işletme rolüne geçer. */
  async isletmeOnayla(id: string, onayli: unknown) {
    if (typeof onayli !== 'boolean') throw new BadRequestException('onayli_mi true ya da false olmalı');
    return this.ds.transaction(async (m) => {
      const isletme = await m.findOne(Isletme, { where: { id }, relations: { sahip: true } });
      if (!isletme) throw new NotFoundException('İşletme bulunamadı');
      await m.update(Isletme, id, { onayli_mi: onayli });
      if (onayli && isletme.sahip.rol === KullaniciRol.ALICI) {
        await m.update(Kullanici, isletme.sahip.id, { rol: KullaniciRol.ISLETME });
      }
      return isletmeGorunumu({ ...isletme, onayli_mi: onayli });
    });
  }

  // ---- İlanlar ----

  async ilanlar(sorgu: Sorgu) {
    const { sayfa, adet, atla } = sayfalama(sorgu);
    const durum = sorgu.durum ?? 'aktif';
    const kosul = {
      aktif: 'i.kaldirilma_zamani IS NULL AND i.teslim_bitis > now()',
      kaldirilan: 'i.kaldirilma_zamani IS NOT NULL',
      tumu: 'true',
    }[durum];
    if (!kosul) throw new BadRequestException('durum aktif, kaldirilan ya da tumu olmalı');
    const sql = `
      SELECT i.id, i.urun_adi, i.kategori, i.toplam_adet, i.kalan_adet,
             i.son_tuketim_tarihi::text AS son_tuketim_tarihi, i.teslim_bitis, i.kaldirilma_zamani,
             s.ad AS isletme_adi,
             (SELECT count(*) FROM rezervasyon r WHERE r.ilan_id = i.id AND r.durum = 'bekliyor')::int AS bekleyen_rezervasyon
      FROM ilan i JOIN isletme s ON s.id = i.isletme_id
      WHERE ${kosul}`;
    const [{ toplam }] = await this.ds.query(`SELECT count(*)::int AS toplam FROM (${sql}) t`);
    const kayitlar = await this.ds.query(`${sql} ORDER BY i.olusturulma_zamani DESC LIMIT $1 OFFSET $2`, [adet, atla]);
    return { toplam, sayfa, adet, kayitlar };
  }

  /**
   * İlanı yayından kaldırır. Bekleyen rezervasyonlar iptal edilir; kullanıcının
   * suçu olmadığı için ihlal yazılmaz. Süre sayacı (Redis/tarama) yalnızca
   * 'bekliyor' kayıtları kapattığından bu rezervasyonlara dokunmaz.
   */
  async ilanKaldir(id: string) {
    return this.ds.transaction(async (m) => {
      const [satirlar] = await m.query(
        `UPDATE ilan SET kaldirilma_zamani = now() WHERE id = $1 AND kaldirilma_zamani IS NULL RETURNING id`,
        [id],
      );
      if (satirlar.length === 0) {
        const var_mi = await m.query('SELECT 1 FROM ilan WHERE id = $1', [id]);
        throw var_mi.length
          ? new BadRequestException('İlan zaten yayından kaldırılmış')
          : new NotFoundException('İlan bulunamadı');
      }
      const [iptaller] = await m.query(
        `UPDATE rezervasyon SET durum = $2 WHERE ilan_id = $1 AND durum = 'bekliyor' RETURNING id`,
        [id, RezervasyonDurumu.IPTAL],
      );
      return { id, iptal_edilen_rezervasyon: iptaller.length };
    });
  }

  // ---- Şikâyetler ----

  async sikayetler(sorgu: Sorgu) {
    const { sayfa, adet, atla } = sayfalama(sorgu);
    const kosul = { acik: 'd.inceleme_zamani IS NULL', incelendi: 'd.inceleme_zamani IS NOT NULL', tumu: 'true' }[
      sorgu.durum ?? 'acik'
    ];
    if (!kosul) throw new BadRequestException('durum acik, incelendi ya da tumu olmalı');
    const sql = `
      SELECT d.id, d.puan, d.yorum, d.olusturulma_zamani, d.inceleme_zamani,
             r.id AS rezervasyon_id, r.durum AS rezervasyon_durumu, r.adet,
             i.urun_adi, s.id AS isletme_id, s.ad AS isletme_adi, s.onayli_mi AS isletme_onayli_mi,
             k.telefon AS alici_telefon,
             (SELECT count(*) FROM degerlendirme d2 JOIN rezervasyon r2 ON r2.id = d2.rezervasyon_id
              JOIN ilan i2 ON i2.id = r2.ilan_id WHERE i2.isletme_id = s.id AND d2.sikayet_mi)::int AS isletme_sikayet_sayisi
      FROM degerlendirme d
      JOIN rezervasyon r ON r.id = d.rezervasyon_id
      JOIN ilan i ON i.id = r.ilan_id
      JOIN isletme s ON s.id = i.isletme_id
      JOIN kullanici k ON k.id = r.kullanici_id
      WHERE d.sikayet_mi AND ${kosul}`;
    const [{ toplam }] = await this.ds.query(`SELECT count(*)::int AS toplam FROM (${sql}) t`);
    const kayitlar = await this.ds.query(`${sql} ORDER BY d.olusturulma_zamani DESC LIMIT $1 OFFSET $2`, [adet, atla]);
    return { toplam, sayfa, adet, kayitlar };
  }

  async sikayetIncelendi(id: string) {
    const [satirlar] = await this.ds.query(
      `UPDATE degerlendirme SET inceleme_zamani = now()
       WHERE id = $1 AND sikayet_mi AND inceleme_zamani IS NULL RETURNING id, inceleme_zamani`,
      [id],
    );
    if (!satirlar.length) throw new NotFoundException('Açık şikâyet bulunamadı');
    return satirlar[0];
  }
}
