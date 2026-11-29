import { createClient } from '@supabase/supabase-js';
import { monthlyCreatorDates, monthlyCreatorHighlights } from '../shared/monthlyCreators.js';

const PAGE_SIZE = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function createMonthlyCreatorsHandler(supabase, now = () => new Date()) {
  return async (req, res) => {
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
    const month = req.query?.month;
    const dates = (month === undefined || typeof month === 'string') && monthlyCreatorDates(month, now());
    if (!dates) return res.status(400).json({ error: 'Invalid completed month' });
    if (!supabase) return res.status(503).json({ error: 'Database connection not configured' });

    try {
      const blacklist = new Set((globalThis.process.env.RANK_BLACKLIST || '').split(',').map(id => id.trim().toLowerCase()).filter(id => UUID.test(id)));
      const creators = [];
      const snapshots = [];
      for (let cursor = null; ;) {
        let query = supabase.from('account_current')
          .select('id,nickname,handle')
          .eq('is_blocked', false)
          .order('id')
          .limit(PAGE_SIZE);
        if (cursor) query = query.gt('id', cursor);
        const { data: page, error } = await query;
        if (error) throw error;
        const visible = page.filter(row => !blacklist.has(row.id));
        if (visible.length) {
          const { data: rows, error: historyError } = await supabase.from('account_history')
            .select('id,record_date,plot_interaction_count,follower_count')
            .in('record_date', [dates.start, dates.end])
            .in('id', visible.map(row => row.id));
          if (historyError) throw historyError;
          creators.push(...visible);
          snapshots.push(...rows);
        }
        if (page.length < PAGE_SIZE) break;
        cursor = page.at(-1).id;
      }
      return res.status(200).json({ ...dates, ...monthlyCreatorHighlights(creators, snapshots, dates), total: creators.length });
    } catch (error) {
      console.error('Monthly creator ranking:', error);
      return res.status(500).json({ error: 'Monthly creator ranking unavailable' });
    }
  };
}

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = globalThis.process.env;
export default createMonthlyCreatorsHandler(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) : null);
