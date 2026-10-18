import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppLayout } from '@/layout/AppLayout';
import { DecksPage } from '@/pages/DecksPage';
import { FlashcardsPage } from '@/pages/FlashcardsPage';
import { HomePage } from '@/pages/HomePage';
import { LeaguePage } from '@/pages/LeaguePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { QuizPage } from '@/pages/QuizPage';
import { TypePage } from '@/pages/TypePage';
import { ThemeProvider } from '@/theme/ThemeProvider';

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'quiz', element: <QuizPage /> },
      { path: 'wpisz', element: <TypePage /> },
      { path: 'fiszki', element: <FlashcardsPage /> },
      { path: 'talie', element: <DecksPage /> },
      { path: 'liga', element: <LeaguePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return (
    <ThemeProvider>
      <RouterProvider router={router} />
    </ThemeProvider>
  );
}
