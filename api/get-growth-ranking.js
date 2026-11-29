import { createClient } from '@supabase/supabase-js';
import { growthRankings, growthWindow } from '../shared/growthRanking.js';

const PAGE_SIZE = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createGrowthRankingHandler(supabase, now = () => new Date()) {
  return async (req, res) => {
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
    const days = req.query?.days;
    const window = (days === undefined || typeof days === 'string') && growthWindow(days, now());
    if (!window) return res.status(400).json({ error: 'days must be 7 or 30' });
    if (!supabase) return res.status(503).json({ error: 'Database connection not configured' });

    try {
      const blacklist = new Set((globalThis.process.env.RANK_BLACKLIST || '').split(',').map(id => id.trim().toLowerCase()).filter(id => UUID.test(id)));
      const current = [];
      const snapshots = [];
      for (let cursor = null; ;) {
        let query = supabase.from('account_current')
          .select('id,nickname,handle,profile_image_url,plot_interaction_count,follower_count,elo_score')
          .eq('is_blocked', false)
          .order('id')
          .limit(PAGE_SIZE);
        if (cursor) query = query.gt('id', cursor);
        const { data: page, error } = await query;
        if (error) throw error;
        const visible = page.filter(row => !blacklist.has(row.id));
        if (visible.length) {
          const { data: rows, error: historyError } = await supabase.from('account_history')
            .select('id,record_date,plot_interaction_count,follower_count,elo_score')
            .eq('record_date', window.start)
            .in('id', visible.map(row => row.id));
          if (historyError) throw historyError;
          current.push(...visible);
          snapshots.push(...rows);
        }
        if (page.length < PAGE_SIZE) break;
        cursor = page.at(-1).id;
      }
      res.setHeader?.('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
      return res.status(200).json({ ...window, ...growthRankings(current, snapshots, window) });
    } catch (error) {
      console.error('Growth ranking:', error);
      return res.status(500).json({ error: 'Growth ranking unavailable' });
    }
  };
}

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = globalThis.process.env;
export default createGrowthRankingHandler(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) : null);
