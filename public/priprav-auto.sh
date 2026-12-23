#!/bin/bash
# Nainstaluje nebo aktualizuje službu pro b(M)acke the Pi v Raspberry Pi a rovnou ji spustí.
# Použití v terminálu Raspberry Pi:
#   curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | bash
# S knihovnami SunFounder pro auto PiCar-X (stačí jednou, trvá desítky minut a potřebuje internet):
#   curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh | PIE_KNIHOVNY=1 bash
# Heslo ani jiné údaje nikam neposílá. Programy a klíče ve složce ~/pipython nechává být.
set -eu

chyba() { echo "✖ $*" >&2; exit 1; }

# Postup podle návodu výrobce. Zvukový skript i2samp.sh se ptá a restartuje, proto zůstává na uživateli.
knihovny() {
  local zapis="$HOME/instalace-auta.log" verze
  export DEBIAN_FRONTEND=noninteractive PIP_ROOT_USER_ACTION=ignore
  echo "Instaluji knihovny auta. Trvá to desítky minut, okno nezavírej. Podrobnosti jsou v $zapis"
  sudo true || chyba "Bez práv správce knihovny nainstalovat nejdou."
  krok() { echo "  · $1"; shift; "$@" >>"$zapis" 2>&1 || chyba "Nepovedlo se. Konec záznamu: $(tail -n 3 "$zapis")"; }
  vlozka() { [ -d "$HOME/$1" ] || git clone -q --depth 1 -b "$2" "https://github.com/sunfounder/$1.git" "$HOME/$1"; }
  # Služba EzBlocku by se s programem přetahovala o motory. Zpátky ji zapne: sudo systemctl enable --now ezblock ezblock-reset
  if [ -e /etc/init.d/ezblock ]; then
    echo "  · Vypínám službu EzBlocku"
    sudo systemctl disable --now ezblock ezblock-reset >>"$zapis" 2>&1 || true
    sudo pkill -f '/usr/bin/[e]zblock-' || true
  fi
  krok "Seznam balíčků" sudo -E apt-get update
  krok "Nástroje" sudo -E apt-get install -y git python3-pip python3-setuptools python3-smbus python3-websockets
  krok "Stažení robot-hat" vlozka robot-hat 2.5.x
  krok "Stažení vilib" vlozka vilib main
  krok "Stažení picar-x" vlozka picar-x 2.1.x
  krok "Stažení ovladače" vlozka sunfounder-controller master
  verze=$(pip3 help install 2>/dev/null | grep -q break-system-packages && echo --break-system-packages || true)
  krok "Deska a řeč (robot-hat)" bash -c 'cd ~/robot-hat && sudo -E python3 install.py'
  krok "Kamera (vilib)" bash -c 'cd ~/vilib && sudo -E python3 install.py --all'
  # Instalátor vilib na Debianu 12 stáhne novější verze, které k sobě nepatří. Kamera pak nejde spustit a nepozná ruce ani postavu.
  if grep -q '^VERSION_ID="12"' /etc/os-release && [ "$(uname -m)" = aarch64 ]; then
    krok "Sladění verzí pro kameru" bash -c "sudo -E pip3 install $verze mediapipe==0.10.18 numpy==1.26.4 opencv-contrib-python==4.11.0.86"
  fi
  krok "Auto (picar-x)" bash -c "cd ~/picar-x && sudo -E pip3 install . $verze"
  krok "Ovladač" bash -c "cd ~/sunfounder-controller && sudo -E pip3 install . $verze"
  # Knihovna si sem ukládá kalibraci. Bez správce si složku sama nezaloží a program spadne.
  [ -d /opt/picar-x ] || krok "Složka pro kalibraci" sudo install -d -o "$(id -un)" -g "$(id -gn)" /opt/picar-x
  # Instalátory výrobce hlásí úspěch i po chybě, rozhoduje proto skutečný import.
  for modul in robot_hat vilib picarx.stt picarx.llm sunfounder_controller readchar; do
    (cd ~/pipython 2>/dev/null || cd ~; python3 -c "import $modul" >>"$zapis" 2>&1) && echo "  ✓ $modul" || echo "  ✗ $modul nejde načíst, podívej se do $zapis"
  done
  krok "Záložní český hlas" python3 -c '
from robot_hat.tts import Piper
hlas = Piper(); hlas.update_model_list(); hlas.set_model("cs_CZ-kasandra-medium")'
  # Mikrofony na USB mívají citlivost na nule, auto by pak nic neslyšelo.
  for modul in $(arecord -l 2>/dev/null | sed -n 's/^card \([0-9]*\).*/\1/p'); do
    if amixer -c "$modul" sget Mic 2>/dev/null | grep -q '\[0%\]'; then amixer -q -c "$modul" sset Mic 100%; sudo alsactl store; echo "  ✓ Mikrofon zesílen"; fi
  done
  [ -e /etc/asound.conf ] || echo "⚠ Reproduktor ještě zapni příkazem: cd ~/robot-hat && sudo bash i2samp.sh"
}

# Příkaz auto spustí službu jedním slovem a uvítání o něm řekne po přihlášení přes ssh i Pi Connect.
prikaz_auto() {
  local novy="$HOME/.auto.new" uvitani="$HOME/.bashrc"
  cat >"$novy" <<'KONEC'
#!/bin/bash
# Spustí službu pro b(M)acke the Pi. Vytvořil ho priprav-auto.sh, vlastní úpravy přepíše.
sluzba='python3 .*[p]icar_service\.py'
case "${1:-}" in
  '') ;;
  aktualizuj)
    soubor=$(mktemp)
    curl -fsSL https://etcharion.github.io/PiPython/priprav-auto.sh -o "$soubor" || { echo "Novou verzi se nepodařilo stáhnout. Je Raspberry Pi připojené k internetu?"; exit 1; }
    exec bash "$soubor" ;;
  *) echo "Použití: auto             spustí spojení s aplikací"; echo "         auto aktualizuj  stáhne novou verzi a spustí ji"; exit 1 ;;
esac
if pgrep -u "$(id -u)" -f "$sluzba" >/dev/null; then
  read -rp "Spojení už běží v jiném okně. Spustit ho znovu tady? Kód se změní a běžící program se zastaví. (a/n) " odpoved
  [ "$odpoved" = a ] || exit 0
  pkill -INT -u "$(id -u)" -f "$sluzba"
  for _ in $(seq 40); do pgrep -u "$(id -u)" -f "$sluzba" >/dev/null || break; sleep 0.2; done
fi
echo "Auto podlož, aby se kola nedotýkala stolu. Toto okno nech otevřené, dokud s autem pracuješ."
echo
exec python3 "$HOME/picar_service.py"
KONEC
  if ! cmp -s "$novy" /usr/local/bin/auto; then
    sudo install -m 755 "$novy" /usr/local/bin/auto || echo "⚠ Příkaz auto se nepodařilo přidat, službu spustíš příkazem python3 ~/picar_service.py"
  fi
  rm -f "$novy"
  [ -x /usr/local/bin/auto ] || return 0
  touch "$uvitani"
  sed -i '/^# >>> b(M)acke the Pi$/,/^# <<< b(M)acke the Pi$/d' "$uvitani"
  cat >>"$uvitani" <<'KONEC'
# >>> b(M)acke the Pi
if [ -t 1 ] && [ -z "${PIE_UVITANI:-}" ]; then
  export PIE_UVITANI=1
  printf '\n  \033[1mb(M)acke the Pi\033[0m\n  Pro spojení s aplikací napiš \033[1;32mauto\033[0m a potvrď klávesou Enter.\n\n'
fi
# <<< b(M)acke the Pi
KONEC
}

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
  prikaz_auto

  echo "2/3 Knihovna pro spojení"
  if ! python3 -c 'import websockets' 2>/dev/null; then
    echo "Instaluji python3-websockets. Raspberry Pi se může zeptat na heslo."
    sudo apt-get update -qq || true
    sudo apt-get install -y python3-websockets </dev/null || chyba "Knihovnu websockets se nepodařilo nainstalovat. Raspberry Pi k tomu potřebuje internet."
  fi
  [ -e /dev/i2c-1 ] || echo "⚠ Sběrnice I²C je vypnutá. Pro auto ji jednou zapni: sudo raspi-config nonint do_i2c 0"

  [ -z "${PIE_KNIHOVNY:-}" ] || knihovny

  echo "3/3 Spuštění"
  if pkill -INT -u "$(id -u)" -f 'python3 .*picar_service\.py'; then
    echo "Ukončuji předchozí spuštění služby."
    for _ in $(seq 40); do
      pgrep -u "$(id -u)" -f 'python3 .*picar_service\.py' >/dev/null || break
      sleep 0.2
    done
  fi
  [ "${PIE_NESPOUSTET:-}" ] && { echo "✓ Hotovo. Spojení s aplikací spustíš příkazem auto"; return; }
  echo "Auto podlož, aby se kola nedotýkala stolu. Toto okno nech otevřené, dokud s autem pracuješ."
  echo
  exec python3 "$sluzba"
}
priprav
