import Link from 'next/link';
import type { ComponentProps } from 'react';
import { STATIS, ruteUrl } from '@/lib/rute';

/** Pengganti next/link: mode server memakai Link biasa; mode statis memakai <a> ke berkas index.html eksplisit. */
export default function Tautan({ href, children, prefetch: _p, replace: _r, scroll: _s, ...rest }: ComponentProps<typeof Link>) {
  const h = typeof href === 'string' ? href : href.pathname || '/';
  if (STATIS) return <a href={ruteUrl(h)} {...(rest as object)}>{children}</a>;
  return <Link href={href} {...rest}>{children}</Link>;
}
