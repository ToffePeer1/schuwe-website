import { Logo } from '../components/Logo';
import { brand, contact } from '../content';
import styles from './Footer.module.css';

export function Footer() {
  return (
    <footer className={styles.footer}>
      <Logo className={styles.logo} />
      <ul className={styles.meta}>
        <li>
          <a href={`mailto:${contact.email}`}>{contact.email}</a>
        </li>
        <li>{brand.owners.join(' en ')}</li>
      </ul>
    </footer>
  );
}
