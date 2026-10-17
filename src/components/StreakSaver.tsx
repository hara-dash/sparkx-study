import React, { useEffect, useState } from 'react';
import styles from './StreakSaver.module.css';
import { showRewardedAd } from '@/lib/monetag';
import { supabase } from '@/integrations/supabase/client';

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
      // Use the repository helper which knows the different Monetag host shapes
      const done = await showRewardedAd();
      if (!done) {
        alert('Ads are not available right now.');
        setLoading(false);
        return;
      }

      // Award the saver using the server-side RPC that enforces rules (same as other parts of the app)
      const { error } = await supabase.rpc('claim_ad_saver', {} as Record<string, unknown>);
      if (error) {
        alert(error.message || 'Could not award streak saver');
        setLoading(false);
        return;
      }

      // refresh count from the server router if available
      try {
        const r = await fetch('/api/streak-saver/count');
        if (r.ok) {
          const j = await r.json();
          setCredits(j.credits || 0);
        } else {
          // fallback: increment local credits by 1 (optimistic)
          setCredits((c) => Math.min(max, c + 1));
        }
      } catch {
        setCredits((c) => Math.min(max, c + 1));
      }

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
