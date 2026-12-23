-- Public Gambia delivery-place catalogue and merchant order preferences.
alter table public.stores
  add column if not exists accepting_orders boolean not null default true;

create unique index if not exists delivery_zones_store_name_ci_uidx
  on public.delivery_zones (store_id, lower(name));

create or replace function public.seed_gambia_delivery_places_for_store()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  insert into public.delivery_zones(owner_id, store_id, name, charge, is_active)
  values
    (new.owner_id,new.id,'Banjul',0,false),
    (new.owner_id,new.id,'Serekunda',0,false),
    (new.owner_id,new.id,'Kanifing',0,false),
    (new.owner_id,new.id,'Bakau',0,false),
    (new.owner_id,new.id,'Fajara',0,false),
    (new.owner_id,new.id,'Kotu',0,false),
    (new.owner_id,new.id,'Kololi',0,false),
    (new.owner_id,new.id,'Senegambia',0,false),
    (new.owner_id,new.id,'Bijilo',0,false),
    (new.owner_id,new.id,'Brusubi',0,false),
    (new.owner_id,new.id,'Sukuta',0,false),
    (new.owner_id,new.id,'Latrikunda',0,false),
    (new.owner_id,new.id,'Lamin',0,false),
    (new.owner_id,new.id,'Abuko',0,false),
    (new.owner_id,new.id,'Yundum',0,false),
    (new.owner_id,new.id,'Old Yundum',0,false),
    (new.owner_id,new.id,'Brikama',0,false),
    (new.owner_id,new.id,'Mandinari',0,false),
    (new.owner_id,new.id,'Tujereng',0,false),
    (new.owner_id,new.id,'Sanyang',0,false),
    (new.owner_id,new.id,'Gunjur',0,false),
    (new.owner_id,new.id,'Kartong',0,false),
    (new.owner_id,new.id,'Tanji',0,false),
    (new.owner_id,new.id,'Farato',0,false),
    (new.owner_id,new.id,'Jambanjelly',0,false),
    (new.owner_id,new.id,'Banjulinding',0,false),
    (new.owner_id,new.id,'Soma',0,false),
    (new.owner_id,new.id,'Mansakonko',0,false),
    (new.owner_id,new.id,'Brikama Ba',0,false),
    (new.owner_id,new.id,'Janjanbureh (Georgetown)',0,false),
    (new.owner_id,new.id,'Kuntaur',0,false),
    (new.owner_id,new.id,'Bansang',0,false),
    (new.owner_id,new.id,'Basse',0,false),
    (new.owner_id,new.id,'Fatoto',0,false),
    (new.owner_id,new.id,'Sabi',0,false),
    (new.owner_id,new.id,'Wassu',0,false),
    (new.owner_id,new.id,'Kaur',0,false),
    (new.owner_id,new.id,'Farafenni',0,false),
    (new.owner_id,new.id,'Kerewan',0,false),
    (new.owner_id,new.id,'Barra',0,false),
    (new.owner_id,new.id,'Essau',0,false),
    (new.owner_id,new.id,'Njaba Kunda',0,false),
    (new.owner_id,new.id,'Kuntaur Wharf Town',0,false),
    (new.owner_id,new.id,'Bambali',0,false),
    (new.owner_id,new.id,'Kudang',0,false),
    (new.owner_id,new.id,'Karantaba',0,false),
    (new.owner_id,new.id,'Sankwia',0,false),
    (new.owner_id,new.id,'Kafuta',0,false),
    (new.owner_id,new.id,'Pirang',0,false),
    (new.owner_id,new.id,'Sifoe',0,false),
    (new.owner_id,new.id,'Kembujeh',0,false),
    (new.owner_id,new.id,'Gunjur Kuta',0,false),
    (new.owner_id,new.id,'Daru',0,false),
    (new.owner_id,new.id,'Jarra Soma',0,false),
    (new.owner_id,new.id,'Jarra West',0,false),
    (new.owner_id,new.id,'Jarra Central',0,false),
    (new.owner_id,new.id,'Kiang West',0,false),
    (new.owner_id,new.id,'Kiang Central',0,false),
    (new.owner_id,new.id,'Kiang East',0,false),
    (new.owner_id,new.id,'Foni Bintang',0,false),
    (new.owner_id,new.id,'Foni Bondali',0,false),
    (new.owner_id,new.id,'Foni Brefet',0,false),
    (new.owner_id,new.id,'Foni Kansala',0,false),
    (new.owner_id,new.id,'Foni Jarrol',0,false),
    (new.owner_id,new.id,'Lower Badibou',0,false),
    (new.owner_id,new.id,'Upper Badibou',0,false),
    (new.owner_id,new.id,'Central Badibou',0,false),
    (new.owner_id,new.id,'Lower Niumi',0,false),
    (new.owner_id,new.id,'Upper Niumi',0,false),
    (new.owner_id,new.id,'Jokadu',0,false),
    (new.owner_id,new.id,'Lower Saloum',0,false),
    (new.owner_id,new.id,'Upper Saloum',0,false),
    (new.owner_id,new.id,'Nianija',0,false),
    (new.owner_id,new.id,'Niani',0,false),
    (new.owner_id,new.id,'Sami',0,false),
    (new.owner_id,new.id,'Fulladu East',0,false),
    (new.owner_id,new.id,'Fulladu West',0,false),
    (new.owner_id,new.id,'Sandu',0,false),
    (new.owner_id,new.id,'Wuli East',0,false),
    (new.owner_id,new.id,'Wuli West',0,false)
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists stores_seed_gambia_delivery_places on public.stores;
create trigger stores_seed_gambia_delivery_places
  after insert on public.stores
  for each row execute function public.seed_gambia_delivery_places_for_store();

-- Seed existing stores as well. Areas start disabled so vendors must confirm
-- coverage and set a delivery fee before customers can select them.
insert into public.delivery_zones(owner_id, store_id, name, charge, is_active)
select s.owner_id, s.id, p.name, 0, false
from public.stores s
cross join (values
  ('Banjul'),('Serekunda'),('Kanifing'),('Bakau'),('Fajara'),('Kotu'),('Kololi'),
  ('Senegambia'),('Bijilo'),('Brusubi'),('Sukuta'),('Latrikunda'),('Lamin'),('Abuko'),
  ('Yundum'),('Old Yundum'),('Brikama'),('Mandinari'),('Tujereng'),('Sanyang'),('Gunjur'),
  ('Kartong'),('Tanji'),('Farato'),('Jambanjelly'),('Banjulinding'),('Soma'),('Mansakonko'),
  ('Brikama Ba'),('Janjanbureh (Georgetown)'),('Kuntaur'),('Bansang'),('Basse'),('Fatoto'),
  ('Sabi'),('Wassu'),('Kaur'),('Farafenni'),('Kerewan'),('Barra'),('Essau'),('Njaba Kunda'),
  ('Kuntaur Wharf Town'),('Bambali'),('Kudang'),('Karantaba'),('Sankwia'),('Kafuta'),('Pirang'),
  ('Sifoe'),('Kembujeh'),('Gunjur Kuta'),('Daru'),('Jarra Soma'),('Jarra West'),('Jarra Central'),
  ('Kiang West'),('Kiang Central'),('Kiang East'),('Foni Bintang'),('Foni Bondali'),('Foni Brefet'),
  ('Foni Kansala'),('Foni Jarrol'),('Lower Badibou'),('Upper Badibou'),('Central Badibou'),
  ('Lower Niumi'),('Upper Niumi'),('Jokadu'),('Lower Saloum'),('Upper Saloum'),('Nianija'),
  ('Niani'),('Sami'),('Fulladu East'),('Fulladu West'),('Sandu'),('Wuli East'),('Wuli West')
) as p(name)
on conflict do nothing;
