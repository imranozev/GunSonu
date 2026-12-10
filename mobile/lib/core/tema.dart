import 'package:flutter/material.dart';

/// Sunumdaki renk paleti (yeşil + turuncu, sıcak krem zemin)
class Renkler {
  static const yesil = Color(0xFF1E5C45);
  static const yesilKoyu = Color(0xFF123A2B);
  static const yesilAcik = Color(0xFFDCEBDF);
  static const turuncu = Color(0xFFD9822B);
  static const turuncuAcik = Color(0xFFFBE6D0);
  static const krem = Color(0xFFFAF6EF);
  static const zemin = Color(0xFFF5F1E8);
  static const kenar = Color(0xFFE9E3D7);
  static const kirmizi = Color(0xFFB5483A);
  static const kirmiziAcik = Color(0xFFF8E1DD);
  static const metin = Color(0xFF1F2A24);
  static const metinSoluk = Color(0xFF6B756F);
}

/// Kartların hafif gölgesi
const yumusakGolge = [
  BoxShadow(color: Color(0x14000000), blurRadius: 18, offset: Offset(0, 6)),
];

final _koseli = RoundedRectangleBorder(borderRadius: BorderRadius.circular(14));

final gunSonuTema = ThemeData(
  useMaterial3: true,
  colorScheme: ColorScheme.fromSeed(
    seedColor: Renkler.yesil,
    primary: Renkler.yesil,
    secondary: Renkler.turuncu,
    surface: Colors.white,
    error: Renkler.kirmizi,
  ),
  scaffoldBackgroundColor: Renkler.zemin,
  textTheme: const TextTheme(
    bodyMedium: TextStyle(color: Renkler.metin, height: 1.35),
    bodyLarge: TextStyle(color: Renkler.metin, height: 1.35),
  ),
  appBarTheme: const AppBarTheme(
    backgroundColor: Renkler.zemin,
    surfaceTintColor: Colors.transparent,
    foregroundColor: Renkler.yesilKoyu,
    elevation: 0,
    scrolledUnderElevation: 0,
    titleTextStyle: TextStyle(
      color: Renkler.yesilKoyu,
      fontSize: 22,
      fontWeight: FontWeight.w800,
      letterSpacing: -0.3,
    ),
  ),
  cardTheme: CardThemeData(
    color: Colors.white,
    surfaceTintColor: Colors.transparent,
    elevation: 0,
    margin: const EdgeInsets.only(bottom: 12),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(18),
      side: const BorderSide(color: Renkler.kenar),
    ),
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: FilledButton.styleFrom(
      backgroundColor: Renkler.yesil,
      minimumSize: const Size.fromHeight(54),
      shape: _koseli,
      textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: OutlinedButton.styleFrom(
      foregroundColor: Renkler.yesil,
      minimumSize: const Size.fromHeight(52),
      side: const BorderSide(color: Renkler.kenar, width: 1.5),
      backgroundColor: Colors.white,
      shape: _koseli,
      textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
    ),
  ),
  textButtonTheme: TextButtonThemeData(
    style: TextButton.styleFrom(
      foregroundColor: Renkler.yesil,
      textStyle: const TextStyle(fontWeight: FontWeight.w700),
    ),
  ),
  inputDecorationTheme: InputDecorationTheme(
    filled: true,
    fillColor: Colors.white,
    contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
    border: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Renkler.kenar),
    ),
    enabledBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Renkler.kenar),
    ),
    focusedBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Renkler.yesil, width: 2),
    ),
    errorBorder: OutlineInputBorder(
      borderRadius: BorderRadius.circular(14),
      borderSide: const BorderSide(color: Renkler.kirmizi),
    ),
    labelStyle: const TextStyle(color: Renkler.metinSoluk),
    prefixIconColor: Renkler.metinSoluk,
  ),
  navigationBarTheme: NavigationBarThemeData(
    backgroundColor: Colors.white,
    surfaceTintColor: Colors.transparent,
    indicatorColor: Renkler.yesilAcik,
    elevation: 0,
    height: 70,
    labelTextStyle: WidgetStateProperty.resolveWith((durum) => TextStyle(
          fontSize: 12,
          fontWeight: durum.contains(WidgetState.selected)
              ? FontWeight.w800
              : FontWeight.w500,
          color: durum.contains(WidgetState.selected)
              ? Renkler.yesilKoyu
              : Renkler.metinSoluk,
        )),
    iconTheme: WidgetStateProperty.resolveWith((durum) => IconThemeData(
          color: durum.contains(WidgetState.selected)
              ? Renkler.yesil
              : Renkler.metinSoluk,
        )),
  ),
  chipTheme: const ChipThemeData(
    side: BorderSide.none,
    shape: StadiumBorder(),
    labelStyle: TextStyle(fontWeight: FontWeight.w600, color: Renkler.metin),
  ),
  snackBarTheme: SnackBarThemeData(
    behavior: SnackBarBehavior.floating,
    backgroundColor: Renkler.yesilKoyu,
    shape: _koseli,
  ),
  dialogTheme: DialogThemeData(
    backgroundColor: Colors.white,
    surfaceTintColor: Colors.transparent,
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
  ),
  dividerTheme: const DividerThemeData(color: Renkler.kenar, thickness: 1),
  progressIndicatorTheme: const ProgressIndicatorThemeData(
    color: Renkler.yesil,
    linearTrackColor: Renkler.yesilAcik,
  ),
  checkboxTheme: CheckboxThemeData(
    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(5)),
  ),
  switchTheme: SwitchThemeData(
    thumbColor: WidgetStateProperty.resolveWith((d) =>
        d.contains(WidgetState.selected) ? Colors.white : null),
    trackColor: WidgetStateProperty.resolveWith((d) =>
        d.contains(WidgetState.selected) ? Renkler.turuncu : null),
  ),
);
