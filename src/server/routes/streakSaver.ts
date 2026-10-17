import express from 'express';
import { query } from '../db';

const router = express.Router();

// Middleware note: this file assumes you have authentication middleware that
// sets req.user = { id: number, ... } for authenticated requests. Adapt to
// your project's auth system.

// GET /api/streak-saver/count
router.get('/api/streak-saver/count', async (req, res) => {
  try {
    const user = (req as any).user;
    if (!user || !user.id) return res.status(401).json({ error: 'Not authenticated' });

    const r = await query('SELECT credits FROM streak_savers WHERE user_id = $1', [user.id]);
    const credits = r.rowCount ? r.rows[0].credits : 0;
    return res.json({ credits });
  } catch (err) {
    console.error('count error', err);
    return res.status(500).json({ error: 'server error' });
  }
});

// POST /api/streak-saver/verify
router.post('/api/streak-saver/verify', express.json(), async (req, res) => {
  try {
    const user = (req as any).user;
    if (!user || !user.id) return res.status(401).json({ error: 'Not authenticated' });

    const { receipt } = req.body;
    if (!receipt) return res.status(400).json({ error: 'Missing receipt' });

    const monetagSecret = process.env.MONETAG_SECRET;
    if (!monetagSecret) return res.status(500).json({ error: 'Server not configured' });

    // Verify with Monetag server-side. Replace the URL & payload with the real Monetag API.
    const monetagVerifyUrl = process.env.MONETAG_VERIFY_URL || 'https://api.monetag.example/verify';

    const resp = await fetch(monetagVerifyUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${monetagSecret}`,
      },
      body: JSON.stringify({ receipt }),
    });

    if (!resp.ok) {
      // Log failed verification attempt
      await query(
        `INSERT INTO streak_saver_receipts (user_id, receipt_text, monetag_status, verified, ip, user_agent, created_at)
         VALUES ($1,$2,$3,$4,$5,$6, now())`,
        [user.id, receipt, `verify-http-${resp.status}`, false, req.ip || null, req.get('User-Agent') || null]
      );
      return res.status(400).json({ error: 'Receipt verification failed' });
    }

    const body = await resp.json();
    // Adjust the check below to Monetag's real response format
    const ok = !!body?.valid;

    await query(
      `INSERT INTO streak_saver_receipts (user_id, receipt_text, monetag_status, verified, ip, user_agent, created_at)
       VALUES ($1,$2,$3,$4,$5,$6, now())`,
      [user.id, receipt, ok ? 'ok' : 'invalid', ok, req.ip || null, req.get('User-Agent') || null]
    );

    if (!ok) return res.status(400).json({ error: 'Receipt invalid' });

    // Award credit via RPC that enforces rules, using SECURITY DEFINER on the DB side
    const rpc = await query('SELECT grant_streak_saver($1, $2) as ok', [user.id, receipt]);
    const rpcOk = rpc.rowCount ? rpc.rows[0].ok : false;
    if (!rpcOk) return res.status(400).json({ error: 'Could not award credit (policy)' });

    return res.json({ ok: true, message: 'Streak saver awarded' });
  } catch (err) {
    console.error('verify error', err);
    return res.status(500).json({ error: 'server error' });
  }
});

export default router;
