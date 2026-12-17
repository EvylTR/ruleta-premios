import { Lilita_One, Fredoka } from 'next/font/google';
import './globals.css';

const title = Lilita_One({ weight: '400', subsets: ['latin'], variable: '--font-title' });
const body = Fredoka({ weight: ['500', '700'], subsets: ['latin'], variable: '--font-body' });

export const metadata = { title: 'Ruleta de Premios', description: '¡Gira la ruleta y gana premios reales!' };

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${title.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
