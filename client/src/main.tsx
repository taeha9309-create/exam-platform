import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import { createAppRouter } from './router';
import '@fontsource-variable/inter'; // Inter 가변 글꼴(번들, OFL). unicode-range로 쓰는 글자의 서브셋만 내려받는다.
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={createAppRouter()} />
  </StrictMode>,
);
