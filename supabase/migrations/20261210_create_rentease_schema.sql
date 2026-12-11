create type user_role as enum ('tenant', 'landlord', 'admin');
create type account_status as enum ('active', 'suspended', 'deactivated');
create type verification_status as enum ('pending', 'verified', 'rejected');
create type property_type as enum ('room', 'apartment', 'boarding_house');
create type occupancy_type as enum ('solo', 'bedspace', 'good_for_2');
create type gender_policy as enum ('male_only', 'female_only', 'any');
create type availability_status as enum ('available', 'full', 'hidden');
create type viewing_status as enum ('pending', 'approved', 'declined', 'cancelled');

create table users (
  user_id integer generated always as identity primary key,
  first_name varchar(50) not null,
  last_name varchar(50) not null,
  email varchar(255) not null unique,
  password_hash varchar(255) not null,
  phone_number varchar(20) not null,
  role user_role not null default 'tenant',
  account_status account_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table landlord_profiles (
  profile_id integer generated always as identity primary key,
  user_id integer not null unique references users(user_id) on delete cascade,
  id_type varchar(50) not null,
  id_number varchar(255) not null,
  verification_status verification_status not null default 'pending',
  verified_at timestamptz
);

create table properties (
  property_id integer generated always as identity primary key,
  landlord_id integer not null references users(user_id) on delete restrict,
  title varchar(150) not null,
  description text,
  property_type property_type not null,
  address_line varchar(255),
  barangay varchar(100) not null,
  city varchar(100) not null,
  gender_policy gender_policy not null default 'any',
  rules text,
  availability_status availability_status not null default 'available',
  verification_status verification_status not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table property_occupancies (
  occupancy_id integer generated always as identity primary key,
  property_id integer not null references properties(property_id) on delete cascade,
  occupancy_type occupancy_type not null,
  monthly_rent numeric(10,2) not null check (monthly_rent > 0),
  available_slots integer not null check (available_slots >= 0),
  unique (property_id, occupancy_type)
);

create table property_images (
  image_id integer generated always as identity primary key,
  property_id integer not null references properties(property_id) on delete cascade,
  image_url varchar(500) not null,
  public_id varchar(255) not null,
  is_primary boolean not null default false,
  sort_order smallint not null default 0,
  uploaded_at timestamptz not null default now()
);

create unique index one_primary_image_per_property
  on property_images(property_id)
  where is_primary = true;

create table amenities (
  amenity_id integer generated always as identity primary key,
  name varchar(50) not null unique
);

create table property_amenities (
  property_id integer not null references properties(property_id) on delete cascade,
  amenity_id integer not null references amenities(amenity_id) on delete cascade,
  primary key (property_id, amenity_id)
);

create table favorites (
  tenant_id integer not null references users(user_id) on delete restrict,
  property_id integer not null references properties(property_id) on delete restrict,
  created_at timestamptz not null default now(),
  primary key (tenant_id, property_id)
);

create table viewing_requests (
  request_id integer generated always as identity primary key,
  property_id integer not null references properties(property_id) on delete restrict,
  tenant_id integer not null references users(user_id) on delete restrict,
  preferred_date date not null,
  preferred_time time not null,
  status viewing_status not null default 'pending',
  landlord_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index one_pending_request_per_tenant_property
  on viewing_requests(tenant_id, property_id)
  where status = 'pending';

create table reviews (
  review_id integer generated always as identity primary key,
  property_id integer not null references properties(property_id) on delete restrict,
  tenant_id integer not null references users(user_id) on delete restrict,
  rating integer not null check (rating between 1 and 5),
  comment varchar(1000),
  created_at timestamptz not null default now(),
  unique (tenant_id, property_id)
);

create index properties_location_idx on properties(city, barangay);
create index property_occupancies_rent_idx on property_occupancies(monthly_rent);
create index property_occupancies_property_idx on property_occupancies(property_id);
create index viewing_requests_property_idx on viewing_requests(property_id);
create index viewing_requests_tenant_idx on viewing_requests(tenant_id);
create index reviews_property_idx on reviews(property_id);
create index reviews_tenant_idx on reviews(tenant_id);

create function check_property_occupancy() returns trigger as $$
declare
  type property_type;
begin
  select p.property_type into type
  from properties p
  where p.property_id = new.property_id;

  if type = 'room' and new.occupancy_type not in ('solo', 'good_for_2') then
    raise exception 'Room listings allow solo or good_for_2 only';
  elsif type = 'apartment' and new.occupancy_type not in ('solo', 'bedspace') then
    raise exception 'Apartment listings allow solo or bedspace only';
  elsif type = 'boarding_house' and new.occupancy_type not in ('solo', 'bedspace', 'good_for_2') then
    raise exception 'Boarding house listings allow solo, bedspace, or good_for_2';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger validate_property_occupancy
before insert or update on property_occupancies
for each row execute function check_property_occupancy();

alter table users enable row level security;
alter table landlord_profiles enable row level security;
alter table properties enable row level security;
alter table property_occupancies enable row level security;
alter table property_images enable row level security;
alter table amenities enable row level security;
alter table property_amenities enable row level security;
alter table favorites enable row level security;
alter table viewing_requests enable row level security;
alter table reviews enable row level security;

grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges for role postgres in schema public
  grant all privileges on tables to service_role;
alter default privileges for role postgres in schema public
  grant all privileges on sequences to service_role;
