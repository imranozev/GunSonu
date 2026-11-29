import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/** Telefona gönderilen tek kullanımlık giriş kodu. Kodun kendisi değil özeti saklanır. */
@Entity('sms_kodu')
@Index(['telefon', 'olusturulma_zamani'])
export class SmsKodu {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 16 })
  telefon: string;

  @Column({ length: 64 })
  kod_ozeti: string;

  @Column({ type: 'timestamptz' })
  son_gecerlilik: Date;

  @Column({ type: 'smallint', default: 0 })
  deneme_sayisi: number;

  @Column({ default: false })
  kullanildi_mi: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  olusturulma_zamani: Date;
}
