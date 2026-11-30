// Jest her test dosyasından önce çalıştırır. Testler ayrı veritabanında koşar:
//   createdb gunsonu_test   (şema migration'larla otomatik kurulur)
process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME ?? 'gunsonu_test';
process.env.DB_MIGRATION_CALISTIR = 'true';
process.env.JWT_SECRET = 'test-icin-en-az-32-karakterlik-bir-gizli-anahtar';
process.env.SMS_SAGLAYICI = 'sahte';
process.env.YUKLEME_KLASORU = require('path').join(require('os').tmpdir(), 'gunsonu-test-yuklemeler');
delete process.env.SMS_SAHTE_KOD; // testler rastgele kodu sahte sağlayıcıdan okur
delete process.env.GELISTIRME_KIMLIK_BASLIGI;
delete process.env.FCM_HIZMET_HESABI; // bildirimler sahte sağlayıcıya gider
