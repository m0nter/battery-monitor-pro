# Battery Monitor Pro 2.0.1

Samodzielna karta dashboardu Home Assistant do monitorowania Battery Emulator (m.in. RJXZS Ghost BMS, LilyGO). Polski interfejs, zero zewnętrznych bibliotek, wyłącznie odczyt danych. Nie zmienia MQTT, CAN, BMS ani konfiguracji Deye.

**Podgląd offline:** rozpakuj projekt i otwórz plik `demo.html` w przeglądarce. To prawdziwa karta z symulowanymi encjami i historią. Zrzuty ekranu można dodać po pierwszym uruchomieniu, jeśli planujesz zgłosić projekt do globalnego katalogu.

## Instalacja — Home Assistant Marketplace (Core 2026.12.3)

1. Rozpakuj paczkę projektu. Na GitHub utwórz **publiczne** repozytorium o nazwie `battery-monitor-pro` (np. https://github.com/new). Dodaj opis „Battery Emulator cell monitoring dashboard for Home Assistant”.
2. Wgraj zawartość rozpakowanego katalogu do **głównego katalogu repozytorium**: plik JS, hacs.json, README, example-card.yaml oraz katalogi tests, .github (opcjonalnie demo.html). Nie wgrywaj samego ZIP-a ani nadrzędnego katalogu. Zatwierdź zmiany na main. Uwaga: .github jest ukryty w części menedżerów plików; możesz użyć GitHub Desktop lub git.
3. Na GitHub wybierz Releases → Draft a new release. Utwórz tag `v2.0.1` wskazujący na main, opublikuj wydanie. Nie musisz dodawać osobnych plików do wydania — karta jest gotowym pojedynczym JS w katalogu głównym. Każda wersja musi zawierać manifest i JS.
4. W HA: Ustawienia → Marketplace → Dodaj z linku (Add from link). Połącz konto GitHub, jeśli HA o to poprosi. Wklej adres własnego repozytorium, wybierz Dashboard, jeśli typ nie zostanie rozpoznany. Otwórz Battery Monitor Pro → Instaluj.
5. Odśwież przeglądarkę lub aplikację HA. Otwórz pulpit → Edytuj → Dodaj kartę → Battery Monitor Pro. Wybierz wykryty emulator i zapisz. Jeśli karta nie pojawi się w selektorze, dodaj kartę ręcznie i wklej poniższą konfigurację.
6. Zalecany szeroki widok pulpitu (Panel / pojedyncza karta) lub sekcja na pełną szerokość. Na telefonie widok zachowuje osiem kolumn; profil słupków można przesuwać w poziomie.

```yaml
type: custom:battery-monitor-pro
entity_prefix: auto
```

Dla konkretnego urządzenia: użyj `example-card.yaml`. Nie trzeba podawać 96 encji.

Marketplace rejestruje zasób karty. Jeśli go nie widać, sprawdź Ustawienia → Pulpity → Zasoby; typ zasobu powinien być JavaScript Module. Włącz tryb zaawansowany profilu, jeśli Zasoby są ukryte. Nie dodawaj duplikatu zasobu. Jeśli instalacja z Marketplace nie działa, awaryjnie skopiuj JS do /config/www/battery-monitor-pro.js i dodaj zasób /local/battery-monitor-pro.js jako moduł.

Aktualizacja: zatwierdź zmianę JS oraz manifestu, utwórz nowe wydanie z kolejnym tagiem (np. v2.0.2); Marketplace wykrywa nowe wydania publicznego repozytorium. Nie trzeba zgłaszać projektu do globalnego katalogu, aby dodać go z linku. Workflow GitHub Actions sprawdza składnię, manifest i kryteria Marketplace; wynik pojawi się dopiero po publikacji.

## Zmiana w 2.0.1
Kafelki mają dwa wiersze: numer i strzałka obok siebie, poniżej napięcie. Strzałka → zastępuje kreskę. Mapa ma mniejsze odstępy; na wąskim ekranie statystyki są w jednym rzędzie. Pozostałe zakładki bez zmian.

## Zakładki

- **Podsumowanie:** SOC, SOC rzeczywisty, SOH, moc, prąd, napięcie, pojemność, temperatury, limity mocy, balansowanie.
- **Ogniwa:** domyślnie 8 kolumn, 12 rzędów dla 96S; strzałki względem średniej, minimum i maksimum, odchylenia, brakujące odczyty.
- **Wykres słupkowy:** napięcia wszystkich ogniw; automatyczna skala V lub odchylenia w mV względem średniej. Kliknięcie słupka otwiera historię.
- **Historia:** kliknięcie ogniwa ustawia domyślnie ostatnie 7 dni; 24 h, 7, 30, 90 dni, konkretne daty/godziny. Historia również dla parametrów baterii. Zmiana zakresu i odświeżanie na żądanie.
- **Diagnostyka:** stany BMS i emulatora, limity, zdarzenie, uptime, wersja, rankingi napięć, balansowanie. Porównanie rozrzutu obliczonego z raportowanym przez BMS.
- **Ustawienia:** informacje o źródle i konfiguracji, tymczasowy wybór urządzenia. Trwałe ustawienia przez graficzny edytor karty.

## Automatyczne wykrywanie
Karta znajduje grupy sensor.battery_emulator_*_battery_voltage_cellN. Przy jednym emulatorze wybiera go automatycznie; przy kilku wybierz źródło w edytorze. Liczba ogniw jest pobierana z sensora liczby ogniw, jeśli istnieje i jest prawidłowy (obsługiwane sufiksy: cell_count, number_of_cells, battery_cell_count, number_of_series_cells). W przeciwnym razie używa najwyższego indeksu wykrytych encji; uwzględnia unavailable/unknown i zachowuje wykryte indeksy w trakcie życia karty. Brakujący indeks jest wyświetlany jako brak odczytu. Jeśli nie utworzono encji ostatnich ogniw, ustaw liczbę ręcznie. To odczyt danych HA, nie bezpośrednio ustawień firmware BMS.

## Historia i Recorder
Historia korzysta z uwierzytelnionego API HA, bez własnego tokena i bez połączeń zewnętrznych. Domyślna retencja HA może nie obejmować 30 lub 90 dni. Jeśli potrzebujesz dłuższej historii, zmień istniejącą sekcję recorder w configuration.yaml (nie twórz drugiej):

```yaml
recorder:
  purge_keep_days: 90
```

Sprawdź, czy encje nie są wykluczone z Recorder. Zmiana wymaga sprawdzenia konfiguracji i restartu HA; jest opcjonalna i zwiększa zajętość bazy. Nie odtworzy historii sprzed jej rejestrowania. Wykres przedstawia zapisane stany w czasie, z przerwami dla unknown/unavailable; przy bardzo wielu próbkach ogranicza liczbę punktów rysowania, zachowując lokalne ekstrema. Średnia jest średnią zapisanych próbek, nie ważoną czasem.

## Ustawienia
- entity_prefix: auto lub prefiks urządzenia.
- cell_count: auto lub liczba 1–2048.
- columns: auto (maks. 8) lub 1–24.
- cell_unit: auto / V / mV. Jeśli dostępna, używana jest jednostka encji; w przeciwnym razie wartości >10 traktowane są jako mV. Nieprawidłowe i zerowe napięcia są traktowane jako brak danych.
- history_days: 7 domyślnie; 1–365.
- tolerance_mv: 1; strzałka → dla odchylenia ±1 mV.
- warning_mv: 15; critical_mv: 30; kolory odchylenia od średniej (nie zabezpieczenia BMS).
- default_tab: cells, summary, bars, history, diagnostics, settings.
- language: pl (obecnie tylko polski).

Brak informacji o numerach balansowanych ogniw w przesłanych encjach: karta nie zgaduje ich tożsamości. Sensor SOH oraz pojemności to dane raportowane, nie wynik pomiaru pojemności. Czas pracy i pozostałe jednostki są odczytywane z atrybutów HA; jeśli ich brak, karta używa typowych jednostek Battery Emulator.

## Weryfikacja
Sprawdzono składnię JS, manifest i test logiki Node.js z symulowanymi 96 sensorami. Test przeglądarkowy (tests/browser.cjs) jest dołączony, ale nie został wykonany z powodu braku działającej przeglądarki w środowisku testowym. Instalacja na rzeczywistym Home Assistant 2026.12.3 oraz walidacja Marketplace pozostają do sprawdzenia. Test logiki: `node tests/logic.cjs`. Test przeglądarkowy: zainstaluj Playwright, uruchom Chromium i wykonaj `node tests/browser.cjs` (opcjonalna zmienna CHROMIUM_PATH). Instrukcje zgodne z dokumentacją z 28.12.2026:
- https://www.home-assistant.io/integrations/marketplace/
- https://contributors.home-assistant.io/marketplace/guides/dashboard/
- https://contributors.home-assistant.io/marketplace/reference/hacs-json/

Kod jest niezależny od HACS i nie wymaga osobnego dodatku.
