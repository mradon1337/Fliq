import { SeoMeta } from '@/components/SeoMeta';
import { Card } from '@/components/ui';
import { aboutFaq } from '@/data/aboutFaq';
import { aboutMeta, CONTACT_EMAIL } from '@/lib/seo';
import { XP_REWARD } from '@/lib/xp';
import styles from './PrivacyPage.module.css';

/** Czym jest Fliq, skąd lista słów, jak działa nauka i kontakt — strona dla nowych gości i wyszukiwarek. */
export function AboutPage() {
  return (
    <Card as="article" enter="cardIn" className={styles.card}>
      <SeoMeta meta={aboutMeta} />
      <h1 className={styles.title}>O Fliq</h1>

      <section className={styles.section}>
        <h2>Czym jest Fliq</h2>
        <p>
          Fliq to darmowa aplikacja do nauki 10 000 najczęstszych angielskich słów, w całości po polsku. Działa w
          przeglądarce na komputerze i telefonie, bez instalowania i bez zakładania konta. Konto Google jest potrzebne tylko
          wtedy, gdy chcesz mieć ten sam postęp na kilku urządzeniach i rywalizować w lidze.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Skąd jest lista słów</h2>
        <p>
          Słowa są ułożone według częstości użycia we współczesnym angielskim — od najczęstszych do coraz rzadszych — i
          podzielone na poziomy od A2 do C1. Pominęliśmy słowa funkcyjne (the, and, of, to…), bo poznaje się je w pierwszych
          lekcjach, a pojedynczo nie da się ich sensownie przetłumaczyć. Każde słowo ma polskie tłumaczenia; przeglądamy je
          i poprawiamy na bieżąco.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Poziomy od A2 do C1</h2>
        <p>
          Poziom słowa wynika z jego miejsca na liście częstości — to przybliżenie skali CEFR, a nie wynik egzaminu:
        </p>
        <ul className={styles.list}>
          <li>A2 (podstawy) — pierwszy tysiąc najczęstszych słów,</li>
          <li>B1 (średni) — miejsca 1001–3000,</li>
          <li>B2 (wyższy średni) — miejsca 3001–6000,</li>
          <li>C1 (zaawansowany) — dalsze, rzadsze słowa.</li>
        </ul>
        <p>
          Przy każdym słowie podajemy też część mowy (rzeczownik, czasownik, przymiotnik albo przysłówek), główne
          tłumaczenie i pozostałe znaczenia. Przy wpisywaniu zaliczamy każde z nich, a przy kierunku z polskiego na
          angielski — każde angielskie słowo o tym znaczeniu.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Jak działa nauka</h2>
        <ul className={styles.list}>
          <li>Słowo jest zaliczone, gdy trafisz je 3 razy z rzędu — błąd zeruje licznik, więc zostaje tylko to, co umiesz.</li>
          <li>Nowe słowa przychodzą od najczęstszych, a w obiegu jest naraz tylko kilka, żeby nie przytłoczyć.</li>
          <li>
            Trzy tryby: wybór z czterech odpowiedzi ({XP_REWARD.quiz} XP), wpisywanie z pamięci ({XP_REWARD.type} XP) i
            fiszki do szybkiego przeglądu.
          </li>
          <li>Cel dnia, seria dni i statystyki pomagają uczyć się regularnie — kilka minut dziennie daje więcej niż zryw raz w tygodniu.</li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Wymowa i przykłady</h2>
        <p>
          Przykładowe zdania z tłumaczeniem pochodzą z{' '}
          <a href="https://tatoeba.org/pl" target="_blank" rel="noreferrer">
            Tatoeby
          </a>{' '}
          — otwartej bazy zdań tłumaczonych przez wolontariuszy (licencja{' '}
          <a href="https://creativecommons.org/licenses/by/2.0/fr/deed.pl" target="_blank" rel="noreferrer">
            CC BY 2.0 FR
          </a>
          ). Przy każdym słowie pokazujemy tylko zdania, w których polskie tłumaczenie zawiera to samo znaczenie. Dla
          słów, których Tatoeba nie ma, przykłady piszemy sami — w znaczeniu z naszego słownika; obok zdań z Tatoeby
          oznaczamy je „Fliq”. Zapis
          wymowy (IPA, wymowa amerykańska) przygotowaliśmy na podstawie{' '}
          <a href="https://github.com/cmusphinx/cmudict" target="_blank" rel="noreferrer">
            CMU Pronouncing Dictionary
          </a>
          .
        </p>
      </section>

      <section className={styles.section}>
        <h2>Najczęstsze pytania</h2>
        {aboutFaq.map((item) => (
          <div key={item.question} className={styles.faq}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section className={styles.section}>
        <h2>Kontakt</h2>
        <p>
          Znalazłeś błąd w tłumaczeniu, masz pomysł albo pytanie o swoje dane? Napisz na{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </Card>
  );
}
