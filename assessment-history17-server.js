'use strict';

async function initializeAssessmentHistory(client) {
  await client.query(`CREATE TABLE IF NOT EXISTS public.ort_assessment_reviews_v17 (
    email text NOT NULL, attempt_id text NOT NULL, result jsonb NOT NULL, PRIMARY KEY (email, attempt_id)
  )`);
  await client.query(`CREATE INDEX IF NOT EXISTS ort_assessment_achievement21_id
    ON public.ort_assessment_reviews_v17 ((result #>> '{certificate21,id}'))`);
}

function assessmentHistory(pool) {
  return {
    async verifiesCertificate(id) {
      if (!pool) return null;
      const { rows } = await pool.query(`SELECT 1 FROM public.ort_assessment_reviews_v17
        WHERE result #>> '{certificate21,id}' = $1 LIMIT 1`, [id]);
      return rows.length === 1;
    },
    async save(email, attempt, client) {
      if (client && attempt?.review?.length) await client.query(`INSERT INTO public.ort_assessment_reviews_v17
        (email, attempt_id, result) VALUES ($1,$2,$3::jsonb) ON CONFLICT (email, attempt_id) DO NOTHING`,
      [email, attempt.id, JSON.stringify(attempt)]);
    },
    async find(email, record, id) {
      if (record.last?.id === id) return record.last;
      if (!pool) return record.reviews?.[id] ?? null;
      const { rows } = await pool.query('SELECT result FROM public.ort_assessment_reviews_v17 WHERE email = $1 AND attempt_id = $2',
        [email, id]);
      return rows[0]?.result ?? null;
    }
  };
}

module.exports = { initializeAssessmentHistory, assessmentHistory };
