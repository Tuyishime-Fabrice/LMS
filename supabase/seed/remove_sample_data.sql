-- DATA+ Academy: remove the sample data loaded by supabase/seed/sample_data.sql.
--
-- How to run: Supabase Dashboard -> SQL Editor -> New query, paste this whole file, Run.
-- It runs as one transaction: if anything fails, nothing is removed.
--
-- What it removes: the 13 sample accounts and everything that belongs to them or to the sample
-- courses (every sample row has an id starting with d0000000-0000-4000-8000-). That includes
-- anything done while signed in as a sample account, and any real learner's enrolment in a
-- sample course.
--
-- What it keeps: real records that a sample account only approved, graded, reviewed or created.
-- They stay, and the "approved by" (graded by, created by...) field is simply cleared.
--
-- It stops without changing anything if a real learner has paid for a sample course, bundle or
-- cohort: sort that payment out first (refund it, or move the learner to a real course).

BEGIN;

DO $remove$
DECLARE
  v_pattern constant text := 'd0000000-0000-4000-8000-%';
  v_col record;
  v_count bigint;
  v_removed bigint := 0;
  v_cleared bigint := 0;
  v_changed boolean;
  v_pass int := 0;
  v_error text;
  v_left text;
BEGIN
  -- Real money paid towards sample content.
  IF EXISTS (
    SELECT 1 FROM public.payments p
    WHERE p.status = 'success'
      AND p.student_id::text NOT LIKE v_pattern
      AND (p.course_id::text LIKE v_pattern OR p.bundle_id::text LIKE v_pattern
           OR p.cohort_id::text LIKE v_pattern OR p.coupon_id::text LIKE v_pattern)
  ) THEN
    RAISE EXCEPTION 'A real learner has paid for sample content (see public.payments where course_id, bundle_id, cohort_id or coupon_id starts with d0000000-0000-4000-8000-). Handle that payment first; nothing was removed.';
  END IF;

  -- Delete what belongs to sample rows, and clear "..._by" fields that point at a sample
  -- account. Tables depend on each other, so repeat until a pass changes nothing.
  LOOP
    v_pass := v_pass + 1;
    v_changed := false;
    v_error := NULL;
    FOR v_col IN
      SELECT c.oid::regclass AS tbl, a.attname::text AS col,
             (a.attname::text LIKE '%\_by' AND NOT a.attnotnull) AS clear_only
      FROM pg_class c
      JOIN pg_attribute a ON a.attrelid = c.oid
      WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p')
        AND a.attnum > 0 AND NOT a.attisdropped AND a.atttypid = 'uuid'::regtype
      ORDER BY c.relname, a.attnum
    LOOP
      BEGIN
        IF v_col.clear_only THEN
          EXECUTE format('UPDATE %s SET %I = NULL WHERE %I::text LIKE %L', v_col.tbl, v_col.col, v_col.col, v_pattern);
          GET DIAGNOSTICS v_count = ROW_COUNT;
          v_cleared := v_cleared + v_count;
        ELSE
          EXECUTE format('DELETE FROM %s WHERE %I::text LIKE %L', v_col.tbl, v_col.col, v_pattern);
          GET DIAGNOSTICS v_count = ROW_COUNT;
          v_removed := v_removed + v_count;
        END IF;
        IF v_count > 0 THEN
          v_changed := true;
        END IF;
      EXCEPTION WHEN OTHERS THEN
        -- Usually another table still points at these rows; a later pass gets them.
        v_error := format('%s.%s: %s', v_col.tbl, v_col.col, SQLERRM);
      END;
    END LOOP;
    EXIT WHEN NOT v_changed;
    IF v_pass >= 25 THEN
      RAISE EXCEPTION 'Sample rows could not all be removed. Last problem: %', v_error;
    END IF;
  END LOOP;

  -- Anything left over means something refused to go.
  FOR v_col IN
    SELECT c.oid::regclass AS tbl, a.attname::text AS col
    FROM pg_class c JOIN pg_attribute a ON a.attrelid = c.oid
    WHERE c.relnamespace = 'public'::regnamespace AND c.relkind IN ('r', 'p')
      AND a.attnum > 0 AND NOT a.attisdropped AND a.atttypid = 'uuid'::regtype
  LOOP
    EXECUTE format('SELECT count(*) FROM %s WHERE %I::text LIKE %L', v_col.tbl, v_col.col, v_pattern) INTO v_count;
    IF v_count > 0 THEN
      v_left := concat_ws(', ', v_left, format('%s.%s (%s)', v_col.tbl, v_col.col, v_count));
    END IF;
  END LOOP;
  IF v_left IS NOT NULL THEN
    RAISE EXCEPTION 'Sample rows remain in %. Last problem: %. Nothing was removed.', v_left, coalesce(v_error, 'none');
  END IF;

  -- Finally the sign-ins themselves (their identities go with them).
  DELETE FROM auth.users WHERE id::text LIKE v_pattern;
  GET DIAGNOSTICS v_count = ROW_COUNT;

  RAISE NOTICE 'Removed % sample rows and % sample accounts; cleared % references.', v_removed, v_count, v_cleared;
END
$remove$;

COMMIT;

SELECT 'Sample data removed' AS result;
