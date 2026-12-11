CREATE FUNCTION public.get_public_home_recipe_selection()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $function$
WITH published AS MATERIALIZED (
    SELECT r.id,r.featured,r.published_at FROM public.recipes r WHERE r.status='published'
), featured_ids AS MATERIALIZED (
    SELECT p.* FROM published p WHERE p.featured=true
    ORDER BY p.published_at DESC NULLS FIRST,p.id ASC LIMIT 3
), latest_ids AS MATERIALIZED (
    SELECT p.* FROM published p WHERE NOT EXISTS (SELECT 1 FROM featured_ids f WHERE f.id=p.id)
    ORDER BY coalesce(date_trunc('milliseconds',p.published_at),'epoch'::timestamptz) DESC,
        p.featured DESC,p.published_at DESC NULLS FIRST,p.id ASC LIMIT 3
), selected AS (
    SELECT r.id,r.title,r.slug,r.short_description,r.image_path,r.difficulty,r.base_servings,
        r.preparation_minutes,r.elaboration_minutes,r.featured,r.published_at
    FROM public.recipes r WHERE r.status='published'
        AND (EXISTS (SELECT 1 FROM featured_ids f WHERE f.id=r.id)
          OR EXISTS (SELECT 1 FROM latest_ids l WHERE l.id=r.id))
)
SELECT jsonb_build_object(
    'total',(SELECT count(*) FROM published),
    'featured',coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY f.published_at DESC NULLS FIRST,f.id ASC)
        FROM featured_ids f JOIN selected s ON s.id=f.id),'[]'::jsonb),
    'latest',coalesce((SELECT jsonb_agg(to_jsonb(s) ORDER BY
        coalesce(date_trunc('milliseconds',l.published_at),'epoch'::timestamptz) DESC,
        l.featured DESC,l.published_at DESC NULLS FIRST,l.id ASC)
        FROM latest_ids l JOIN selected s ON s.id=l.id),'[]'::jsonb)
);
$function$;

CREATE FUNCTION public.get_public_category_summaries()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $function$
WITH counts AS (
    SELECT rc.category_id,count(*) AS recipe_count FROM public.recipe_categories rc
    JOIN public.recipes r ON r.id=rc.recipe_id WHERE r.status='published' GROUP BY rc.category_id
), summaries AS (
    SELECT c.id,c.name,c.slug,coalesce(counts.recipe_count,0) AS recipe_count
    FROM public.categories c LEFT JOIN counts ON counts.category_id=c.id
)
SELECT coalesce(jsonb_agg(to_jsonb(s) ORDER BY s.name ASC,s.id ASC),'[]'::jsonb) FROM summaries s;
$function$;

CREATE FUNCTION public.get_related_published_recipes(p_recipe_id uuid,p_limit integer)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY INVOKER SET search_path = ''
AS $function$
DECLARE v_result jsonb;
BEGIN
    IF p_recipe_id IS NULL OR p_limit IS NULL OR p_limit<1 OR p_limit>24 THEN
        RAISE EXCEPTION 'Invalid related recipe arguments' USING ERRCODE='22023';
    END IF;
    WITH current_recipe AS MATERIALIZED (
        SELECT r.id,rt.id AS recipe_type_id FROM public.recipes r
        LEFT JOIN public.recipe_types rt ON rt.id=r.recipe_type_id
        WHERE r.id=p_recipe_id AND r.status='published'
    ), category_scores AS (
        SELECT candidate.recipe_id,count(DISTINCT candidate.category_id)*2 AS score
        FROM public.recipe_categories candidate JOIN public.recipe_categories original ON original.category_id=candidate.category_id
        JOIN public.categories visible ON visible.id=original.category_id
        WHERE original.recipe_id=p_recipe_id GROUP BY candidate.recipe_id
    ), tag_scores AS (
        SELECT candidate.recipe_id,count(DISTINCT candidate.tag_id) AS score
        FROM public.recipe_tags candidate JOIN public.recipe_tags original ON original.tag_id=candidate.tag_id
        JOIN public.tags visible ON visible.id=original.tag_id
        WHERE original.recipe_id=p_recipe_id GROUP BY candidate.recipe_id
    ), scored AS MATERIALIZED (
        SELECT r.id,r.featured,r.published_at,
            CASE WHEN c.recipe_type_id IS NOT NULL AND c.recipe_type_id=r.recipe_type_id THEN 3 ELSE 0 END
            +coalesce(cs.score,0)+coalesce(ts.score,0) AS score
        FROM public.recipes r CROSS JOIN current_recipe c
        LEFT JOIN category_scores cs ON cs.recipe_id=r.id LEFT JOIN tag_scores ts ON ts.recipe_id=r.id
        WHERE r.status='published' AND r.id<>p_recipe_id
    ), selected AS MATERIALIZED (
        SELECT * FROM scored ORDER BY score DESC,featured DESC,
            coalesce(date_trunc('milliseconds',published_at),'epoch'::timestamptz) DESC,
            published_at DESC NULLS FIRST,id ASC LIMIT p_limit
    )
    SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id',r.id,'title',r.title,'slug',r.slug,'short_description',r.short_description,
        'image_path',r.image_path,'difficulty',r.difficulty,'base_servings',r.base_servings,
        'preparation_minutes',r.preparation_minutes,'elaboration_minutes',r.elaboration_minutes,
        'featured',r.featured,'published_at',r.published_at
    ) ORDER BY s.score DESC,s.featured DESC,
        coalesce(date_trunc('milliseconds',s.published_at),'epoch'::timestamptz) DESC,
        s.published_at DESC NULLS FIRST,s.id ASC),'[]'::jsonb) INTO v_result
    FROM selected s JOIN public.recipes r ON r.id=s.id WHERE r.status='published';
    RETURN v_result;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_public_home_recipe_selection() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_public_home_recipe_selection() TO anon,authenticated;
REVOKE ALL ON FUNCTION public.get_public_category_summaries() FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_public_category_summaries() TO anon,authenticated;
REVOKE ALL ON FUNCTION public.get_related_published_recipes(uuid,integer) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.get_related_published_recipes(uuid,integer) TO anon,authenticated;
