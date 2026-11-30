import 'package:flutter/material.dart';

import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/rezervasyon_api.dart';
import '../../models/rezervasyon.dart';
import '../degerlendirme/degerlendirme_ekrani.dart';
import 'qr_ekrani.dart';

class RezervasyonlarimEkrani extends StatefulWidget {
  final RezervasyonApi? api;

  const RezervasyonlarimEkrani({super.key, this.api});

  @override
  State<RezervasyonlarimEkrani> createState() => _RezervasyonlarimEkraniState();
}

class _RezervasyonlarimEkraniState extends State<RezervasyonlarimEkrani> {
  late final RezervasyonApi _api = widget.api ?? RezervasyonApi();
  List<Rezervasyon> _liste = const [];
  String? _hata;
  bool _yukleniyor = true;

  @override
  void initState() {
    super.initState();
    _yukle();
  }

  Future<void> _yukle() async {
    setState(() => _yukleniyor = true);
    try {
      final liste = await _api.benimkiler();
      if (!mounted) return;
      setState(() {
        _liste = liste;
        _hata = null;
      });
    } on ApiHatasi catch (hata) {
      if (mounted) setState(() => _hata = hata.mesaj);
    } finally {
      if (mounted) setState(() => _yukleniyor = false);
    }
  }

  Future<void> _ac(Rezervasyon r) async {
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => QrEkrani(rezervasyon: r)));
    _yukle(); // iptal edilmiş olabilir
  }

  Future<void> _degerlendir(Rezervasyon r) async {
    await Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => DegerlendirmeEkrani(rezervasyon: r, api: widget.api)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Rezervasyonlarım'),
        actions: [
          IconButton(
            tooltip: 'Yenile',
            icon: const Icon(Icons.refresh),
            onPressed: _yukleniyor ? null : _yukle,
          ),
        ],
      ),
      body: RefreshIndicator(onRefresh: _yukle, child: _icerik()),
    );
  }

  Widget _icerik() {
    if (_yukleniyor && _liste.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }
    if (_hata != null || _liste.isEmpty) {
      return ListView(children: [
        Padding(
          padding: const EdgeInsets.all(32),
          child: Text(_hata ?? 'Henüz rezervasyonun yok.',
              textAlign: TextAlign.center,
              style: const TextStyle(color: Renkler.metinSoluk)),
        ),
      ]);
    }
    return ListView.separated(
      itemCount: _liste.length,
      separatorBuilder: (_, __) => const Divider(height: 1),
      itemBuilder: (_, i) {
        final r = _liste[i];
        return ListTile(
          onTap: r.aktif ? () => _ac(r) : null,
          leading: Icon(r.aktif ? Icons.qr_code_2 : Icons.history,
              color: r.aktif ? Renkler.yesil : Renkler.metinSoluk),
          title: Text('${r.adet} × ${r.urunAdi}',
              style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text('${r.isletmeAdi} · ${r.durumMetni}'),
          trailing: r.aktif
              ? const Icon(Icons.chevron_right)
              : r.durum == 'teslim'
                  ? TextButton(
                      onPressed: () => _degerlendir(r),
                      child: const Text('Değerlendir'))
                  : r.durum == 'suresi_doldu'
                      ? TextButton(
                          onPressed: () => _degerlendir(r),
                          child: const Text('Şikâyet'))
                      : null,
        );
      },
    );
  }
}
