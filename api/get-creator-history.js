import { createClient } from '@supabase/supabase-js';
import { buildCreatorHistory, kstDay } from '../shared/creatorHistory.js';

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const PLOT_WINDOW_MS = 3 * 60 * 60 * 1000;

export function createCreatorHistoryHandler(supabase, now = () => new Date()) {
  return async function handler(req, res) {
    if (req.method === 'OPTIONS') { res.status(200).end(); return; }
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method Not Allowed' });
    if (!supabase) return res.status(500).json({ error: 'Database connection not configured' });

    const id = String(req.query?.id || '');
    const plotIds = [...new Set(String(req.query?.plotIds || '').split(',').filter(Boolean))];
    if (!UUID_RE.test(id) || plotIds.length > 20 || plotIds.some(plotId => !UUID_RE.test(plotId))) {
      return res.status(400).json({ error: 'Invalid creator or plot ID' });
    }

    try {
      const current = now();
      const today = kstDay(current);
      const target = current.getTime() - 7 * 86400000;
      const historyQuery = supabase.from('account_history')
        .select('record_date, elo_score, follower_count, plot_interaction_count, voice_play_count, plot_count, tier_name')
        .eq('id', id)
        .lt('record_date', today)
        .order('record_date', { ascending: false })
        .limit(8);
      const plotQuery = plotIds.length ? supabase.from('plot_history')
        .select('plot_id, interaction_count, captured_at')
        .in('plot_id', plotIds)
        .gte('captured_at', new Date(target - PLOT_WINDOW_MS).toISOString())
        .lte('captured_at', new Date(target + PLOT_WINDOW_MS).toISOString())
        .order('captured_at', { ascending: true })
        .limit(500) : Promise.resolve({ data: [], error: null });
      const [{ data: historyRows, error: historyError }, { data: plotRows, error: plotError }] = await Promise.all([historyQuery, plotQuery]);
      if (historyError) throw historyError;
      if (plotError) console.error('Plot History API Error:', plotError);
      return res.status(200).json(buildCreatorHistory(historyRows || [], today, plotError ? [] : plotRows || [], target));
    } catch (error) {
      console.error('Creator History API Error:', error);
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  };
}

const env = globalThis.process.env;
const supabase = env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
  : null;

export default createCreatorHistoryHandler(supabase);
