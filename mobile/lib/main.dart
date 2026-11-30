import 'package:flutter/material.dart';

import 'app.dart';
import 'data/oturum.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await oturum.yukle();
  runApp(const GunSonuApp());
}
