-- Reference data. Safe to re-run: upserts by primary key.
-- Must match src/lib/topics.ts. Templates are seeded from code by scripts/seed-templates.ts.
insert into public.topics (id, slug, name, sort_order) values
  (1,  'place-value-rounding', 'Place value and rounding', 1),
  (2,  'negative-numbers',     'Negative numbers',         2),
  (3,  'order-of-operations',  'Order of operations',      3),
  (4,  'fractions',            'Fractions',                4),
  (5,  'decimals',             'Decimals',                 5),
  (6,  'percentages',          'Percentages',              6),
  (7,  'ratio',                'Ratio',                    7),
  (8,  'algebraic-notation',   'Algebraic notation',       8),
  (9,  'simple-equations',     'Solving simple equations', 9),
  (10, 'perimeter-area',       'Perimeter and area',       10),
  (11, 'angles',               'Angles',                   11),
  (12, 'averages',             'Averages',                 12)
on conflict (id) do update
  set slug = excluded.slug, name = excluded.name, sort_order = excluded.sort_order;
