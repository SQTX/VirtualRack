# VirtualRack

Prosty edytor do dokumentowania serwerowni: szafy rack, urządzenia, porty, połączenia kablowe i plan pomieszczenia. Działa w przeglądarce, serwer to czysty Python bez zależności.

## Wymagania

- Python 3.9 lub nowszy (tylko biblioteka standardowa, nic nie trzeba instalować)
- Dowolna aktualna przeglądarka

## Uruchomienie

```bash
git clone https://github.com/SQTX/VirtualRack.git
cd VirtualRack
python3 -m virtualrack
```

Potem otwórz w przeglądarce: <http://127.0.0.1:8765>

Zatrzymanie: `Ctrl+C` w terminalu.

### Opcje

| Opcja    | Domyślnie          | Opis                                   |
|----------|--------------------|----------------------------------------|
| `--port` | `8765`             | Port serwera                           |
| `--host` | `127.0.0.1`        | Adres, na którym serwer nasłuchuje     |
| `--data` | `data/layout.json` | Plik z danymi (tworzy się sam)         |

Przykład:

```bash
python3 -m virtualrack --port 9000 --data ~/serwerownia.json
```

Jeśli zobaczysz komunikat „Port … jest zajęty”, VirtualRack już działa na tym porcie – użyj innego `--port` albo zatrzymaj tamten proces.

## Dane

Wszystko zapisuje się automatycznie do pliku z `--data` (domyślnie `data/layout.json`). Kopia zapasowa = kopia tego pliku. Katalog `data/` nie trafia do repozytorium.

## Co potrafi

- Serwerownie jako osobne projekty, w każdej dowolna liczba szaf o wybranej wysokości (U)
- Urządzenia przeciągane z palety na sloty; widok przodu i (opcjonalnie) tyłu szafy
- Gotowe modele (Cisco, Dell, Fortinet, APC, Eaton, HPE, MikroTik, Ubiquiti, Synology) i urządzenia ogólne
- Małe urządzenia spoza formatu 19″ (Raspberry Pi 5, mini PC, mały switch, modem…) kładzione na półce – najpierw wstaw półkę, mieści 4 miejsca
- Powiększanie widoku i przycisk „Dopasuj” pokazujący cały rysunek naraz
- Dwuklik na urządzeniu: widok fizyczny z portami, etykietami portów i diodami
- Połączenia między portami i do końcówek spoza szafy, różne rodzaje kabli, nazwy i kolory
- Plan pomieszczenia z góry: rozmiar pokoju, ustawianie i obracanie szaf, kable między szafami z szacowaną długością
- Bilans szafy: zajęte/wolne U, pobór mocy względem limitu, waga
- Pola inwentarzowe urządzeń (hostname, IP, numer seryjny, właściciel, gwarancja, notatki) i wyszukiwarka po wszystkich serwerowniach
- Eksport: raport do druku / PDF, etykiety kabli, CSV (urządzenia, połączenia), SVG, JSON; import JSON

Skróty: `Delete` – usuń zaznaczone, `Ctrl+Z` – cofnij, `R` – obróć szafę na planie, `+` / `−` – powiększenie, `0` – pokaż cały rysunek, `Ctrl` + kółko myszy – powiększanie wokół kursora, `Esc` – zamknij okno / anuluj.

## Osadzanie we własnym programie

```python
from virtualrack import make_server

server = make_server("127.0.0.1", 8765, "data/layout.json")
server.serve_forever()   # albo w osobnym wątku
```

Serwer przyjmuje tylko żądania z nagłówkiem `Host` wskazującym na adres lokalny lub adres z `--host`. Jeśli wystawiasz go pod inną nazwą (np. za proxy), podaj ją w `make_server(..., allowed_hosts={"moja-nazwa"})`.

API: `GET /api/layout` zwraca cały dokument, `PUT /api/layout` go zapisuje.

## Uwaga o dokładności

Rysunki paneli urządzeń są uproszczone. Liczba i rodzaj portów pochodzą ze specyfikacji producentów, ale dokładne rozmieszczenie jest orientacyjne. Moc i waga urządzeń bez wpisanych wartości oraz długości kabli to szacunki.
