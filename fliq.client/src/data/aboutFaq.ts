import { CONTACT_EMAIL } from '@/lib/seo';

/**
 * Najczęstsze pytania na stronie „O Fliq” — te same w aplikacji, w statycznym HTML-u i w danych strukturalnych
 * (FAQPage, src/seo/staticPages.tsx). Krótkie, samodzielne odpowiedzi: tak je cytują też asystenci AI.
 */
export const aboutFaq: ReadonlyArray<{ question: string; answer: string }> = [
  {
    question: 'Czy Fliq jest darmowy?',
    answer: 'Tak. Wszystkie słowa, talie i tryby nauki są za darmo, bez okresu próbnego i bez płatnych funkcji.',
  },
  {
    question: 'Czy trzeba zakładać konto?',
    answer:
      'Nie. Postęp zapisuje się w przeglądarce. Logowanie kontem Google jest potrzebne tylko do synchronizacji postępu między urządzeniami i do ligi.',
  },
  {
    question: 'Ile angielskich słów trzeba znać?',
    answer:
      'Badania słownictwa (m.in. Paula Nationa) pokazują, że około 2000 najczęstszych słów to zdecydowana większość tego, co słyszymy w codziennych rozmowach, a do swobodnego czytania potrzeba kilku tysięcy. Dlatego Fliq uczy od najczęstszych słów: każde kolejne przydaje się rzadziej.',
  },
  {
    question: 'Od czego zacząć?',
    answer:
      'Od początku listy — quiz sam podaje kolejne słowa według częstości (setkę najprostszych, jak be czy have, zostawia na koniec). Jeśli znasz już podstawy, wybierz talię wyższego poziomu (B1, B2 albo C1) albo talię tematyczną, np. jedzenie czy podróże.',
  },
  {
    question: 'Kiedy słowo jest nauczone?',
    answer:
      'Gdy odpowiesz na nie dobrze 3 razy z rzędu. Pomyłka zeruje licznik, a słowo trafia na listę trudnych słów, którą możesz ćwiczyć osobno.',
  },
  {
    question: 'Wymowa jest brytyjska czy amerykańska?',
    answer:
      'Odsłuch przełączasz między brytyjskim (UK) a amerykańskim (US) w ustawieniach. Zapis fonetyczny (IPA) przy słowach jest w wymowie amerykańskiej.',
  },
  {
    question: 'Jak zgłosić błąd w tłumaczeniu?',
    answer: `Napisz na ${CONTACT_EMAIL} — podaj słowo i co jest nie tak. Poprawiamy tłumaczenia na bieżąco.`,
  },
];
