-- RED-3.1 proposal, not execution approval. Exact observed TEST baseline only.
-- Preserve the effective deployed definition, including later dynamic patches.
-- On mismatch this single transactional statement aborts; no blind retry.
DO $red31$
DECLARE
  v_oid oid := pg_catalog.to_regprocedure('public.add_recipe_comment(uuid,text)')::oid;
  v_before text;
  v_after text;
  v_body text;
  v_meta jsonb;
  v_count bigint;
  v_pattern constant text := $pattern$(raise[[:space:]]+exception[[:space:]]+'Published recipe not found'[[:space:]]+using[[:space:]]+errcode[[:space:]]*=[[:space:]]*')P0002('[[:space:]]*;)$pattern$;
  v_reverse constant text := $pattern$(raise[[:space:]]+exception[[:space:]]+'Published recipe not found'[[:space:]]+using[[:space:]]+errcode[[:space:]]*=[[:space:]]*')PT404('[[:space:]]*;)$pattern$;
BEGIN
  IF v_oid IS NULL THEN
    RAISE EXCEPTION 'RED31 STOP: exact function missing';
  END IF;
  SELECT pg_catalog.pg_get_functiondef(p.oid), p.prosrc, pg_catalog.to_jsonb(p)-'prosrc'
    INTO STRICT v_before, v_body, v_meta
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_language l ON l.oid=p.prolang
    WHERE p.oid=v_oid AND p.prokind='f' AND p.prosecdef
      AND l.lanname='plpgsql' AND p.prorettype='pg_catalog.uuid'::pg_catalog.regtype;
  IF pg_catalog.md5(v_before) IS DISTINCT FROM '4f978bcf221f78584f38cba19e6f53dd' THEN
    RAISE EXCEPTION 'RED31 STOP: effective definition digest differs';
  END IF;
  IF NOT (v_body ~* $lock$status[[:space:]]*=[[:space:]]*'published'[[:space:]]+for[[:space:]]+share$lock$) THEN
    RAISE EXCEPTION 'RED31 STOP: published parent lock differs';
  END IF;
  SELECT count(*) INTO v_count FROM pg_catalog.regexp_matches(v_before,v_pattern,'gi');
  IF v_count <> 1 OR v_before ~* v_reverse THEN
    RAISE EXCEPTION 'RED31 STOP: old guard not unique or new guard already present';
  END IF;
  SELECT count(*) INTO v_count FROM pg_catalog.regexp_matches(v_body,v_pattern,'gi');
  IF v_count <> 1 THEN
    RAISE EXCEPTION 'RED31 STOP: function body guard not unique';
  END IF;
  v_after := pg_catalog.regexp_replace(v_before,v_pattern,$replace$\1PT404\2$replace$,'i');
  IF v_after=v_before OR pg_catalog.length(v_after)<>pg_catalog.length(v_before)
     OR pg_catalog.regexp_replace(v_after,v_reverse,$replace$\1P0002\2$replace$,'i')<>v_before THEN
    RAISE EXCEPTION 'RED31 STOP: proposed change is not exact reversible token replacement';
  END IF;
  EXECUTE v_after;
  IF pg_catalog.to_regprocedure('public.add_recipe_comment(uuid,text)')::oid IS DISTINCT FROM v_oid
     OR pg_catalog.pg_get_functiondef(v_oid) IS DISTINCT FROM v_after
     OR NOT EXISTS (
       SELECT 1 FROM pg_catalog.pg_proc p
       WHERE p.oid=v_oid AND (pg_catalog.to_jsonb(p)-'prosrc')=v_meta
         AND p.prosrc=pg_catalog.regexp_replace(v_body,v_pattern,$replace$\1PT404\2$replace$,'i')
     ) THEN
    RAISE EXCEPTION 'RED31 STOP: unexpected definition or function metadata change; rollback';
  END IF;
END;
$red31$;
