create extension if not exists pgcrypto;

create table if not exists public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  start_date date not null,
  end_date date not null,
  note text,
  created_at timestamptz not null default now(),
  constraint blocked_dates_valid_range check (start_date <= end_date)
);

create index if not exists blocked_dates_range_idx
  on public.blocked_dates (start_date, end_date);

create table if not exists public.booking_requests (
  id uuid primary key default gen_random_uuid(),
  arrival_date date not null,
  departure_date date not null,
  name text not null,
  first_name text,
  last_name text,
  country text,
  phone text not null,
  email text not null,
  guests integer not null,
  message text,
  status text not null default 'new',
  source text not null default 'website',
  user_agent text,
  created_at timestamptz not null default now(),
  constraint booking_requests_valid_range check (arrival_date <= departure_date),
  constraint booking_requests_valid_guests check (guests between 1 and 10)
);

alter table public.blocked_dates enable row level security;
alter table public.booking_requests add column if not exists first_name text;
alter table public.booking_requests add column if not exists last_name text;
alter table public.booking_requests add column if not exists country text;
alter table public.booking_requests enable row level security;

create index if not exists booking_requests_arrival_date_idx on public.booking_requests (arrival_date);
create index if not exists booking_requests_created_at_idx on public.booking_requests (created_at desc);

create table if not exists public.content_blocks (
  key text primary key,
  page text not null,
  label text not null,
  kind text not null default 'textarea' check (kind in ('text', 'textarea', 'list')),
  value text not null default '',
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists content_blocks_page_sort_idx on public.content_blocks (page, sort_order);

alter table public.content_blocks enable row level security;

grant select, insert, update, delete on public.blocked_dates to service_role;
grant select, insert, update, delete on public.booking_requests to service_role;
grant select, insert, update, delete on public.content_blocks to service_role;

insert into public.content_blocks (key, page, label, kind, value, sort_order) values
  ('site.brand', 'site', 'Brand name', 'text', 'Tremezzo', 1),
  ('nav.home', 'nav', 'Home nav label', 'text', 'Home', 10),
  ('nav.gallery', 'nav', 'Gallery nav label', 'text', 'Gallery', 20),
  ('nav.rates', 'nav', 'Bookings nav label', 'text', 'Bookings', 30),
  ('nav.contact', 'nav', 'Contact nav label', 'text', 'Contact', 40),
  ('nav.book', 'nav', 'Book button label', 'text', 'Book', 50),
  ('footer.brand', 'footer', 'Footer brand', 'text', 'Tremezzo Plett', 10),
  ('footer.backToTop', 'footer', 'Back to top link', 'text', 'Back to top', 20),
  ('home.hero.eyebrow', 'home', 'Hero eyebrow', 'text', 'Welcome to', 1),
  ('home.hero.title', 'home', 'Hero title', 'text', 'Tremezzo', 2),
  ('home.hero.place', 'home', 'Hero place', 'text', 'Plettenberg Bay', 3),
  ('home.hero.button', 'home', 'Hero button', 'text', 'Rates & bookings', 4),
  ('home.intro.kicker', 'home', 'Intro kicker', 'text', 'Garden Route coastal living', 10),
  ('home.intro.heading', 'home', 'Intro heading', 'text', 'Your seaside escape in Plettenberg Bay', 20),
  ('home.intro.body', 'home', 'Intro body', 'textarea', 'Welcome to Tremezzo Villa, a spacious beachfront home in the heart of Central Beach. This recently renovated 735mÂ² retreat offers direct beach access, sweeping sea views, generous living areas and refined comfort for relaxed family holidays.', 30),
  ('home.rest.heading', 'home', 'Rest section heading', 'text', 'A home designed for rest, beauty & togetherness', 40),
  ('home.rest.body', 'home', 'Rest section body', 'textarea', 'Tremezzo sleeps up to 10 guests across five stylish en-suite bedrooms, with king-size beds or twin singles. The home includes two fully equipped kitchens, open-plan living and dining spaces, indoor and outdoor fireplaces, a games room, Wi-Fi, DSTV, gas braai and backup inverter power.', 50),
  ('home.amenities.kicker', 'home', 'Amenities heading', 'text', 'At Tremezzo Plett, you can enjoy...', 60),
  ('home.amenities.list', 'home', 'Amenities list', 'list', 'Direct beach access to a beautiful cove
Five en-suite bedrooms with king-size beds or twin singles
Sea-facing main bedroom with enclosed glass patio
Two fully equipped kitchens, full laundry facilities and thoughtful starter kits
Generous open-plan living and dining areas with indoor and outdoor fireplaces
Rooftop deck and beach-facing outdoor deck
Swimming pool with a view, sun terrace, picnic spots and games room
Wi-Fi, DSTV, gas braai and inverter battery back-up power
A fully secured property
A staff-accommodation suite for a nanny or chef', 70),
  ('home.photo.1.caption', 'home', 'Pool photo caption', 'textarea', 'Enjoy a splash in the private pool after a hot day at the beach.', 75),
  ('home.photo.2.caption', 'home', 'Ocean view photo caption', 'textarea', 'Sweeping ocean and mountain views from above Central Beach.', 76),
  ('home.location.heading', 'home', 'Location heading', 'text', 'Situated on the most desired stretch of Central Beach', 80),
  ('home.location.body', 'home', 'Location body', 'textarea', 'Tremezzo Plett offers unrivalled access to Central Beach, with sweeping views of the Indian Ocean and Outeniqua Mountains. Walk out the door and onto the sand, then explore coastal paths, nature, restaurants and the best of Plettenberg Bay from your doorstep.', 90),
  ('home.location.button.photos', 'home', 'Location photos button', 'text', 'View more photos', 91),
  ('home.location.button.reserve', 'home', 'Location reservation button', 'text', 'Make a reservation', 92),
  ('home.location.button.instagram', 'home', 'Location Instagram button', 'text', 'Follow on Instagram', 93),
  ('home.reviews.heading', 'home', 'Reviews heading', 'text', 'What Booking.com guests say', 100),
  ('home.review.1.text', 'home', 'Review 1 text', 'textarea', 'Loved the superb position close to the beach, restaurants and shops, with the space and amenities needed for a great holiday.', 110),
  ('home.review.1.cite', 'home', 'Review 1 guest and country', 'text', 'Monika, Switzerland', 120),
  ('home.review.2.text', 'home', 'Review 2 text', 'textarea', 'Had a wonderful stay and found the managing agents helpful, attentive and easy to deal with.', 130),
  ('home.review.2.cite', 'home', 'Review 2 guest and country', 'text', 'Bruce, South Africa', 140),
  ('home.review.3.text', 'home', 'Review 3 text', 'textarea', 'Described the home as beautiful, thoughtfully prepared and perfectly located for a family holiday.', 150),
  ('home.review.3.cite', 'home', 'Review 3 guest and country', 'text', 'Tamlyn, Switzerland', 160),
  ('home.review.4.text', 'home', 'Review 4 text', 'textarea', 'Appreciated the large rooms, multiple sitting areas, well-stocked kitchen and family-friendly facilities.', 170),
  ('home.review.4.cite', 'home', 'Review 4 guest and country', 'text', 'Marguerite, Canada', 180),
  ('home.review.5.text', 'home', 'Review 5 text', 'textarea', 'Highlighted the direct position on Wedge Beach, private beach path, secure parking and helpful hosts.', 190),
  ('home.review.5.cite', 'home', 'Review 5 guest and country', 'text', 'Simon, South Africa', 200),
  ('rates.intro.heading', 'rates', 'Rates intro heading', 'text', 'Our rates per season', 300),
  ('rates.intro.body', 'rates', 'Rates intro body', 'textarea', 'The price may vary according to length of stay. Tremezzo Villa is a non-smoking property, quiet hours run from 22:00 to 07:00, and pets are welcome on request.', 310),
  ('rates.hero.eyebrow', 'rates', 'Rates hero eyebrow', 'text', 'Tremezzo', 311),
  ('rates.hero.title', 'rates', 'Rates hero title', 'text', 'Rates & bookings', 312),
  ('rates.hero.place', 'rates', 'Rates hero place', 'text', 'Plettenberg Bay', 313),
  ('rates.booking.kicker', 'rates', 'Booking panel kicker', 'text', 'Ready to make Tremezzo yours?', 320),
  ('rates.booking.heading', 'rates', 'Booking panel heading', 'text', 'We would love to host you.', 330),
  ('rates.booking.body', 'rates', 'Booking panel body', 'textarea', 'Please reach out via WhatsApp or email to enquire about available dates and make a booking. The home accommodates up to 10 guests across five en-suite bedrooms, with direct beach access, sea views, two kitchens, spacious living areas and backup power.', 340),
  ('rates.availability.heading', 'rates', 'Availability heading', 'text', 'Availability', 345),
  ('rates.legend.available', 'rates', 'Calendar available label', 'text', 'Available', 346),
  ('rates.legend.selected', 'rates', 'Calendar selected label', 'text', 'Selected', 347),
  ('rates.legend.unavailable', 'rates', 'Calendar unavailable label', 'text', 'Unavailable', 348),
  ('rates.low.season', 'ratesCards', 'Low season label', 'text', 'Low season', 360),
  ('rates.low.title', 'ratesCards', 'Low season title', 'text', 'Autumn / winter', 370),
  ('rates.low.dates', 'ratesCards', 'Low season dates', 'textarea', '1 May to 7 September', 380),
  ('rates.low.price', 'ratesCards', 'Low season price', 'text', 'R7 500', 390),
  ('rates.low.unit', 'ratesCards', 'Low season unit', 'text', 'per night*', 400),
  ('rates.mid.season', 'ratesCards', 'Mid season label', 'text', 'Mid season', 410),
  ('rates.mid.title', 'ratesCards', 'Mid season title', 'text', 'Spring / summer', 420),
  ('rates.mid.dates', 'ratesCards', 'Mid season dates', 'textarea', '8 September to 7 December
8 January to 31 April', 430),
  ('rates.mid.price', 'ratesCards', 'Mid season price', 'text', 'R14 000', 440),
  ('rates.mid.unit', 'ratesCards', 'Mid season unit', 'text', 'per night*', 450),
  ('rates.peak.season', 'ratesCards', 'Peak season label', 'text', 'Peak season', 460),
  ('rates.peak.title', 'ratesCards', 'Peak season title', 'text', 'Summer', 470),
  ('rates.peak.dates', 'ratesCards', 'Peak season dates', 'textarea', '8 December to 7 January', 480),
  ('rates.peak.price', 'ratesCards', 'Peak season price', 'text', 'R22 500', 490),
  ('rates.peak.unit', 'ratesCards', 'Peak season unit', 'text', 'per night', 500),
  ('rates.note', 'ratesCards', 'Rates note', 'text', '*Rates can vary according to length of stay.', 510),
  ('rates.enquiry.heading', 'rates', 'Enquiry heading', 'text', 'Request your dates', 520),
  ('rates.enquiry.body', 'rates', 'Enquiry instructions', 'textarea', 'Select your preferred arrival and departure dates, then send your details. This is an enquiry, not an instant confirmed booking. The host will respond within 24 hours.', 530),
  ('booking.form.arrival', 'booking', 'Arrival field label', 'text', 'Arrival', 10),
  ('booking.form.departure', 'booking', 'Departure field label', 'text', 'Departure', 20),
  ('booking.form.firstName', 'booking', 'First name field label', 'text', 'First name', 30),
  ('booking.form.lastName', 'booking', 'Surname field label', 'text', 'Surname', 31),
  ('booking.form.country', 'booking', 'Country field label', 'text', 'Country', 32),
  ('booking.form.phone', 'booking', 'Phone field label', 'text', 'Phone', 40),
  ('booking.form.email', 'booking', 'Email field label', 'text', 'Email', 50),
  ('booking.form.guests', 'booking', 'Guests field label', 'text', 'Guests', 60),
  ('booking.form.message', 'booking', 'Message field label', 'text', 'Message', 70),
  ('booking.form.messagePlaceholder', 'booking', 'Message placeholder', 'textarea', 'Tell us anything useful about your stay.', 80),
  ('booking.form.submit', 'booking', 'Submit button', 'text', 'Send request', 90),
  ('gallery.hero.eyebrow', 'gallery', 'Gallery hero eyebrow', 'text', 'Tremezzo', 390),
  ('gallery.hero.title', 'gallery', 'Gallery hero title', 'text', 'Photo gallery', 391),
  ('gallery.hero.place', 'gallery', 'Gallery hero place', 'text', 'Plettenberg Bay', 392),
  ('gallery.heading', 'gallery', 'Gallery heading', 'text', 'Spaces for slow mornings, beach days and long summer evenings', 400),
  ('gallery.button.reserve', 'gallery', 'Gallery reservation button', 'text', 'Make a reservation', 405),
  ('gallery.caption.1', 'gallery', 'Gallery caption 1', 'text', 'Ocean-facing terrace', 410),
  ('gallery.caption.2', 'gallery', 'Gallery caption 2', 'text', 'Balcony views', 420),
  ('gallery.caption.3', 'gallery', 'Gallery caption 3', 'text', 'En-suite bedroom', 430),
  ('gallery.caption.4', 'gallery', 'Gallery caption 4', 'text', 'En-suite bathroom', 440),
  ('gallery.caption.5', 'gallery', 'Gallery caption 5', 'text', 'Direct beach access', 450),
  ('gallery.caption.6', 'gallery', 'Gallery caption 6', 'text', 'Private pool', 460),
  ('gallery.caption.7', 'gallery', 'Gallery caption 7', 'text', 'Comfortable bedrooms', 470),
  ('gallery.caption.8', 'gallery', 'Gallery caption 8', 'text', 'Bath and shower suites', 480),
  ('gallery.caption.9', 'gallery', 'Gallery caption 9', 'text', 'Evening atmosphere', 490),
  ('gallery.caption.10', 'gallery', 'Gallery caption 10', 'text', 'Flexible sleeping layouts', 500),
  ('contact.heading', 'contact', 'Contact heading', 'text', 'Is Tremezzo Plett calling your name?', 500),
  ('contact.subheading', 'contact', 'Contact subheading', 'text', 'We would love to host you.', 510),
  ('contact.body', 'contact', 'Contact body', 'textarea', 'Please reach out via WhatsApp or email to enquire about available dates, rates and bookings.', 520),
  ('contact.card.heading', 'contact', 'Contact card heading', 'text', 'Contact us', 530),
  ('contact.address', 'contact', 'Address', 'textarea', '5 Bull Street, Plettenberg Bay, Western Cape, South Africa', 540),
  ('contact.phone', 'contact', 'Phone number', 'text', '+971 55 118 5233', 550),
  ('contact.people', 'contact', 'Contact people', 'text', 'Lauren, UAE', 560),
  ('contact.email', 'contact', 'Email address', 'text', 'bookings@tremezzoplett.co.za', 570),
  ('contact.social.heading', 'contact', 'Social heading', 'text', 'Let''s get social', 580),
  ('contact.social.button', 'contact', 'Homepage social button', 'text', 'Tag us in your photo', 590),
  ('contact.social.galleryButton', 'contact', 'Gallery social button', 'text', 'Tag us in your photos', 600)
on conflict (key) do nothing;

insert into public.content_blocks (key, page, label, kind, value, sort_order) values
  ('home.review.1.text', 'home', 'Review 1 text', 'textarea', 'Met every expectation, with a fantastic location for a family stay.', 110),
  ('home.review.1.cite', 'home', 'Review 1 guest and country', 'text', 'Nancy, South Africa', 120),
  ('home.review.2.text', 'home', 'Review 2 text', 'textarea', 'A beautiful, spacious home with large en-suite bedrooms, superb beachfront position and incredible views.', 130),
  ('home.review.2.cite', 'home', 'Review 2 guest and country', 'text', 'Justin, South Africa', 140),
  ('home.review.3.text', 'home', 'Review 3 text', 'textarea', 'Superb position close to the beach, restaurants and shops, with all the amenities needed for a great vacation.', 150),
  ('home.review.3.cite', 'home', 'Review 3 guest and country', 'text', 'Monika, Switzerland', 160),
  ('home.review.4.text', 'home', 'Review 4 text', 'textarea', 'A wonderful stay, with managing agents who were helpful, attentive and easy to deal with.', 170),
  ('home.review.4.cite', 'home', 'Review 4 guest and country', 'text', 'Bruce, South Africa', 180),
  ('home.review.5.text', 'home', 'Review 5 text', 'textarea', 'Large rooms, many sitting areas, a well-stocked kitchen and a beachside patio made it ideal for a family gathering.', 190),
  ('home.review.5.cite', 'home', 'Review 5 guest and country', 'text', 'Marguerite, Canada', 200),
  ('home.review.6.text', 'home', 'Review 6 text', 'textarea', 'A beautiful home in an incredible location, with thoughtful details and easy communication.', 210),
  ('home.review.6.cite', 'home', 'Review 6 guest and country', 'text', 'Tamlyn, Switzerland', 220),
  ('home.review.7.text', 'home', 'Review 7 text', 'textarea', 'Directly on one of Plett''s best beaches, with a private path, secure parking and helpful hosts.', 230),
  ('home.review.7.cite', 'home', 'Review 7 guest and country', 'text', 'Simon, South Africa', 240),
  ('home.review.8.text', 'home', 'Review 8 text', 'textarea', 'Luxurious, spacious, clean and perfectly located, creating excellent holiday memories.', 250),
  ('home.review.8.cite', 'home', 'Review 8 guest and country', 'text', 'Gerhard, South Africa', 260),
  ('gallery.caption.1', 'gallery', 'Gallery caption 1', 'text', 'Exterior garden entrance', 410),
  ('gallery.caption.2', 'gallery', 'Gallery caption 2', 'text', 'Secure street entrance', 420),
  ('gallery.caption.3', 'gallery', 'Gallery caption 3', 'text', 'Front facade', 430),
  ('gallery.caption.4', 'gallery', 'Gallery caption 4', 'text', 'Garden stairs', 440),
  ('gallery.caption.5', 'gallery', 'Gallery caption 5', 'text', 'Courtyard garden', 450),
  ('gallery.caption.6', 'gallery', 'Gallery caption 6', 'text', 'Laundry and scullery', 460),
  ('gallery.caption.7', 'gallery', 'Gallery caption 7', 'text', 'Dining room and patio', 470),
  ('gallery.caption.8', 'gallery', 'Gallery caption 8', 'text', 'Dining room', 480),
  ('gallery.caption.9', 'gallery', 'Gallery caption 9', 'text', 'Dining with sea views', 490),
  ('gallery.caption.10', 'gallery', 'Gallery caption 10', 'text', 'Kitchen coffee station', 500),
  ('gallery.caption.11', 'gallery', 'Gallery caption 11', 'text', 'Fireplace lounge', 510),
  ('gallery.caption.12', 'gallery', 'Gallery caption 12', 'text', 'Rooftop stair and loungers', 520),
  ('gallery.caption.13', 'gallery', 'Gallery caption 13', 'text', 'Beachfront views', 530),
  ('gallery.caption.14', 'gallery', 'Gallery caption 14', 'text', 'Sunlit terrace loungers', 540),
  ('gallery.caption.15', 'gallery', 'Gallery caption 15', 'text', 'Beach path view', 550),
  ('gallery.caption.16', 'gallery', 'Gallery caption 16', 'text', 'Calm double bedroom', 560),
  ('gallery.caption.17', 'gallery', 'Gallery caption 17', 'text', 'Balcony breakfast view', 570),
  ('gallery.caption.18', 'gallery', 'Gallery caption 18', 'text', 'Bedroom writing nook', 580),
  ('gallery.caption.19', 'gallery', 'Gallery caption 19', 'text', 'Sea-facing bedroom suite', 590),
  ('gallery.caption.20', 'gallery', 'Gallery caption 20', 'text', 'Patterned bathroom vanity', 600),
  ('gallery.caption.21', 'gallery', 'Gallery caption 21', 'text', 'Garden bedroom', 610),
  ('gallery.caption.22', 'gallery', 'Gallery caption 22', 'text', 'Walk-in shower', 620),
  ('gallery.caption.23', 'gallery', 'Gallery caption 23', 'text', 'Open-plan lounge', 630),
  ('gallery.caption.24', 'gallery', 'Gallery caption 24', 'text', 'Family lounge', 640),
  ('gallery.caption.25', 'gallery', 'Gallery caption 25', 'text', 'Private pool', 650),
  ('gallery.caption.26', 'gallery', 'Gallery caption 26', 'text', 'Pool from the bedroom', 660),
  ('gallery.caption.27', 'gallery', 'Gallery caption 27', 'text', 'Pool courtyard', 670),
  ('gallery.caption.28', 'gallery', 'Gallery caption 28', 'text', 'Golden sunset over the bay', 680),
  ('gallery.caption.29', 'gallery', 'Gallery caption 29', 'text', 'Wedge Beach outlook', 690),
  ('gallery.caption.30', 'gallery', 'Gallery caption 30', 'text', 'Picnic bench by the beach', 700),
  ('gallery.caption.31', 'gallery', 'Gallery caption 31', 'text', 'Evening lights over the bay', 710),
  ('gallery.caption.32', 'gallery', 'Gallery caption 32', 'text', 'Private beach stairs', 720),
  ('gallery.caption.33', 'gallery', 'Gallery caption 33', 'text', 'Terrace picnic spot', 730),
  ('gallery.caption.34', 'gallery', 'Gallery caption 34', 'text', 'Elevated ocean view', 740),
  ('gallery.caption.35', 'gallery', 'Gallery caption 35', 'text', 'Central Beach panorama', 750),
  ('gallery.caption.36', 'gallery', 'Gallery caption 36', 'text', 'Ocean and mountain view', 760),
  ('gallery.caption.37', 'gallery', 'Gallery caption 37', 'text', 'Soft double bedroom', 770),
  ('gallery.caption.38', 'gallery', 'Gallery caption 38', 'text', 'Bathroom with sea view', 780),
  ('gallery.caption.39', 'gallery', 'Gallery caption 39', 'text', 'Light-filled lounge', 790),
  ('gallery.caption.40', 'gallery', 'Gallery caption 40', 'text', 'Guest bedroom', 800),
  ('gallery.caption.41', 'gallery', 'Gallery caption 41', 'text', 'Bedroom with sea-facing doors', 810),
  ('gallery.caption.42', 'gallery', 'Gallery caption 42', 'text', 'Main kitchen', 820),
  ('gallery.caption.43', 'gallery', 'Gallery caption 43', 'text', 'Fresh bathroom vanity', 830),
  ('gallery.caption.44', 'gallery', 'Gallery caption 44', 'text', 'Kitchen and breakfast area', 840),
  ('gallery.caption.45', 'gallery', 'Gallery caption 45', 'text', 'Covered dining patio', 850),
  ('gallery.caption.46', 'gallery', 'Gallery caption 46', 'text', 'Enclosed sea-view lounge', 860),
  ('gallery.caption.47', 'gallery', 'Gallery caption 47', 'text', 'Spacious double bedroom', 870),
  ('gallery.caption.48', 'gallery', 'Gallery caption 48', 'text', 'Dining table and staircase', 880),
  ('gallery.caption.49', 'gallery', 'Gallery caption 49', 'text', 'Sea-view sitting room', 890),
  ('gallery.caption.50', 'gallery', 'Gallery caption 50', 'text', 'Open dining and living', 900),
  ('gallery.caption.51', 'gallery', 'Gallery caption 51', 'text', 'Outdoor lounge patio', 910),
  ('gallery.caption.52', 'gallery', 'Gallery caption 52', 'text', 'Sea-view sunroom', 920),
  ('gallery.caption.53', 'gallery', 'Gallery caption 53', 'text', 'Twin bedroom', 930),
  ('gallery.caption.54', 'gallery', 'Gallery caption 54', 'text', 'Bright bedroom suite', 940),
  ('gallery.caption.55', 'gallery', 'Gallery caption 55', 'text', 'Kitchenette and coffee station', 950),
  ('gallery.caption.56', 'gallery', 'Gallery caption 56', 'text', 'Kitchen to lounge flow', 960),
  ('gallery.caption.57', 'gallery', 'Gallery caption 57', 'text', 'Lounge with terrace doors', 970),
  ('gallery.caption.58', 'gallery', 'Gallery caption 58', 'text', 'Indoor-outdoor living', 980)
on conflict (key) do update set
  page = excluded.page,
  label = excluded.label,
  kind = excluded.kind,
  value = excluded.value,
  sort_order = excluded.sort_order,
  updated_at = now();

insert into public.content_blocks (key, page, label, kind, value, sort_order) values
  ('home.intro.kicker', 'home', 'Intro kicker', 'text', 'Where Garden Route holidays are made', 10),
  ('home.intro.heading', 'home', 'Intro heading', 'text', 'Your seaside escape in Plettenberg Bay', 20),
  ('home.intro.body', 'home', 'Intro body', 'textarea', 'Welcome to Tremezzo, a spacious beachfront villa in Plettenberg Bay - one of South Africa''s most celebrated coastal towns, set along the iconic Garden Route in the Western Cape. With direct beach access, sweeping sea views and space for the whole family to relax and unwind, it''s built for long, easy days together.', 30),
  ('home.rest.heading', 'home', 'Rest section heading', 'text', 'A home designed for rest, natural beauty & togetherness', 40),
  ('home.location.button.instagram', 'home', 'Location Instagram button', 'text', 'Follow Tremezzo Villa on Instagram', 93),
  ('contact.heading', 'contact', 'Contact heading', 'text', 'Reserve your stay at Tremezzo Plett', 500),
  ('contact.card.heading', 'contact', 'Contact card heading', 'text', 'Contact us', 530),
  ('contact.address', 'contact', 'Address', 'textarea', '5 Bull Street, Plettenberg Bay, Western Cape, South Africa', 540),
  ('contact.whatsapp.heading', 'contact', 'WhatsApp heading', 'text', 'WhatsApp', 545),
  ('contact.whatsapp.amy', 'contact', 'Amy WhatsApp', 'text', '', 550),
  ('contact.whatsapp.lauren', 'contact', 'Lauren WhatsApp', 'text', 'Lauren: +971 55 118 5233 (UAE)', 555),
  ('contact.email', 'contact', 'Email address', 'text', 'bookings@tremezzoplett.co.za', 570),
  ('contact.social.heading', 'contact', 'Social heading', 'text', 'Follow Tremezzo Villa on Instagram', 580),
  ('contact.social.button', 'contact', 'Homepage social button', 'text', '@tremezzoplett', 590),
  ('contact.social.galleryButton', 'contact', 'Gallery social button', 'text', '@tremezzoplett', 600)
on conflict (key) do update set
  page = excluded.page,
  label = excluded.label,
  kind = excluded.kind,
  value = excluded.value,
  sort_order = excluded.sort_order,
  updated_at = now();

