import { MigrationInterface, QueryRunner } from "typeorm";

export class IlkSema1795959748295 implements MigrationInterface {
    name = 'IlkSema1795959748295'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."kullanici_rol_enum" AS ENUM('alici', 'isletme', 'yonetici')`);
        await queryRunner.query(`CREATE TYPE "public"."kullanici_dogrulama_durumu_enum" AS ENUM('beklemede', 'onayli', 'reddedildi')`);
        await queryRunner.query(`CREATE TABLE "kullanici" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ad_soyad" character varying(120) NOT NULL, "telefon" character varying(20) NOT NULL, "rol" "public"."kullanici_rol_enum" NOT NULL DEFAULT 'alici', "dogrulama_durumu" "public"."kullanici_dogrulama_durumu_enum" NOT NULL DEFAULT 'beklemede', "ihlal_sayisi" smallint NOT NULL DEFAULT '0', "askiya_alinma_bitis" TIMESTAMP WITH TIME ZONE, "olusturulma_zamani" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_bc0babc3643959d7a5d6a4c628b" UNIQUE ("telefon"), CONSTRAINT "PK_e79305e57fbb39c131dd845ac10" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."isletme_tur_enum" AS ENUM('firin', 'market', 'pastane', 'manav')`);
        await queryRunner.query(`CREATE TABLE "isletme" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "sahip_id" uuid NOT NULL, "ad" character varying(120) NOT NULL, "tur" "public"."isletme_tur_enum" NOT NULL, "konum" geography(Point,4326) NOT NULL, "adres" text NOT NULL, "kapanis_saati" TIME NOT NULL, "onayli_mi" boolean NOT NULL DEFAULT false, "olusturulma_zamani" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_edcda92ae49bceec659b87cc964" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2868d333b2bd0697f120b0ae7b" ON "isletme" USING GiST ("konum") `);
        await queryRunner.query(`CREATE TYPE "public"."ilan_kategori_enum" AS ENUM('unlu_mamul', 'kuru_pasta', 'paketli', 'meyve_sebze', 'sut_urunu')`);
        await queryRunner.query(`CREATE TABLE "ilan" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "isletme_id" uuid NOT NULL, "urun_adi" character varying(120) NOT NULL, "kategori" "public"."ilan_kategori_enum" NOT NULL, "toplam_adet" integer NOT NULL, "kalan_adet" integer NOT NULL, "kisi_basi_limit" integer NOT NULL, "son_tuketim_tarihi" date NOT NULL, "teslim_baslangic" TIMESTAMP WITH TIME ZONE NOT NULL, "teslim_bitis" TIMESTAMP WITH TIME ZONE NOT NULL, "foto_url" text, "uygunluk_beyani" boolean NOT NULL DEFAULT false, "olusturulma_zamani" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "CHK_8d1895daae2f35d19ecfe0543a" CHECK ("teslim_baslangic" < "teslim_bitis"), CONSTRAINT "CHK_ccb83ff1223722da8015b1cdad" CHECK ("kisi_basi_limit" > 0), CONSTRAINT "CHK_38d14db994ce23882e8b6f5e5f" CHECK ("kalan_adet" >= 0 AND "kalan_adet" <= "toplam_adet"), CONSTRAINT "PK_6902424ff5a4771e148652bb3c4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_edd159d20a65330e9b3ccef011" ON "ilan" ("isletme_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_ed0e300f0130bc86aab580c000" ON "ilan" ("teslim_bitis") `);
        await queryRunner.query(`CREATE TABLE "degerlendirme" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "rezervasyon_id" uuid NOT NULL, "puan" smallint NOT NULL, "yorum" text, "sikayet_mi" boolean NOT NULL DEFAULT false, "olusturulma_zamani" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_ef0ca0f252bd6fe4b3f9ef6f106" UNIQUE ("rezervasyon_id"), CONSTRAINT "REL_ef0ca0f252bd6fe4b3f9ef6f10" UNIQUE ("rezervasyon_id"), CONSTRAINT "CHK_1437ccc3e710a5a74b59e04e45" CHECK ("puan" BETWEEN 1 AND 5), CONSTRAINT "PK_7ac30b8fcce847e716f024639cd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."rezervasyon_durum_enum" AS ENUM('bekliyor', 'teslim', 'iptal', 'suresi_doldu')`);
        await queryRunner.query(`CREATE TABLE "rezervasyon" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "ilan_id" uuid NOT NULL, "kullanici_id" uuid NOT NULL, "adet" integer NOT NULL, "qr_kodu" character varying(64) NOT NULL, "durum" "public"."rezervasyon_durum_enum" NOT NULL DEFAULT 'bekliyor', "olusma_zamani" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "son_gecerlilik" TIMESTAMP WITH TIME ZONE NOT NULL, "teslim_zamani" TIMESTAMP WITH TIME ZONE, CONSTRAINT "UQ_fa5f52698cf1821d696a071adeb" UNIQUE ("qr_kodu"), CONSTRAINT "UQ_e96b3d4802e3f2ebee90db1e8f5" UNIQUE ("ilan_id", "kullanici_id"), CONSTRAINT "CHK_c1ad75a7dfc93322582ac51ca8" CHECK ("adet" > 0), CONSTRAINT "PK_0f5a72fc3b27124d8fa92790d54" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_65e51c380d23d97411a80b053a" ON "rezervasyon" ("kullanici_id") `);
        await queryRunner.query(`ALTER TABLE "isletme" ADD CONSTRAINT "FK_c03f4d0c9b510417bf2138556c3" FOREIGN KEY ("sahip_id") REFERENCES "kullanici"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "ilan" ADD CONSTRAINT "FK_edd159d20a65330e9b3ccef0117" FOREIGN KEY ("isletme_id") REFERENCES "isletme"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "degerlendirme" ADD CONSTRAINT "FK_ef0ca0f252bd6fe4b3f9ef6f106" FOREIGN KEY ("rezervasyon_id") REFERENCES "rezervasyon"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rezervasyon" ADD CONSTRAINT "FK_64dc0cfd0a76b3300fda95ff0c2" FOREIGN KEY ("ilan_id") REFERENCES "ilan"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "rezervasyon" ADD CONSTRAINT "FK_65e51c380d23d97411a80b053a8" FOREIGN KEY ("kullanici_id") REFERENCES "kullanici"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "rezervasyon" DROP CONSTRAINT "FK_65e51c380d23d97411a80b053a8"`);
        await queryRunner.query(`ALTER TABLE "rezervasyon" DROP CONSTRAINT "FK_64dc0cfd0a76b3300fda95ff0c2"`);
        await queryRunner.query(`ALTER TABLE "degerlendirme" DROP CONSTRAINT "FK_ef0ca0f252bd6fe4b3f9ef6f106"`);
        await queryRunner.query(`ALTER TABLE "ilan" DROP CONSTRAINT "FK_edd159d20a65330e9b3ccef0117"`);
        await queryRunner.query(`ALTER TABLE "isletme" DROP CONSTRAINT "FK_c03f4d0c9b510417bf2138556c3"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_65e51c380d23d97411a80b053a"`);
        await queryRunner.query(`DROP TABLE "rezervasyon"`);
        await queryRunner.query(`DROP TYPE "public"."rezervasyon_durum_enum"`);
        await queryRunner.query(`DROP TABLE "degerlendirme"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ed0e300f0130bc86aab580c000"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_edd159d20a65330e9b3ccef011"`);
        await queryRunner.query(`DROP TABLE "ilan"`);
        await queryRunner.query(`DROP TYPE "public"."ilan_kategori_enum"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2868d333b2bd0697f120b0ae7b"`);
        await queryRunner.query(`DROP TABLE "isletme"`);
        await queryRunner.query(`DROP TYPE "public"."isletme_tur_enum"`);
        await queryRunner.query(`DROP TABLE "kullanici"`);
        await queryRunner.query(`DROP TYPE "public"."kullanici_dogrulama_durumu_enum"`);
        await queryRunner.query(`DROP TYPE "public"."kullanici_rol_enum"`);
    }

}
