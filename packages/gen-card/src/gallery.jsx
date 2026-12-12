import React, { useEffect, useRef, useState } from 'react';
import { IconChevronRight, IconExternalLink } from './icons.jsx';
import { Picture, useImageUrl } from './image-source.jsx';

function Thumbnail({ image, number, active, choose }) {
  const url = useImageUrl(image.url);
  const [failed, setFailed] = useState(false);
  return <button type="button" aria-pressed={active} aria-label={`${number}. ${image.label || image.alt}`} onClick={choose}>
    {url && !failed ? <img src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} /> : number}
  </button>;
}

export function Gallery({ card, t }) {
  const { images, credit, creditUrl } = card;
  const [selected, setSelected] = useState(images[0].id);
  const strip = useRef(null);
  const touch = useRef(null);
  const index = Math.max(0, images.findIndex(image => image.id === selected));
  const photo = images[index];
  const move = step => setSelected(images[(index + step + images.length) % images.length].id);
  useEffect(() => {
    const row = strip.current;
    const thumb = row?.children[index];
    if (!thumb) return;
    if (row.contains(document.activeElement)) thumb.focus({ preventScroll: true });
    if (thumb.offsetLeft < row.scrollLeft || thumb.offsetLeft + thumb.offsetWidth > row.scrollLeft + row.clientWidth) {
      row.scrollLeft = thumb.offsetLeft - (row.clientWidth - thumb.offsetWidth) / 2;
    }
  }, [index]);
  function onKeyDown(event) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') move(-1);
    else if (event.key === 'ArrowRight') move(1);
    else if (event.key === 'Home') setSelected(images[0].id);
    else if (event.key === 'End') setSelected(images.at(-1).id);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }
  function swipe(event) {
    const from = touch.current;
    touch.current = null;
    if (!from || event.touches.length) return;
    const to = event.changedTouches[0];
    const dx = from.clientX - to.clientX;
    if (Math.abs(dx) > Math.max(40, Math.abs(from.clientY - to.clientY))) move(Math.sign(dx));
  }
  return <figure className="gcv-gallery" onKeyDown={onKeyDown}>
    <div className="gcv-stage" onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null; }} onTouchEnd={swipe}>
      <Picture key={photo.url} source={photo.url} alt={photo.alt} t={t} linked />
    </div>
    <figcaption>
      <div aria-live="polite" aria-atomic="true"><strong>{photo.label || photo.alt}</strong><span>{index + 1} / {images.length}</span></div>
      <button type="button" aria-label={t('content_previousImage')} onClick={() => move(-1)}><IconChevronRight size={18} /></button>
      <button type="button" aria-label={t('content_nextImage')} onClick={() => move(1)}><IconChevronRight size={18} /></button>
    </figcaption>
    <div className="gcv-film" ref={strip}>
      {images.map((image, i) => <Thumbnail key={`${image.id}:${image.url}`} image={image} number={i + 1}
        active={i === index} choose={() => setSelected(image.id)} />)}
    </div>
    {(credit || photo.sourceUrl) && <div className="gcv-byline">
      {credit && (creditUrl ? <a href={creditUrl} target="_blank" rel="noreferrer">{credit}</a> : credit)}
      {photo.sourceUrl && <a href={photo.sourceUrl} target="_blank" rel="noreferrer">{t('content_viewSource')} <IconExternalLink /></a>}
    </div>}
  </figure>;
}
