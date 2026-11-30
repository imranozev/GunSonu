import { MigrationInterface, QueryRunner } from "typeorm";

export class IhtiyacSahibiBasvurusu1796040000000 implements MigrationInterface {
    name = 'IhtiyacSahibiBasvurusu1796040000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."kullanici_basvuru_kurumu_enum" AS ENUM('gida_bankasi', 'belediye', 'sydv', 'muhtarlik')`);
        await queryRunner.query(`ALTER TABLE "kullanici" ADD "basvuru_kurumu" "public"."kullanici_basvuru_kurumu_enum"`);
        await queryRunner.query(`ALTER TABLE "kullanici" ADD "basvuru_ilce" character varying(60)`);
        await queryRunner.query(`ALTER TABLE "kullanici" ADD "basvuru_referans_no" character varying(40)`);
        await queryRunner.query(`ALTER TABLE "kullanici" ADD "basvuru_zamani" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kullanici" DROP COLUMN "basvuru_zamani"`);
        await queryRunner.query(`ALTER TABLE "kullanici" DROP COLUMN "basvuru_referans_no"`);
        await queryRunner.query(`ALTER TABLE "kullanici" DROP COLUMN "basvuru_ilce"`);
        await queryRunner.query(`ALTER TABLE "kullanici" DROP COLUMN "basvuru_kurumu"`);
        await queryRunner.query(`DROP TYPE "public"."kullanici_basvuru_kurumu_enum"`);
    }

}
