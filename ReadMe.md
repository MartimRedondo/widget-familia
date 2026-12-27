# Troféus

Um link para todos. No Android instala-se um APK com widget. No iPhone abre-se no Safari, e o widget corre na app gratuita Scriptable.

## 1. Firebase: a base de dados (cerca de 10 minutos)

1. Em https://console.firebase.google.com cria um projeto. Podes recusar o Google Analytics.
2. Abre **Authentication**, carrega em **Get started** e, em **Sign-in method**, ativa **Anonymous**.
3. Abre **Realtime Database** e carrega em **Create database**. Escolhe **Belgium (europe-west1)** e **Locked mode**. Atenção: é a *Realtime Database*, não a *Firestore*.
4. No separador **Rules**, apaga o que lá está, cola `firebase/database.rules.json` e carrega em **Publish**.
5. Na roda dentada, **Project settings > General > Your apps**, carrega em **</>** (Web), dá um nome e regista. Não atives o Hosting.
6. Copia os cinco valores para `web/config.json`: `apiKey`, `authDomain`, `databaseURL`, `projectId`, `appId`. Se `databaseURL` não aparecer, está no topo da página da Realtime Database (`https://….europe-west1.firebasedatabase.app`).

Estes valores não são segredos: vão no código de qualquer página que use o Firebase. Quem protege os dados são as regras do ponto 4.

## 2. GitHub: o link e o APK (cerca de 10 minutos)

1. Cria um repositório vazio chamado `trofeus`. No plano grátis tem de ser público para usar o Pages.
2. Em **Settings > Pages > Source**, escolhe **GitHub Actions**. Faz isto antes do push.
3. Nesta pasta:

```bash
git init -b main
git add .
git commit -m "Troféus"
git remote add origin https://github.com/UTILIZADOR/trofeus.git
git push -u origin main
```

4. No separador **Actions**, espera pelo visto verde. O link é `https://UTILIZADOR.github.io/trofeus/`.

## 3. Android (Motorola e Samsung)

1. Abre o link no Chrome, separador **Widget**, **Descarregar a app**, e abre o ficheiro.
2. Aceita instalar desta origem. Se o Play Protect avisar que não conhece a app, escolhe instalar na mesma.
3. No Samsung, se for bloqueado: **Definições > Segurança e privacidade > Bloqueador automático**, desliga, instala e volta a ligar.
4. Abre a app. **O primeiro a abrir a app fica administrador**, por isso faz isto no teu telemóvel antes de partilhares o link. Num iPhone conta abrir o link no Safari. Abrir o link no Chrome ou no computador não conta.
5. Para o widget: separador **Widget > Pôr widget no ecrã**. Para mudar o tamanho, toca nele sem largar e puxa os cantos.

O Chrome e a app contam como dois aparelhos: vota sempre na app.

## 4. iPhone

1. Abre o link no Safari e vota aí.
2. Para o widget, instala a app **Scriptable** (App Store, grátis).
3. No link, separador **Widget**, **1. Copiar o código**. Na Scriptable, toca em **+**, cola e dá-lhe o nome `Troféus`.
4. No ecrã principal, junta um widget da Scriptable, pequeno, médio ou grande.
5. No link, escolhe o mesmo tamanho e os troféus, e **2. Copiar esta escolha**. Toca no widget sem largar, **Edit Widget**, em **Script** escolhe `Troféus` e em **Parameter** cola a escolha.

## 5. Mudar de administrador

Na consola do Firebase, **Realtime Database > Data**, apaga a linha `admin`. O primeiro telemóvel a abrir a app a seguir fica administrador. Os eventos e os prémios não se perdem.

## Limites

- Um voto por telemóvel e por categoria. Limpar os dados ou usar outro browser permite votar outra vez.
- Os nomes, as opções e os vencedores são públicos para quem tiver o link. Usa só primeiros nomes.
- O widget do Android atualiza quando há um vencedor novo com a app aberta, ao sair da app e a cada 30 minutos. No iPhone é o sistema que decide quando.

## Alterações

Mudar ficheiros em `web/` e fazer push atualiza a app de todos, sem instalar nada. Só mudanças em `android/` ou no `config.json` pedem um APK novo.
