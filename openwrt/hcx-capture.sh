#!/bin/sh
# Лёгкая обёртка захвата hcxdumptool для OpenWrt 19.07.10 (mips_24kc: 4/32 и 8/64)
# Не требует aircrack-ng / airmon-ng — использует встроенный iw.
# Использование:
#   hcx-capture [имя_интерфейса] [выходной_файл] [макс_кб]

IFACE="${1:-wlan0}"
MON_IF="mon0"
OUT_FILE="${2:-/tmp/capture.pcapng}"

# Автоопределение безопасного лимита по общему объёму RAM
TOTAL_MEM_KB=$(awk '/MemTotal:/ {print $2}' /proc/meminfo 2>/dev/null || echo 32768)
if [ "$TOTAL_MEM_KB" -lt 49152 ]; then
  DEFAULT_MAX_KB=4096
  MIN_FREE_KB=1536
else
  DEFAULT_MAX_KB=20480
  MIN_FREE_KB=4096
fi

MAX_SIZE_KB="${3:-$DEFAULT_MAX_KB}"

cleanup() {
  echo "[hcx-capture] Остановка захвата и удаление ${MON_IF}..."
  [ -n "${HCX_PID:-}" ] && kill "$HCX_PID" 2>/dev/null || true
  iw dev "$MON_IF" del 2>/dev/null || true
}
trap cleanup INT TERM EXIT

if ! command -v hcxdumptool >/dev/null 2>&1; then
  echo "Ошибка: hcxdumptool не найден в /usr/bin."
  exit 1
fi

FREE_TMP_KB=$(df -k /tmp | awk 'NR==2 {print $4}')
if [ "$FREE_TMP_KB" -lt "$MIN_FREE_KB" ]; then
  echo "Ошибка: мало места в /tmp (${FREE_TMP_KB} КБ < ${MIN_FREE_KB} КБ)."
  exit 1
fi

echo "[hcx-capture] Перевод ${IFACE} -> ${MON_IF} (monitor mode)..."
iw dev "$MON_IF" del 2>/dev/null || true
iw dev "$IFACE" interface add "$MON_IF" type monitor || exit 1
ip link set "$IFACE" down 2>/dev/null || true
ip link set "$MON_IF" up || exit 1

echo "[hcx-capture] Запись в ${OUT_FILE} (лимит=${MAX_SIZE_KB} КБ, минимум свободно=${MIN_FREE_KB} КБ)"
hcxdumptool -i "$MON_IF" -o "$OUT_FILE" --enable_status=1 &
HCX_PID=$!

while kill -0 "$HCX_PID" 2>/dev/null; do
  sleep 5
  if [ -f "$OUT_FILE" ]; then
    CUR_KB=$(du -k "$OUT_FILE" | awk '{print $1}')
    FREE_NOW_KB=$(df -k /tmp | awk 'NR==2 {print $4}')
    if [ "$CUR_KB" -ge "$MAX_SIZE_KB" ] || [ "$FREE_NOW_KB" -lt "$MIN_FREE_KB" ]; then
      echo "[hcx-capture] Достигнут лимит (файл=${CUR_KB} КБ, свободно=${FREE_NOW_KB} КБ). Остановка."
      kill "$HCX_PID" 2>/dev/null || true
      break
    fi
  fi
done

wait "$HCX_PID" 2>/dev/null || true
echo "[hcx-capture] Готово. Заберите дамп на ПК:"
echo "  scp -O root@192.168.1.1:${OUT_FILE} ./capture.pcapng"
