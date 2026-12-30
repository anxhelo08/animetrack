# Kalimi mes faqeve në telefon

Përdoruesi e ndiente vonesën kur ndërronte faqet nga menuja poshtë. Kostoja më e madhe ishte te Aktiviteti. Sa herë hapej, shfletuesi krijonte rreshta dhe postera për të gjithë historikun, përfshirë episodet jashtë ekranit.

## Çfarë mësuam nga aplikacione të ngjashme

Lexuam kodin publik të pesë aplikacioneve. Matjet e performancës në këtë dokument janë vetëm për AnimeTrack.

- [AniHyou](https://github.com/axiel7/AniHyou-android/blob/2e34a41a10b8e7b6336a27b176d18d7422841611/core/ui/src/main/java/com/axiel7/anihyou/core/ui/common/navigation/NavigationState.kt#L57-L120) ruan gjendjen e secilës skedë. Në AnimeTrack, Profili dhe Aktiviteti ruajnë panelet e veta gjatë kalimit mes faqeve. Ndërrimi i llogarisë i pastron.
- [Mihon](https://github.com/mihonapp/mihon/blob/2c2122124d5d33981833919a424ca022a1afdfce/app/src/main/java/eu/kanade/tachiyomi/ui/home/HomeScreen.kt#L173-L254) dhe [Trakt](https://github.com/trakt/trakt-android/blob/b747063fcafd18abb984655e8093c0c1a79f9679/app/src/main/java/tv/trakt/trakt/core/main/MainScreen.kt#L349-L405) trajtojnë veçmas prekjen e skedës aktive. Në AnimeTrack, rikthimi i pozicionit kryhet kur ndërrohet faqja. Prekja tjetër e shpejtë anulon lëvizjen e mbetur pezull.
- [Aniyomi](https://github.com/aniyomiorg/aniyomi/blob/97414446b8a95994c72dd33c41c971a89d4d25b8/app/src/main/java/eu/kanade/presentation/history/anime/AnimeHistoryScreen.kt#L76-L83) ndërton historikun sipas nevojës. Në web shfaqim nga 16 rreshta për grup, me kontrolle sipër e poshtë. Kërkimi, filtrat dhe numërimi përfshijnë të gjithë historikun.
- [SeriesGuide](https://github.com/UweTrottmann/SeriesGuide/blob/5ccf4f299f9afbe844b392dd736e481a2d37989b/app/src/main/java/com/battlelancer/seriesguide/shows/ShowsViewModel.kt#L108-L120) anulon kërkimet e tejkaluara. Edhe këtu shkrimi i shpejtë zëvendëson kërkimin në pritje dhe largimi nga faqja shmang rikthimin e fokusit te fusha.

## Si maten kalimet

Testi përdor Chromium me përmasat e iPhone 15, procesor të ngadalësuar 4 herë, postera lokalë dhe bibliotekë sintetike. Nga klikimi i simuluar pret që përmbajtja të ketë përmasa në ekran dhe pastaj pret kuadrin tjetër. Matja përfshin punën e shfletuesit. Nuk mat prekjen fizike, rrjetin real apo sjelljen e Safari në telefon.

Krahasimi me versionin `99a6047` përdor 100 tituj, 480 episode të regjistruara dhe 20 kthime për secilën faqe. Koha është në milisekonda. Hapja e parë raportohet veçmas dhe përfshin ngarkimin fillestar të moduleve.

| Faqja | Hapja e parë para | Hapja e parë pas | Mediana e kthimit para | Mediana e kthimit pas |
| --- | ---: | ---: | ---: | ---: |
| Biblioteka | 845 | 1173 | 149 | 128 |
| Aktiviteti | 4683 | 1389 | 3333 | 165 |
| Profili | 574 | 1208 | 407 | 130 |
| Kryefaqja | 135 | 231 | 119 | 105 |
| Zbulo | 107 | 252 | 93 | 97 |

Fitimi më i madh është te kthimi në Aktivitet dhe Profil. Hapja e parë e disa faqeve zgjati më shumë në këtë provë. Çdo hapje e parë ka vetëm një matje dhe ndikohet nga ngarkesa e mjedisit. Te Zbulo mediana e kthimit ndryshoi me 4 ms. Këto matje nuk garantojnë shpejtësinë në një telefon të caktuar.

Prova e dytë me 500 tituj dhe 2400 episode ka vetëm tri kthime për faqe. Mediana te Aktiviteti ra nga 37 705 ms në 146 ms. Testi kontrollon edhe që lëvizja mes faqeve ruan gjendjen e bibliotekës dhe që lista e datuar ka maksimumi 16 rreshta të shfaqur në këtë skenar.

### Riprodhimi

```sh
npm run build
AT_NAV_SIZE=100 AT_NAV_RUNS=20 npx playwright test tests/e2e/mobile-nav-profile.spec.js --project=iphone-chromium
AT_NAV_SIZE=500 AT_NAV_RUNS=3 npx playwright test tests/e2e/mobile-nav-profile.spec.js --project=iphone-chromium
npx playwright test tests/e2e/navigation-state.spec.js
```

Për të krahasuar versione, përdor të njëjtin skenar dhe të njëjtat të dhëna në të dyja. Versioni i vjetër i ndërton të gjitha rreshtat dhe nuk e plotëson kontrollin e ri të numrit të rreshtave. Testi i shkruan kohët në raport përpara këtij kontrolli.
