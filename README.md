# Battery Monitor Pro 2.0.3

Samodzielna karta dashboardu Home Assistant do monitorowania Battery Emulator (m.in. RJXZS Ghost BMS, LilyGO). Polski interfejs, zero zewnętrznych bibliotek. Domyślnie odczyt danych; opcjonalny zapis licznika Ah wyłącznie przez jawnie skonfigurowaną encję HA. Nie wysyła bezpośrednio poleceń MQTT/CAN ani nie zmienia konfiguracji Deye.

**Podgląd offline:** rozpakuj projekt i otwórz plik `demo.html` w przeglądarce. To prawdziwa karta z symulowanymi encjami i historią. Zrzuty ekranu można dodać po pierwszym uruchomieniu, jeśli planujesz zgłosić projekt do globalnego katalogu.

## Instalacja — Home Assistant Marketplace (Core 2026.12.3)

1. Rozpakuj paczkę projektu. Na GitHub utwórz **publiczne** repozytorium o nazwie `battery-monitor-pro` (np. https://github.com/new). Dodaj opis „Battery Emulator cell monitoring dashboard for Home Assistant”.
2. Wgraj zawartość rozpakowanego katalogu do **głównego katalogu repozytorium**: plik JS, hacs.json, README, example-card.yaml oraz katalogi tests, .github (opcjonalnie demo.html). Nie wgrywaj samego ZIP-a ani nadrzędnego katalogu. Zatwierdź zmiany na main. Uwaga: .github jest ukryty w części menedżerów plików; możesz użyć GitHub Desktop lub git.
3. Na GitHub wybierz Releases → Draft a new release. Utwórz tag `v2.0.3` wskazujący na main, opublikuj wydanie. Nie musisz dodawać osobnych plików do wydania — karta jest gotowym pojedynczym JS w katalogu głównym. Każda wersja musi zawierać manifest i JS.
4. W HA: Ustawienia → Marketplace → Dodaj z linku (Add from link). Połącz konto GitHub, jeśli HA o to poprosi. Wklej adres własnego repozytorium, wybierz Dashboard, jeśli typ nie zostanie rozpoznany. Otwórz Battery Monitor Pro → Instaluj.
5. Odśwież przeglądarkę lub aplikację HA. Otwórz pulpit → Edytuj → Dodaj kartę → Battery Monitor Pro. Wybierz wykryty emulator i zapisz. Jeśli karta nie pojawi się w selektorze, dodaj kartę ręcznie i wklej poniższą konfigurację.
6. Zalecany szeroki widok pulpitu (Panel / pojedyncza karta) lub sekcja na pełną szerokość. Na telefonie widok zachowuje osiem kolumn; profil słupków można przesuwać w poziomie.

```yaml
type: custom:battery-monitor-pro
entity_prefix: auto
```

Dla konkretnego urządzenia: użyj `example-card.yaml`. Nie trzeba podawać 96 encji.

Marketplace rejestruje zasób karty. Jeśli go nie widać, sprawdź Ustawienia → Pulpity → Zasoby; typ zasobu powinien być JavaScript Module. Włącz tryb zaawansowany profilu, jeśli Zasoby są ukryte. Nie dodawaj duplikatu zasobu. Jeśli instalacja z Marketplace nie działa, awaryjnie skopiuj JS do /config/www/battery-monitor-pro.js i dodaj zasób /local/battery-monitor-pro.js jako moduł.

Aktualizacja: zatwierdź zmianę JS oraz manifestu, utwórz nowe wydanie z kolejnym tagiem (np. v2.0.4); Marketplace wykrywa nowe wydania publicznego repozytorium. Nie trzeba zgłaszać projektu do globalnego katalogu, aby dodać go z linku. Workflow GitHub Actions sprawdza składnię, manifest i kryteria Marketplace; wynik pojawi się dopiero po publikacji.

## Zmiany w 2.0.3 — wydanie zbiorcze
- Wzmocniono układ kompaktowy mapy: dokładnie dwa wiersze na ogniwo, numer i strzałka w jednym rzędzie, pomiar w drugim. Przy 96S automatycznie 8×12; cztery statystyki w jednym rzędzie.
- W nagłówku i Ustawieniach widać rzeczywistą wersję załadowanej karty. Jeśli nadal brak napisu v2.0.3, sprawdź tag wydania, odśwież aplikację i usuń ewentualny duplikat starego zasobu (nie usuwaj działającego zasobu Marketplace).
- Zapewniono zapasowe reguły CSS dla wąskich ekranów, także bez zapytań kontenerowych.
- Testy przeglądarkowe sprawdzają faktyczne położenie numeru, strzałki i napięcia, układ 8×12 przy szerokościach 320–920 px i są uruchamiane również w GitHub Actions.
- Wszystkie wcześniejsze funkcje i poprawki są zawarte w tym wydaniu.

- W zakładce **Ustawienia**: odczyt zużytych Ah, automatyczne wykrywanie jednoznacznego licznika i opcjonalny zapis do potwierdzonej encji HA. Brak zapisu lokalnego licznika i osobnej zakładki Specjalne.
- Czas pracy w Diagnostyce: sekundy, minuty i sekundy, godziny/minuty/sekundy lub dni/godziny/minuty/sekundy.
- Nie zgaduje wartości Ah z Wh, SOC ani z sumarycznego licznika rozładowania. Nie wysyła nieznanych poleceń CAN/MQTT. Więcej szczegółów w sekcji Korekta licznika Ah.

- Podsumowanie: usunięto kafelek liczby balansowanych ogniw, nadal dostępny w Diagnostyce.
- Kliknięcie SOC, dowolnego z 12 kafelków parametrów lub jednego z czterech kafelków napięć otwiera tę samą historię co kliknięcie ogniwa. Zakresy 1 h, 8 h, 24 h, 7, 30, 90 dni oraz własny; przycisk powrotu do Podsumowania.
- Historia mocy i pojemności w kW i kWh, zgodnie z wartościami w Podsumowaniu. Historia minimum, maksimum i rozrzutu korzysta z raportowanych sensorów BMS.
- Średnia: automatyczne wykrycie sensora średniego napięcia (cell_average_voltage, cell_avg_voltage, average_cell_voltage, battery_voltage_cell_average). Gdy brak takiego sensora, historia jest jawnie oznaczonym szacunkiem: napięcie pakietu podzielone przez liczbę ogniw. Zakłada stałą liczbę ogniw; bieżąca średnia nadal pochodzi z dostępnych napięć poszczególnych ogniw. Nie pobiera jednocześnie historii 96 sensorów.
- Dotychczasowy monitoring nie zmienia komunikacji BMS, MQTT, CAN ani Deye.

### Pozostałe poprawki w 2.0.2
- Minimum na wykresie zawsze niebieskie, maksimum bursztynowe; ostrzeżenia nie nadpisują skrajnych kolorów. Na mapie zachowano tło ostrzegawcze i kolorową obwódkę minimum/maksimum. Progi dotyczą odchylenia bezwzględnego od średniej i są włączane od ustawionej wartości (domyślnie ≥15 mV i ≥30 mV).
- Historia: nowe przyciski 1 h i 8 h, liczone jako rzeczywiste godziny.
- Zakładka Ustawienia: edycja źródła, liczby ogniw, kolumn, jednostki, tolerancji, progów i domyślnej historii. Przycisk zapisu i przywracania ustawień z konfiguracji HA.
- Zapis lokalny (localStorage) jest oddzielony według użytkownika HA, ścieżki widoku i bazowej konfiguracji karty. Ustawienia przeżywają przeładowanie strony, ale nie są synchronizowane między urządzeniami. Wyczyszczenie danych witryny lub zmiana bazowej konfiguracji karty może przywrócić ustawienia domyślne. Identyczne karty w tym samym widoku współdzielą lokalne ustawienia. Trwałe ustawienia wspólne dla urządzeń pozostają dostępne przez edytor karty HA.

## Zmiana w 2.0.1
Kafelki mają dwa wiersze: numer i strzałka obok siebie, poniżej napięcie. Strzałka → zastępuje kreskę. Mapa ma mniejsze odstępy; na wąskim ekranie statystyki są w jednym rzędzie. Pozostałe zakładki bez zmian.

## Zakładki

- **Podsumowanie:** SOC, SOC rzeczywisty, SOH, moc, prąd, napięcie, pojemność, temperatury, limity mocy i statystyki ogniw; wszystkie klikalne.
- **Ogniwa:** domyślnie 8 kolumn, 12 rzędów dla 96S; strzałki względem średniej, minimum i maksimum, odchylenia, brakujące odczyty.
- **Wykres słupkowy:** napięcia wszystkich ogniw; automatyczna skala V lub odchylenia w mV względem średniej. Kliknięcie słupka otwiera historię.
- **Historia:** kliknięcie ogniwa ustawia domyślnie ostatnie 7 dni; 1 h, 8 h, 24 h, 7, 30, 90 dni, konkretne daty/godziny. Historia również dla parametrów baterii. Zmiana zakresu i odświeżanie na żądanie.
- **Diagnostyka:** stany BMS i emulatora, limity, zdarzenie, uptime, wersja, rankingi napięć, balansowanie. Porównanie rozrzutu obliczonego z raportowanym przez BMS.
- **Ustawienia:** edytowalne pola, lokalny zapis i przywracanie. Konfiguracja wspólna dla urządzeń przez graficzny edytor karty HA. Na końcu sekcja korekty licznika Ah.

## Ustawienia — korekta licznika Ah
RJXZS udostępnia parametr Battery used capacity (Ah) w aplikacji BMS. Nie potwierdzono, że Battery Emulator v13.8.0 publikuje tę wartość lub udostępnia zapis w bieżącej instalacji. W HA sprawdź Narzędzia deweloperskie → Stany, filtr: used_capacity, used_ah, consumed_capacity. Zwróć uwagę na dokładny identyfikator, jednostkę Ah i domenę sensor/number.

Karta automatycznie rozpoznaje jednoznaczne encje sensor/number z prefiksem aktualnego Battery Emulator i nazwą used_capacity, capacity_used, consumed_capacity, used_ah, consumed_ah lub used_amp_hours/consumed_amp_hours (opcjonalny prefiks battery_, dla capacity opcjonalny sufiks _ah). Przy wielu kandydatach nie wybiera automatycznie. Parametr used_ah_entity w YAML karty pozwala wskazać konkretną wykrytą encję. Nie wpisuj fikcyjnego identyfikatora.

Wpisana wartość jest tylko tymczasowym polem formularza. Nie ma zapisu lokalnego licznika ani automatycznego przeliczenia SOC. Pole i przycisk są nieaktywne, dopóki nie skonfigurowano potwierdzonej encji zapisywalnej.

Zapis przez HA pozostaje domyślnie zablokowany. Dopiero po potwierdzeniu, że rzeczywiście istnieje odpowiednia encja number i że zapis tej encji jest obsługiwany przez integrację BMS, ustaw used_ah_entity na jej dokładny identyfikator i used_ah_allow_write na true w YAML karty. Karta wymaga administratora HA, jednostki Ah, dostępnego stanu, zakresu i kroku, sprawdza poprawność liczby i wymaga potwierdzenia każdej operacji. Nie steruje bezpośrednio CAN, MQTT ani Deye, nie wykonuje automatycznych korekt. Odpowiedź HA nie dowodzi wykonania operacji przez BMS — sprawdź faktyczny odczyt w BMS. Zmiana licznika Ah może wpływać na SOC raportowany do falownika. Nie używaj zapisu bez weryfikacji znaczenia encji i warunków pracy magazynu.

Dokumentacja: https://www.home-assistant.io/actions/number.set_value/ ; dyskusja o liczniku RJXZS: https://github.com/dalathegreat/Battery-Emulator/discussions/2526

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
- default_tab: cells, summary, bars, history, diagnostics, settings. (Dawne special automatycznie przechodzi do settings.)
- language: pl (obecnie tylko polski).

Brak informacji o numerach balansowanych ogniw w przesłanych encjach: karta nie zgaduje ich tożsamości. Sensor SOH oraz pojemności to dane raportowane, nie wynik pomiaru pojemności. Czas pracy jest formatowany w Diagnostyce, np. 59 s, 1 min 0 s, 1 h 0 min 0 s, 1 d 0 h 0 min 0 s; brak lub błędne dane to —. Jednostki są odczytywane z atrybutów HA; przy braku jednostki czasu używane są sekundy.

## Weryfikacja
Sprawdzono składnię JS, manifest, warunkową ścieżkę zapisu (wyłącznie symulowany HA), walidację, lokalny zapis ustawień widoku (nie Ah), formatowanie czasu pracy i test logiki Node.js z symulowanymi 96 sensorami, 17 celami historii, konwersją jednostek i źródłami historii średniej. Test przeglądarkowy (tests/browser.cjs) jest dołączony, ale nie został wykonany lokalnie z powodu braku działającej przeglądarki w środowisku testowym. W repozytorium GitHub nowy workflow uruchomi go w Chromium i dołączy zrzuty ekranów. Instalacja na rzeczywistym Home Assistant 2026.12.3, zapis do rzeczywistego BMS oraz walidacja Marketplace pozostają do sprawdzenia. Jeśli tag v2.0.3 był już opublikowany, Marketplace może nie wykryć zmiany pod tym samym numerem. Sprawdź nagłówek karty po aktualizacji. Test logiki: `node tests/logic.cjs`. Test przeglądarkowy: zainstaluj Playwright, uruchom Chromium i wykonaj `node tests/browser.cjs` (opcjonalna zmienna CHROMIUM_PATH). Instrukcje zgodne z dokumentacją z 28.12.2026:
- https://www.home-assistant.io/integrations/marketplace/
- https://contributors.home-assistant.io/marketplace/guides/dashboard/
- https://contributors.home-assistant.io/marketplace/reference/hacs-json/

Kod jest niezależny od HACS i nie wymaga osobnego dodatku.
