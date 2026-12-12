import React, { createContext, useContext, useEffect, useState } from 'react';

export const SessionImages = createContext(null);

// IDs stay in the card. DSH owns the resolved URLs and releases them with the session.
export function useImageUrl(source) {
  const { images, loadImage } = useContext(SessionImages);
  const ref = images?.[source]?.attachment;
  const [resolved, setResolved] = useState(null);
  useEffect(() => {
    if (!ref) return;
    let current = true;
    const finish = url => { if (current) setResolved({ source, url }); };
    loadImage(ref).then(finish, () => finish(null));
    return () => { current = false; };
  }, [ref, source, loadImage]);
  if (!source.startsWith('sha256:')) return source;
  if (!ref) return images ? null : undefined;
  return resolved?.source === source ? resolved.url : undefined;
}

export function Picture({ source, alt, t, linked = false, children }) {
  const url = useImageUrl(source);
  const [state, setState] = useState('loading');
  if (url === undefined) return <span role="status">{t('loading')}</span>;
  if (url === null) return <span role="alert">{alt} · {t('content_attachmentError')}</span>;
  const image = state === 'error' ? <span>{alt} · {t(linked ? 'content_imageError' : 'content_imageUnavailable')}</span> :
    <img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer" draggable={false}
      onLoad={children ? () => setState('ready') : undefined} onError={() => setState('error')} />;
  return <>
    {linked ? <a href={url} target="_blank" rel="noopener noreferrer" title={t('content_viewOriginal')}>{image}</a> : image}
    {state === 'ready' && children}
  </>;
}
