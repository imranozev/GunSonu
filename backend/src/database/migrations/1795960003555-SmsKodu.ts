import { MigrationInterface, QueryRunner } from "typeorm";

export class SmsKodu1795960003555 implements MigrationInterface {
    name = 'SmsKodu1795960003555'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "sms_kodu" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "telefon" character varying(16) NOT NULL, "kod_ozeti" character varying(64) NOT NULL, "son_gecerlilik" TIMESTAMP WITH TIME ZONE NOT NULL, "deneme_sayisi" smallint NOT NULL DEFAULT '0', "kullanildi_mi" boolean NOT NULL DEFAULT false, "olusturulma_zamani" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_867260ad5c007246e0124359b1a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_459899d1e8d78b04a4122bbf59" ON "sms_kodu" ("telefon", "olusturulma_zamani") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_459899d1e8d78b04a4122bbf59"`);
        await queryRunner.query(`DROP TABLE "sms_kodu"`);
    }

}
