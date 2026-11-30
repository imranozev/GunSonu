import 'package:flutter/foundation.dart';

/// API adresi: `flutter run --dart-define=API_URL=http://192.168.1.20:3000/api`
/// Verilmezse emülatör/simülatör/web için yerel makine kullanılır
/// (Android emülatöründe bilgisayarın localhost'u 10.0.2.2'dir).
final String apiTabanUrl = const String.fromEnvironment('API_URL').isNotEmpty
    ? const String.fromEnvironment('API_URL')
    : !kIsWeb && defaultTargetPlatform == TargetPlatform.android
        ? 'http://10.0.2.2:3000/api'
        : 'http://localhost:3000/api';

/// Sunucu kökü (fotoğraflar /yuklemeler altında, /api dışında sunulur).
String sunucuAdresi(String yol) =>
    apiTabanUrl.replaceFirst(RegExp(r'/api/?$'), '') + yol;

// Giriş sistemi gelene kadar geliştirme hesapları (backend seed'indeki sabit kimlikler).
// TODO: SMS ile giriş + JWT gelince kaldırılacak.
const aliciKimligi = String.fromEnvironment('ALICI_ID',
    defaultValue: '00000000-0000-4000-8000-000000000101');
const isletmeKimligi = String.fromEnvironment('ISLETME_ID',
    defaultValue: '00000000-0000-4000-8000-000000000001');
