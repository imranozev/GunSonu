import { MigrationInterface, QueryRunner } from "typeorm";

export class SikayetInceleme1796042797300 implements MigrationInterface {
    name = 'SikayetInceleme1796042797300'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "degerlendirme" ADD "inceleme_zamani" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "degerlendirme" DROP COLUMN "inceleme_zamani"`);
    }

}
