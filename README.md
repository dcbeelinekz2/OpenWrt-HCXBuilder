# hcxdumptool для OpenWrt 19.07.10 (TP-Link TL-WR740N 4/32 и 8/64)

Репозиторий для автоматической сборки пакетов **`.ipk`** утилиты [ZerBea/hcxdumptool](https://github.com/ZerBea/hcxdumptool) под **OpenWrt 19.07.10** (ядро Linux 4.14, `gcc-7.5.0_musl`, архитектура **`mips_24kc`**).

Подходит для роутеров **TP-Link TL-WR740N (v1–v6)**, **TL-WR741ND**, **TL-WR841N** и их модификаций с расширенной памятью **8/64 МБ**.

> **Важно:** процессоры у 4/32 и 8/64 имеют одинаковую архитектуру `mips_24kc` (big-endian MIPS). Разница сборок — только в опциях размера и зависимостях.

## Профили сборки в GitHub Actions

| Профиль | Цель OpenWrt 19.07.10 | Флаги | Зависимости | Для чего |
| :--- | :--- | :--- | :--- | :--- |
| **4/32 МБ (minimal)** | `ar71xx/tiny`, `ath79/tiny` | `-Os -s --gc-sections`, без `STATUSOUT` | `libc`, `libopenssl` | Штатный TL-WR740N без LuCI (~250 КБ свободно в `/overlay`) |
| **8/64 МБ (full)** | `ar71xx/generic`, `ath79/generic` | `-Os -s --gc-sections`, со `STATUSOUT` | `libc`, `libopenssl`, `libpcap` | Модифицированные роутеры с 8 МБ Flash / 64 МБ RAM и поддержкой BPF |

По умолчанию используется **`hcxdumptool 6.2.7`** — последняя зрелая версия ветки 6.2, совместимая с ядром Linux 4.14 (ветка 6.3+ перешла на RTNETLINK/NL80211 и `epoll`).

## Структура репозитория

```text
.github/workflows/build-openwrt-ipk.yml   # Матричная сборка 4/32 и 8/64 + публикация GitHub Releases
openwrt/
  Makefile                                # Параметризованный OpenWrt 19.07.10 Makefile
  build.sh                                # Автоскачивание SDK 19.07.10, сборка и проверка ELF/SHA256
  hcx-capture.sh                          # Лёгкая обёртка захвата через iw с контролем /tmp (RAM)
  Dockerfile                              # Изолированная сборка в контейнере Debian Bullseye
src/                                      # Веб-конфигуратор и калькулятор бюджета Flash/RAM
```

## Сборка через GitHub Actions

1. Загрузите этот репозиторий на GitHub.
2. Откройте вкладку **Actions** → **Build OpenWrt 19.07.10 hcxdumptool (.ipk)** → **Run workflow**.
3. Выберите:
   - `hcx_version`: `6.2.7`, `6.1.5` или `6.0.5`
   - `target_family`: `both` (обе ветки `ar71xx` и `ath79`), `ar71xx` или `ath79`
   - `pkg_release`: номер релиза пакета (например, `1`)
4. После завершения скачайте готовые `.ipk` и `.sha256` из раздела **Artifacts**.

### Автоматическая публикация GitHub Release по тегу

```bash
git tag v6.2.7-1
git push origin v6.2.7-1
```

Workflow соберёт **4 пакета** (`4-32` и `8-64` для `ar71xx` и `ath79`), сформирует общий `SHA256SUMS` и автоматически создаст GitHub Release со всеми `.ipk`.

Поддерживаемые релизы:

| hcxdumptool | Тег релиза |
| :--- | :--- |
| `6.2.7` | `v6.2.7-1` |
| `6.1.5` | `v6.1.5-1` |
| `6.0.5` | `v6.0.5-1` |

Каждый релиз содержит четыре `.ipk` для `mips_24kc`:

- `4-32-ar71xx-tiny`
- `8-64-ar71xx-generic`
- `4-32-ath79-tiny`
- `8-64-ath79-generic`

В релизе также публикуется общий файл `SHA256SUMS`.

## Локальная сборка (Linux / WSL2)

```bash
chmod +x openwrt/build.sh openwrt/hcx-capture.sh

# Для 4/32 (ar71xx/tiny, без libpcap и STATUSOUT)
PROFILE=4-32 OWRT_TARGET=ar71xx HCX_VERSION=6.2.7 ./openwrt/build.sh

# Для 8/64 (ath79/generic, с libpcap и STATUSOUT)
PROFILE=8-64 OWRT_TARGET=ath79 HCX_VERSION=6.2.7 ./openwrt/build.sh
```

Готовые файлы `.ipk` и `.sha256` появятся в `openwrt/out/`.

## Сборка в Docker (Windows / macOS / Linux)

```bash
docker build -t openwrt-hcx-builder ./openwrt
docker run --rm -e PROFILE=4-32 -e OWRT_TARGET=ar71xx -v "$(pwd)/openwrt/out:/builder/out" openwrt-hcx-builder
docker run --rm -e PROFILE=8-64 -e OWRT_TARGET=ath79  -v "$(pwd)/openwrt/out:/builder/out" openwrt-hcx-builder
```

## Установка на роутер

```bash
scp -O openwrt/out/hcxdumptool_6.2.7-1_4-32-ar71xx-tiny_mips_24kc.ipk root@192.168.1.1:/tmp/
ssh root@192.168.1.1 "df -h /overlay /tmp && opkg install /tmp/hcxdumptool_6.2.7-1_4-32-ar71xx-tiny_mips_24kc.ipk"
```

Флаг `-O` обязателен для Dropbear в OpenWrt 19.07.

## Запуск захвата (без aircrack-ng)

Обёртка `hcx-capture` в стандартных релизах не включается в `.ipk`. Для ручного запуска можно скопировать скрипт на роутер:

```bash
scp -O openwrt/hcx-capture.sh root@192.168.1.1:/usr/bin/hcx-capture
ssh root@192.168.1.1 "chmod 0755 /usr/bin/hcx-capture"
ssh root@192.168.1.1 "hcx-capture wlan0 /tmp/capture.pcapng"
```

Скрипт `hcx-capture` автоматически определяет объём RAM (32 МБ или 64 МБ), переводит `wlan0` в monitor mode через встроенный `iw` и останавливает запись до переполнения `/tmp`.

## Конвертация на ПК

На роутерах 4/32 и 8/64 **нельзя** ставить `hcxtools` (`libopenssl`, `zlib`, `curl`). Заберите файл и конвертируйте на компьютере:

```bash
scp -O root@192.168.1.1:/tmp/capture.pcapng ./capture.pcapng
hcxpcapngtool -o hashes.hc22000 capture.pcapng
```

## Веб-конфигуратор

```bash
npm install
npm run dev
```

## Лицензия

MIT — см. файл [`LICENSE`](LICENSE). OpenWrt 19.07.10 является архивным релизом (EOL). Используйте утилиты только для тестирования собственных сетей Wi-Fi.
