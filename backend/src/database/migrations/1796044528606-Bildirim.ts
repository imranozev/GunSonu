import { MigrationInterface, QueryRunner } from "typeorm";

export class Bildirim1796044528606 implements MigrationInterface {
    name = 'Bildirim1796044528606'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kullanici" ADD "bildirim_acik" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "kullanici" ADD "bildirim_tokeni" character varying(512)`);
        await queryRunner.query(`ALTER TABLE "kullanici" ADD "bildirim_konumu" geography(Point,4326)`);
        await queryRunner.query(`CREATE INDEX "IDX_feff0a0a974be21b72f86263e2" ON "kullanici" USING GiST ("bildirim_konumu") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_feff0a0a974be21b72f86263e2"`);
        await queryRunner.query(`ALTER TABLE "kullanici" DROP COLUMN "bildirim_konumu"`);
        await queryRunner.query(`ALTER TABLE "kullanici" DROP COLUMN "bildirim_tokeni"`);
        await queryRunner.query(`ALTER TABLE "kullanici" DROP COLUMN "bildirim_acik"`);
    }

}
