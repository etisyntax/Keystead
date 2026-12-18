# Keystead

A modern real estate platform for discovering, listing and managing properties for sale and rent across Nigeria.

Built with Next.js (App Router), TypeScript, Tailwind CSS and Supabase.

## Planned features

**Public site**
- Property listings for sale and rent
- Search by location, price and property type, with advanced filters
- Property detail pages with image galleries
- Saved favourites and enquiry forms

**User accounts**
- Registration and login
- Saved properties, enquiry history and profile management

**Agent dashboard**
- Create and manage listings, upload images
- Manage enquiries and update availability
- Listing performance

**Admin dashboard**
- Manage users and agents
- Approve or reject listings, manage categories
- Platform analytics

## Database (Supabase)

1. Create a Supabase project.
2. In the SQL Editor, run `supabase/setup.sql`. It creates the tables, Row Level Security rules and 40 sample homes, and is safe to run again.
3. Copy `.env.example` to `.env.local` and fill in the Project URL and publishable key from Project Settings > API.

Without these variables the site falls back to the built-in sample data, so it still runs.

## Getting started

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Status

In development. Done so far: homepage, listings page with city and area filters and pagination (40 sample homes across Lagos, Abuja, Port Harcourt, Ibadan and Enugu), and a details page for each home with an enquiry form. Listings and enquiries come from Supabase. Accounts with saved homes, saved searches and enquiry history. Agents join by invitation: the admin adds their email, and signing up with it opens the agent dashboard, where they manage listings, photos and enquiries. Admins add or remove agents and approve listings.

## Photos

Sample homes and the homepage use free photos from [Unsplash](https://unsplash.com) under the Unsplash License. Agents upload their own photos for real listings.
