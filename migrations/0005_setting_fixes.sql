-- Cabecera ledger (§2): SOLO el nombre de este fichero.
CREATE TABLE IF NOT EXISTS _migraciones (fichero TEXT PRIMARY KEY, aplicado TEXT NOT NULL DEFAULT (datetime('now')));
INSERT OR IGNORE INTO _migraciones (fichero) VALUES ('0005_setting_fixes.sql');

ALTER TABLE setting_mensajes ADD COLUMN confianza REAL;          -- setting-09: la confianza se persiste
ALTER TABLE setting_mensajes ADD COLUMN fallback INTEGER NOT NULL DEFAULT 0;
ALTER TABLE setting_flujos ADD COLUMN setting_on INTEGER NOT NULL DEFAULT 1; -- interruptor por flujo (setting-12)
UPDATE setting_flujos SET setting_on = 1;

-- C6.4 (D2): el contexto guardado citaba las cifras retiradas (899/849 €/mes del copiloto). Se
-- migra la frase literal del seed (SET_CTX_DEF) a la tabla de precios de Stripe; un contexto
-- editado a mano que no contenga esa frase se revisa aparte (el guardarraíl ya lo bloquea).
UPDATE setting_flujos
   SET contexto = REPLACE(contexto,
     'Oferta: 999 €/mes (mínimo 3 meses), 6 meses 899 €/mes, 12 meses 849 €/mes.',
     'Oferta: 999 €/mes en el trimestral especial (2.997 € cada 3 meses); trimestral estándar 3.330 € (1.110 €/mes); semestral 5.661 € (cada 6 meses); anual 10.656 € (cada 12 meses); YouTube Extra 2.670 € (8 vídeos), 1.470 € (4 vídeos) y 150 € (vídeo suelto); mantenimiento de atribución 243 € (especial), 270 € (estándar) y 790 € (setup CRM).')
 WHERE contexto LIKE '%6 meses 899 €/mes, 12 meses 849 €/mes%';
