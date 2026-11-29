import 'package:flutter/material.dart';

import '../../core/tema.dart';
import '../isletme/ilan_ekle_ekrani.dart';

// TODO: SMS ile giriş ve ihtiyaç sahibi başvurusu. Şimdilik geliştirme hesabı.
class ProfilEkrani extends StatelessWidget {
  const ProfilEkrani({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Profil')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const ListTile(
            contentPadding: EdgeInsets.zero,
            leading: CircleAvatar(
              backgroundColor: Renkler.yesilAcik,
              child: Icon(Icons.person, color: Renkler.yesil),
            ),
            title: Text('Alıcı hesabı'),
            subtitle: Text('Kurum onaylı · günde en fazla 2 rezervasyon'),
          ),
          const Divider(height: 32),
          const Text('İşletme misiniz?',
              style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
          const SizedBox(height: 8),
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: Renkler.turuncu),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const IlanEkleEkrani()),
            ),
            icon: const Icon(Icons.add),
            label: const Text('Gün sonu ürünü ekle'),
          ),
        ],
      ),
    );
  }
}
