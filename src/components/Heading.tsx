// Section headings: white, bold, tight. An optional second line in cyan, like the slogan.
import type { ElementType } from 'react';
import styles from './Heading.module.css';

interface HeadingProps {
  id: string;
  title: string;
  /** Optional second line in cyan. */
  sub?: string;
  as?: ElementType;
  className?: string;
}

export function Heading({ id, title, sub, as: Tag = 'h2', className }: HeadingProps) {
  return (
    <Tag id={id} className={[styles.heading, className].filter(Boolean).join(' ')}>
      <span className={styles.title}>{title}</span>
      {sub && <span className={styles.sub}>{sub}</span>}
    </Tag>
  );
}
