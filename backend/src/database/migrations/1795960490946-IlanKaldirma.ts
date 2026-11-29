import { MigrationInterface, QueryRunner } from "typeorm";

export class IlanKaldirma1795960490946 implements MigrationInterface {
    name = 'IlanKaldirma1795960490946'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ilan" ADD "kaldirilma_zamani" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ilan" DROP COLUMN "kaldirilma_zamani"`);
    }

}
