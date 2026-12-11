// The site: one page, cinematic and dark, footage first.
import { Logo } from './components/Logo';
import { Booking } from './sections/Booking';
import { Controller } from './sections/Controller';
import { Equipment } from './sections/Equipment';
import { Footage } from './sections/Footage';
import { Footer } from './sections/Footer';
import { Hero } from './sections/Hero';
import { Steps } from './sections/Steps';
import styles from './App.module.css';

export default function App() {
  return (
    <div className={styles.page}>
      <header className={styles.banner}>
        <Logo className={styles.logo} />
      </header>
      <main>
        <Hero />
        <Footage />
        <Equipment />
        <Controller />
        <Steps />
        <Booking />
      </main>
      <Footer />
    </div>
  );
}
