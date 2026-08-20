-- Seed Data for FuZa Football Event Management Platform
-- For local development and initial testing

-- Insert Sample Fixture Events
INSERT INTO public.events (id, title, description, event_date, venue_name, venue_address, venue_maps_url, cost_cents, currency, max_participants, share_slug)
VALUES 
    (
        '11111111-1111-1111-1111-111111111111',
        'Friday Night 7v7 Under the Lights',
        'Competitive 7-a-side match on premium 4G turf. Bibs, professional match balls, and water provided. Please arrive 15 minutes prior for warmups and team balancing.',
        NOW() + INTERVAL '2 days' + INTERVAL '19 hours',
        'St. George Pitch - Wembley Park',
        'Bridge Way, London HA9 0TH',
        'https://maps.google.com/?q=Wembley+Park+London',
        1000, -- £10.00
        'GBP',
        14,
        'friday-night-7v7-wembley'
    ),
    (
        '22222222-2222-2222-2222-222222222222',
        'Sunday Morning 8v8 Casual Cup',
        'Friendly, fast-paced weekend morning kickoff. Perfect for all skill levels looking for regular game time and fitness.',
        NOW() + INTERVAL '4 days' + INTERVAL '10 hours',
        'Battersea Park Sports Arena',
        'Battersea Park, London SW11 4NJ',
        'https://maps.google.com/?q=Battersea+Park+London',
        850, -- £8.50
        'GBP',
        16,
        'sunday-morning-8v8-battersea'
    ),
    (
        '33333333-3333-3333-3333-333333333333',
        'Midweek Champions Turf 5v5',
        'High intensity 5v5 under covered floodlit caged turf. Fast transitions, short rotation benches.',
        NOW() + INTERVAL '7 days' + INTERVAL '20 hours',
        'Shoreditch Powerleague',
        'Braithwaite St, London E1 6GJ',
        'https://maps.google.com/?q=Shoreditch+Powerleague',
        1200, -- £12.00
        'GBP',
        10,
        'midweek-champions-5v5-shoreditch'
    ),
    (
        '44444444-4444-4444-4444-444444444444',
        'Last Week''s London Derby 7v7',
        'Past event with match photo highlights. Great turnout and fierce competition!',
        NOW() - INTERVAL '5 days',
        'St. George Pitch - Wembley Park',
        'Bridge Way, London HA9 0TH',
        'https://maps.google.com/?q=Wembley+Park+London',
        1000,
        'GBP',
        14,
        'past-london-derby-7v7'
    )
ON CONFLICT (id) DO NOTHING;

-- Insert Sample Media for Past Event
INSERT INTO public.media (id, event_id, storage_path, media_url, caption)
VALUES 
    (
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
        '44444444-4444-4444-4444-444444444444',
        'events/derby_match_goal.jpg',
        'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80',
        'Curled into the top corner in the 42nd minute!'
    ),
    (
        'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
        '44444444-4444-4444-4444-444444444444',
        'events/derby_team_celebration.jpg',
        'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=1200&q=80',
        'Post-match team photo under the floodlights.'
    ),
    (
        'cccccccc-cccc-cccc-cccc-cccccccccccc',
        '44444444-4444-4444-4444-444444444444',
        'events/derby_tactical_save.jpg',
        'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=1200&q=80',
        'Stunning fingertip save to keep the clean sheet.'
    )
ON CONFLICT (id) DO NOTHING;
