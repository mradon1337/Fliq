/*
 * Opisy talii: co w nich jest, przydatne zwroty, pułapki (fałszywi przyjaciele, różnice UK/USA) i wskazówka do nauki.
 * Pokazywane pod listą słów talii w aplikacji i w statycznym HTML-u dla wyszukiwarek (src/seo/staticPages.tsx).
 * Każda talia z lib/decks.ts musi mieć opis (sprawdza to test).
 */

export interface DeckGuide {
  /** Tytuł w wyszukiwarce, gdy lepiej pasuje do tego, czego ludzie szukają, niż nazwa talii. */
  seoTitle?: string;
  intro: readonly string[];
  examples: ReadonlyArray<{ en: string; pl: string }>;
  pitfalls: ReadonlyArray<{ en: string; note: string }>;
  tip: string;
}

export const deckGuides: Readonly<Record<string, DeckGuide>> = {
  '100-najczestszych': {
    seoTitle: '100 najczęstszych angielskich słów z tłumaczeniem · Fliq',
    intro: [
      'Sto najczęściej używanych angielskich słów treściowych — czasowników, rzeczowników, przymiotników i przysłówków, takich jak be, have, make, time czy good. Słowa funkcyjne (the, and, of, to) pominęliśmy: poznaje się je po kilku lekcjach, a pojedynczo nie da się ich sensownie przetłumaczyć.',
      'Te słowa pojawiają się niemal w każdym zdaniu, dlatego warto znać je bezbłędnie, także z polskiego na angielski. Wiele z nich ma kilka znaczeń: get to dostać, ale też stać się (get tired) i dotrzeć (get home), a take to wziąć, ale też zająć czas (it takes an hour).',
    ],
    examples: [
      { en: 'I have to go now.', pl: 'Muszę już iść.' },
      { en: 'It takes ten minutes.', pl: 'To zajmuje dziesięć minut.' },
      { en: 'Can you make a cup of tea?', pl: 'Możesz zrobić herbatę?' },
      { en: 'I think so.', pl: 'Chyba tak.' },
      { en: "Let's get started.", pl: 'Zaczynajmy.' },
    ],
    pitfalls: [
      { en: 'make / do', note: 'make, gdy coś powstaje (make a cake, make a mistake); do przy czynnościach i obowiązkach (do homework, do the dishes).' },
      { en: 'say / tell', note: 'tell wymaga osoby: tell me, tell her; say mówi się bez niej albo z to: say hello, say something to him.' },
      { en: 'like', note: 'to nie tylko lubić, ale też jak, podobnie do: like a child, What is it like? (Jakie to jest?).' },
      { en: 'will', note: 'to przede wszystkim znak czasu przyszłego (I will call you); wola to will tylko jako rzeczownik (free will).' },
    ],
    tip: 'Przejdź tę talię w obu kierunkach (przełącznik EN → PL), a potem w trybie „Wpisz sam” — przy najczęstszych słowach liczą się szybkość i pisownia.',
  },

  a2: {
    seoTitle: '1000 najczęstszych angielskich słów (poziom A2) z tłumaczeniem · Fliq',
    intro: [
      'Pierwszy tysiąc z listy częstości: słowa, z których składa się większość codziennych rozmów, prostych tekstów i napisów do filmów. Z tego tysiąca pominęliśmy słowa funkcyjne (the, and, of, in…), których nie uczy się z fiszek, więc w talii zostały same słowa treściowe.',
      'Według badań korpusowych tysiąc najczęstszych słów (razem z funkcyjnymi) to mniej więcej trzy czwarte wszystkich słów w typowym tekście. Dlatego od tej talii warto zacząć: po jej opanowaniu rozumiesz szkielet większości zdań, a nowe słowa łatwiej zgadnąć z kontekstu. Jeśli dopiero zaczynasz, przejdź najpierw krótszą talię „100 najczęstszych”.',
    ],
    examples: [
      { en: 'How much is it?', pl: 'Ile to kosztuje?' },
      { en: "I don't understand.", pl: 'Nie rozumiem.' },
      { en: 'Could you say that again?', pl: 'Możesz powtórzyć?' },
      { en: 'What do you do?', pl: 'Czym się zajmujesz?' },
      { en: 'See you later!', pl: 'Na razie! Do zobaczenia!' },
    ],
    pitfalls: [
      { en: 'control', note: 'to kierować, panować nad czymś; kontrolować w sensie sprawdzać to check.' },
      { en: 'chance', note: 'szansa i okazja, ale też przypadek: by chance — przypadkiem.' },
      { en: 'be', note: 'w zdaniach o wieku i odczuciach: I am 20 (mam 20 lat), I am cold (jest mi zimno).' },
      { en: 'kind', note: 'miły, uprzejmy, ale też rodzaj: What kind of music? (Jaki rodzaj muzyki?).' },
    ],
    tip: 'Ucz się porcjami: cel dnia 10–20 słów i codzienna runda. Słowo wraca w quizie, dopóki nie trafisz go 3 razy z rzędu, więc nie musisz sam pilnować powtórek.',
  },

  b1: {
    intro: [
      'Miejsca 1001–3000 na liście częstości: słowa, które odróżniają podstawy od swobodnego mówienia. Pojawia się tu słownictwo pracy, zdrowia, podróży i emocji, a także dokładniejsze odpowiedniki prostych słów (purchase obok buy, require obok need).',
      'Z tą talią czytasz bez słownika proste artykuły, rozumiesz większość dialogów w serialach i radzisz sobie w typowych sytuacjach za granicą. To zakres słownictwa zbliżony do wymagań egzaminów na poziomie B1.',
      "W talii jest dużo słów, które kojarzysz z piosenek, gier czy filmów, ale trudno je przywołać samemu. Najwięcej daje tu kierunek PL → EN: zmusza do aktywnego przypomnienia, a nie tylko rozpoznania słowa. Warto też uczyć się równolegle talii tematycznych — słowa z obu się przenikają, więc postęp widać szybciej.",
    ],
    examples: [
      { en: "I'm looking forward to it.", pl: 'Nie mogę się doczekać.' },
      { en: 'It depends on the weather.', pl: 'To zależy od pogody.' },
      { en: "I'd rather stay at home.", pl: 'Wolałbym zostać w domu.' },
      { en: 'Let me know if you need anything.', pl: 'Daj znać, jeśli czegoś potrzebujesz.' },
      { en: "It's worth trying.", pl: 'Warto spróbować.' },
    ],
    pitfalls: [
      { en: 'pretend', note: 'udawać, nie pretendować (to aspire to).' },
      { en: 'realize', note: 'zdać sobie sprawę; realizować plan to carry out albo implement.' },
      { en: 'chef', note: 'kucharz, szef kuchni; szef w pracy to boss.' },
      { en: 'prospect', note: 'perspektywa, widoki na przyszłość; prospekt reklamowy to brochure albo leaflet.' },
    ],
    tip: 'Na tym poziomie wiele słów ma kilka tłumaczeń. W quizie każde z nich jest poprawne, a na stronie słowa zobaczysz wszystkie znaczenia — warto tam zajrzeć przy trudniejszych hasłach.',
  },

  b2: {
    intro: [
      'Miejsca 3001–6000: słownictwo tekstów prasowych, pracy i studiów. Pojawiają się słowa bardziej precyzyjne i formalne (acquire, substantial, reluctant), wyrazy z prawa, ekonomii czy nauki oraz wiele przymiotników opisujących ludzi i sytuacje.',
      'Ta talia pozwala czytać artykuły i książki dla dorosłych, oglądać filmy bez napisów z mniejszą liczbą przerw i pisać teksty, w których nie powtarzasz w kółko tych samych słów. To zakres zbliżony do poziomu B2, np. egzaminu FCE.',
      "Na tym poziomie mniej chodzi o pojedyncze tłumaczenia, a bardziej o odcienie znaczeń: claim, state i argue mówią coś innego niż proste say, a significant, considerable i substantial nie zawsze są wymienne. Gdy słowo ma kilka polskich odpowiedników, zajrzyj na jego stronę — zobaczysz wszystkie znaczenia i słowa o podobnym tłumaczeniu, z którymi łatwo je pomylić.",
    ],
    examples: [
      { en: 'The results were surprisingly consistent.', pl: 'Wyniki były zaskakująco spójne.' },
      { en: 'She was reluctant to admit it.', pl: 'Niechętnie się do tego przyznała.' },
      { en: "It's a substantial amount of money.", pl: 'To spora suma pieniędzy.' },
      { en: 'We need to address this issue.', pl: 'Musimy zająć się tym problemem.' },
      { en: 'He tends to exaggerate.', pl: 'Ma skłonność do przesady.' },
    ],
    pitfalls: [
      { en: 'sensible', note: 'rozsądny; wrażliwy to sensitive.' },
      { en: 'confident', note: 'pewny siebie; poufny to confidential.' },
      { en: 'ordinary', note: 'zwykły, przeciętny — nie ordynarny (to vulgar albo rude).' },
      { en: 'fabric', note: 'tkanina, materiał; fabryka to factory.' },
    ],
    tip: 'Przy rzadszych słowach pomaga tryb „Wpisz sam”: wpisanie słowa z pamięci utrwala je mocniej niż wybór z czterech odpowiedzi.',
  },

  c1: {
    intro: [
      'Najrzadsze słowa z listy, od miejsca 6001: słownictwo literatury, specjalistycznych artykułów i staranniejszego stylu. Wiele z nich ma prostsze odpowiedniki (commence obok start, ubiquitous obok common), ale znajomość obu pozwala rozumieć teksty pisane i dobierać słowa świadomie.',
      'To talia na długi dystans — najlepiej zabrać się za nią po opanowaniu poziomów A2–B2. Pojedynczo te słowa trafiają się rzadko, ale w artykułach, książkach i na egzaminach na poziomie C1 spotkasz je regularnie.',
      "Wiele słów z tej części listy ma łacińskie lub greckie korzenie, więc ich znaczenie można czasem zgadnąć z polskich wyrazów obcych: hypothesis, ambiguous, meticulous. Uważaj jednak na podobieństwa — tu najłatwiej o fałszywych przyjaciół, którzy brzmią znajomo, a znaczą coś innego. Kilku z nich znajdziesz niżej.",
    ],
    examples: [
      { en: 'The meeting will commence at noon.', pl: 'Spotkanie rozpocznie się w południe.' },
      { en: 'Smartphones have become ubiquitous.', pl: 'Smartfony są dziś wszechobecne.' },
      { en: 'His argument was rather convoluted.', pl: 'Jego argumentacja była dość zawiła.' },
      { en: 'They reached a tentative agreement.', pl: 'Zawarli wstępne porozumienie.' },
      { en: "It's an inevitable consequence.", pl: 'To nieunikniona konsekwencja.' },
    ],
    pitfalls: [
      { en: 'eventual', note: 'ostateczny, końcowy — nie ewentualny (to possible albo potential).' },
      { en: 'pathetic', note: 'żałosny; patetyczny to solemn albo grandiloquent.' },
      { en: 'genial', note: 'serdeczny, przyjazny; genialny to brilliant.' },
      { en: 'preservative', note: 'konserwant; prezerwatywa to condom.' },
    ],
    tip: 'Rzadkich słów nie warto wkuwać hurtem. Ustaw niższy cel dnia i ćwicz regularnie — słowo zalicza się dopiero po trzech trafieniach z rzędu, więc nauka sama skupia się na tych, które sprawiają trudność.',
  },

  rzeczowniki: {
    intro: [
      'Wszystkie rzeczowniki ze słownika — ludzie, przedmioty, miejsca i pojęcia — ułożone od najczęstszych. To największa część słownictwa: bez rzeczowników nie zbudujesz zdania, a większość nowych słów, które spotkasz w tekście, to właśnie one.',
      'Angielskie rzeczowniki nie mają rodzaju ani przypadków, ale mają dwie inne pułapki: liczbę mnogą (często nieregularną) i podział na policzalne i niepoliczalne. Od niego zależy, czy powiesz a, many czy much.',
      "Talia jest ogromna, więc nie traktuj jej jak listy do przejścia od deski do deski. Fliq podaje słowa od najczęstszych, a w obiegu jest naraz tylko kilka — możesz uczyć się po trochu każdego dnia, a z czasem wracać do tej talii jako do powtórki tego, czego nauczyłeś się w innych.",
    ],
    examples: [
      { en: 'two children, three women', pl: 'dwoje dzieci, trzy kobiety' },
      { en: 'How much information do we have?', pl: 'Ile mamy informacji?' },
      { en: 'Can I give you a piece of advice?', pl: 'Mogę ci coś doradzić?' },
      { en: 'The news is good.', pl: 'Wiadomości są dobre.' },
      { en: 'The police are on their way.', pl: 'Policja już jedzie.' },
    ],
    pitfalls: [
      { en: 'advice, information, furniture', note: 'są niepoliczalne: bez -s i bez a — some advice, a piece of furniture.' },
      { en: 'people', note: 'to liczba mnoga (ludzie): people are…; jedna osoba to a person.' },
      { en: 'news', note: 'wygląda na liczbę mnogą, ale łączy się z is: the news is…' },
      { en: 'trousers, glasses, scissors', note: 'występują tylko w liczbie mnogiej: my trousers are…, a pair of glasses.' },
    ],
    tip: 'Rzeczowniki dobrze powtarzać tematami — talie „Jedzenie i kuchnia” czy „Ciało i zdrowie” to gotowe wycinki tej listy.',
  },

  czasowniki: {
    intro: [
      'Wszystkie czasowniki ze słownika, od be, have i do po rzadsze, jak scrutinize. Czasownik to serce angielskiego zdania — od niego zależą czas, sens i to, jakie słowa pojawią się dalej.',
      'Najczęstsze czasowniki są często nieregularne (go – went – gone) i tworzą setki połączeń z przyimkami, tzw. phrasal verbs: give up, look after, turn down. Ich znaczenie bywa zupełnie inne niż suma części, dlatego warto uczyć się ich na przykładach.',
      "Fliq uczy podstawowej formy i najważniejszych znaczeń każdego czasownika. Formy przeszłe i imiesłowy warto doćwiczyć osobno, zwłaszcza dla najczęstszych czasowników nieregularnych — to one pojawiają się w niemal każdym opowiadaniu o tym, co się wydarzyło.",
    ],
    examples: [
      { en: 'I gave up smoking.', pl: 'Rzuciłem palenie.' },
      { en: 'Could you look after my dog?', pl: 'Zaopiekujesz się moim psem?' },
      { en: 'She turned down the offer.', pl: 'Odrzuciła ofertę.' },
      { en: 'We went there last year.', pl: 'Byliśmy tam w zeszłym roku.' },
      { en: "I've never seen it.", pl: 'Nigdy tego nie widziałem.' },
    ],
    pitfalls: [
      { en: 'borrow / lend', note: 'borrow — pożyczyć od kogoś, lend — pożyczyć komuś.' },
      { en: 'remember / remind', note: 'remember — pamiętać, przypomnieć sobie; remind — przypomnieć komuś.' },
      { en: 'make / let', note: 'make me do — zmusić mnie do czegoś; let me do — pozwolić mi.' },
      { en: 'expect / wait', note: 'expect — spodziewać się, oczekiwać; czekać na kogoś to wait for.' },
    ],
    tip: 'Czasowniki ćwicz w obu kierunkach. Przy kierunku PL → EN w trybie „Wpisz sam” szybko zobaczysz, które słowa mylisz.',
  },

  przymiotniki: {
    intro: [
      'Wszystkie przymiotniki ze słownika — słowa opisujące ludzi, rzeczy i sytuacje: big, happy, expensive, reliable. Dzięki nim mówisz nie tylko co, ale jakie: zamiast „dobry” możesz powiedzieć excellent, decent albo reasonable.',
      'Angielski przymiotnik się nie odmienia — ten sam big pasuje do a big house i big houses. Trzeba za to pamiętać o stopniowaniu (big – bigger – the biggest, ale good – better – the best) i o kolejności kilku przymiotników przed rzeczownikiem.',
      "Wiele angielskich przymiotników ma kilka polskich odpowiedników, zależnie od tego, o czym mówimy: fair to sprawiedliwy, ale też jasny (o włosach), a hard — twardy albo trudny. W quizie każde z tych znaczeń jest poprawną odpowiedzią, a na stronie słowa zobaczysz je wszystkie naraz.",
    ],
    examples: [
      { en: 'a beautiful old wooden table', pl: 'piękny stary drewniany stół' },
      { en: "It's better than I expected.", pl: 'Jest lepiej, niż się spodziewałem.' },
      { en: "I'm bored.", pl: 'Nudzę się.' },
      { en: 'The film was boring.', pl: 'Film był nudny.' },
      { en: 'the most important thing', pl: 'najważniejsza rzecz' },
    ],
    pitfalls: [
      { en: 'bored / boring', note: 'bored — znudzony (ten, kto czuje), boring — nudny (to, co nudzi); tak samo interested / interesting, tired / tiring.' },
      { en: 'actual', note: 'rzeczywisty, faktyczny; aktualny to current albo up-to-date.' },
      { en: 'nervous', note: 'zdenerwowany w sensie przejęty, zestresowany; zły na kogoś to angry albo annoyed.' },
      { en: 'tall / high', note: 'tall o ludziach i smukłych rzeczach (a tall tree), high o górach, cenach i poziomach (high prices).' },
    ],
    tip: 'Przymiotniki łatwo uczyć się parami przeciwieństw — cheap i expensive, safe i dangerous. Gdy jedno trafisz w quizie, drugie przyjdzie łatwiej.',
  },

  przyslowki: {
    intro: [
      'Przysłówki ze słownika — słowa mówiące jak, kiedy, gdzie i jak bardzo: quickly, often, already, almost. Choć jest ich niewiele, pojawiają się niemal w każdym zdaniu i decydują o jego odcieniu: I almost won to coś zupełnie innego niż I won.',
      'Wiele przysłówków tworzy się od przymiotników przez dodanie -ly (quick → quickly, careful → carefully), ale nie wszystkie: good → well, a fast i hard się nie zmieniają. Tu kryje się też kilku fałszywych przyjaciół, którzy łatwo zmieniają sens zdania.',
      "Liczy się też miejsce przysłówka w zdaniu: przysłówki częstotliwości (always, often, never) stoją zwykle przed czasownikiem głównym (I often read), ale po be (She is always late). Gdy przysłówek opisuje czasownik z dopełnieniem, trafia zwykle na koniec zdania: She speaks English fluently.",
    ],
    examples: [
      { en: "I've already done it.", pl: 'Już to zrobiłem.' },
      { en: 'She speaks English very well.', pl: 'Ona bardzo dobrze mówi po angielsku.' },
      { en: 'I hardly know him.', pl: 'Prawie go nie znam.' },
      { en: 'We usually meet on Fridays.', pl: 'Zwykle spotykamy się w piątki.' },
      { en: "It's almost ready.", pl: 'Prawie gotowe.' },
    ],
    pitfalls: [
      { en: 'actually', note: 'właściwie, tak naprawdę; aktualnie to currently albo at the moment.' },
      { en: 'eventually', note: 'w końcu, ostatecznie; ewentualnie to possibly albo if necessary.' },
      { en: 'hardly', note: 'ledwo, prawie wcale — nie mocno (to hard: work hard).' },
      { en: 'lately', note: 'ostatnio; późno to late.' },
    ],
    tip: 'Przysłówki najlepiej utrwalać w trybie „Wpisz sam”: końcówka -ly i podwójne litery (really, usually) to częste literówki.',
  },

  codziennosc: {
    intro: [
      'Słowa z codziennego życia: mieszkanie i jego wyposażenie, ubrania, rodzina i domowe obowiązki — od kitchen i wardrobe po laundry i chore. To słownictwo, którego potrzebujesz, gdy opowiadasz o sobie, wynajmujesz mieszkanie albo robisz zakupy.',
      'Uwaga na różnice brytyjsko-amerykańskie: mieszkanie to w Wielkiej Brytanii flat, a w USA apartment; szafa to wardrobe albo closet, a spodnie to trousers albo pants (w Wielkiej Brytanii pants to majtki).',
      "Te słowa najlepiej utrwalać tam, gdzie ich używasz. Opisz po angielsku swój poranek: budzisz się (wake up), bierzesz prysznic (have a shower), ubierasz się (get dressed), jesz śniadanie (have breakfast). Kilka minut takiego monologu dziennie i słownictwo z tej talii wchodzi w nawyk szybciej niż z samej listy.",
    ],
    examples: [
      { en: 'I live in a two-bedroom flat.', pl: 'Mieszkam w mieszkaniu z dwiema sypialniami.' },
      { en: "Whose turn is it to do the dishes?", pl: 'Czyja kolej na zmywanie?' },
      { en: 'Could you take out the rubbish?', pl: 'Wyniesiesz śmieci?' },
      { en: 'My cousin is staying with us.', pl: 'Mój kuzyn się u nas zatrzymał.' },
      { en: 'Make yourself at home.', pl: 'Czuj się jak u siebie.' },
    ],
    pitfalls: [
      { en: 'parents / relatives', note: 'parents to tylko rodzice; dalsza rodzina, krewni to relatives.' },
      { en: 'dress', note: 'sukienka; dres to tracksuit.' },
      { en: 'apartment', note: 'zwykłe mieszkanie (w USA), nie luksusowy apartament.' },
      { en: 'chore', note: 'obowiązek domowy (household chores) — nie ma nic wspólnego z chorobą (illness).' },
    ],
    tip: 'Rozejrzyj się po mieszkaniu i nazwij po angielsku pięć rzeczy wokół siebie — a potem sprawdź je w quizie tej talii.',
  },

  jedzenie: {
    intro: [
      'Potrawy, produkty, smaki i kuchenne przybory — od bread i cheese po simmer i whisk. Przydadzą się w restauracji, w sklepie, przy czytaniu przepisów i w rozmowie o tym, co lubisz jeść.',
      'Jedzenie to dziedzina pełna różnic między angielskim brytyjskim i amerykańskim: frytki to chips (UK) albo fries (USA), chipsy to crisps (UK) albo chips (USA), a ciastka to biscuits albo cookies.',
      "Wiele nazw potraw brzmi podobnie jak po polsku — pasta, pizza, sushi — więc w tej talii najważniejsze są słowa codzienne: produkty z listy zakupów, sposoby przyrządzania (boil, fry, roast, bake) i przymiotniki opisujące smak (sweet, sour, bitter, salty). Z nimi opiszesz każde danie, nawet jeśli nie znasz jego nazwy.",
    ],
    examples: [
      { en: 'Can I have the bill, please?', pl: 'Poproszę rachunek.' },
      { en: "I'd like to order the soup.", pl: 'Poproszę zupę.' },
      { en: 'Is this dish spicy?', pl: 'Czy to danie jest ostre?' },
      { en: "I'm allergic to nuts.", pl: 'Mam alergię na orzechy.' },
      { en: 'Help yourself!', pl: 'Częstuj się!' },
    ],
    pitfalls: [
      { en: 'dinner', note: 'główny posiłek dnia, zwykle wieczorem — bliżej mu do polskiego obiadu niż kolacji; posiłek w południe to lunch.' },
      { en: 'cooker', note: 'kuchenka; kucharz to cook.' },
      { en: 'kitchen / cuisine', note: 'kitchen to pomieszczenie, cuisine — kuchnia jako sposób gotowania (Italian cuisine).' },
      { en: 'bill / check', note: 'rachunek w restauracji: bill w Wielkiej Brytanii, check w USA.' },
    ],
    tip: 'Przejdź tę talię przed wyjazdem albo wyjściem do restauracji — zwroty z listy wyżej przydadzą się od razu.',
  },

  podroze: {
    intro: [
      'Transport, miejsca w mieście, wyjazdy i kierunki — słowa, które przydają się od lotniska po hotel: departure, platform, crossroads, sightseeing. To talia na wakacje, wyjazd służbowy i zwykłe pytanie o drogę.',
      'W podróży liczą się krótkie, gotowe zwroty. Warto znać je na pamięć, bo w stresie, na lotnisku czy na dworcu, trudno składać zdania od zera.',
      "Przydają się też słowa opisujące drogę: straight on (prosto), turn left (skręć w lewo), opposite (naprzeciwko), next to (obok), at the end of the street (na końcu ulicy). Dzięki nim zrozumiesz odpowiedź, gdy zapytasz o drogę, a nie tylko samo pytanie. Warto też pewnie znać godziny i liczby — na dworcu i lotnisku są w każdym komunikacie.",
    ],
    examples: [
      { en: 'Excuse me, how do I get to the station?', pl: 'Przepraszam, jak dojść do dworca?' },
      { en: 'Is it far from here?', pl: 'Czy to daleko stąd?' },
      { en: 'A return ticket to London, please.', pl: 'Poproszę bilet w obie strony do Londynu.' },
      { en: "I'd like to check in.", pl: 'Chciałbym się zameldować.' },
      { en: 'My flight has been delayed.', pl: 'Mój lot jest opóźniony.' },
    ],
    pitfalls: [
      { en: 'travel / trip / journey', note: 'travel — podróżowanie ogólnie, trip — wyjazd, wycieczka (a business trip), journey — przejazd z miejsca na miejsce.' },
      { en: 'camping', note: 'biwakowanie, spanie pod namiotem; pole namiotowe to campsite.' },
      { en: 'stop / station', note: 'przystanek autobusowy to bus stop; station to dworzec albo stacja.' },
      { en: 'return ticket', note: 'bilet w obie strony (UK), w USA round-trip ticket; w jedną stronę to single (UK) albo one-way (USA).' },
    ],
    tip: 'Przed wyjazdem przejdź talię w kierunku PL → EN — w podróży to Ty musisz zapytać, a nie tylko zrozumieć.',
  },

  emocje: {
    intro: [
      'Uczucia, nastroje i cechy charakteru: happy i angry, ale też anxious, relieved, stubborn czy generous. Dzięki tym słowom opowiesz, jak się czujesz, i opiszesz ludzi trafniej niż samym nice i bad.',
      'Wiele słów z tej talii ma bliskich krewnych o innym natężeniu: annoyed to poirytowany, angry — zły, a furious — wściekły. Warto zwracać uwagę na takie stopniowanie, bo zmienia ono wydźwięk całej wypowiedzi.',
      "Angielski często opisuje uczucia przymiotnikiem z be albo feel: I am tired, I feel lonely — tam, gdzie po polsku powiemy czasownikiem (męczę się, tęsknię). Przy cechach charakteru przydają się też słowa łagodzące: a bit (trochę), quite (dość), rather (raczej) — w rozmowie brzmią grzeczniej niż sam przymiotnik.",
    ],
    examples: [
      { en: "I'm so relieved!", pl: 'Co za ulga!' },
      { en: "Don't be upset.", pl: 'Nie przejmuj się.' },
      { en: "She's very generous.", pl: 'Ona jest bardzo hojna.' },
      { en: "I'm worried about him.", pl: 'Martwię się o niego.' },
      { en: 'He gets angry easily.', pl: 'Łatwo się złości.' },
    ],
    pitfalls: [
      { en: 'sympathetic', note: 'współczujący, życzliwy; sympatyczny to nice albo friendly.' },
      { en: 'sensitive', note: 'wrażliwy; sensible to rozsądny.' },
      { en: 'ashamed / embarrassed', note: 'ashamed — zawstydzony, bo zrobiło się coś złego; embarrassed — zakłopotany, skrępowany sytuacją.' },
      { en: 'jealous / envious', note: 'jealous — zazdrosny (także o partnera), envious — zazdroszczący komuś czegoś.' },
    ],
    tip: 'Opisuj w myślach po angielsku ludzi, których znasz — po dwa przymiotniki na osobę. Słowa z tej talii zapamiętuje się łatwiej, gdy są przypięte do kogoś konkretnego.',
  },

  technologia: {
    intro: [
      'Komputer, internet, gry, muzyka i filmy: download, password, screen, subtitles, streaming. Wiele z tych słów znasz już z polszczyzny, ale w angielskim bywają używane inaczej niż nasze zapożyczenia.',
      'Z tą talią najszybciej zobaczysz efekty: ustawienia telefonu, gry i aplikacje po angielsku przestają być zagadką, a w filmach łatwiej wyłapać słowa z ekranu.',
      "To dziedzina, w której nowe słowa powstają co roku, a stare zmieniają znaczenie: cloud to dziś także chmura w internecie, a stream — transmisja na żywo. W talii są słowa używane na co dzień, od klawiatury i ekranu po ustawienia prywatności i aktualizacje, które zobaczysz w każdym urządzeniu.",
    ],
    examples: [
      { en: 'I forgot my password.', pl: 'Zapomniałem hasła.' },
      { en: 'Can you send me the link?', pl: 'Wyślesz mi link?' },
      { en: 'The file is too big to upload.', pl: 'Plik jest za duży, żeby go wgrać.' },
      { en: 'Turn on the subtitles.', pl: 'Włącz napisy.' },
      { en: 'My battery is dead.', pl: 'Rozładowała mi się bateria.' },
    ],
    pitfalls: [
      { en: 'notebook', note: 'przede wszystkim zeszyt, notes; komputer przenośny to laptop.' },
      { en: 'pendrive', note: 'w angielskim rzadkie — mówi się USB stick, flash drive albo memory stick.' },
      { en: 'download / upload', note: 'download — pobrać z internetu, upload — wysłać, wgrać do internetu.' },
      { en: 'mobile / cell phone', note: 'komórka to mobile (phone) w Wielkiej Brytanii i cell phone w USA.' },
    ],
    tip: 'Przełącz na tydzień język telefonu na angielski — słowa z tej talii zobaczysz wtedy codziennie, w naturalnym kontekście.',
  },

  szkola: {
    intro: [
      'Nauka w szkole i na studiach, zawody i biuro: homework, degree, deadline, colleague, salary. Przyda się na rozmowie o pracę, w mailach służbowych i przy opowiadaniu, czym się zajmujesz.',
      'Systemy szkolne różnią się między krajami, więc nie wszystkie nazwy mają dokładne odpowiedniki: college to w Wielkiej Brytanii często szkoła pomaturalna, a w USA po prostu studia; grade to w USA zarówno klasa, jak i ocena.',
      "W mailach i na spotkaniach przydają się też uprzejme formy: I'd like to ask about…, Could you send me…?, I'm writing to… Warto znać zarówno słowa ze szkoły (exam, grade, subject), jak i z pracy (meeting, contract, promotion) — w opowiadaniu o sobie zwykle pojawiają się obie grupy.",
    ],
    examples: [
      { en: 'What do you do for a living?', pl: 'Czym się zajmujesz zawodowo?' },
      { en: 'I work as a nurse.', pl: 'Pracuję jako pielęgniarka.' },
      { en: 'The deadline is on Friday.', pl: 'Termin mija w piątek.' },
      { en: "I'm studying law.", pl: 'Studiuję prawo.' },
      { en: 'I have a job interview tomorrow.', pl: 'Jutro mam rozmowę o pracę.' },
    ],
    pitfalls: [
      { en: 'lecture', note: 'wykład; lektura szkolna to set book.' },
      { en: 'director', note: 'dyrektor w firmie, członek zarządu; dyrektor szkoły to head teacher (UK) albo principal (USA).' },
      { en: 'pupil / student', note: 'pupil — uczeń szkoły (UK); student to zwykle student, a w USA także uczeń.' },
      { en: 'salary / wage', note: 'salary — stała pensja, zwykle miesięczna; wage — płaca godzinowa albo tygodniowa.' },
    ],
    tip: 'Przed rozmową o pracę po angielsku przejdź tę talię w obie strony i przećwicz zdania o swoim doświadczeniu.',
  },

  przyroda: {
    intro: [
      'Pogoda, krajobraz, rośliny i zwierzęta: rain, valley, oak, squirrel, thunderstorm. Rozmowa o pogodzie to w krajach anglojęzycznych klasyczny początek small talku, więc te słowa przydają się częściej, niż się wydaje.',
      'W tej talii jest sporo nieregularnych liczb mnogich, które warto znać: one sheep, two sheep; a mouse — mice; a wolf — wolves; a leaf — leaves.',
      "Przyroda to też dobry temat do ćwiczenia przymiotników: sunny, cloudy, windy i foggy tworzy się od rzeczowników przez dodanie -y, więc znając sun, cloud, wind i fog, od razu znasz cztery kolejne słowa. Podobnie z porami roku i krajobrazem — z kilku podstaw zbudujesz całe opisy.",
    ],
    examples: [
      { en: "It's pouring with rain.", pl: 'Leje jak z cebra.' },
      { en: "It's freezing outside.", pl: 'Na dworze jest lodowato.' },
      { en: 'The sun is shining.', pl: 'Świeci słońce.' },
      { en: 'We went for a walk in the woods.', pl: 'Poszliśmy na spacer do lasu.' },
      { en: 'Look at that squirrel!', pl: 'Zobacz tę wiewiórkę!' },
    ],
    pitfalls: [
      { en: 'weather / climate', note: 'weather — pogoda dziś i jutro, climate — klimat, czyli typowa pogoda w danym miejscu.' },
      { en: 'fish, sheep, deer', note: 'mają taką samą liczbę mnogą: two fish, ten sheep.' },
      { en: 'fog / mist', note: 'fog — gęsta mgła, mist — lekka mgiełka.' },
      { en: 'storm', note: 'burza z silnym wiatrem i deszczem; burza z piorunami to thunderstorm.' },
    ],
    tip: 'Codziennie rano powiedz po angielsku, jaka jest pogoda — to dobry pretekst, żeby słowa z tej talii weszły w nawyk.',
  },

  zdrowie: {
    intro: [
      'Części ciała, choroby, leczenie i forma: headache, fever, prescription, sprain, workout. To słowa, które dobrze znać zawczasu — u lekarza czy w aptece za granicą trudno szukać ich w słowniku.',
      'Ból często wyraża się końcówką -ache (headache, toothache, stomachache) albo zwrotem my … hurts: My back hurts — bolą mnie plecy.',
      "U lekarza przyda się opis objawów: I feel sick (niedobrze mi), I feel dizzy (kręci mi się w głowie), I can't sleep (nie mogę spać), It started yesterday (zaczęło się wczoraj). W aptece często wystarczy nazwa objawu i pytanie: Do you have anything for a headache? — Ma pan coś na ból głowy?",
    ],
    examples: [
      { en: 'I have a sore throat.', pl: 'Boli mnie gardło.' },
      { en: "I've got a temperature.", pl: 'Mam gorączkę.' },
      { en: 'Where does it hurt?', pl: 'Gdzie boli?' },
      { en: 'I need to see a doctor.', pl: 'Muszę iść do lekarza.' },
      { en: 'Take two tablets a day.', pl: 'Bierz dwie tabletki dziennie.' },
    ],
    pitfalls: [
      { en: 'prescription / receipt', note: 'recepta to prescription; receipt to paragon.' },
      { en: 'angina', note: 'dławica piersiowa; polska angina to tonsillitis albo strep throat.' },
      { en: 'have a temperature', note: 'znaczy mieć gorączkę, a nie po prostu jakąś temperaturę.' },
      { en: 'surgery', note: 'operacja, ale w Wielkiej Brytanii także gabinet lekarski (the doctor’s surgery).' },
    ],
    tip: 'Przejdź tę talię przed wyjazdem za granicę, a zwroty z listy wyżej zapisz w telefonie — w aptece przydają się od razu.',
  },
};
