# b(M)acke the Pi na GitHub Pages s Firebase

Studenti budou dál používat [https://etcharion.github.io/PiPython/](https://etcharion.github.io/PiPython/). GitHub Pages hostuje aplikaci. Firebase zajišťuje přihlášení přes Google a databázi projektů včetně sdílení. Vše nastavíš v prohlížeči s přístupem správce k projektu Firebase a repozitáři GitHub.

Doporučuji samostatný projekt Firebase pod školním účtem správce. Při publikování pravidel se přepíšou stávající pravidla výchozí databáze.

## 1. Vytvoř projekt a webovou aplikaci

1. Přihlas se do [konzole Firebase](https://console.firebase.google.com/) a zvol **Create a project**. Zadej třeba `bmake-the-pi`. Zapiš si **Project ID** včetně případné koncovky. Najdeš ho také pod ozubeným kolem v **Project settings → General**.
2. Google Analytics můžeš vypnout. Pro začátek ponech tarif Spark.
3. Na **Project overview** vyber ikonu **Web** (`</>`), případně **Add app → Web**. Zadej přezdívku **b(M)acke the Pi**. Políčko **Also set up Firebase Hosting** nech prázdné a klikni na **Register app**.
4. V konfiguraci webové aplikace si najdi hodnoty **apiKey**, **authDomain**, **projectId** a **appId**. Později je najdeš v **Project settings → General → Your apps → SDK setup and configuration → Config**. SDK je už v projektu.

## 2. Zapni Google

1. V **Authentication → Get started → Sign-in method** zvol **Add new provider → Google**.
2. Zapni **Enable**, nastav veřejný název **b(M)acke the Pi**, vyber e-mail podpory a potvrď **Save**. Další způsoby přihlašování včetně Anonymous nech vypnuté. Host pracuje lokálně.
3. V **Authentication → Settings → Authorized domains** klikni na **Add domain** a přidej přesně `etcharion.github.io`. Vynech `https://` i cestu `/PiPython/`. Výchozí doménu Firebase ponech. Hodnota **authDomain** v konfiguraci zůstává taková, jakou ti přidělil Firebase.

4. Pokud školní Google Workspace přihlášení blokuje, požádej správce školy o povolení aplikace. Před hodinou ověř i studentský účet. Pravidla umožňují přihlášení libovolným účtem Google. Provoz není omezen na školní doménu.

[Dokumentace přihlášení Google](https://firebase.google.com/docs/auth/web/google-signin)

## 3. Založ databázi

1. Otevři **Firestore Database → Create database**. Vyber **Standard**, režim **Native** a výchozí databázi `(default)`.
2. Vyber evropské umístění podle požadavků školy, například `europe-west3` (Frankfurt). Umístění databáze po vytvoření nelze změnit.
3. Zvol **Production mode** a dokonči vytvoření. Kolekce vzniknou při prvním uložení. Pravidla zveřejníš v dalším kroku. Nikdy nezapínej veřejný zápis kvůli chybě oprávnění.

[Založení Firestore](https://firebase.google.com/docs/firestore/quickstart) · [Umístění](https://firebase.google.com/docs/firestore/locations)

## 4. Zveřejni pravidla Firestore

1. Otevři [firestore.rules](firestore.rules) a zkopíruj celý obsah souboru.
2. V konzoli Firebase otevři **Firestore Database → Rules** u databáze `(default)`. Nahraď celý obsah editoru zkopírovanými pravidly a stiskni **Publish**.
3. Ruční kroky výše jsou pro založení nové databáze. Pro `bmackethepie` spravuj pravidla v repozitáři. [PiPython Pages](https://github.com/etCharion/PiPython/actions/workflows/pages.yml) při pushi do `main` nebo ručním spuštění nad `main` po testech a sestavení porovná obsah s aktivní verzí. Změnu vydá přes Firebase Rules API a před vydáním webu ověří aktivní pravidla. Ruční změny v konzoli se při dalším běhu přepíšou. Při chybě zkontroluj úlohu `rules`. Pro návrat obnov předchozí obsah souboru v novém commitu na `main`.

Přístup používá [Workload Identity Federation](https://cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines). Poskytovatel `pipython-github/github-main` ověřuje číselné ID repozitáře a vlastníka, větev, cestu workflow, událost a prostředí `firestore-rules`. Při přejmenování uprav i podmínku poskytovatele. Účet `pipython-rules` má vlastní roli `piPythonRules` s oprávněními `firebaserules.releases.get`, `firebaserules.releases.update`, `firebaserules.rulesets.get` a `firebaserules.rulesets.create`. GitHub získává token na deset minut. Chraň zápis do větve main, protože autor pravidel může změnit přístup k datům. Pro zastavení automatizace deaktivuj poskytovatele v Google Cloud IAM.

## Hlášení problémů a nápadů

1. V **Authentication → Sign-in method** povol **Anonymous**. Bez toho mohou hlásit jen přihlášení.
2. V **Authentication → Users** zkopíruj **User UID** účtu správce.
3. Ve **Firestore Database → Data** založ kolekci `admins` a v ní dokument, jehož ID je toto UID. Stačí jedno libovolné pole, třeba `ano` s hodnotou `true`. Přes aplikaci se správcem stát nedá.

Hlášení jsou v `reports/{id}`, přiložený projekt v `content/project`. Číst, řešit a mazat je smí jen správce. Čas posledního anonymního hlášení je v `reportLimits/{uid}` a pravidla podle něj hlídají půlhodinu. Limit platí pro jeden prohlížeč. Po vymazání dat webu nebo v anonymním okně vznikne nová identita, proto nejde o ochranu před úmyslným zneužitím.

## 5. Předej konfiguraci GitHubu

1. Otevři [proměnné Actions v repozitáři PiPython](https://github.com/etCharion/PiPython/settings/variables/actions). V menu je najdeš pod **Settings → Secrets and variables → Actions → Variables**.
2. Klikni na **New repository variable**. Do **Name** napiš přesně `VITE_FIREBASE_CONFIG`.
3. Do **Value** vlož následující JSON. Všechny čtyři ukázkové hodnoty nahraď údaji z kroku 1. Zachovej dvojité uvozovky i kolem názvů polí. Vynech `const firebaseConfig =`, středník a případnou čárku za poslední hodnotou.

```json
{
  "apiKey": "HODNOTA_API_KEY",
  "authDomain": "TVE-ID.firebaseapp.com",
  "projectId": "TVE-ID",
  "appId": "HODNOTA_APP_ID"
}
```

4. Potvrď **Add variable**. [Proměnnou GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables) načítá krok sestavení z karty **Variables**. [Webová konfigurace Firebase je veřejná](https://firebase.google.com/docs/projects/learn-more). Ochranu dat zajišťují pravidla z kroku 4. Nikdy sem nevkládej privátní klíč servisního účtu, heslo ani přihlašovací token.

## 6. Vydej web na GitHub Pages

1. V [Settings → Pages](https://github.com/etCharion/PiPython/settings/pages) ověř, že v **Build and deployment → Source** je vybráno **GitHub Actions**.
2. Jakmile jsou změny aplikace a [workflow PiPython Pages](.github/workflows/pages.yml) ve větvi `main`, push do ní spouští vydání automaticky. Pokud jsi proměnnou přidal nebo změnil až poté, otevři [Actions → PiPython Pages](https://github.com/etCharion/PiPython/actions/workflows/pages.yml), klikni na **Run workflow**, vyber **main** a potvrď **Run workflow**. Samotné uložení proměnné web nepřestaví.
3. Počkej na zelenou fajfku u nového běhu pro správný commit. Otevři [b(M)acke the Pi](https://etcharion.github.io/PiPython/). Bez nastavené proměnné se sestaví verze pro hosty.

## 7. Vyzkoušej před hodinou

1. Jako host spusť simulaci, stáhni disketou soubor a znovu ho otevři. Přihlášení se nesmí vynucovat.
2. Zvol **Přihlásit se** a po přihlášení **Ponechat rozdělanou práci**. V nabídce projektu vyplň název, popis a štítky oddělené čárkou. Zavři okno a spusť simulaci. Počkej na **Uloženo**. Znovu otevři knihovnu a ověř filtr a datum změny.
3. Z jiného zařízení se přihlas stejným účtem. Otevři uložený projekt a zkontroluj Python, zapojení a bloky. Dřívější soubor z počítače převedeš přes **Otevřít z PC → nabídka projektu → Uložit online**.
4. U bezpečné ukázky zvol **Sdílet odkazem → Kopírovat odkaz**. Otevři odkaz ve druhém profilu Chrome pod jiným účtem. Příjemce zvolí **Otevřít kopii**. Ověř, že nevidí tvoje ostatní projekty. Změny originálu se do kopie nepromítnou. Po **Zrušit odkaz** zkus stejnou adresu znovu. Dříve získané kopie příjemci zůstanou.
5. Ověř také přenos na školní Pico. Po úpravě kódu použij **Nahrát na Pico** a zkontroluj, že se v knihovně změnil čas u stejného projektu. Před odchodem ze sdíleného počítače se odhlas v aplikaci i z Google účtu.
6. Volitelně ověř nasazený web automaticky. Ve složce PiPython s Node.js 24 a nainstalovaným Chromem spusť v PowerShellu postupně tyto příkazy.

```powershell
npm.cmd ci
node smoke.mjs "https://etcharion.github.io/PiPython/"
node journey.mjs "https://etcharion.github.io/PiPython/"
```

## Provoz a řešení potíží

- **Chybí přihlášení.** Zkontroluj název proměnné v **Variables**, platný JSON a úspěšný běh po poslední změně. Zavři všechny karty s aplikací a otevři web znovu.

- **Okno se neotevře.** Povol vyskakovací okna pro doménu webu. Při `auth/unauthorized-domain` zkontroluj krok 2. Při `permission-denied` ověř správné ID projektu, databázi a nasazená pravidla.
- **Offline nebo vyčerpaná kvóta.** Použij **Stáhnout projekt** v nabídce projektu. Zápis do cloudu se potvrdí až po odpovědi serveru. Po obnovení připojení znovu vyber **Uložit online**. Sleduj využití Firestore v konzoli. Každé běžné uložení zapisuje dva dokumenty. [Kvóty Firestore](https://firebase.google.com/docs/firestore/quotas)
- **Data.** Přihlášení používá relaci karty. Před vydáním nasaď aktualizovaná pravidla Firestore pro seznam typů osazených dílů (`parts`), volitelnou barvu projektu (`color`), poslední otevřený projekt v `users/{uid}` a přijaté odkazy v `users/{uid}/inbox/{token}`. Vlastní projekty jsou v `users/{uid}/projects/{id}`, obsah ve vnořeném dokumentu `content/current`. Maximální velikost exportu pro online uložení je 900 000 bajtů. Popis a štítky zůstávají v soukromé knihovně. Uložený soubor i sdílená kopie obsahují celý program včetně odložených bloků. Hesla patří mimo projekt.
- **Sdílení.** Každý přihlášený s odkazem může získat obsah i technické ID autora. Výpis kolekce `shares` je zakázaný. Zrušení odkazu či smazání projektu nahradí sdílený obsah příznakem zrušení, aby starou adresu nemohl obsadit někdo další. Spouštěj jen důvěryhodný kód. Simulátor má rozhraní do JavaScriptu.
- **Správa dat.** Před použitím s žáky určete, kdo ve škole spravuje projekt a kdy se práce mažou. Smazání účtu v Authentication samo neodstraňuje data Firestore. Před zrušením účtu smaž projekty v aplikaci, případně správcovsky odstraň i obsah podkolekcí a sdílení vlastníka.

## Lokální test bez účtu

Pro test je potřeba Chrome a Java 25 pro aktuální emulátor. Ve složce projektu po `npm ci` spusť následující příkaz. Používá oddělený testovací projekt a smyšlené účty.

```powershell
npx.cmd --yes firebase-tools emulators:exec --project demo-pipython --only "auth,firestore" "node cloud.mjs"
```
