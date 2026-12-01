// Each mark has its own SVG timeline and gradient definitions.
const whisperArtwork = fetch(new URL('icons/whisper.svg', document.currentScript.src))
  .then(response => {
    if (!response.ok) throw new Error('Whisper artwork is unavailable');
    return response.text();
  })
  .then(text => new DOMParser().parseFromString(text, 'image/svg+xml').documentElement)
  .catch(() => null);

customElements.define('sprouts-whisper-mark', class extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({mode:'open'});
    this.pendingCue = false;
  }
  connectedCallback() {
    this.setAttribute('aria-hidden', 'true');
    const card = this.closest('[data-cue-pending]');
    if (card) {
      // The transcript may still be gliding to this suggestion when it is inserted.
      this.cardVisibility = new IntersectionObserver(([entry]) => {
        if (entry.intersectionRatio < .6) return;
        this.cardVisibility.disconnect();
        this.cardVisibility = null;
        card.removeAttribute('data-cue-pending');
        card.setAttribute('data-cue-enter', '');
        this.play();
      }, {threshold:.6});
      this.cardVisibility.observe(card.querySelector('.cs-answer') || card);
    }
    if (this.shadowRoot.firstChild) return;
    whisperArtwork.then(art => {
      if (!art || !this.isConnected || this.shadowRoot.firstChild) return;
      const svg = document.importNode(art, true);
      svg.setAttribute('width', '100%');
      svg.setAttribute('height', '100%');
      this.shadowRoot.append(svg);
      if (this.pendingCue) this.play();
    });
  }
  play() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const svg = this.shadowRoot.firstElementChild;
    this.pendingCue = true;
    if (!svg || this.visibility) return;
    this.visibility = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < .65) return;
      this.visibility.disconnect();
      this.visibility = null;
      this.pendingCue = false;
      if (!this.isConnected || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (const spec of svg.querySelectorAll('animate[attributeName="d"]')) {
        const path = spec.parentElement;
        if (!CSS.supports('d','path("M0 0L1 1")')) {
          spec.beginElement();
          continue;
        }
        const times = spec.getAttribute('keyTimes').split(';').map(Number);
        const curves = spec.getAttribute('keySplines').split(';');
        const frames = spec.getAttribute('values').split(';').map((shape,i) => ({
          d:'path("'+shape.trim()+'")', offset:times[i],
          easing:curves[i]?'cubic-bezier('+curves[i].trim().split(/\s+/).join(',')+')':'linear'
        }));
        path.getAnimations().forEach(animation => animation.cancel());
        path.animate(frames,{duration:parseFloat(spec.getAttribute('dur'))});
      }
    },{threshold:.65});
    this.visibility.observe(this);
  }
  disconnectedCallback() {
    this.cardVisibility?.disconnect();
    this.cardVisibility = null;
    this.visibility?.disconnect();
    this.visibility = null;
    this.pendingCue = false;
  }
});

function whisperMark(size=24) {
  return '<sprouts-whisper-mark aria-hidden="true" style="--mark-size:'+Number(size)+'px"></sprouts-whisper-mark>';
}
