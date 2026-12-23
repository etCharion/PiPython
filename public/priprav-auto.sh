#!/bin/bash
# Nainstaluje nebo aktualizuje službu pro b(M)acke the Pi v Raspberry Pi a rovnou ji spustí.
# Použití v terminálu Raspberry Pi:
#   curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | bash
# Heslo ani jiné údaje nikam neposílá. Programy a klíče ve složce ~/pipython nechává být.
set -eu

chyba() { echo "✖ $*" >&2; exit 1; }

# Vše je ve funkci, aby se nedotažený soubor nespustil napůl.
priprav() {
  local web="${PIE_WEB:-https://etcharion.github.io/PiPython}" nova="$HOME/.picar_service.new" sluzba="$HOME/picar_service.py"
  [ "$(id -u)" != 0 ] || chyba "Spusť to bez sudo. O práva správce si řeknu, jen když budou potřeba."
  command -v python3 >/dev/null || chyba "V Raspberry Pi chybí Python 3."

  echo "1/3 Služba"
  if [ -n "${PIE_SOUBOR:-}" ]; then
    cp "$PIE_SOUBOR" "$nova"
  elif command -v curl >/dev/null; then
    curl -fsSL "$web/picar_service.py" -o "$nova" || chyba "Službu se nepodařilo stáhnout. Je Raspberry Pi připojené k internetu?"
  else
    wget -qO "$nova" "$web/picar_service.py" || chyba "Službu se nepodařilo stáhnout. Je Raspberry Pi připojené k internetu?"
  fi
  # Přihlašovací stránka sítě by se jinak uložila místo programu.
  python3 -c 'import sys; compile(open(sys.argv[1], encoding="utf-8").read(), "picar_service.py", "exec")' "$nova" 2>/dev/null \
    || { rm -f "$nova"; chyba "Stažený soubor není v pořádku, původní služba zůstala. Zkus to znovu."; }
  mv "$nova" "$sluzba"

  echo "2/3 Knihovna pro spojení"
  if ! python3 -c 'import websockets' 2>/dev/null; then
    echo "Instaluji python3-websockets. Raspberry Pi se může zeptat na heslo."
    sudo apt-get update -qq || true
    sudo apt-get install -y python3-websockets </dev/null || chyba "Knihovnu websockets se nepodařilo nainstalovat. Raspberry Pi k tomu potřebuje internet."
  fi
  [ -e /dev/i2c-1 ] || echo "⚠ Sběrnice I²C je vypnutá. Pro auto ji jednou zapni: sudo raspi-config nonint do_i2c 0"

  echo "3/3 Spuštění"
  if pkill -INT -u "$(id -u)" -f 'python3 .*picar_service\.py'; then
    echo "Ukončuji předchozí spuštění služby."
    for _ in $(seq 40); do
      pgrep -u "$(id -u)" -f 'python3 .*picar_service\.py' >/dev/null || break
      sleep 0.2
    done
  fi
  [ "${PIE_NESPOUSTET:-}" ] && { echo "✓ Hotovo. Službu spustíš příkazem python3 ~/picar_service.py"; return; }
  echo "Auto podlož, aby se kola nedotýkala stolu. Toto okno nech otevřené, dokud s autem pracuješ."
  echo
  exec python3 "$sluzba"
}
priprav
