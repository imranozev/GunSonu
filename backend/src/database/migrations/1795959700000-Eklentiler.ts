import { MigrationInterface, QueryRunner } from 'typeorm';

// Şemadan önce: konum (geography) için PostGIS, kimlikler için uuid-ossp.
export class Eklentiler1795959700000 implements MigrationInterface {
  name = 'Eklentiler1795959700000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS postgis`);
  }

  public async down(): Promise<void> {
    // Eklentiler başka şemalar tarafından da kullanılıyor olabilir; kaldırılmaz.
  }
}
