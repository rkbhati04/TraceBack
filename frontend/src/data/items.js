// Static item catalogue for TraceBack.
//
// This file replaces the old `GET /items` call, so the homepage renders
// instantly with zero network requests. Edit this array to change what
// appears on the site.
//
// To export your real items from Supabase later, run this in the Supabase
// SQL editor and paste the result here (snake_case -> camelCase):
//
//   select id, title, description, type, category, location,
//          date_occurred as "dateOccurred", status,
//          image_url as "imageUrl", created_at as "createdAt",
//          updated_at as "updatedAt"
//   from items
//   order by created_at desc;
//
// The detail page also reads `reporter.username`, so add that field if you
// want the "Reported By" line to show a name.

export const seedItems = [
  {
    id: 1,
    title: 'Blue iPhone 15 Pro',
    description:
      'Blue titanium finish in a clear case, with a small crack on the top-left corner of the screen. Lock screen shows a photo of a golden retriever.',
    type: 'LOST',
    category: 'ELECTRONICS',
    location: 'Central Library, Sector 17',
    dateOccurred: '2026-11-18',
    status: 'ACTIVE',
    imageUrl: '/images/phone.svg',
    reporter: { id: 1, username: 'aarav' },
    createdAt: '2026-11-18T09:30:00',
    updatedAt: '2026-11-18T09:30:00',
  },
  {
    id: 2,
    title: 'Brown Leather Wallet',
    description:
      'Brown leather bifold wallet found near the ticket counter. Contains a few cards and some cash. Describe the contents to claim it.',
    type: 'FOUND',
    category: 'WALLET',
    location: 'Metro Station, Gate 2',
    dateOccurred: '2026-11-21',
    status: 'ACTIVE',
    imageUrl: '/images/wallet.svg',
    reporter: { id: 2, username: 'meera' },
    createdAt: '2026-11-21T18:10:00',
    updatedAt: '2026-11-21T18:10:00',
  },
  {
    id: 3,
    title: 'Set of House Keys',
    description:
      'Three keys on a red carabiner: one house key, one bike lock key, and a small brass key. Lost somewhere between the park and the main road.',
    type: 'LOST',
    category: 'KEYS',
    location: 'City Park, near the fountain',
    dateOccurred: '2026-11-23',
    status: 'ACTIVE',
    imageUrl: '/images/keys.svg',
    reporter: { id: 3, username: 'rohan' },
    createdAt: '2026-11-23T07:45:00',
    updatedAt: '2026-11-23T07:45:00',
  },
  {
    id: 4,
    title: 'Student ID Card',
    description:
      'Student ID card for a second-year Computer Science student. Found on a table in the cafeteria.',
    type: 'FOUND',
    category: 'DOCUMENTS',
    location: 'Cafeteria, Block B',
    dateOccurred: '2026-11-25',
    status: 'ACTIVE',
    imageUrl: '/images/id-card.svg',
    reporter: { id: 4, username: 'sana' },
    createdAt: '2026-11-25T13:20:00',
    updatedAt: '2026-11-25T13:20:00',
  },
  {
    id: 5,
    title: 'Black North Face Backpack',
    description:
      'Black North Face backpack with a laptop sleeve and a blue water bottle in the side pocket. Returned to the owner.',
    type: 'LOST',
    category: 'OTHER',
    location: 'Ring Road bus stop',
    dateOccurred: '2026-11-12',
    status: 'RESOLVED',
    imageUrl: '/images/backpack.svg',
    reporter: { id: 5, username: 'kabir' },
    createdAt: '2026-11-12T20:05:00',
    updatedAt: '2026-11-15T10:30:00',
  },
  {
    id: 6,
    title: 'Data Structures Textbook',
    description:
      "Copy of 'Data Structures and Algorithms' with handwritten notes in the margins. Found after the morning lecture.",
    type: 'FOUND',
    category: 'BOOKS',
    location: 'Lecture Hall 3',
    dateOccurred: '2026-11-27',
    status: 'ACTIVE',
    imageUrl: '/images/book.svg',
    reporter: { id: 6, username: 'ananya' },
    createdAt: '2026-11-27T11:00:00',
    updatedAt: '2026-11-27T11:00:00',
  },
];
