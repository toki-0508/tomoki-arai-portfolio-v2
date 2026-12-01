import { useLayoutEffect } from 'react';

// 「.reveal」の子要素を、画面に入ったときに一度だけ下からふわっと出す。
// 時間で動かす(スクロール量に連動させない)ので、途中で止まって半透明のまま残ることがない。
// モーションを減らす設定や IntersectionObserver のない環境では何もしない(最初から表示される)。
export function useReveal(route) {
  useLayoutEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const items = [...document.querySelectorAll('.reveal > *')];
    if (items.length === 0) return undefined;

    // 出し終えたらクラスを外し、要素がもともと持つ transition(ホバーなど)に戻す
    const timers = [];
    const show = (el, delay) => {
      el.style.transitionDelay = `${delay}ms`;
      el.classList.add('is-in');
      timers.push(setTimeout(() => {
        el.classList.remove('is-pending', 'is-in');
        el.style.transitionDelay = '';
      }, delay + 550));
    };

    items.forEach((el) => el.classList.add('is-pending'));
    const observer = new IntersectionObserver(
      (entries) => {
        let batch = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          // 同時に入った要素は 50ms ずつずらす(上限 4 つ分)
          show(entry.target, Math.min(batch, 4) * 50);
          batch += 1;
        }
      },
      // 上側を大きく広げ、速くスクロールして飛び越えた(画面より上にある)要素も「入った」とみなす
      { rootMargin: '99999px 0px -8% 0px' },
    );
    items.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
      items.forEach((el) => el.classList.remove('is-pending', 'is-in'));
    };
  }, [route]);
}
