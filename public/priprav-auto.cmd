<# :
@echo off
chcp 65001 >nul
title b(M)acke the Pi - priprava auta
set "PIE_SELF=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Invoke-Expression ([IO.File]::ReadAllText($env:PIE_SELF, [Text.Encoding]::UTF8))"
echo.
pause
exit /b
#>
# Pomocník pro Windows. Přihlásí tě k Raspberry Pi přes ssh, které je součástí Windows, a spustí v něm priprav-auto.sh.
# Heslo zadáváš přímo programu ssh. Tento soubor ho nevidí, neukládá a nikam neposílá.
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$web = if ($env:PIE_WEB) { $env:PIE_WEB } else { 'https://etcharion.github.io/PiPython' }
$pamet = Join-Path $env:APPDATA 'PiPython\auto.txt'
$minule = @(if (Test-Path $pamet) { Get-Content $pamet -Encoding UTF8 })

function Zeptej($otazka, $vychozi, $vzor, $rada) {
    while ($true) {
        $dotaz = if ($vychozi) { "$otazka [$vychozi]" } else { $otazka }
        $text = "$(Read-Host $dotaz)".Trim()
        if (-not $text) { $text = $vychozi }
        if ($text -match $vzor) { return $text }
        Write-Host $rada -ForegroundColor Yellow
    }
}

function Odpovida($adresa) {
    $spojeni = New-Object Net.Sockets.TcpClient
    try { return $spojeni.ConnectAsync($adresa, 22).Wait(4000) -and $spojeni.Connected } catch { return $false } finally { $spojeni.Close() }
}

function Priprav {
    Write-Host 'b(M)acke the Pi · příprava Raspberry Pi a auta PiCar-X' -ForegroundColor Magenta
    Write-Host 'Nainstaluji nebo aktualizuji službu a spustím ji. Raspberry Pi musí být zapnuté a ve stejné síti jako počítač.'
    Write-Host ''
    if (-not (Get-Command ssh -ErrorAction SilentlyContinue)) {
        Write-Host 'Ve Windows chybí Klient OpenSSH. Přidej ho v Nastavení, Systém, Volitelné funkce a spusť mě znovu.' -ForegroundColor Red
        return
    }
    $adresa = Zeptej 'Adresa nebo název Raspberry Pi, například 192.168.1.50 nebo picar-x.local' $minule[0] '^[A-Za-z0-9][A-Za-z0-9.-]*$' 'Napiš jen adresu, bez http a bez mezer.'
    if (-not (Odpovida $adresa)) {
        Write-Host "Raspberry Pi na adrese $adresa neodpovídá. Zkontroluj, že je zapnuté, ve stejné Wi-Fi a že má povolené SSH." -ForegroundColor Red
        Write-Host 'Adresu vypíše na Raspberry Pi příkaz hostname -I. Školní síť může spojení mezi zařízeními blokovat.'
        return
    }
    $jmeno = Zeptej 'Jméno uživatele v Raspberry Pi, například pi' $minule[1] '^[a-z_][a-z0-9_-]*$' 'Jméno má jen malá písmena bez diakritiky, číslice, pomlčku a podtržítko.'
    $knihovny = Zeptej 'Nainstalovat i knihovny auta PiCar-X? Stačí jednou, trvá to desítky minut. Napiš a, nebo n' 'n' '^[an]$' 'Napiš jen a, nebo n.'
    New-Item -ItemType Directory -Force (Split-Path $pamet) | Out-Null
    Set-Content $pamet $adresa, $jmeno -Encoding UTF8

    Write-Host ''
    Write-Host 'Teď zadej heslo k Raspberry Pi. Při psaní se nic neukazuje, to je v pořádku.' -ForegroundColor Cyan
    Write-Host 'Při prvním připojení se ssh zeptá, jestli zařízení věříš. Napiš yes a potvrď.'
    # Kód 97 znamená, že si Raspberry Pi soubor nestáhlo, nejspíš nemá internet.
    $prikaz = 'f=$(mktemp); { curl -fsSL --connect-timeout 10 {0}/priprav-auto.sh -o $f || wget -qO $f {0}/priprav-auto.sh; } || exit 97; PIE_WEB={0} {1}bash $f'.Replace('{0}', $web).Replace('{1}', $(if ($knihovny -eq 'a') { 'PIE_KNIHOVNY=1 ' } else { '' }))
    ssh -t -o ConnectTimeout=8 "$jmeno@$adresa" $prikaz
    if ($LASTEXITCODE -eq 97) {
        Write-Host ''
        Write-Host 'Raspberry Pi se nedostane na internet. Soubory pošlu z počítače, heslo proto zadáš ještě dvakrát.' -ForegroundColor Yellow
        $slozka = Join-Path ([IO.Path]::GetTempPath()) 'PiPython'
        New-Item -ItemType Directory -Force $slozka | Out-Null
        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
        try {
            foreach ($soubor in 'priprav-auto.sh', 'picar_service.py') { Invoke-WebRequest "$web/$soubor" -OutFile (Join-Path $slozka $soubor) -UseBasicParsing }
        } catch {
            Write-Host 'Soubory se nepodařilo stáhnout ani do počítače. Zkontroluj internet.' -ForegroundColor Red
            return
        }
        scp (Join-Path $slozka 'priprav-auto.sh') (Join-Path $slozka 'picar_service.py') "${jmeno}@${adresa}:/tmp/"
        if ($LASTEXITCODE -eq 0) { ssh -t -o ConnectTimeout=8 "$jmeno@$adresa" 'PIE_SOUBOR=/tmp/picar_service.py bash /tmp/priprav-auto.sh' }
    }
    Write-Host ''
    if ($LASTEXITCODE -eq 255) { Write-Host 'Přihlášení se nepovedlo nebo se spojení přerušilo. Zkontroluj jméno a heslo a spusť mě znovu.' -ForegroundColor Red }
    else { Write-Host 'Služba skončila. Až budeš chtít s autem znovu pracovat, spusť mě znovu, nebo v terminálu auta napiš auto.' }
}
Priprav
