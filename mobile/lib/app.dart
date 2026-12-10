import 'package:flutter/material.dart';

import 'core/tema.dart';
import 'features/harita/harita_ekrani.dart';
import 'features/profil/profil_ekrani.dart';
import 'features/rezervasyon/rezervasyonlarim_ekrani.dart';

class GunSonuApp extends StatelessWidget {
  const GunSonuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'GünSonu',
      debugShowCheckedModeBanner: false,
      theme: gunSonuTema,
      home: const AcilisEkrani(),
    );
  }
}

/// Açılışta kısa, animasyonlu karşılama ekranı.
class AcilisEkrani extends StatefulWidget {
  const AcilisEkrani({super.key});

  @override
  State<AcilisEkrani> createState() => _AcilisEkraniState();
}

class _AcilisEkraniState extends State<AcilisEkrani> {
  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 1700), () {
      if (!mounted) return;
      Navigator.of(context).pushReplacement(PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 500),
        pageBuilder: (_, __, ___) => const AnaKabuk(),
        transitionsBuilder: (_, anim, __, cocuk) =>
            FadeTransition(opacity: anim, child: cocuk),
      ));
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        width: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            colors: [Renkler.yesil, Renkler.yesilKoyu],
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
          ),
        ),
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration: const Duration(milliseconds: 900),
          curve: Curves.easeOutBack,
          builder: (context, t, _) => Opacity(
            opacity: t.clamp(0, 1),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Transform.scale(
                  scale: 0.6 + 0.4 * t,
                  child: Container(
                    width: 104,
                    height: 104,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(32),
                      boxShadow: const [
                        BoxShadow(
                            color: Color(0x40000000),
                            blurRadius: 30,
                            offset: Offset(0, 12)),
                      ],
                    ),
                    child: const Icon(Icons.eco,
                        size: 58, color: Renkler.yesil),
                  ),
                ),
                const SizedBox(height: 24),
                Transform.translate(
                  offset: Offset(0, 20 * (1 - t)),
                  child: const Column(children: [
                    Text('GünSonu',
                        style: TextStyle(
                            color: Colors.white,
                            fontSize: 36,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.8)),
                    SizedBox(height: 6),
                    Text('Gün sonu ürünleri israf olmasın',
                        style: TextStyle(color: Colors.white70, fontSize: 15)),
                  ]),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Alt gezinme çubuğu: Harita · Rezervasyonlarım · Profil
class AnaKabuk extends StatefulWidget {
  const AnaKabuk({super.key});

  @override
  State<AnaKabuk> createState() => _AnaKabukState();
}

class _AnaKabukState extends State<AnaKabuk> {
  int _secili = 0;

  static const _ekranlar = [
    HaritaEkrani(),
    RezervasyonlarimEkrani(),
    ProfilEkrani(),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(index: _secili, children: _ekranlar),
      bottomNavigationBar: DecoratedBox(
        decoration: const BoxDecoration(
          border: Border(top: BorderSide(color: Renkler.kenar)),
        ),
        child: NavigationBar(
          selectedIndex: _secili,
          onDestinationSelected: (i) => setState(() => _secili = i),
          destinations: const [
            NavigationDestination(
                icon: Icon(Icons.map_outlined),
                selectedIcon: Icon(Icons.map),
                label: 'Harita'),
            NavigationDestination(
                icon: Icon(Icons.confirmation_number_outlined),
                selectedIcon: Icon(Icons.confirmation_number),
                label: 'Rezervasyonlarım'),
            NavigationDestination(
                icon: Icon(Icons.person_outline),
                selectedIcon: Icon(Icons.person),
                label: 'Profil'),
          ],
        ),
      ),
    );
  }
}
