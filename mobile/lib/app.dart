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

class _AcilisEkraniState extends State<AcilisEkrani>
    with TickerProviderStateMixin {
  // Yaprak: önce dönerek büyür, sonra rüzgârda sallanır gibi salınır.
  late final AnimationController _giris = AnimationController(
      vsync: this, duration: const Duration(milliseconds: 1100))
    ..forward();
  late final AnimationController _salinim = AnimationController(
      vsync: this, duration: const Duration(milliseconds: 1400))
    ..repeat(reverse: true);

  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 2400), () {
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
  void dispose() {
    _giris.dispose();
    _salinim.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final kutu = CurvedAnimation(parent: _giris, curve: Curves.easeOutBack);
    final yaprak = CurvedAnimation(
        parent: _giris, curve: const Interval(0.25, 1, curve: Curves.elasticOut));
    final yazi = CurvedAnimation(
        parent: _giris, curve: const Interval(0.45, 1, curve: Curves.easeOutCubic));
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
        child: AnimatedBuilder(
          animation: Listenable.merge([_giris, _salinim]),
          builder: (context, _) {
            // Salınım: -6° ile +6° arasında, yumuşak
            final sallanma =
                (Curves.easeInOut.transform(_salinim.value) - 0.5) * 0.21;
            return Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Opacity(
                  opacity: kutu.value.clamp(0, 1),
                  child: Transform.scale(
                    scale: 0.6 + 0.4 * kutu.value,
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
                      child: Transform.rotate(
                        // dalından sallanır gibi alt köşesinden döner
                        alignment: Alignment.bottomLeft,
                        angle: (1 - yaprak.value) * -1.2 + sallanma,
                        child: Transform.scale(
                          scale: yaprak.value.clamp(0, 1.2),
                          child: const Icon(Icons.eco,
                              size: 58, color: Renkler.yesil),
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 24),
                Opacity(
                  opacity: yazi.value.clamp(0, 1),
                  child: Transform.translate(
                    offset: Offset(0, 24 * (1 - yazi.value)),
                    child: const Column(children: [
                      Text('GünSonu',
                          style: TextStyle(
                              color: Colors.white,
                              fontSize: 36,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.8)),
                      SizedBox(height: 6),
                      Text('Gün sonu ürünleri israf olmasın',
                          style:
                              TextStyle(color: Colors.white70, fontSize: 15)),
                    ]),
                  ),
                ),
              ],
            );
          },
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
