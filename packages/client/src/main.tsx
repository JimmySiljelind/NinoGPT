import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from '@/app/App';
import { ThemeProvider } from '@/app/providers/theme-provider';
import 'katex/dist/katex.min.css';

createRoot(document.getElementById('root')!).render(
   <StrictMode>
      <ThemeProvider defaultTheme="system">
         <App />
      </ThemeProvider>
   </StrictMode>
);
