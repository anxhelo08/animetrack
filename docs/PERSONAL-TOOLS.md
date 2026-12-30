# Aktiviteti, Profili, Kalendari dhe leximi

Të njëjtat veprime janë të disponueshme në telefon dhe kompjuter. Në telefon Manga hapet te Biblioteka. Në kompjuter hapet nga menuja anësore. Kalendari hapet nga Aktiviteti ose nga «Ritmi im» te Profili.

## Çfarë u mor nga kërkimi

| Burimi i shqyrtuar | Vendimi në AnimeTrack |
| --- | --- |
| [AniHyou për Android, statistikat](https://github.com/axiel7/AniHyou-android/blob/75d932d5d3c1aad86a7768f7236461674f0db71b/feature/profile/src/main/java/com/axiel7/anihyou/feature/profile/stats/UserStatsView.kt#L90-L145) | Te «Ritmi im» zgjidh 7, 30 ose 90 ditë. Krahaso episodet, kapitujt dhe ditët aktive me periudhën paraardhëse. Hap një prej tre titujve më të shikuar ose kalo në historikun e periudhës. |
| [Trakt për Android, historiku](https://github.com/trakt/trakt-android/blob/7e039d7e8dc51e7fd23d9b0ae0649a00af829b9f/app/src/main/java/tv/trakt/trakt/core/profile/sections/history/ProfileHistoryView.kt#L131) | Aktiviteti bashkon përmbledhjen dhe filtrat me eksportin. Skedari JSON përfshin të gjitha faqet e filtrimit me datë, edhe shënimet private. Ruaje me kujdes. |
| [AniHyou, kalendari](https://github.com/axiel7/AniHyou-android/blob/75d932d5d3c1aad86a7768f7236461674f0db71b/feature/calendar/src/main/java/com/axiel7/anihyou/feature/calendar/CalendarView.kt#L87-L152) dhe [SeriesGuide, episodet sipas datës](https://github.com/UweTrottmann/SeriesGuide/blob/5ccf4f299f9afbe844b392dd736e481a2d37989b/app/src/main/java/com/battlelancer/seriesguide/shows/calendar/CalendarFragment2.kt#L49-L115) | Zgjidh datën në kalendar, filtro kujtesat dhe eksporto oraret e ardhshme të pamjes në ICS. Orari ruhet në UTC që aplikacioni i kalendarit ta kthejë në orën lokale. |
| [Trakt, imazhet në kalendarin javor](https://github.com/trakt/trakt-android/blob/7e039d7e8dc51e7fd23d9b0ae0649a00af829b9f/app/src/main/java/tv/trakt/trakt/widgets/widget/calendar/CalendarWidget.kt#L54-L59) | Kufizo punën e parë me imazhet. Manga dhe Manhwa shfaqin nga 18 tituj për grup. Kërkimi përfshin edhe titujt që nuk janë shfaqur ende. |

## Si lexohen shifrat

- Profili numëron episodet me progres aktiv dhe kapitujt e lexuar me datë në ditar. Leximi dhe shikimi në të njëjtën ditë lokale japin një ditë aktive. Historiku mund të përfshijë edhe rishikime, filma dhe shikime në grup.
- Orët te Aktiviteti janë vlerësim. Llogaritja përdor 24 minuta për episod dhe kohëzgjatjen e filmit kur dihet. Shikimet pa datë trajtohen veçmas.
- Kur rihapet Manga në të njëjtin sesion, pamja dhe kopertinat e pandryshuara ripërdoren. Ndërrimi i llogarisë pastron pamjen e mëparshme. Pas mbylljes së shfletuesit, ripërdorimi i kopertinave publike varet nga memoria e shfletuesit dhe udhëzimet e serverit të figurës.
- Kontrollet automatike në cloud ndajnë kërkesën në proces dhe presin pesë minuta pas suksesit. Rifreskimi manual mund të bëhet më herët.

## Prova të riprodhueshme

Pas ndërtimit, ekzekuto `npx playwright test tests/e2e/personal-tools.spec.js tests/e2e/reading-preload.spec.js`. Provat përdorin të dhëna të simuluara, kontrollojnë skedarët e shkarkuar dhe numërojnë kërkesat për kopertina në një bibliotekë me 150 tituj. Një provë e veçantë kontrollon ngarkimin e një figure dhe ripërdorimin e saj. Për verifikimin e ndërfaqes përdoren edhe kontrollet automatike me axe.
