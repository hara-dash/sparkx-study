import React, { useEffect, useState } from 'react';
import styles from './StreakSaver.module.css';

declare global {
  interface Window {
    Monetag?: any;
  }
}

const MONETAG_PROVIDER_URL = 'https://uplcm.com/4/12051930';

export default function StreakSaver() {
  const [credits, setCredits] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const max = 5;

  useEffect(() => {
    fetch('/api/streak-saver/count')
      .then((r) => r.json())
      .then((j) => setCredits(j.credits || 0))
      .catch(() => setCredits(0));
  }, []);

  function renderShields() {
    const arr = [];
    for (let i = 0; i < max; i++) {
      const filled = i < credits;
      arr.push(
        <img
          key={i}
          src={filled ? '/assets/shield-filled.svg' : '/assets/shield-empty.svg'}
          className={styles.shield}
          alt={filled ? 'filled' : 'empty'}
        />
      );
    }
    return arr;
  }

  async function onClickGet() {
    setLoading(true);
    try {
      if (!window.Monetag || typeof window.Monetag.showRewardedAd !== 'function') {
        alert('Ads are not available right now.');
        setLoading(false);
        return;
      }

      // Show ad via Monetag. The API shape may differ; adjust accordingly.
      const result = await window.Monetag.showRewardedAd({ providerUrl: MONETAG_PROVIDER_URL });
      if (!result || !result.success) {
        alert('Ad was not completed.');
        setLoading(false);
        return;
      }

      const receipt = result.receipt;
      const verify = await fetch('/api/streak-saver/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receipt }),
      });

      if (!verify.ok) {
        const j = await verify.json().catch(() => ({}));
        alert(j?.error || 'Verification failed');
        setLoading(false);
        return;
      }

      // refresh count
      const r = await fetch('/api/streak-saver/count');
      const j = await r.json();
      setCredits(j.credits || 0);
      alert('Streak saver awarded!');
    } catch (err) {
      console.error(err);
      alert('Failed to award streak saver.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h3>Streak Savers</h3>
        <a href={MONETAG_PROVIDER_URL} target="_blank" rel="noreferrer" className={styles.link}>
          Why watch ads?
        </a>
      </div>

      <div className={styles.shields}>{renderShields()}</div>

      <div className={styles.footer}>
        <button className={styles.btn} onClick={onClickGet} disabled={loading}>
          {loading ? 'Loading…' : 'Get a streak saver'}
        </button>
      </div>
    </div>
  );
}
