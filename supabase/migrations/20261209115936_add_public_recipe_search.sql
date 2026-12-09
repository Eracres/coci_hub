
-- CociHub Phase 15.09
-- Public recipe search and bounded pagination.
-- Additive migration. Existing RLS policies are unchanged.
-- No data modifications.

CREATE COLLATION public.cocihub_recipe_search_es_primary (
    provider = icu,
    locale = 'es-u-ks-level1',
    deterministic = false
);

CREATE FUNCTION public.normalize_public_recipe_search_text(
    p_value text
)
RETURNS text
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $normalize$
    SELECT btrim(
        lower(
            translate(
                normalize(
                    coalesce(p_value, ''),
                    NFD
                ),
                $diacritics$^`¨¯´·¸ʰʱʲʳʴʵʶʷʸʹʺʻʼʽʾʿˀˁ˂˃˄˅ˆˇˈˉˊˋˌˍˎˏːˑ˒˓˔˕˖˗˘˙˚˛˜˝˞˟ˠˡˢˣˤ˥˦˧˨˩˪˫ˬ˭ˮ˯˰˱˲˳˴˵˶˷˸˹˺˻˼˽˾˿̴̵̶̷̸̡̢̧̨̛̖̗̘̙̜̝̞̟̠̣̤̥̦̩̪̫̬̭̮̯̰̱̲̳̹̺̻̼͇͈͉͍͎͓͔͕͖̀́̂̃̄̅̆̇̈̉̊̋̌̍̎̏̐̑̒̓̔̽̾̿̀́͂̓̈́͆͊͋͌͐͑͒͗̕̚͟͢͝͞͠͡ͅʹ͵ͺ΄΅҃҄҅҆҇ՙְֱֲֳִֵֶַָׇֹֺֻּֽֿׁׂًٌٍَُِّْ֑֖֛֢֣֤֥֦֧֪ׅ֚֭֮֒֓֔֕֗֘֙֜֝֞֟֠֡֨֩֫֬֯ׄٗ٘۟۠ۥۦ۪ܱܴܷܸܹܻܼܾ݂݄݆݈۫۬ܰܲܳܵܶܺܽܿ݀݁݃݅݇݉݊ަާިީުޫެޭޮޯް߲߫߬߭߮߯߰߱߳ߴߵ࢙࢚࢛࠘࠙࢘࢜࢝࢞࢟ࣉ़्ࣰࣱࣲ࣏࣐࣑࣒ࣣࣦࣩ࣭࣮࣯ࣶࣹࣺ॒࣊࣋࣌࣍࣎ࣤࣥࣧࣨ࣪࣫࣬ࣳࣴࣵࣷࣸࣻࣼࣽࣾ॑॓॔ॱ়਼઼্੍્૽૾૿଼୍୕఼಼்్್഻഼്්ฺ็่้๊๋์๎຺່້໊໋໌༹༘༙༵༷༾༿့྄္်࿆ྂྃ྆྇ၣၤၩၪၫၬၭႇႈႉႊႋႌႍႏႚႛ᜔᜕᜴፝፞፟៉៊់៌៍៎៏័៑្៓᩠᤻᩿᪵᪶᪷᪸᪹᪺᪽᤹៝᤺᩵᩶᩷᩸᩹᩺᩻᩼᪰᪱᪲᪳᪴᪻᪼᪾᫃᫄᫊᫁᫂᫅᫆᫇᫈᫉᫋᫏᫐᫑᫒᫓᫔᫕᫖᫗᫘᫙᫚᫛᫜᫝᫠᫡᫢᫣᫤᫥᫦᫧᫨᫩᫪᫫᬴᯦᭄᮪᮫᯲᯳᭬᭫᭭᭮᭯᭰᭱᭲᭳ᰶ᰷ᱸᱹᱺᱻᱼᱽ᳐᳑᳒᳓᳔᳕᳖᳗᳘᳙᳜᳝᳞᳟᳚᳛᳠᳡᳢᳣᳤᳥᳦᳧᳨᳭᳴᳷᳸᳹ᴬᴭᴮᴯᴰᴱᴲᴳᴴᴵᴶᴷᴸᴹᴺᴻᴼᴽᴾᴿᵀᵁᵂᵃᵄᵅᵆᵇᵈᵉᵊᵋᵌᵍᵎᵏᵐᵑᵒᵓᵔᵕᵖᵗᵘᵙᵚᵛᵜᵝᵞᵟᵠᵡᵢᵣᵤᵥᵦᵧᵨᵩᵪᶛᶜᶝᶞᶟᶠᶡᶢᶣᶤᶥᶦᶧᶨᶩᶪᶫᶬᶭᶮᶯᶰᶱᶲᶳᶴᶵᶶᶷᶸᶹᶺᶻᶼᶽᶾ᷎᷺᷊᷏᷹᷽᷿᷷᷸᷄᷅᷆᷇᷈᷉᷋᷌᷵᷻᷾᷶᷼᷍᾽᾿῀῁῍῎῏῝῞῟῭΅`´῾⳯⳰⳱ⸯ゙゚〪〭〮〯〫〬゛゜ー꙯꙼꙽ꙿꚜꚝ꛰꛱꜀꜁꜂꜃꜄꜅꜆꜇꜈꜉꜊꜋꜌꜍꜎꜏꜐꜑꜒꜓꜔꜕꜖ꜗꜘꜙꜚꜛꜜꜝꜞꜟ꜠꜡ꞈ꞉꞊꟱ꟸꟹ꠆꠬꣄꤫꤬꤭꣠꣡꣢꣣꣤꣥꣦꣧꣨꣩꣪꣫꣬꣭꣮꣯꣰꣱꤮꦳꥓꧀ꧥꩻꩼꩽ꪿ꫀ꫁ꫂ꫶꭛ꭜꭝꭞꭟꭩ꭪꭫꯬꯭ﬞ︧︨︩︪︫︬︭︠︡︢︣︤︥︦︮︯＾｀ｰﾞﾟ￣𐋠𐞀𐞁𐞂𐞃𐞄𐞅𐞇𐞈𐞉𐞊𐞋𐞌𐞍𐞎𐞏𐞐𐞑𐞒𐞓𐞔𐞕𐞖𐞗𐞘𐞙𐞚𐞛𐞜𐞝𐞞𐞟𐞠𐞡𐞢𐞣𐞤𐞥𐞦𐞧𐞨𐞩𐞪𐞫𐞬𐞭𐞮𐞯𐞰𐞲𐞳𐞴𐞵𐞶𐞷𐞸𐞹𐞺𐨹𐨿𐨺𐫦𐨸𐫥𐴢𐴣𐴤𐴥𐴦𐴧𐵎𐵩𐵪𐵫𐵬𐵭𐻺𑂺𑅳𑇊𑁆𑁰𑂹𑄳𑄴𑇀𐻽𐻾𐻿𐽆𐽇𐽋𐽍𐽎𐽏𐽐𐾃𐾅𐽈𐽉𐽊𐽌𐾂𐾄𑇋𑇌𑈶𑋩𑌻𑌼𑈵𑋪𑍍𑏎𑏏𑏐𑍦𑍧𑍨𑍩𑍪𑍫𑍬𑍰𑍱𑍲𑍳𑍴𑏒𑏓𑏡𑏢𑑆𑓃𑗀𑚷𑠺𑥃𑵂𑑂𑓂𑖿𑘿𑚶𑜫𑠹𑤽𑤾𑧠𑨴𑩇𑪙𑰿𑵄𑵅𑶗𑷙𑽁𑽂𑽚𓑇𓑈𓑉𓑊𓑋𓑌𓑍𓑎𓑏𓑐𓑑𓑒𓑓𓑔𓑕𖫰𖫱𖫲𖫳𖫴𖄯𖬰𖬱𖬲𖬳𖬴𖬵𖬶𖵫𖵬𖾏𖾐𖾑𖾒𖾓𖾔𖾕𖾖𖾗𖾘𖾙𖾚𖾛𖾜𖾝𖾞𖾟𖿰𖿱𚿰𚿱𚿲𚿳𚿵𚿶𚿷𚿸𚿹𚿺𚿻𚿽𚿾𜼀𜼁𜼂𜼃𜼄𜼅𜼆𜼇𜼈𜼉𜼊𜼋𜼌𜼍𜼎𜼏𜼐𜼑𜼒𜼓𜼔𜼕𜼖𜼗𜼘𜼙𜼚𜼛𜼜𜼝𜼞𜼟𜼠𜼡𜼢𜼣𜼤𜼥𜼦𜼧𜼨𜼩𜼪𜼫𜼬𜼭𜼰𜼱𜼲𜼳𜼴𜼵𜼶𜼷𜼸𜼹𜼺𜼻𜼼𜼽𜼾𜼿𜽀𜽁𜽂𜽃𜽄𜽅𜽆𝅧𝅨𝅩𝅮𝅯𝅰𝅱𝅲𝅻𝅼𝅽𝅾𝅿𝆀𝆁𝆂𝆊𝆋𝅭𝆅𝆆𝆇𝆈𝆉𝆪𝆫𝆬𝆭𞀰𞀱𞀲𞀳𞀴𞀵𞀶𞀷𞀸𞀹𞀺𞀻𞀼𞀽𞀾𞀿𞁀𞁁𞁂𞁃𞁄𞁅𞁆𞁇𞁈𞁉𞁊𞁋𞁌𞁍𞁎𞁏𞁐𞁑𞁒𞁓𞁔𞁕𞁖𞁗𞁘𞁙𞁚𞁛𞁜𞁝𞁞𞁟𞁠𞁡𞁢𞁣𞁤𞁥𞁦𞁧𞁨𞁩𞁪𞁫𞁬𞁭𞥊𞗯𞣐𞣑𞣒𞣓𞣔𞣕𞣖𞄰𞄱𞄲𞄳𞄴𞄵𞄶𞊮𞋬𞋭𞋮𞋯𞗮𞥄𞥅𞥆𞥈𞥉$diacritics$,
                ''
            ) COLLATE pg_catalog."es-x-icu"
        ),
        $whitespace$	
                  　﻿$whitespace$
    );
$normalize$;

REVOKE ALL
ON FUNCTION public.normalize_public_recipe_search_text(text)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.normalize_public_recipe_search_text(text)
TO anon, authenticated;


CREATE FUNCTION public.search_published_recipes(
    p_search text,
    p_category text,
    p_recipe_type text,
    p_difficulty text,
    p_tag text,
    p_order text,
    p_page_size integer,
    p_page_offset integer
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $search$
DECLARE
    v_search text;
    v_result jsonb;
BEGIN

    IF p_search IS NULL
       OR p_category IS NULL
       OR p_recipe_type IS NULL
       OR p_difficulty IS NULL
       OR p_tag IS NULL
       OR p_order IS NULL
       OR p_page_size IS NULL
       OR p_page_offset IS NULL
    THEN
        RAISE EXCEPTION 'Search arguments must not be null'
            USING ERRCODE = '22023';
    END IF;

    IF p_page_size < 1 OR p_page_size > 100 THEN
        RAISE EXCEPTION 'Invalid search page size'
            USING ERRCODE = '22023';
    END IF;

    IF p_page_offset < 0 THEN
        RAISE EXCEPTION 'Invalid search offset'
            USING ERRCODE = '22023';
    END IF;

    IF p_order NOT IN (
        'featured',
        'newest',
        'oldest',
        'title-asc',
        'title-desc',
        'time-asc',
        'time-desc'
    ) THEN
        RAISE EXCEPTION 'Invalid recipe ordering'
            USING ERRCODE = '22023';
    END IF;

    IF p_difficulty NOT IN (
        '',
        'easy',
        'medium',
        'hard'
    ) THEN
        RAISE EXCEPTION 'Invalid recipe difficulty'
            USING ERRCODE = '22023';
    END IF;

    IF char_length(p_search) > 512
       OR char_length(p_category) > 160
       OR char_length(p_recipe_type) > 160
       OR char_length(p_tag) > 160
    THEN
        RAISE EXCEPTION 'Search argument is too long'
            USING ERRCODE = '22023';
    END IF;

    v_search :=
        public.normalize_public_recipe_search_text(
            p_search
        );

    WITH matched AS MATERIALIZED (

        SELECT
            r.id,
            r.title::text AS title,
            r.featured,
            r.published_at,

            (
                coalesce(r.preparation_minutes, 0)
                + coalesce(r.elaboration_minutes, 0)
            ) AS total_minutes

        FROM public.recipes r

        WHERE r.status = 'published'

        AND (
            v_search = ''
            OR strpos(
                public.normalize_public_recipe_search_text(
                    coalesce(r.title, '')
                    || ' '
                    || coalesce(r.short_description, '')
                ) COLLATE pg_catalog."C",
                v_search COLLATE pg_catalog."C"
            ) > 0
        )

        AND (
            p_difficulty = ''
            OR r.difficulty::text = p_difficulty
        )

        AND (
            p_recipe_type = ''
            OR EXISTS (
                SELECT 1
                FROM public.recipe_types rt
                WHERE rt.id = r.recipe_type_id
                AND rt.slug = p_recipe_type
            )
        )

        AND (
            p_category = ''
            OR EXISTS (
                SELECT 1
                FROM public.recipe_categories rc
                JOIN public.categories c
                    ON c.id = rc.category_id
                WHERE rc.recipe_id = r.id
                AND c.slug = p_category
            )
        )

        AND (
            p_tag = ''
            OR EXISTS (
                SELECT 1
                FROM public.recipe_tags rtag
                JOIN public.tags t
                    ON t.id = rtag.tag_id
                WHERE rtag.recipe_id = r.id
                AND t.slug = p_tag
            )
        )

    ),

    page_ids AS MATERIALIZED (

        SELECT m.*

        FROM matched m

        ORDER BY 
        case
            when p_order = 'newest'
            then 
        coalesce(
            date_trunc(
                'milliseconds',
                m.published_at
            ),
            'epoch'::timestamptz
        )
    
        end desc,

        case
            when p_order = 'oldest'
            then 
        coalesce(
            date_trunc(
                'milliseconds',
                m.published_at
            ),
            'epoch'::timestamptz
        )
    
        end asc,

        (
            case
                when p_order = 'title-asc'
                then m.title
            end
        ) collate public.cocihub_recipe_search_es_primary asc,

        (
            case
                when p_order = 'title-desc'
                then m.title
            end
        ) collate public.cocihub_recipe_search_es_primary desc,

        case
            when p_order = 'time-asc'
            then m.total_minutes
        end asc,

        case
            when p_order = 'time-desc'
            then m.total_minutes
        end desc,

        case
            when p_order = 'featured'
            then m.featured
        end desc,

        case
            when p_order = 'featured'
            then 
        coalesce(
            date_trunc(
                'milliseconds',
                m.published_at
            ),
            'epoch'::timestamptz
        )
    
        end desc,

        m.featured desc,
        m.published_at desc nulls first,
        m.id asc
    

        LIMIT p_page_size
        OFFSET p_page_offset

    )

    SELECT jsonb_build_object(

        'total', (
            SELECT count(*)
            FROM matched
        ),

        'recipes', coalesce(

            (
                SELECT jsonb_agg(
                    jsonb_build_object(
        'id', r.id,
        'title', r.title,
        'slug', r.slug,
        'short_description', r.short_description,
        'image_path', r.image_path,
        'difficulty', r.difficulty,
        'base_servings', r.base_servings,
        'preparation_minutes', r.preparation_minutes,
        'elaboration_minutes', r.elaboration_minutes,
        'featured', r.featured,
        'published_at', r.published_at
    )
                    ORDER BY 
        case
            when p_order = 'newest'
            then 
        coalesce(
            date_trunc(
                'milliseconds',
                p.published_at
            ),
            'epoch'::timestamptz
        )
    
        end desc,

        case
            when p_order = 'oldest'
            then 
        coalesce(
            date_trunc(
                'milliseconds',
                p.published_at
            ),
            'epoch'::timestamptz
        )
    
        end asc,

        (
            case
                when p_order = 'title-asc'
                then p.title
            end
        ) collate public.cocihub_recipe_search_es_primary asc,

        (
            case
                when p_order = 'title-desc'
                then p.title
            end
        ) collate public.cocihub_recipe_search_es_primary desc,

        case
            when p_order = 'time-asc'
            then p.total_minutes
        end asc,

        case
            when p_order = 'time-desc'
            then p.total_minutes
        end desc,

        case
            when p_order = 'featured'
            then p.featured
        end desc,

        case
            when p_order = 'featured'
            then 
        coalesce(
            date_trunc(
                'milliseconds',
                p.published_at
            ),
            'epoch'::timestamptz
        )
    
        end desc,

        p.featured desc,
        p.published_at desc nulls first,
        p.id asc
    
                )

                FROM page_ids p

                JOIN public.recipes r
                    ON r.id = p.id

                WHERE r.status = 'published'
            ),

            '[]'::jsonb

        )

    )

    INTO v_result;

    RETURN v_result;

END;
$search$;

REVOKE ALL
ON FUNCTION public.search_published_recipes(
    text, text, text, text,
    text, text, integer, integer
)
FROM PUBLIC, anon, authenticated, service_role;

GRANT EXECUTE
ON FUNCTION public.search_published_recipes(
    text, text, text, text,
    text, text, integer, integer
)
TO anon, authenticated;
