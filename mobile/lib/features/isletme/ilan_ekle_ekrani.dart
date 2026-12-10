import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/bilesenler.dart';
import '../../core/tema.dart';
import '../../data/ilan_api.dart';
import '../../data/isletme_api.dart';
import '../../models/ilan.dart';

/// İşletmenin gün sonu ürününü yayınladığı ekran. Asıl denetim sunucudaki
/// kural motorunda yapılır; reddedilirse ihlal edilen kurallar listelenir.
class IlanEkleEkrani extends StatefulWidget {
  final IsletmeApi? api;

  const IlanEkleEkrani({super.key, this.api});

  @override
  State<IlanEkleEkrani> createState() => _IlanEkleEkraniState();
}

class _IlanEkleEkraniState extends State<IlanEkleEkrani> {
  static const _kategoriler = {
    'unlu_mamul': 'Unlu mamul (ekmek, simit, poğaça)',
    'kuru_pasta': 'Kuru pasta, kek, kurabiye',
    'paketli': 'Paketli ürün',
    'meyve_sebze': 'Meyve ve sebze',
    'sut_urunu': 'Süt ürünü',
  };

  late final IsletmeApi _api = widget.api ?? IsletmeApi();
  final _urunAdi = TextEditingController(text: 'Günlük ekmek');
  final _adet = TextEditingController(text: '12');
  final _limit = TextEditingController(text: '3');
  String _kategori = 'unlu_mamul';
  bool _yarin = false;
  late TimeOfDay _baslangic;
  late TimeOfDay _bitis;
  bool _beyan = false;
  bool _gonderiliyor = false;
  List<String> _hatalar = const [];
  Uint8List? _foto;
  String _fotoAdi = 'foto.jpg';

  @override
  void initState() {
    super.initState();
    final simdi = DateTime.now();
    _baslangic = TimeOfDay(hour: simdi.hour, minute: 0);
    _bitis = TimeOfDay(hour: (simdi.hour + 2) % 24, minute: 0);
  }

  @override
  void dispose() {
    _urunAdi.dispose();
    _adet.dispose();
    _limit.dispose();
    super.dispose();
  }

  DateTime _bugunSaat(TimeOfDay t) {
    final b = DateTime.now();
    return DateTime(b.year, b.month, b.day, t.hour, t.minute);
  }

  String _tarih(DateTime t) =>
      '${t.year}-${t.month.toString().padLeft(2, '0')}-${t.day.toString().padLeft(2, '0')}';

  Future<void> _saatSec(bool baslangicMi) async {
    final secilen = await showTimePicker(
        context: context, initialTime: baslangicMi ? _baslangic : _bitis);
    if (secilen == null) return;
    setState(() => baslangicMi ? _baslangic = secilen : _bitis = secilen);
  }

  Future<void> _fotoSec(ImageSource kaynak) async {
    try {
      final secilen = await ImagePicker()
          .pickImage(source: kaynak, maxWidth: 1600, imageQuality: 80);
      if (secilen == null) return;
      final bayt = await secilen.readAsBytes();
      setState(() {
        _foto = bayt;
        _fotoAdi = secilen.name;
      });
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Fotoğraf seçilemedi')));
    }
  }

  Future<void> _yayinla() async {
    setState(() {
      _gonderiliyor = true;
      _hatalar = const [];
    });
    final sonTarih = DateTime.now().add(Duration(days: _yarin ? 1 : 0));
    try {
      final ilanId = await _api.ilanEkle({
        'urun_adi': _urunAdi.text,
        'kategori': _kategori,
        'toplam_adet': int.tryParse(_adet.text) ?? 0,
        'kisi_basi_limit': int.tryParse(_limit.text) ?? 0,
        'son_tuketim_tarihi': _tarih(sonTarih),
        'teslim_baslangic': _bugunSaat(_baslangic).toUtc().toIso8601String(),
        'teslim_bitis': _bugunSaat(_bitis).toUtc().toIso8601String(),
        'uygunluk_beyani': _beyan,
      });
      // İlan yayında; fotoğraf yüklenemezse ilan yine de geçerli kalır.
      var mesaj = 'Yayınlandı! Yakındaki ihtiyaç sahipleri haritada görüyor.';
      if (_foto != null) {
        try {
          await _api.fotografYukle(ilanId, _foto!, _fotoAdi);
        } on ApiHatasi catch (h) {
          mesaj = 'Yayınlandı, ancak fotoğraf yüklenemedi: ${h.mesaj}';
        }
      }
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(mesaj)));
      Navigator.of(context).pop();
    } on ApiHatasi catch (hata) {
      if (mounted) setState(() => _hatalar = hata.mesaj.split('\n'));
    } finally {
      if (mounted) setState(() => _gonderiliyor = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Yeni ilan')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        children: [
          const BolumBasligi('Ürün'),
          Kutu(
            child: Column(children: [
              DropdownButtonFormField<String>(
                initialValue: _kategori,
                isExpanded: true,
                decoration: const InputDecoration(
                    labelText: 'Kategori',
                    prefixIcon: Icon(Icons.category_outlined)),
                items: [
                  for (final k in _kategoriler.entries)
                    DropdownMenuItem(value: k.key, child: Text(k.value)),
                ],
                onChanged: (k) => setState(() => _kategori = k ?? _kategori),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _urunAdi,
                decoration: const InputDecoration(
                    labelText: 'Ürün adı',
                    prefixIcon: Icon(Icons.bakery_dining_outlined)),
              ),
              const SizedBox(height: 12),
              Row(children: [
                Expanded(
                  child: TextField(
                    controller: _adet,
                    keyboardType: TextInputType.number,
                    decoration: const InputDecoration(labelText: 'Adet'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: TextField(
                    controller: _limit,
                    keyboardType: TextInputType.number,
                    decoration:
                        const InputDecoration(labelText: 'Kişi başı en fazla'),
                  ),
                ),
              ]),
            ]),
          ),
          const SizedBox(height: 8),
          const BolumBasligi('Zaman'),
          Kutu(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Son tüketim tarihi',
                    style: TextStyle(
                        color: Renkler.metinSoluk, fontWeight: FontWeight.w600)),
                const SizedBox(height: 8),
                Wrap(spacing: 8, children: [
                  ChoiceChip(
                    label: const Text('Bugün'),
                    selected: !_yarin,
                    selectedColor: Renkler.yesilAcik,
                    onSelected: (_) => setState(() => _yarin = false),
                  ),
                  ChoiceChip(
                    label: const Text('Yarın'),
                    selected: _yarin,
                    selectedColor: Renkler.yesilAcik,
                    onSelected: (_) => setState(() => _yarin = true),
                  ),
                ]),
                const SizedBox(height: 16),
                const Text('Teslim aralığı (bugün)',
                    style: TextStyle(
                        color: Renkler.metinSoluk, fontWeight: FontWeight.w600)),
                const SizedBox(height: 8),
                Row(children: [
                  Expanded(
                    child: _SaatKutusu(
                      etiket: 'Başlangıç',
                      saat: saatMetni(_bugunSaat(_baslangic)),
                      onTap: () => _saatSec(true),
                    ),
                  ),
                  const Padding(
                    padding: EdgeInsets.symmetric(horizontal: 10),
                    child: Icon(Icons.arrow_forward, color: Renkler.metinSoluk),
                  ),
                  Expanded(
                    child: _SaatKutusu(
                      etiket: 'Bitiş',
                      saat: saatMetni(_bugunSaat(_bitis)),
                      onTap: () => _saatSec(false),
                    ),
                  ),
                ]),
              ],
            ),
          ),
          const SizedBox(height: 8),
          const BolumBasligi('Fotoğraf (isteğe bağlı)'),
          Kutu(
            child: Row(children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: _foto != null
                    ? Image.memory(_foto!, width: 72, height: 72, fit: BoxFit.cover)
                    : Container(
                        width: 72,
                        height: 72,
                        color: Renkler.turuncuAcik,
                        child: const Icon(Icons.image_outlined,
                            color: Renkler.turuncu, size: 30),
                      ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(children: [
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(42)),
                    onPressed: () => _fotoSec(ImageSource.camera),
                    icon: const Icon(Icons.photo_camera_outlined),
                    label: const Text('Çek'),
                  ),
                  const SizedBox(height: 8),
                  OutlinedButton.icon(
                    style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(42)),
                    onPressed: () => _fotoSec(ImageSource.gallery),
                    icon: const Icon(Icons.photo_library_outlined),
                    label: Text(_foto == null ? 'Galeriden seç' : 'Değiştir'),
                  ),
                ]),
              ),
            ]),
          ),
          const SizedBox(height: 14),
          CheckboxListTile(
            value: _beyan,
            onChanged: (v) => setState(() => _beyan = v ?? false),
            tileColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: const BorderSide(color: Renkler.kenar),
            ),
            controlAffinity: ListTileControlAffinity.leading,
            title: const Text('Ürünün tüketime uygun olduğunu beyan ederim.'),
          ),
          const SizedBox(height: 14),
          if (_hatalar.isNotEmpty)
            Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Renkler.kirmiziAcik,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(children: [
                    Icon(Icons.error_outline, color: Renkler.kirmizi, size: 20),
                    SizedBox(width: 8),
                    Text('İlan yayınlanmadı:',
                        style: TextStyle(
                            color: Renkler.kirmizi, fontWeight: FontWeight.w800)),
                  ]),
                  const SizedBox(height: 4),
                  for (final h in _hatalar)
                    Text('• $h', style: const TextStyle(color: Renkler.kirmizi)),
                ],
              ),
            ),
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: Renkler.turuncu),
            onPressed: _gonderiliyor ? null : _yayinla,
            icon: const Icon(Icons.campaign_outlined),
            label: const Text('Yayınla'),
          ),
        ],
      ),
    );
  }
}

class _SaatKutusu extends StatelessWidget {
  final String etiket;
  final String saat;
  final VoidCallback onTap;

  const _SaatKutusu(
      {required this.etiket, required this.saat, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(14),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: Renkler.krem,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Renkler.kenar),
        ),
        child: Column(children: [
          Text(etiket,
              style: const TextStyle(fontSize: 12, color: Renkler.metinSoluk)),
          Text(saat,
              style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                  color: Renkler.yesil)),
        ]),
      ),
    );
  }
}
